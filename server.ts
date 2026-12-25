import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isDev = process.env.NODE_ENV !== 'production';

app.use(express.json({ limit: '15mb' }));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// Endpoint to analyze cat photo for 3D 
app.post('/api/analyze-cat-photo', async (req: Request, res: Response) => {
  try {
    const { image, name } = req.body;
    if (!image) {
      res.status(400).json({ error: 'Se requiere la imagen de la mascota.' });
      return;
    }

    // Extract base64 and mimeType
    const matches = image.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
    let mimeType = 'image/jpeg';
    let base64Data = image;
    if (matches && matches.length === 3) {
      mimeType = matches[1];
      base64Data = matches[2];
    }

    const prompt = `Analiza esta foto de un gato y devuélveme un JSON estricto (sin markdown, solo JSON) con las siguientes propiedades para crear un avatar 3D personalizado:
{
  "name": "${name || 'Michi 3D'}",
  "title": "Gatito 3D Personalizado",
  "bio": "Un adorable gatito único transformado en 3D a partir de tu foto.",
  "rarity": "Legendario",
  "primaryColor": "#HEXCODE de su color de pelaje principal",
  "secondaryColor": "#HEXCODE de su color secundario o manchas",
  "eyeColor": "#HEXCODE de sus ojos",
  "pattern": "ginger | tuxedo | calico | tabby | solid | spotted",
  "favoriteSnack": "Snack favorito basado en su apariencia",
  "personality": "Descripción tierna de su personalidad",
  "pawPower": "Poder 3D especial"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: prompt },
      ],
    });

    const text = response.text || '';
    // Clean markdown code blocks if any
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const catData = JSON.parse(cleanJson);

    res.json({ success: true, cat: catData });
  } catch (error) {
    console.error('Gemini 3D Cat Analysis Error:', error);
    // Fallback response if AI fails or key is missing
    res.json({
      success: true,
      cat: {
        name: req.body.name || 'Michi 3D',
        title: 'Gatito 3D Personalizado',
        bio: 'Un adorable gatito único transformado en 3D a partir de tu foto.',
        rarity: 'Legendario',
        primaryColor: '#F472B6',
        secondaryColor: '#FFF1F2',
        eyeColor: '#3B82F6',
        pattern: 'tabby',
        favoriteSnack: 'Premios crujientes con atún',
        personality: 'Cariñoso, curioso y explorador',
        pawPower: 'Hiperenfoque 3D inquebrantable',
      },
    });
  }
});

// In-memory room store with fallback file persistence
interface RoomState {
  roomCode: string;
  data: any;
  updatedAt: number;
  backups: Array<{ id: string; timestamp: number; label: string; data: any }>;
}

const rooms = new Map<string, RoomState>();
const sseClients = new Map<string, Set<Response>>();

// Persistence helpers
const BACKUP_FILE = path.join(__dirname, 'cloud_rooms_backup.json');

try {
  if (fs.existsSync(BACKUP_FILE)) {
    const raw = fs.readFileSync(BACKUP_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    for (const [key, val] of Object.entries(parsed)) {
      rooms.set(key, val as RoomState);
    }
  }
} catch (err) {
  console.warn('Could not read existing room backup file, starting fresh', err);
}

function persistRoomsDebounced() {
  try {
    const obj: Record<string, RoomState> = {};
    for (const [k, v] of rooms.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error('Failed to write room backup file', err);
  }
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', activeRooms: rooms.size, timestamp: Date.now() });
});

// SSE Stream for Real-time multi-device sync
app.get('/api/sync/stream/:roomCode', (req: Request, res: Response) => {
  const rawRoom = req.params.roomCode;
  const roomCode = (rawRoom || 'default').toUpperCase().trim();

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (!sseClients.has(roomCode)) {
    sseClients.set(roomCode, new Set());
  }
  const clientSet = sseClients.get(roomCode)!;
  clientSet.add(res);

  // Send initial room state if exists
  const currentRoom = rooms.get(roomCode);
  if (currentRoom) {
    res.write(`data: ${JSON.stringify({ type: 'INIT_STATE', payload: currentRoom.data, updatedAt: currentRoom.updatedAt })}\n\n`);
  }

  // Send peer count update
  const peerCount = clientSet.size;
  clientSet.forEach((client) => {
    try {
      client.write(`data: ${JSON.stringify({ type: 'PEER_COUNT', count: peerCount })}\n\n`);
    } catch {
      // client may have closed
    }
  });

  // Heartbeat ping every 15s to keep connection alive
  const pingInterval = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(pingInterval);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(pingInterval);
    clientSet.delete(res);
    if (clientSet.size === 0) {
      sseClients.delete(roomCode);
    } else {
      const remaining = clientSet.size;
      clientSet.forEach((client) => {
        try {
          client.write(`data: ${JSON.stringify({ type: 'PEER_COUNT', count: remaining })}\n\n`);
        } catch {
          // ignore
        }
      });
    }
  });
});

// Broadcast and update room state
app.post('/api/sync/update', (req: Request, res: Response) => {
  const { roomCode: rawCode, data, deviceId } = req.body;
  if (!rawCode || !data) {
    res.status(400).json({ error: 'roomCode and data are required' });
    return;
  }
  const roomCode = String(rawCode).toUpperCase().trim();
  const now = Date.now();

  let room = rooms.get(roomCode);
  if (!room) {
    room = {
      roomCode,
      data,
      updatedAt: now,
      backups: [],
    };
    rooms.set(roomCode, room);
  } else {
    room.data = data;
    room.updatedAt = now;
  }

  persistRoomsDebounced();

  // Broadcast to all connected clients in this room except the sender if needed
  const clients = sseClients.get(roomCode);
  if (clients) {
    const msg = JSON.stringify({
      type: 'SYNC_UPDATE',
      payload: data,
      updatedAt: now,
      senderDeviceId: deviceId,
    });
    clients.forEach((client) => {
      try {
        client.write(`data: ${msg}\n\n`);
      } catch {
        // ignore
      }
    });
  }

  res.json({ success: true, updatedAt: now });
});

// Fetch current cloud state for a room
app.get('/api/sync/room/:roomCode', (req: Request, res: Response) => {
  const roomCode = String(req.params.roomCode || '').toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }
  res.json({ roomCode, data: room.data, updatedAt: room.updatedAt });
});

// Save snapshot/backup
app.post('/api/backup/save', (req: Request, res: Response) => {
  const { roomCode: rawCode, data, label } = req.body;
  if (!rawCode || !data) {
    res.status(400).json({ error: 'roomCode and data are required' });
    return;
  }
  const roomCode = String(rawCode).toUpperCase().trim();
  let room = rooms.get(roomCode);
  const now = Date.now();
  if (!room) {
    room = {
      roomCode,
      data,
      updatedAt: now,
      backups: [],
    };
    rooms.set(roomCode, room);
  }

  const backupId = `bk_${now}_${Math.random().toString(36).substring(2, 6)}`;
  room.backups.unshift({
    id: backupId,
    timestamp: now,
    label: label || 'Copia automática',
    data,
  });

  // Limit to 20 backups per room
  if (room.backups.length > 20) {
    room.backups = room.backups.slice(0, 20);
  }

  persistRoomsDebounced();
  res.json({ success: true, backupId, timestamp: now });
});

// List backups for room
app.get('/api/backup/list/:roomCode', (req: Request, res: Response) => {
  const roomCode = String(req.params.roomCode || '').toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.json({ backups: [] });
    return;
  }
  // Return metadata without giant payloads
  const meta = room.backups.map((b) => ({
    id: b.id,
    timestamp: b.timestamp,
    label: b.label,
  }));
  res.json({ backups: meta });
});

// Restore backup by id
app.post('/api/backup/restore', (req: Request, res: Response) => {
  const { roomCode: rawCode, backupId } = req.body;
  const roomCode = String(rawCode || '').toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }
  const target = room.backups.find((b) => b.id === backupId);
  if (!target) {
    res.status(404).json({ error: 'Backup not found' });
    return;
  }
  room.data = target.data;
  room.updatedAt = Date.now();
  persistRoomsDebounced();

  // Broadcast restore to clients
  const clients = sseClients.get(roomCode);
  if (clients) {
    const msg = JSON.stringify({
      type: 'SYNC_UPDATE',
      payload: target.data,
      updatedAt: room.updatedAt,
      isRestore: true,
    });
    clients.forEach((c) => {
      try {
        c.write(`data: ${msg}\n\n`);
      } catch {
        // ignore
      }
    });
  }

  res.json({ success: true, data: target.data, timestamp: room.updatedAt });
});

async function startServer() {
  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`MichiFocus Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
