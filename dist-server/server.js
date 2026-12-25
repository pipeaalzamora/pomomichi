// server.ts
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
var PORT = process.env.PORT || 3e3;
var isDev = process.env.NODE_ENV !== "production";
app.use(express.json({ limit: "15mb" }));
var ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
app.post("/api/analyze-cat-photo", async (req, res) => {
  try {
    const { image, name } = req.body;
    if (!image) {
      res.status(400).json({ error: "Se requiere la imagen de la mascota." });
      return;
    }
    const matches = image.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
    let mimeType = "image/jpeg";
    let base64Data = image;
    if (matches && matches.length === 3) {
      mimeType = matches[1];
      base64Data = matches[2];
    }
    const prompt = `Analiza esta foto de un gato y devu\xE9lveme un JSON estricto (sin markdown, solo JSON) con las siguientes propiedades para crear un avatar 3D personalizado:
{
  "name": "${name || "Michi 3D"}",
  "title": "Gatito 3D Personalizado",
  "bio": "Un adorable gatito \xFAnico transformado en 3D a partir de tu foto.",
  "rarity": "Legendario",
  "primaryColor": "#HEXCODE de su color de pelaje principal",
  "secondaryColor": "#HEXCODE de su color secundario o manchas",
  "eyeColor": "#HEXCODE de sus ojos",
  "pattern": "ginger | tuxedo | calico | tabby | solid | spotted",
  "favoriteSnack": "Snack favorito basado en su apariencia",
  "personality": "Descripci\xF3n tierna de su personalidad",
  "pawPower": "Poder 3D especial"
}`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data
          }
        },
        { text: prompt }
      ]
    });
    const text = response.text || "";
    const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const catData = JSON.parse(cleanJson);
    res.json({ success: true, cat: catData });
  } catch (error) {
    console.error("Gemini 3D Cat Analysis Error:", error);
    res.json({
      success: true,
      cat: {
        name: req.body.name || "Michi 3D",
        title: "Gatito 3D Personalizado",
        bio: "Un adorable gatito \xFAnico transformado en 3D a partir de tu foto.",
        rarity: "Legendario",
        primaryColor: "#F472B6",
        secondaryColor: "#FFF1F2",
        eyeColor: "#3B82F6",
        pattern: "tabby",
        favoriteSnack: "Premios crujientes con at\xFAn",
        personality: "Cari\xF1oso, curioso y explorador",
        pawPower: "Hiperenfoque 3D inquebrantable"
      }
    });
  }
});
var rooms = /* @__PURE__ */ new Map();
var sseClients = /* @__PURE__ */ new Map();
var BACKUP_FILE = path.join(__dirname, "cloud_rooms_backup.json");
try {
  if (fs.existsSync(BACKUP_FILE)) {
    const raw = fs.readFileSync(BACKUP_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    for (const [key, val] of Object.entries(parsed)) {
      rooms.set(key, val);
    }
  }
} catch (err) {
  console.warn("Could not read existing room backup file, starting fresh", err);
}
function persistRoomsDebounced() {
  try {
    const obj = {};
    for (const [k, v] of rooms.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error("Failed to write room backup file", err);
  }
}
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", activeRooms: rooms.size, timestamp: Date.now() });
});
app.get("/api/sync/stream/:roomCode", (req, res) => {
  const rawRoom = req.params.roomCode;
  const roomCode = (rawRoom || "default").toUpperCase().trim();
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  if (!sseClients.has(roomCode)) {
    sseClients.set(roomCode, /* @__PURE__ */ new Set());
  }
  const clientSet = sseClients.get(roomCode);
  clientSet.add(res);
  const currentRoom = rooms.get(roomCode);
  if (currentRoom) {
    res.write(`data: ${JSON.stringify({ type: "INIT_STATE", payload: currentRoom.data, updatedAt: currentRoom.updatedAt })}

`);
  }
  const peerCount = clientSet.size;
  clientSet.forEach((client) => {
    try {
      client.write(`data: ${JSON.stringify({ type: "PEER_COUNT", count: peerCount })}

`);
    } catch {
    }
  });
  const pingInterval = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(pingInterval);
    }
  }, 15e3);
  req.on("close", () => {
    clearInterval(pingInterval);
    clientSet.delete(res);
    if (clientSet.size === 0) {
      sseClients.delete(roomCode);
    } else {
      const remaining = clientSet.size;
      clientSet.forEach((client) => {
        try {
          client.write(`data: ${JSON.stringify({ type: "PEER_COUNT", count: remaining })}

`);
        } catch {
        }
      });
    }
  });
});
app.post("/api/sync/update", (req, res) => {
  const { roomCode: rawCode, data, deviceId } = req.body;
  if (!rawCode || !data) {
    res.status(400).json({ error: "roomCode and data are required" });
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
      backups: []
    };
    rooms.set(roomCode, room);
  } else {
    room.data = data;
    room.updatedAt = now;
  }
  persistRoomsDebounced();
  const clients = sseClients.get(roomCode);
  if (clients) {
    const msg = JSON.stringify({
      type: "SYNC_UPDATE",
      payload: data,
      updatedAt: now,
      senderDeviceId: deviceId
    });
    clients.forEach((client) => {
      try {
        client.write(`data: ${msg}

`);
      } catch {
      }
    });
  }
  res.json({ success: true, updatedAt: now });
});
app.get("/api/sync/room/:roomCode", (req, res) => {
  const roomCode = String(req.params.roomCode || "").toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  res.json({ roomCode, data: room.data, updatedAt: room.updatedAt });
});
app.post("/api/backup/save", (req, res) => {
  const { roomCode: rawCode, data, label } = req.body;
  if (!rawCode || !data) {
    res.status(400).json({ error: "roomCode and data are required" });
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
      backups: []
    };
    rooms.set(roomCode, room);
  }
  const backupId = `bk_${now}_${Math.random().toString(36).substring(2, 6)}`;
  room.backups.unshift({
    id: backupId,
    timestamp: now,
    label: label || "Copia autom\xE1tica",
    data
  });
  if (room.backups.length > 20) {
    room.backups = room.backups.slice(0, 20);
  }
  persistRoomsDebounced();
  res.json({ success: true, backupId, timestamp: now });
});
app.get("/api/backup/list/:roomCode", (req, res) => {
  const roomCode = String(req.params.roomCode || "").toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.json({ backups: [] });
    return;
  }
  const meta = room.backups.map((b) => ({
    id: b.id,
    timestamp: b.timestamp,
    label: b.label
  }));
  res.json({ backups: meta });
});
app.post("/api/backup/restore", (req, res) => {
  const { roomCode: rawCode, backupId } = req.body;
  const roomCode = String(rawCode || "").toUpperCase().trim();
  const room = rooms.get(roomCode);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  const target = room.backups.find((b) => b.id === backupId);
  if (!target) {
    res.status(404).json({ error: "Backup not found" });
    return;
  }
  room.data = target.data;
  room.updatedAt = Date.now();
  persistRoomsDebounced();
  const clients = sseClients.get(roomCode);
  if (clients) {
    const msg = JSON.stringify({
      type: "SYNC_UPDATE",
      payload: target.data,
      updatedAt: room.updatedAt,
      isRestore: true
    });
    clients.forEach((c) => {
      try {
        c.write(`data: ${msg}

`);
      } catch {
      }
    });
  }
  res.json({ success: true, data: target.data, timestamp: room.updatedAt });
});
async function startServer() {
  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`MichiFocus Server running at http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
