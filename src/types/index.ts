export type SessionType = 'focus' | 'shortBreak' | 'longBreak';

export type ThemeProfile = 'mujer' | 'hombre';

export type CatRarity = 'Común' | 'Adorable' | 'Mágico' | 'Legendario';

export interface CatAvatar {
  id: string;
  name: string;
  title: string;
  bio: string;
  rarity: CatRarity;
  unlocked: boolean;
  isCustom?: boolean;
  unlockRequirement: {
    type: 'pomodoros' | 'streak' | 'night' | 'tasks';
    value: number;
    description: string;
  };
  imageSrc?: string;
  colorTheme: {
    primary: string;
    bg: string;
    badge: string;
  };
  favoriteSnack: string;
  personality: string;
  pawPower: string;
}

export type TaskCategory = 'Estudio' | 'Trabajo' | 'Lectura' | 'Creatividad' | 'Bienestar';

export interface Task {
  id: string;
  title: string;
  estimatedFish: number;
  completedFish: number;
  completed: boolean;
  category: TaskCategory;
  createdAt: number;
  completedAt?: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: number;
  progress: number;
  maxProgress: number;
  category: 'sesiones' | 'racha' | 'colección' | 'descanso';
}

export interface DailyStat {
  date: string; // YYYY-MM-DD (local calendar date)
  focusMinutes: number;
  completedPomodoros: number;
  completedTasks: number;
  goalReached?: boolean;
}

export interface KeyboardShortcuts {
  toggleTimer: string; // e.g. 'Space'
  skipSession: string; // e.g. 's'
  resetTimer: string; // e.g. 'r'
  toggleMute: string; // e.g. 'm'
  quickTask: string; // e.g. 't'
  toggleTheme: string; // e.g. 'd'
}

export interface TimerSettings {
  focusDuration: number; // in minutes
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number; // sessions before long break
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundVolume: number; // 0 to 1
  ambientVolume: number; // 0 to 1
  meowSoundType: 'soft' | 'chirp' | 'purr' | 'bell';
  pushNotificationsEnabled: boolean;
}

export interface AppState {
  roomCode: string;
  activeCatId: string;
  completedPomodorosTotal: number;
  completedTasksTotal: number;
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  streakFreezes: number; // 0..3 available shields
  streakFrozenDates: string[]; // YYYY-MM-DD protected dates
  dailyGoalPomodoros: number; // daily target sessions
  dailyHistory: Record<string, DailyStat>;
  tasks: Task[];
  activeTaskId: string | null;
  cats: CatAvatar[];
  achievements: Achievement[];
  settings: TimerSettings;
  shortcuts: KeyboardShortcuts;
  darkMode: boolean;
  themeProfile: ThemeProfile;
}
