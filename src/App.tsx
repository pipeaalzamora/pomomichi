import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  AppState,
  SessionType,
  CatAvatar,
  Task,
  TimerSettings,
  KeyboardShortcuts,
} from './types';
import {
  StorageService,
  getTodayDateString,
} from './services/storageService';
import { audioService } from './services/audioSynthesizer';
import { TimerDisplay } from './components/TimerDisplay';
import { CatSanctuary } from './components/CatSanctuary';
import { TaskManager } from './components/TaskManager';
import { ProductivityStats } from './components/ProductivityStats';
import { AmbientSoundPanel } from './components/AmbientSoundPanel';
import { CloudSyncModal } from './components/CloudSyncModal';
import { AchievementsModal } from './components/AchievementsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SettingsModal } from './components/SettingsModal';
import { UploadCatPhotoModal } from './components/UploadCatPhotoModal';
import {
  Clock,
  Heart,
  ListTodo,
  BarChart3,
  Volume2,
  Cloud,
  Trophy,
  Keyboard,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Sparkles,
  Wifi,
} from 'lucide-react';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => StorageService.loadState());
  const [activeTab, setActiveTab] = useState<'timer' | 'sanctuary' | 'tasks' | 'stats'>('timer');

  // Modals state
  const [showAmbientPanel, setShowAmbientPanel] = useState(false);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showUpload3DModal, setShowUpload3DModal] = useState(false);
  const [unlockedCatBanner, setUnlockedCatBanner] = useState<CatAvatar | null>(null);

  // Timer engine state
  const [sessionType, setSessionType] = useState<SessionType>('focus');
  const [timeLeft, setTimeLeft] = useState<number>(() => appState.settings.focusDuration * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [peerCount, setPeerCount] = useState<number>(1);

  const timerRef = useRef<number | null>(null);
  const stateRef = useRef(appState);
  stateRef.current = appState;

  // Sync Dark Mode class to <html>
  useEffect(() => {
    if (appState.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [appState.darkMode]);

  // Persist local state whenever it changes
  useEffect(() => {
    StorageService.saveStateLocally(appState);
  }, [appState]);

  // SSE Real-time room streaming
  useEffect(() => {
    const unsubscribe = StorageService.connectRoomStream(
      appState.roomCode,
      (remoteUpdate) => {
        setAppState((prev) => ({
          ...prev,
          ...remoteUpdate,
          settings: { ...prev.settings, ...(remoteUpdate.settings || {}) },
          shortcuts: { ...prev.shortcuts, ...(remoteUpdate.shortcuts || {}) },
        }));
      },
      (count) => {
        setPeerCount(count);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [appState.roomCode]);

  // Periodic automatic backup every 5 minutes
  useEffect(() => {
    const backupInterval = setInterval(() => {
      StorageService.saveAutoBackup(stateRef.current, 'Copia de seguridad periódica');
    }, 5 * 60 * 1000);

    return () => clearInterval(backupInterval);
  }, []);

  // Check and unlock new cats & achievements
  const checkUnlockables = useCallback(
    (totalPoms: number, totalTasks: number, streak: number) => {
      setAppState((prev) => {
        let catUnlockedThisTime: CatAvatar | null = null;

        const updatedCats = prev.cats.map((cat) => {
          if (cat.unlocked) return cat;

          let shouldUnlock = false;
          const req = cat.unlockRequirement;

          if (req.type === 'pomodoros' && totalPoms >= req.value) {
            shouldUnlock = true;
          } else if (req.type === 'tasks' && totalTasks >= req.value) {
            shouldUnlock = true;
          } else if (req.type === 'streak' && streak >= req.value) {
            shouldUnlock = true;
          }

          if (shouldUnlock) {
            catUnlockedThisTime = cat;
            return { ...cat, unlocked: true };
          }
          return cat;
        });

        // Achievements update
        const updatedAchievements = prev.achievements.map((ach) => {
          let progress = ach.progress;
          let unlocked = ach.unlocked;

          if (ach.id === 'first_purr') {
            progress = Math.min(1, totalPoms);
          } else if (ach.id === 'session_champion') {
            const today = getTodayDateString();
            const todayCount = prev.dailyHistory[today]?.completedPomodoros || 0;
            progress = Math.min(4, todayCount);
          } else if (ach.id === 'streak_3') {
            progress = Math.min(3, streak);
          } else if (ach.id === 'streak_7') {
            progress = Math.min(7, streak);
          } else if (ach.id === 'task_master_5') {
            progress = Math.min(5, totalTasks);
          } else if (ach.id === 'cat_collector_4') {
            const totalUnlocked = updatedCats.filter((c) => c.unlocked).length;
            progress = Math.min(4, totalUnlocked);
          } else if (ach.id === 'century_focus') {
            const totalMinutes = Object.values(prev.dailyHistory).reduce(
              (acc, cur) => acc + (cur.focusMinutes || 0),
              0
            );
            progress = Math.min(250, totalMinutes);
          }

          if (!unlocked && progress >= ach.maxProgress) {
            unlocked = true;
          }

          return { ...ach, progress, unlocked, unlockedAt: unlocked ? Date.now() : ach.unlockedAt };
        });

        if (catUnlockedThisTime) {
          setUnlockedCatBanner(catUnlockedThisTime);
          audioService.playSoftMeow('happy');
          try {
            confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#F472B6', '#FBBF24', '#60A5FA', '#34D399'],
            });
          } catch {
            // ignore
          }
        }

        return {
          ...prev,
          cats: updatedCats,
          achievements: updatedAchievements,
        };
      });
    },
    []
  );

  // Handle Session Completion
  const handleSessionComplete = useCallback(() => {
    setIsRunning(false);

    if (sessionType === 'focus') {
      audioService.playSoftMeow('happy');
      audioService.playChime(true);

      // Trigger celebration confetti
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#F472B6', '#FBBF24', '#A78BFA', '#34D399'],
        });
      } catch {
        // ignore
      }

      const today = getTodayDateString();
      const current = stateRef.current;
      const newPomodorosTotal = current.completedPomodorosTotal + 1;
      const sessionMins = current.settings.focusDuration;

      // Update daily stats & streak
      const prevTodayStat = current.dailyHistory[today] || {
        date: today,
        focusMinutes: 0,
        completedPomodoros: 0,
        completedTasks: 0,
      };

      const updatedHistory = {
        ...current.dailyHistory,
        [today]: {
          ...prevTodayStat,
          focusMinutes: prevTodayStat.focusMinutes + sessionMins,
          completedPomodoros: prevTodayStat.completedPomodoros + 1,
        },
      };

      // Streak logic
      let newStreak = current.currentStreakDays;
      if (current.lastActiveDate !== today) {
        // If yesterday was last active date, increment streak, otherwise reset to 1
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yestStr = yesterday.toISOString().split('T')[0];
        if (current.lastActiveDate === yestStr) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      }
      const newBestStreak = Math.max(current.bestStreakDays, newStreak);

      // Task pomodoro counter increment if active task exists
      const updatedTasks = current.tasks.map((t) => {
        if (t.id === current.activeTaskId) {
          return { ...t, completedFish: t.completedFish + 1 };
        }
        return t;
      });

      const nextCycle = cycleCount + 1;
      setCycleCount(nextCycle);

      // Update app state
      const nextState: AppState = {
        ...current,
        completedPomodorosTotal: newPomodorosTotal,
        currentStreakDays: newStreak,
        bestStreakDays: newBestStreak,
        lastActiveDate: today,
        dailyHistory: updatedHistory,
        tasks: updatedTasks,
      };

      setAppState(nextState);
      StorageService.broadcastUpdate(nextState);
      StorageService.saveAutoBackup(nextState, `Sesión ${newPomodorosTotal} completada`);

      // Check unlockable cats & achievements
      checkUnlockables(newPomodorosTotal, nextState.completedTasksTotal, newStreak);

      // Push notification
      if (current.settings.pushNotificationsEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('🐾 ¡Pomodoro Felino Completado!', {
            body: '¡Excelente trabajo! Has completado 25m de concentración. Tu michi está muy orgulloso.',
            icon: '/favicon.ico',
          });
        }
      }

      // Next session choice: Long break every 4 sessions, otherwise Short break
      const isLongBreak = nextCycle % current.settings.longBreakInterval === 0;
      const nextType: SessionType = isLongBreak ? 'longBreak' : 'shortBreak';
      setSessionType(nextType);
      const nextDuration = isLongBreak
        ? current.settings.longBreakDuration * 60
        : current.settings.shortBreakDuration * 60;
      setTimeLeft(nextDuration);

      if (current.settings.autoStartBreaks) {
        setIsRunning(true);
      }
    } else {
      // Break session completed
      audioService.playSoftMeow('chirp');
      audioService.playChime(true);

      if (stateRef.current.settings.pushNotificationsEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('🍵 ¡Descanso terminado!', {
            body: '¡Tu michi se ha estirado y está listo para otra sesión de enfoque!',
            icon: '/favicon.ico',
          });
        }
      }

      setSessionType('focus');
      const focusSecs = stateRef.current.settings.focusDuration * 60;
      setTimeLeft(focusSecs);

      if (stateRef.current.settings.autoStartFocus) {
        setIsRunning(true);
      }
    }
  }, [sessionType, cycleCount, checkUnlockables]);

  // Main Timer Tick Engine
  useEffect(() => {
    if (isRunning) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, handleSessionComplete]);

  // Keyboard Shortcuts Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const { shortcuts } = stateRef.current;
      const key = e.key === ' ' || e.code === 'Space' ? 'Space' : e.key.toLowerCase();

      if (key === shortcuts.toggleTimer || (shortcuts.toggleTimer === 'Space' && (e.key === ' ' || e.code === 'Space'))) {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      } else if (key === shortcuts.skipSession) {
        e.preventDefault();
        handleSkipSession();
      } else if (key === shortcuts.resetTimer) {
        e.preventDefault();
        handleResetTimer();
      } else if (key === shortcuts.toggleMute) {
        e.preventDefault();
        audioService.setMuted(!audioService.getMuted());
      } else if (key === shortcuts.quickTask) {
        e.preventDefault();
        setActiveTab('tasks');
      } else if (key === shortcuts.toggleTheme) {
        e.preventDefault();
        handleToggleDarkMode();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleTimer = () => {
    setIsRunning((prev) => !prev);
  };

  const handleSkipSession = () => {
    setIsRunning(false);
    if (sessionType === 'focus') {
      setSessionType('shortBreak');
      setTimeLeft(appState.settings.shortBreakDuration * 60);
    } else {
      setSessionType('focus');
      setTimeLeft(appState.settings.focusDuration * 60);
    }
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    const duration = {
      focus: appState.settings.focusDuration * 60,
      shortBreak: appState.settings.shortBreakDuration * 60,
      longBreak: appState.settings.longBreakDuration * 60,
    }[sessionType];
    setTimeLeft(duration);
  };

  const handleAdjustTime = (deltaSeconds: number) => {
    setTimeLeft((prev) => Math.max(60, prev + deltaSeconds));
  };

  const handleSelectSessionType = (type: SessionType) => {
    setIsRunning(false);
    setSessionType(type);
    const duration = {
      focus: appState.settings.focusDuration * 60,
      shortBreak: appState.settings.shortBreakDuration * 60,
      longBreak: appState.settings.longBreakDuration * 60,
    }[type];
    setTimeLeft(duration);
  };

  const handleToggleDarkMode = () => {
    setAppState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const handleSelectCompanion = (catId: string) => {
    setAppState((prev) => {
      const next = { ...prev, activeCatId: catId };
      StorageService.broadcastUpdate(next);
      return next;
    });
    audioService.playSoftMeow('chirp');
  };

  const handleCatCreated = (newCat: CatAvatar) => {
    setAppState((prev) => {
      const next = {
        ...prev,
        cats: [newCat, ...prev.cats],
        activeCatId: newCat.id,
      };
      StorageService.broadcastUpdate(next);
      return next;
    });
  };

  // Task actions
  const handleAddTask = (taskData: Omit<Task, 'id' | 'createdAt' | 'completedFish' | 'completed'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
      completedFish: 0,
      completed: false,
      createdAt: Date.now(),
    };
    setAppState((prev) => {
      const next = {
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activeTaskId: prev.activeTaskId ? prev.activeTaskId : newTask.id,
      };
      StorageService.broadcastUpdate(next);
      return next;
    });
  };

  const handleToggleCompleteTask = (taskId: string) => {
    setAppState((prev) => {
      let newlyCompleted = false;
      const updatedTasks = prev.tasks.map((t) => {
        if (t.id === taskId) {
          const status = !t.completed;
          if (status) newlyCompleted = true;
          return { ...t, completed: status, completedAt: status ? Date.now() : undefined };
        }
        return t;
      });

      const newTotalTasks = newlyCompleted
        ? prev.completedTasksTotal + 1
        : Math.max(0, prev.completedTasksTotal - 1);

      const next = {
        ...prev,
        tasks: updatedTasks,
        completedTasksTotal: newTotalTasks,
      };
      StorageService.broadcastUpdate(next);
      checkUnlockables(next.completedPomodorosTotal, newTotalTasks, next.currentStreakDays);
      return next;
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setAppState((prev) => {
      const next = {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        activeTaskId: prev.activeTaskId === taskId ? null : prev.activeTaskId,
      };
      StorageService.broadcastUpdate(next);
      return next;
    });
  };

  const handleSelectActiveTask = (taskId: string) => {
    setAppState((prev) => ({ ...prev, activeTaskId: taskId }));
    setActiveTab('timer');
    audioService.playSoftMeow('chirp');
  };

  const handleCompleteActiveTask = () => {
    if (appState.activeTaskId) {
      handleToggleCompleteTask(appState.activeTaskId);
      audioService.playChime(true);
    }
  };

  const activeCat = appState.cats.find((c) => c.id === appState.activeCatId) || appState.cats[0];
  const activeTask = appState.tasks.find((t) => t.id === appState.activeTaskId) || null;
  const currentTotalDuration = {
    focus: appState.settings.focusDuration * 60,
    shortBreak: appState.settings.shortBreakDuration * 60,
    longBreak: appState.settings.longBreakDuration * 60,
  }[sessionType];

  return (
    <div className="min-h-screen bg-[#FFF9F5] dark:bg-[#12151F] text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300 pb-20 md:pb-8">
      {/* ============================================================== */}
      {/* TOP BAR CONTRACT: Zone 1 (Wordmark) - Zone 2 (Nav Links) - Zone 3 (Action) */}
      {/* ============================================================== */}
      <header className="sticky top-0 z-30 bg-[#FFF9F5]/90 dark:bg-[#12151F]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (Single text element) */}
        <div className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-pink-600 dark:text-pink-400 whitespace-nowrap shrink-0 cursor-pointer" onClick={() => setActiveTab('timer')}>
          <span>🐾</span>
          <span className="font-outfit tracking-tight text-slate-900 dark:text-white">MichiFocus</span>
        </div>

        {/* Zone 2: 4 Single-line Nav Links with subtle active states */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
          <button
            onClick={() => setActiveTab('timer')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'timer'
                ? 'text-pink-600 dark:text-pink-400 font-bold border-b-2 border-pink-500 pb-0.5'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Temporizador
          </button>
          <button
            onClick={() => setActiveTab('sanctuary')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'sanctuary'
                ? 'text-pink-600 dark:text-pink-400 font-bold border-b-2 border-pink-500 pb-0.5'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Santuario Michi ({appState.cats.filter((c) => c.unlocked).length})
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'tasks'
                ? 'text-pink-600 dark:text-pink-400 font-bold border-b-2 border-pink-500 pb-0.5'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tareas ({appState.completedTasksTotal} hechas)
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'stats'
                ? 'text-pink-600 dark:text-pink-400 font-bold border-b-2 border-pink-500 pb-0.5'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Estadísticas
          </button>
        </nav>

        {/* Zone 3: Quick Action Affordances */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Ambient Sound Trigger */}
          <button
            onClick={() => setShowAmbientPanel(true)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-pink-600 dark:hover:text-pink-400 shadow-xs transition-colors"
            title="Sonidos ambientales relajantes y maullidos"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {/* Cloud Sync Status Button */}
          <button
            onClick={() => setShowCloudModal(true)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
            title="Sincronización en la nube y copias de seguridad"
          >
            <Cloud className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Nube</span>
            {peerCount > 1 && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Múltiples dispositivos conectados" />
            )}
          </button>

          {/* Trophies Button */}
          <button
            onClick={() => setShowAchievementsModal(true)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-amber-500 shadow-xs transition-colors"
            title="Logros desbloqueables"
          >
            <Trophy className="w-4 h-4" />
          </button>

          {/* Shortcuts Button */}
          <button
            onClick={() => setShowShortcutsModal(true)}
            className="hidden sm:flex p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-purple-500 shadow-xs transition-colors"
            title="Atajos de teclado"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white shadow-xs transition-colors"
            title="Ajustes de tiempo y notificaciones"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          {/* Dark Mode Fast Toggle */}
          <button
            onClick={handleToggleDarkMode}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:text-amber-500 shadow-xs transition-colors"
            title="Alternar Modo Noche Michi"
          >
            {appState.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ============================================================== */}
      {/* UNLOCKED CAT CELEBRATION BANNER */}
      {/* ============================================================== */}
      {unlockedCatBanner && (
        <div className="bg-gradient-to-r from-pink-500 via-rose-400 to-amber-400 text-white px-4 py-3 shadow-md animate-in slide-in-from-top duration-300">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl animate-bounce">🎉</span>
              <div>
                <p className="text-sm font-black flex items-center gap-1.5">
                  <span>¡Has desbloqueado un nuevo gatito!</span>
                  <span className="underline">{unlockedCatBanner.name} ({unlockedCatBanner.title})</span>
                </p>
                <p className="text-xs opacity-90">
                  {unlockedCatBanner.bio}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  handleSelectCompanion(unlockedCatBanner.id);
                  setUnlockedCatBanner(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-white text-pink-600 font-bold text-xs shadow-xs hover:bg-pink-50 transition-colors whitespace-nowrap"
              >
                Usar como compañero
              </button>
              <button
                onClick={() => setUnlockedCatBanner(null)}
                className="p-1 hover:opacity-75 text-white"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MAIN VIEWPORT CONTENT CONTAINER */}
      {/* ============================================================== */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'timer' && (
          <div className="flex flex-col items-center animate-in fade-in duration-200">
            <TimerDisplay
              sessionType={sessionType}
              timeLeft={timeLeft}
              totalDuration={currentTotalDuration}
              isRunning={isRunning}
              activeCat={activeCat}
              activeTask={activeTask}
              cycleCount={cycleCount}
              onToggleTimer={handleToggleTimer}
              onSkipSession={handleSkipSession}
              onResetTimer={handleResetTimer}
              onAdjustTime={handleAdjustTime}
              onSelectSessionType={handleSelectSessionType}
              onCompleteActiveTask={handleCompleteActiveTask}
              onOpenTasksModal={() => setActiveTab('tasks')}
            />

            {/* Quick Companion Switcher bar */}
            <div className="w-full max-w-xl mt-8 pt-6 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="font-semibold flex items-center gap-1.5">
                <span>Compañero activo:</span>
                <span className="text-pink-600 dark:text-pink-400 font-bold">{activeCat.name}</span>
              </span>
              <button
                onClick={() => setActiveTab('sanctuary')}
                className="text-pink-600 dark:text-pink-400 hover:underline font-bold"
              >
                Ver Santuario ({appState.cats.filter((c) => c.unlocked).length} disponibles) →
              </button>
            </div>
          </div>
        )}

        {activeTab === 'sanctuary' && (
          <div className="animate-in fade-in duration-200">
            <CatSanctuary
              cats={appState.cats}
              activeCatId={appState.activeCatId}
              totalPomodoros={appState.completedPomodorosTotal}
              onSelectCompanion={handleSelectCompanion}
              onOpenUpload3DModal={() => setShowUpload3DModal(true)}
            />
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="animate-in fade-in duration-200 max-w-3xl mx-auto">
            <TaskManager
              tasks={appState.tasks}
              activeTaskId={appState.activeTaskId}
              completedTasksTotal={appState.completedTasksTotal}
              onAddTask={handleAddTask}
              onToggleCompleteTask={handleToggleCompleteTask}
              onDeleteTask={handleDeleteTask}
              onSelectActiveTask={handleSelectActiveTask}
            />
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="animate-in fade-in duration-200">
            <ProductivityStats
              dailyHistory={appState.dailyHistory}
              completedPomodorosTotal={appState.completedPomodorosTotal}
              completedTasksTotal={appState.completedTasksTotal}
              currentStreakDays={appState.currentStreakDays}
              bestStreakDays={appState.bestStreakDays}
              tasks={appState.tasks}
            />
          </div>
        )}
      </main>

      {/* ============================================================== */}
      {/* MOBILE FIXED BOTTOM TAB BAR (Thumb Zone Navigation) */}
      {/* ============================================================== */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center h-16 px-2">
        <button
          onClick={() => setActiveTab('timer')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'timer'
              ? 'text-pink-600 dark:text-pink-400 font-bold'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-1">Pomodoro</span>
        </button>

        <button
          onClick={() => setActiveTab('sanctuary')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'sanctuary'
              ? 'text-pink-600 dark:text-pink-400 font-bold'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-1">Santuario</span>
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'tasks'
              ? 'text-pink-600 dark:text-pink-400 font-bold'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <ListTodo className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-1">Tareas</span>
        </button>

        <button
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'stats'
              ? 'text-pink-600 dark:text-pink-400 font-bold'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-1">Stats</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* MODALS */}
      {/* ============================================================== */}
      {showAmbientPanel && (
        <AmbientSoundPanel onClose={() => setShowAmbientPanel(false)} />
      )}

      {showCloudModal && (
        <CloudSyncModal
          appState={appState}
          peerCount={peerCount}
          onUpdateRoomCode={(newCode) => {
            setAppState((prev) => ({ ...prev, roomCode: newCode }));
          }}
          onRestoreState={(restored) => {
            setAppState(restored);
            StorageService.saveStateLocally(restored);
          }}
          onClose={() => setShowCloudModal(false)}
        />
      )}

      {showAchievementsModal && (
        <AchievementsModal
          achievements={appState.achievements}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}

      {showShortcutsModal && (
        <ShortcutsModal
          shortcuts={appState.shortcuts}
          onUpdateShortcuts={(shortcuts) => setAppState((prev) => ({ ...prev, shortcuts }))}
          onClose={() => setShowShortcutsModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={appState.settings}
          darkMode={appState.darkMode}
          onUpdateSettings={(settings) => setAppState((prev) => ({ ...prev, settings }))}
          onToggleDarkMode={handleToggleDarkMode}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showUpload3DModal && (
        <UploadCatPhotoModal
          onCatCreated={handleCatCreated}
          onClose={() => setShowUpload3DModal(false)}
        />
      )}
    </div>
  );
}
