import { AppState, Task, CatAvatar, Achievement, DailyStat } from '../types';
import { INITIAL_CATS, INITIAL_ACHIEVEMENTS } from '../data/catsData';
import { getTodayLocal } from './streakService';

const STORAGE_KEY = 'michifocus_app_state_v1';
const BACKUP_HISTORY_KEY = 'michifocus_local_backups';

export function getTodayDateString(): string {
  return getTodayLocal();
}

export function generateRoomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `MICHI-${num}`;
}

export function getInitialState(): AppState {
  const today = getTodayDateString();
  const sampleTasks: Task[] = [
    {
      id: 'task-1',
      title: 'Completar lectura o estudio diario',
      estimatedFish: 2,
      completedFish: 0,
      completed: false,
      category: 'Estudio',
      createdAt: Date.now() - 3600000,
    },
    {
      id: 'task-2',
      title: 'Organizar notas y preparar espacio de trabajo',
      estimatedFish: 1,
      completedFish: 1,
      completed: true,
      category: 'Trabajo',
      createdAt: Date.now() - 7200000,
      completedAt: Date.now() - 3600000,
    },
    {
      id: 'task-3',
      title: 'Bocetar proyecto o dibujo creativo',
      estimatedFish: 3,
      completedFish: 0,
      completed: false,
      category: 'Creatividad',
      createdAt: Date.now() - 1800000,
    },
  ];

  const initialHistory: Record<string, DailyStat> = {
    [today]: {
      date: today,
      focusMinutes: 25,
      completedPomodoros: 1,
      completedTasks: 1,
      goalReached: false,
    },
  };

  return {
    roomCode: generateRoomCode(),
    activeCatId: 'mochi',
    completedPomodorosTotal: 1,
    completedTasksTotal: 1,
    currentStreakDays: 1,
    bestStreakDays: 1,
    lastActiveDate: today,
    streakFreezes: 1,
    streakFrozenDates: [],
    dailyGoalPomodoros: 3,
    dailyHistory: initialHistory,
    tasks: sampleTasks,
    activeTaskId: 'task-1',
    cats: INITIAL_CATS,
    achievements: INITIAL_ACHIEVEMENTS,
    settings: {
      focusDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      longBreakInterval: 4,
      autoStartBreaks: false,
      autoStartFocus: false,
      soundVolume: 0.8,
      ambientVolume: 0.5,
      meowSoundType: 'soft',
      pushNotificationsEnabled: true,
    },
    shortcuts: {
      toggleTimer: 'Space',
      skipSession: 's',
      resetTimer: 'r',
      toggleMute: 'm',
      quickTask: 't',
      toggleTheme: 'd',
    },
    darkMode: false,
    themeProfile: 'mujer',
  };
}

export class StorageService {
  private static deviceId = `dev_${Math.random().toString(36).substring(2, 9)}`;
  private static eventSource: EventSource | null = null;

  public static getDeviceId(): string {
    return this.deviceId;
  }

  public static loadState(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Merge with initial cats and achievements to handle updates gracefully
        const initial = getInitialState();
        return {
          ...initial,
          ...parsed,
          settings: { ...initial.settings, ...(parsed.settings || {}) },
          shortcuts: { ...initial.shortcuts, ...(parsed.shortcuts || {}) },
          cats: initial.cats.map((cat) => {
            const saved = parsed.cats?.find((c: CatAvatar) => c.id === cat.id);
            return saved ? { ...cat, unlocked: saved.unlocked } : cat;
          }),
          achievements: initial.achievements.map((ach) => {
            const saved = parsed.achievements?.find((a: Achievement) => a.id === ach.id);
            return saved ? { ...ach, unlocked: saved.unlocked, progress: saved.progress, unlockedAt: saved.unlockedAt } : ach;
          }),
        };
      }
    } catch (e) {
      console.warn('Failed to load local state, using initial', e);
    }
    return getInitialState();
  }

  public static saveStateLocally(state: AppState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state to localStorage', e);
    }
  }

  /**
   * Save auto-backup snapshot
   */
  public static saveAutoBackup(state: AppState, label = 'Copia de seguridad automática') {
    try {
      // Local backup list
      const existingRaw = localStorage.getItem(BACKUP_HISTORY_KEY);
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      const item = {
        id: `local_${Date.now()}`,
        timestamp: Date.now(),
        label,
        data: state,
      };
      list.unshift(item);
      localStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(list.slice(0, 10)));

      // Cloud backup via API
      fetch('/api/backup/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: state.roomCode,
          data: state,
          label,
        }),
      }).catch((e) => console.warn('Could not post cloud backup', e));
    } catch (e) {
      console.warn('Backup error', e);
    }
  }

  /**
   * Connect to real-time sync stream for room
   */
  public static connectRoomStream(
    roomCode: string,
    onSyncUpdate: (data: Partial<AppState>) => void,
    onPeerCount?: (count: number) => void
  ): () => void {
    if (this.eventSource) {
      this.eventSource.close();
    }

    const sse = new EventSource(`/api/sync/stream/${encodeURIComponent(roomCode)}`);
    this.eventSource = sse;

    sse.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'PEER_COUNT' && onPeerCount) {
          onPeerCount(payload.count);
        } else if (payload.type === 'SYNC_UPDATE' || payload.type === 'INIT_STATE') {
          // If update came from another device or is initial state
          if (payload.senderDeviceId !== this.deviceId) {
            onSyncUpdate(payload.payload);
          }
        }
      } catch (err) {
        console.warn('SSE parse error', err);
      }
    };

    sse.onerror = () => {
      // Reconnect will happen automatically by browser EventSource
    };

    return () => {
      sse.close();
      if (this.eventSource === sse) {
        this.eventSource = null;
      }
    };
  }

  /**
   * Push state update to cloud room
   */
  public static async broadcastUpdate(state: AppState) {
    try {
      await fetch('/api/sync/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: state.roomCode,
          data: state,
          deviceId: this.deviceId,
        }),
      });
    } catch (err) {
      console.warn('Failed to broadcast cloud update', err);
    }
  }

  /**
   * Export all user data as a downloadable JSON file
   */
  public static exportJSON(state: AppState) {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    const filename = `michifocus_backup_${state.roomCode}_${getTodayDateString()}.json`;
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  /**
   * Import data from JSON file
   */
  public static importJSON(file: File): Promise<AppState> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parsed = JSON.parse(content);
          if (!parsed.cats || !parsed.tasks) {
            throw new Error('El archivo no tiene el formato de MichiFocus.');
          }
          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Error al leer el archivo.'));
      reader.readAsText(file);
    });
  }
}
