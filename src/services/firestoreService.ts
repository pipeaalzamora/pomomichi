import {
  doc,
  collection,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  writeBatch,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppState,
  Task,
  CatAvatar,
  DailyStat,
  Achievement,
  ThemeProfile,
  TimerSettings,
  KeyboardShortcuts,
  TaskCategory,
} from '../types';
import { INITIAL_CATS, INITIAL_ACHIEVEMENTS } from '../data/catsData';
import { getTodayLocal } from './streakService';

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  if (cleaned && ID_REGEX.test(cleaned)) return cleaned;
  return `${fallbackPrefix}_${Date.now()}`;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function sanitizeSettings(s: TimerSettings): TimerSettings {
  const allowedMeow = ['soft', 'chirp', 'purr', 'bell'] as const;
  return {
    focusDuration: clamp(Math.round(s.focusDuration || 25), 1, 120),
    shortBreakDuration: clamp(Math.round(s.shortBreakDuration || 5), 1, 60),
    longBreakDuration: clamp(Math.round(s.longBreakDuration || 15), 1, 90),
    longBreakInterval: clamp(Math.round(s.longBreakInterval || 4), 1, 12),
    autoStartBreaks: Boolean(s.autoStartBreaks),
    autoStartFocus: Boolean(s.autoStartFocus),
    soundVolume: clamp(Number(s.soundVolume ?? 0.8), 0, 1),
    ambientVolume: clamp(Number(s.ambientVolume ?? 0.5), 0, 1),
    meowSoundType: allowedMeow.includes(s.meowSoundType) ? s.meowSoundType : 'soft',
    pushNotificationsEnabled: Boolean(s.pushNotificationsEnabled),
  };
}

function sanitizeShortcuts(k: KeyboardShortcuts): KeyboardShortcuts {
  const cleanKey = (v: string, def: string) => {
    const trimmed = String(v || def).trim().slice(0, 20);
    return trimmed.length > 0 ? trimmed : def;
  };
  return {
    toggleTimer: cleanKey(k.toggleTimer, 'Space'),
    skipSession: cleanKey(k.skipSession, 's'),
    resetTimer: cleanKey(k.resetTimer, 'r'),
    toggleMute: cleanKey(k.toggleMute, 'm'),
    quickTask: cleanKey(k.quickTask, 't'),
    toggleTheme: cleanKey(k.toggleTheme, 'd'),
  };
}

const VALID_CATEGORIES: TaskCategory[] = ['Estudio', 'Trabajo', 'Lectura', 'Creatividad', 'Bienestar'];

/**
 * Compresses an uploaded image Data URL to keep Firestore cat documents lightweight (< 250KB).
 */
export async function compressCatImageForCloud(dataUrl: string): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return dataUrl;
  if (dataUrl.length <= 280000) return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 480;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, 340000));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      let compressed = canvas.toDataURL('image/jpeg', 0.78);
      if (compressed.length > 320000) {
        compressed = canvas.toDataURL('image/jpeg', 0.6);
      }
      resolve(compressed);
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

export interface RemoteUserProfile {
  ownerId: string;
  displayName?: string;
  photoURL?: string;
  themeProfile: ThemeProfile;
  darkMode: boolean;
  activeCatId: string;
  activeTaskId?: string;
  completedPomodorosTotal: number;
  completedTasksTotal: number;
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string;
  streakFreezes: number;
  streakFrozenDates?: string[];
  dailyGoalPomodoros: number;
  settings: TimerSettings;
  shortcuts: KeyboardShortcuts;
}

export interface FirestoreSyncCallbacks {
  onProfile: (profile: RemoteUserProfile) => void;
  onTasks: (tasks: Task[]) => void;
  onCats: (cats: CatAvatar[]) => void;
  onDailyStats: (history: Record<string, DailyStat>) => void;
  onAchievements: (achievements: Achievement[]) => void;
  onError?: (err: Error) => void;
}

/**
 * Ensures the signed-in user has a Firestore profile document.
 * If this is their first sign-in, migrates their local AppState atomically.
 */
export async function ensureUserInitialized(user: User, localState: AppState): Promise<boolean> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let exists = false;
  try {
    const snap = await getDoc(userRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  // Always keep isolated private email up to date
  try {
    if (user.email) {
      const infoRef = doc(db, 'users', user.uid, 'private', 'info');
      const infoSnap = await getDoc(infoRef);
      if (infoSnap.exists()) {
        await updateDoc(infoRef, {
          email: user.email.slice(0, 254),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(infoRef, {
          ownerId: user.uid,
          email: user.email.slice(0, 254),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    // Non-fatal if private info fails, still surface structured error for diagnostics
    console.warn('Private info sync skipped:', error);
  }

  if (exists) return false;

  const today = getTodayLocal();
  const validLastDate = DATE_REGEX.test(localState.lastActiveDate) ? localState.lastActiveDate : today;
  const batch = writeBatch(db);

  batch.set(userRef, {
    ownerId: user.uid,
    displayName: (user.displayName || 'Usuario MichiFocus').slice(0, 100),
    ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 600) } : {}),
    themeProfile: localState.themeProfile === 'hombre' ? 'hombre' : 'mujer',
    darkMode: Boolean(localState.darkMode),
    activeCatId: sanitizeId(localState.activeCatId || 'mochi', 'cat'),
    activeTaskId: localState.activeTaskId ? sanitizeId(localState.activeTaskId, 'task') : '',
    completedPomodorosTotal: clamp(localState.completedPomodorosTotal || 0, 0, 1000000),
    completedTasksTotal: clamp(localState.completedTasksTotal || 0, 0, 1000000),
    currentStreakDays: clamp(localState.currentStreakDays || 0, 0, 100000),
    bestStreakDays: clamp(localState.bestStreakDays || 0, 0, 100000),
    lastActiveDate: validLastDate,
    streakFreezes: clamp(localState.streakFreezes ?? 1, 0, 5),
    streakFrozenDates: (localState.streakFrozenDates || []).filter((d) => DATE_REGEX.test(d)).slice(0, 60),
    dailyGoalPomodoros: clamp(localState.dailyGoalPomodoros || 3, 1, 24),
    settings: sanitizeSettings(localState.settings),
    shortcuts: sanitizeShortcuts(localState.shortcuts),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Migrate local tasks (limit 50 to keep batch small)
  for (const task of localState.tasks.slice(0, 50)) {
    const taskId = sanitizeId(task.id, 'task');
    const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      title: String(task.title || 'Tarea').trim().slice(0, 200) || 'Tarea',
      estimatedFish: clamp(Math.round(task.estimatedFish || 1), 1, 50),
      completedFish: clamp(Math.round(task.completedFish || 0), 0, 500),
      completed: Boolean(task.completed),
      category: VALID_CATEGORIES.includes(task.category) ? task.category : 'Estudio',
      createdAtMs: Math.max(1, Math.round(task.createdAt || Date.now())),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (task.completedAt && task.completedAt > 0) {
      payload.completedAtMs = Math.round(task.completedAt);
    }
    batch.set(taskRef, payload);
  }

  // Migrate unlocked & custom cats
  for (const cat of localState.cats) {
    if (!cat.unlocked && !cat.isCustom && !cat.id.startsWith('my_cat_')) continue;
    const catId = sanitizeId(cat.id, 'cat');
    const isCustom = Boolean(cat.isCustom || cat.id.startsWith('my_cat_') || cat.id.startsWith('cat_3d_'));
    const catRef = doc(db, 'users', user.uid, 'cats', catId);
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      catId,
      unlocked: Boolean(cat.unlocked),
      isCustom,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (isCustom) {
      const compressed = cat.imageSrc ? await compressCatImageForCloud(cat.imageSrc) : '';
      payload.name = String(cat.name || 'Mi Gatito').slice(0, 80);
      payload.title = String(cat.title || 'Compañero Personal').slice(0, 100);
      payload.bio = String(cat.bio || '').slice(0, 400);
      payload.rarity = cat.rarity || 'Legendario';
      if (compressed && compressed.length <= 350000) {
        payload.imageSrc = compressed;
      }
      payload.favoriteSnack = String(cat.favoriteSnack || '').slice(0, 120);
      payload.personality = String(cat.personality || '').slice(0, 160);
      payload.pawPower = String(cat.pawPower || '').slice(0, 160);
      payload.primaryColor = String(cat.colorTheme?.primary || '#2563EB').slice(0, 20);
      payload.bgColor = String(cat.colorTheme?.bg || '#EFF6FF').slice(0, 20);
      payload.badgeColor = String(cat.colorTheme?.badge || '#BFDBFE').slice(0, 20);
    }
    batch.set(catRef, payload);
  }

  // Migrate daily history (last 60 days)
  const historyEntries = Object.values(localState.dailyHistory)
    .filter((d) => DATE_REGEX.test(d.date))
    .slice(-60);
  for (const stat of historyEntries) {
    const statRef = doc(db, 'users', user.uid, 'dailyStats', stat.date);
    batch.set(statRef, {
      ownerId: user.uid,
      date: stat.date,
      focusMinutes: clamp(Math.round(stat.focusMinutes || 0), 0, 1440),
      completedPomodoros: clamp(Math.round(stat.completedPomodoros || 0), 0, 200),
      completedTasks: clamp(Math.round(stat.completedTasks || 0), 0, 500),
      goalReached: Boolean(stat.goalReached || stat.completedPomodoros >= localState.dailyGoalPomodoros),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Migrate achievements with progress or unlock
  for (const ach of localState.achievements) {
    if (!ach.unlocked && ach.progress <= 0) continue;
    const achId = sanitizeId(ach.id, 'ach');
    const achRef = doc(db, 'users', user.uid, 'achievements', achId);
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      achievementId: achId,
      progress: clamp(Math.round(ach.progress || 0), 0, 100000),
      unlocked: Boolean(ach.unlocked),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (ach.unlockedAt && ach.unlockedAt > 0) {
      payload.unlockedAtMs = Math.round(ach.unlockedAt);
    }
    batch.set(achRef, payload);
  }

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

/**
 * Attaches real-time onSnapshot listeners for the authenticated user.
 */
export function subscribeToUserData(
  userId: string,
  callbacks: FirestoreSyncCallbacks
): () => void {
  const unsubs: Unsubscribe[] = [];

  // 1. User profile
  const profilePath = `users/${userId}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', userId),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as RemoteUserProfile;
        callbacks.onProfile(data);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, profilePath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped as Error);
        }
      }
    )
  );

  // 2. Tasks
  const tasksPath = `users/${userId}/tasks`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'tasks'), where('ownerId', '==', userId)),
      (snap) => {
        const list: Task[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              estimatedFish: Number(data.estimatedFish || 1),
              completedFish: Number(data.completedFish || 0),
              completed: Boolean(data.completed),
              category: (VALID_CATEGORIES.includes(data.category) ? data.category : 'Estudio') as TaskCategory,
              createdAt: Number(data.createdAtMs || Date.now()),
              ...(data.completedAtMs ? { completedAt: Number(data.completedAtMs) } : {}),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onTasks(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, tasksPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped as Error);
        }
      }
    )
  );

  // 3. Cats
  const catsPath = `users/${userId}/cats`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'cats'), where('ownerId', '==', userId)),
      (snap) => {
        const remoteMap = new Map<string, Record<string, unknown>>();
        snap.docs.forEach((d) => remoteMap.set(d.id, d.data()));

        const mergedBuiltIns: CatAvatar[] = INITIAL_CATS.map((cat) => {
          const remote = remoteMap.get(cat.id);
          return remote ? { ...cat, unlocked: Boolean(remote.unlocked) } : cat;
        });

        const customCats: CatAvatar[] = [];
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.isCustom && !INITIAL_CATS.some((c) => c.id === d.id)) {
            customCats.push({
              id: d.id,
              name: String(data.name || 'Mi Gatito'),
              title: String(data.title || 'Compañero Personal'),
              bio: String(data.bio || 'Tu propio gatito acompañándote en cada sesión.'),
              rarity: (data.rarity || 'Legendario') as CatAvatar['rarity'],
              unlocked: true,
              isCustom: true,
              unlockRequirement: {
                type: 'pomodoros',
                value: 0,
                description: 'Tu gato personal añadido desde una foto.',
              },
              imageSrc: data.imageSrc ? String(data.imageSrc) : undefined,
              colorTheme: {
                primary: String(data.primaryColor || '#2563EB'),
                bg: String(data.bgColor || '#EFF6FF'),
                badge: String(data.badgeColor || '#BFDBFE'),
              },
              favoriteSnack: String(data.favoriteSnack || 'Atún y premios'),
              personality: String(data.personality || 'Cariñoso y único'),
              pawPower: String(data.pawPower || 'Compañía incondicional'),
            });
          }
        });

        callbacks.onCats([...customCats, ...mergedBuiltIns]);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, catsPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped as Error);
        }
      }
    )
  );

  // 4. Daily Stats
  const statsPath = `users/${userId}/dailyStats`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'dailyStats'), where('ownerId', '==', userId)),
      (snap) => {
        const map: Record<string, DailyStat> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          map[d.id] = {
            date: String(data.date || d.id),
            focusMinutes: Number(data.focusMinutes || 0),
            completedPomodoros: Number(data.completedPomodoros || 0),
            completedTasks: Number(data.completedTasks || 0),
            goalReached: Boolean(data.goalReached),
          };
        });
        callbacks.onDailyStats(map);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, statsPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped as Error);
        }
      }
    )
  );

  // 5. Achievements
  const achPath = `users/${userId}/achievements`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', userId, 'achievements'), where('ownerId', '==', userId)),
      (snap) => {
        const remoteMap = new Map<string, Record<string, unknown>>();
        snap.docs.forEach((d) => remoteMap.set(d.id, d.data()));
        const merged: Achievement[] = INITIAL_ACHIEVEMENTS.map((ach) => {
          const remote = remoteMap.get(ach.id);
          if (!remote) return ach;
          return {
            ...ach,
            progress: Number(remote.progress ?? ach.progress),
            unlocked: Boolean(remote.unlocked),
            ...(remote.unlockedAtMs ? { unlockedAt: Number(remote.unlockedAtMs) } : {}),
          };
        });
        callbacks.onAchievements(merged);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, achPath);
        } catch (wrapped) {
          callbacks.onError?.(wrapped as Error);
        }
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function updateUserProfileFields(
  userId: string,
  fields: Partial<{
    themeProfile: ThemeProfile;
    darkMode: boolean;
    activeCatId: string;
    activeTaskId: string | null;
    completedPomodorosTotal: number;
    completedTasksTotal: number;
    currentStreakDays: number;
    bestStreakDays: number;
    lastActiveDate: string;
    streakFreezes: number;
    streakFrozenDates: string[];
    dailyGoalPomodoros: number;
    settings: TimerSettings;
    shortcuts: KeyboardShortcuts;
  }>
) {
  const path = `users/${userId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (fields.themeProfile !== undefined) clean.themeProfile = fields.themeProfile;
  if (fields.darkMode !== undefined) clean.darkMode = Boolean(fields.darkMode);
  if (fields.activeCatId !== undefined) clean.activeCatId = sanitizeId(fields.activeCatId, 'cat');
  if (fields.activeTaskId !== undefined) {
    clean.activeTaskId = fields.activeTaskId ? sanitizeId(fields.activeTaskId, 'task') : '';
  }
  if (fields.completedPomodorosTotal !== undefined) {
    clean.completedPomodorosTotal = clamp(Math.round(fields.completedPomodorosTotal), 0, 1000000);
  }
  if (fields.completedTasksTotal !== undefined) {
    clean.completedTasksTotal = clamp(Math.round(fields.completedTasksTotal), 0, 1000000);
  }
  if (fields.currentStreakDays !== undefined) {
    clean.currentStreakDays = clamp(Math.round(fields.currentStreakDays), 0, 100000);
  }
  if (fields.bestStreakDays !== undefined) {
    clean.bestStreakDays = clamp(Math.round(fields.bestStreakDays), 0, 100000);
  }
  if (fields.lastActiveDate !== undefined && DATE_REGEX.test(fields.lastActiveDate)) {
    clean.lastActiveDate = fields.lastActiveDate;
  }
  if (fields.streakFreezes !== undefined) {
    clean.streakFreezes = clamp(Math.round(fields.streakFreezes), 0, 5);
  }
  if (fields.streakFrozenDates !== undefined) {
    clean.streakFrozenDates = fields.streakFrozenDates.filter((d) => DATE_REGEX.test(d)).slice(0, 60);
  }
  if (fields.dailyGoalPomodoros !== undefined) {
    clean.dailyGoalPomodoros = clamp(Math.round(fields.dailyGoalPomodoros), 1, 24);
  }
  if (fields.settings !== undefined) clean.settings = sanitizeSettings(fields.settings);
  if (fields.shortcuts !== undefined) clean.shortcuts = sanitizeShortcuts(fields.shortcuts);

  try {
    await updateDoc(doc(db, 'users', userId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveTaskToCloud(userId: string, task: Task, isNew = false) {
  const taskId = sanitizeId(task.id, 'task');
  const path = `users/${userId}/tasks/${taskId}`;
  const ref = doc(db, 'users', userId, 'tasks', taskId);

  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        ownerId: userId,
        title: String(task.title).trim().slice(0, 200) || 'Tarea',
        estimatedFish: clamp(Math.round(task.estimatedFish || 1), 1, 50),
        completedFish: clamp(Math.round(task.completedFish || 0), 0, 500),
        completed: Boolean(task.completed),
        category: VALID_CATEGORIES.includes(task.category) ? task.category : 'Estudio',
        createdAtMs: Math.max(1, Math.round(task.createdAt || Date.now())),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (task.completedAt && task.completedAt > 0) {
        payload.completedAtMs = Math.round(task.completedAt);
      }
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        title: String(task.title).trim().slice(0, 200) || 'Tarea',
        estimatedFish: clamp(Math.round(task.estimatedFish || 1), 1, 50),
        completedFish: clamp(Math.round(task.completedFish || 0), 0, 500),
        completed: Boolean(task.completed),
        category: VALID_CATEGORIES.includes(task.category) ? task.category : 'Estudio',
        completedAtMs: task.completed && task.completedAt ? Math.round(task.completedAt) : deleteField(),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTaskFromCloud(userId: string, taskId: string) {
  const safeId = sanitizeId(taskId, 'task');
  const path = `users/${userId}/tasks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'tasks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCatToCloud(userId: string, cat: CatAvatar) {
  const catId = sanitizeId(cat.id, 'cat');
  const path = `users/${userId}/cats/${catId}`;
  const ref = doc(db, 'users', userId, 'cats', catId);
  const isCustom = Boolean(cat.isCustom || cat.id.startsWith('my_cat_') || cat.id.startsWith('cat_3d_'));

  try {
    const snap = await getDoc(ref);
    const compressed = isCustom && cat.imageSrc ? await compressCatImageForCloud(cat.imageSrc) : '';

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: userId,
        catId,
        unlocked: Boolean(cat.unlocked),
        isCustom,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (isCustom) {
        payload.name = String(cat.name || 'Mi Gatito').slice(0, 80);
        payload.title = String(cat.title || 'Compañero Personal').slice(0, 100);
        payload.bio = String(cat.bio || '').slice(0, 400);
        payload.rarity = cat.rarity || 'Legendario';
        if (compressed && compressed.length <= 350000) payload.imageSrc = compressed;
        payload.favoriteSnack = String(cat.favoriteSnack || '').slice(0, 120);
        payload.personality = String(cat.personality || '').slice(0, 160);
        payload.pawPower = String(cat.pawPower || '').slice(0, 160);
        payload.primaryColor = String(cat.colorTheme?.primary || '#2563EB').slice(0, 20);
        payload.bgColor = String(cat.colorTheme?.bg || '#EFF6FF').slice(0, 20);
        payload.badgeColor = String(cat.colorTheme?.badge || '#BFDBFE').slice(0, 20);
      }
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        unlocked: Boolean(cat.unlocked),
        updatedAt: serverTimestamp(),
      };
      if (isCustom) {
        updatePayload.name = String(cat.name || 'Mi Gatito').slice(0, 80);
        updatePayload.personality = String(cat.personality || '').slice(0, 160);
        updatePayload.favoriteSnack = String(cat.favoriteSnack || '').slice(0, 120);
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomCatFromCloud(userId: string, catId: string) {
  const safeId = sanitizeId(catId, 'cat');
  const path = `users/${userId}/cats/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'cats', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDailyStatToCloud(
  userId: string,
  stat: DailyStat,
  dailyGoalPomodoros: number
) {
  if (!DATE_REGEX.test(stat.date)) return;
  const path = `users/${userId}/dailyStats/${stat.date}`;
  const ref = doc(db, 'users', userId, 'dailyStats', stat.date);

  try {
    const snap = await getDoc(ref);
    const goalReached = stat.completedPomodoros >= Math.max(1, dailyGoalPomodoros);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: userId,
        date: stat.date,
        focusMinutes: clamp(Math.round(stat.focusMinutes || 0), 0, 1440),
        completedPomodoros: clamp(Math.round(stat.completedPomodoros || 0), 0, 200),
        completedTasks: clamp(Math.round(stat.completedTasks || 0), 0, 500),
        goalReached,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        focusMinutes: clamp(Math.round(stat.focusMinutes || 0), 0, 1440),
        completedPomodoros: clamp(Math.round(stat.completedPomodoros || 0), 0, 200),
        completedTasks: clamp(Math.round(stat.completedTasks || 0), 0, 500),
        goalReached,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAchievementToCloud(userId: string, ach: Achievement) {
  const achId = sanitizeId(ach.id, 'ach');
  const path = `users/${userId}/achievements/${achId}`;
  const ref = doc(db, 'users', userId, 'achievements', achId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: userId,
        achievementId: achId,
        progress: clamp(Math.round(ach.progress || 0), 0, 100000),
        unlocked: Boolean(ach.unlocked),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (ach.unlockedAt && ach.unlockedAt > 0) {
        payload.unlockedAtMs = Math.round(ach.unlockedAt);
      }
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        progress: clamp(Math.round(ach.progress || 0), 0, 100000),
        unlocked: Boolean(ach.unlocked),
        updatedAt: serverTimestamp(),
      };
      if (ach.unlockedAt && ach.unlockedAt > 0) {
        updatePayload.unlockedAtMs = Math.round(ach.unlockedAt);
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushFullSnapshotToCloud(userId: string, state: AppState) {
  await updateUserProfileFields(userId, {
    themeProfile: state.themeProfile,
    darkMode: state.darkMode,
    activeCatId: state.activeCatId,
    activeTaskId: state.activeTaskId,
    completedPomodorosTotal: state.completedPomodorosTotal,
    completedTasksTotal: state.completedTasksTotal,
    currentStreakDays: state.currentStreakDays,
    bestStreakDays: state.bestStreakDays,
    lastActiveDate: state.lastActiveDate,
    streakFreezes: state.streakFreezes,
    streakFrozenDates: state.streakFrozenDates,
    dailyGoalPomodoros: state.dailyGoalPomodoros,
    settings: state.settings,
    shortcuts: state.shortcuts,
  });

  for (const task of state.tasks.slice(0, 40)) {
    const snap = await getDoc(doc(db, 'users', userId, 'tasks', sanitizeId(task.id, 'task')));
    await saveTaskToCloud(userId, task, !snap.exists());
  }

  for (const stat of Object.values(state.dailyHistory).slice(-30)) {
    await saveDailyStatToCloud(userId, stat, state.dailyGoalPomodoros);
  }

  for (const cat of state.cats) {
    if (cat.unlocked || cat.isCustom || cat.id.startsWith('my_cat_')) {
      await saveCatToCloud(userId, cat);
    }
  }

  for (const ach of state.achievements) {
    if (ach.unlocked || ach.progress > 0) {
      await saveAchievementToCloud(userId, ach);
    }
  }
}
