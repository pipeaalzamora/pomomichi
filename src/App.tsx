import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  AppState,
  SessionType,
  CatAvatar,
  Task,
  TimerSettings,
  KeyboardShortcuts,
  ThemeProfile,
  DailyStat,
} from './types';
import { StorageService } from './services/storageService';
import { audioService } from './services/audioSynthesizer';
import { useAuth } from './contexts/AuthContext';
import {
  ensureUserInitialized,
  subscribeToUserData,
  updateUserProfileFields,
  saveTaskToCloud,
  deleteTaskFromCloud,
  saveCatToCloud,
  deleteCustomCatFromCloud,
  saveDailyStatToCloud,
  saveAchievementToCloud,
  pushFullSnapshotToCloud,
} from './services/firestoreService';
import {
  evaluateStreakStatus,
  advanceStreakOnCompletion,
  getTodayLocal,
} from './services/streakService';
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
import { StreakWidget } from './components/StreakWidget';
import { AccountMenu } from './components/AccountMenu';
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
  Compass,
  Shield,
  AlertCircle,
  X,
} from 'lucide-react';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

function computeUnlockables(
  state: AppState,
  totalPoms: number,
  totalTasks: number,
  streak: number,
  dailyHistory: Record<string, DailyStat>
) {
  let newlyUnlockedCat: CatAvatar | null = null;
  const changedCats: CatAvatar[] = [];

  const updatedCats = state.cats.map((cat) => {
    if (cat.unlocked) return cat;
    const req = cat.unlockRequirement;
    let shouldUnlock = false;
    if (req.type === 'pomodoros' && totalPoms >= req.value) shouldUnlock = true;
    else if (req.type === 'tasks' && totalTasks >= req.value) shouldUnlock = true;
    else if (req.type === 'streak' && streak >= req.value) shouldUnlock = true;

    if (shouldUnlock) {
      const unlockedCat = { ...cat, unlocked: true };
      newlyUnlockedCat = unlockedCat;
      changedCats.push(unlockedCat);
      return unlockedCat;
    }
    return cat;
  });

  const today = getTodayLocal();
  const todayCount = dailyHistory[today]?.completedPomodoros || 0;
  const totalUnlockedCats = updatedCats.filter((c) => c.unlocked).length;
  const totalMinutes = Object.values(dailyHistory).reduce(
    (acc, cur) => acc + (cur.focusMinutes || 0),
    0
  );

  const changedAchievements: AppState['achievements'] = [];
  const updatedAchievements = state.achievements.map((ach) => {
    let progress = ach.progress;
    let unlocked = ach.unlocked;

    if (ach.id === 'first_purr') progress = Math.min(1, totalPoms);
    else if (ach.id === 'session_champion') progress = Math.min(4, todayCount);
    else if (ach.id === 'streak_3') progress = Math.min(3, streak);
    else if (ach.id === 'streak_7') progress = Math.min(7, streak);
    else if (ach.id === 'task_master_5') progress = Math.min(5, totalTasks);
    else if (ach.id === 'cat_collector_4') progress = Math.min(4, totalUnlockedCats);
    else if (ach.id === 'century_focus') progress = Math.min(250, totalMinutes);

    if (!unlocked && progress >= ach.maxProgress) {
      unlocked = true;
    }

    const changed = progress !== ach.progress || unlocked !== ach.unlocked;
    const nextAch = {
      ...ach,
      progress,
      unlocked,
      unlockedAt: unlocked && !ach.unlockedAt ? Date.now() : ach.unlockedAt,
    };
    if (changed) changedAchievements.push(nextAch);
    return nextAch;
  });

  return { updatedCats, updatedAchievements, newlyUnlockedCat, changedCats, changedAchievements };
}

export default function App() {
  const { user, authReady, authError, clearAuthError } = useAuth();
  const [appState, setAppState] = useState<AppState>(() => StorageService.loadState());
  const [activeTab, setActiveTab] = useState<'timer' | 'sanctuary' | 'tasks' | 'stats'>('timer');
  const [cloudSynced, setCloudSynced] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Modals
  const [showAmbientPanel, setShowAmbientPanel] = useState(false);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showUploadPhotoModal, setShowUploadPhotoModal] = useState(false);
  const [unlockedCatBanner, setUnlockedCatBanner] = useState<CatAvatar | null>(null);

  // Timer engine
  const [sessionType, setSessionType] = useState<SessionType>('focus');
  const [timeLeft, setTimeLeft] = useState<number>(() => appState.settings.focusDuration * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [peerCount, setPeerCount] = useState<number>(1);

  const timerRef = useRef<number | null>(null);
  const stateRef = useRef(appState);
  stateRef.current = appState;
  const userRef = useRef(user);
  userRef.current = user;
  const initializedUidRef = useRef<string | null>(null);
  const streakEvaluatedRef = useRef(false);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}`;
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5000);
  }, []);

  const reportCloudError = useCallback(
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('resource-exhausted')) {
        showToast('Cuota diaria de Firestore alcanzada. Tus cambios siguen guardados localmente.', 'warning');
      } else {
        console.error('Firestore sync error:', err);
      }
    },
    [showToast]
  );

  // Apply Dual Theme (Mujer / Hombre) + Dark Mode on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appState.themeProfile || 'mujer');
    if (appState.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [appState.darkMode, appState.themeProfile]);

  // Persist locally as offline cache
  useEffect(() => {
    StorageService.saveStateLocally(appState);
  }, [appState]);

  // Evaluate streak status on initial local mount (auto-consumes freeze shield if missed 1 day)
  useEffect(() => {
    if (streakEvaluatedRef.current) return;
    streakEvaluatedRef.current = true;
    const current = stateRef.current;
    const evalResult = evaluateStreakStatus({
      currentStreakDays: current.currentStreakDays,
      bestStreakDays: current.bestStreakDays,
      lastActiveDate: current.lastActiveDate,
      streakFreezes: current.streakFreezes,
      streakFrozenDates: current.streakFrozenDates,
      dailyHistory: current.dailyHistory,
    });
    if (
      evalResult.currentStreakDays !== current.currentStreakDays ||
      evalResult.streakFreezes !== current.streakFreezes ||
      evalResult.streakFrozenDates.length !== current.streakFrozenDates.length
    ) {
      setAppState((prev) => ({
        ...prev,
        currentStreakDays: evalResult.currentStreakDays,
        bestStreakDays: evalResult.bestStreakDays,
        streakFreezes: evalResult.streakFreezes,
        streakFrozenDates: evalResult.streakFrozenDates,
      }));
      if (evalResult.usedFreezeToday) {
        showToast('Un escudo protector salvó tu racha de ayer.', 'info');
      }
    }
  }, [showToast]);

  // Firebase Auth + Real-Time Firestore Subscription
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      initializedUidRef.current = null;
      setCloudSynced(false);
      return;
    }

    let unsubscribe: (() => void) | null = null;
    let cancelled = false;

    const connectCloud = async () => {
      try {
        if (initializedUidRef.current !== user.uid) {
          const migrated = await ensureUserInitialized(user, stateRef.current);
          initializedUidRef.current = user.uid;
          if (migrated && !cancelled) {
            showToast('Tus datos locales se guardaron en tu cuenta de Firestore.', 'success');
          }
        }
        if (cancelled) return;

        unsubscribe = subscribeToUserData(user.uid, {
          onProfile: (profile) => {
            setCloudSynced(true);
            setAppState((prev) => {
              const nextHistory = prev.dailyHistory;
              const evalResult = evaluateStreakStatus({
                currentStreakDays: profile.currentStreakDays ?? prev.currentStreakDays,
                bestStreakDays: profile.bestStreakDays ?? prev.bestStreakDays,
                lastActiveDate: profile.lastActiveDate ?? prev.lastActiveDate,
                streakFreezes: profile.streakFreezes ?? prev.streakFreezes,
                streakFrozenDates: profile.streakFrozenDates ?? prev.streakFrozenDates,
                dailyHistory: nextHistory,
              });

              if (evalResult.usedFreezeToday) {
                showToast('Un escudo protector mantuvo viva tu racha.', 'info');
                updateUserProfileFields(user.uid, {
                  streakFreezes: evalResult.streakFreezes,
                  streakFrozenDates: evalResult.streakFrozenDates,
                }).catch(reportCloudError);
              }

              return {
                ...prev,
                themeProfile: profile.themeProfile === 'hombre' ? 'hombre' : 'mujer',
                darkMode: Boolean(profile.darkMode),
                activeCatId: profile.activeCatId || prev.activeCatId,
                activeTaskId: profile.activeTaskId || null,
                completedPomodorosTotal: profile.completedPomodorosTotal ?? prev.completedPomodorosTotal,
                completedTasksTotal: profile.completedTasksTotal ?? prev.completedTasksTotal,
                currentStreakDays: evalResult.currentStreakDays,
                bestStreakDays: evalResult.bestStreakDays,
                lastActiveDate: profile.lastActiveDate || prev.lastActiveDate,
                streakFreezes: evalResult.streakFreezes,
                streakFrozenDates: evalResult.streakFrozenDates,
                dailyGoalPomodoros: profile.dailyGoalPomodoros || prev.dailyGoalPomodoros || 3,
                settings: { ...prev.settings, ...(profile.settings || {}) },
                shortcuts: { ...prev.shortcuts, ...(profile.shortcuts || {}) },
              };
            });
          },
          onTasks: (tasks) => {
            setAppState((prev) => ({ ...prev, tasks }));
          },
          onCats: (cats) => {
            setAppState((prev) => ({ ...prev, cats }));
          },
          onDailyStats: (dailyHistory) => {
            setAppState((prev) => ({ ...prev, dailyHistory }));
          },
          onAchievements: (achievements) => {
            setAppState((prev) => ({ ...prev, achievements }));
          },
          onError: reportCloudError,
        });
      } catch (err) {
        reportCloudError(err);
      }
    };

    connectCloud();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [user, authReady, showToast, reportCloudError]);

  // Guest SSE Multi-device Room Stream (disabled when authenticated to Firestore)
  useEffect(() => {
    if (user) return;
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
      (count) => setPeerCount(count)
    );
    return () => unsubscribe();
  }, [appState.roomCode, user]);

  // Keep local/server backup every 5 minutes
  useEffect(() => {
    const backupInterval = setInterval(() => {
      StorageService.saveAutoBackup(stateRef.current, 'Copia automática');
    }, 5 * 60 * 1000);
    return () => clearInterval(backupInterval);
  }, []);

  // Update displayed timer smoothly when user changes durations while paused
  const syncTimerToDuration = useCallback(
    (nextSettings: TimerSettings, currentType: SessionType) => {
      if (isRunning) return;
      const secs = {
        focus: nextSettings.focusDuration * 60,
        shortBreak: nextSettings.shortBreakDuration * 60,
        longBreak: nextSettings.longBreakDuration * 60,
      }[currentType];
      setTimeLeft(secs);
    },
    [isRunning]
  );

  // Handle Session Completion
  const handleSessionComplete = useCallback(() => {
    setIsRunning(false);
    const current = stateRef.current;
    const activeUser = userRef.current;

    if (sessionType === 'focus') {
      audioService.playSoftMeow('happy');
      audioService.playChime(true);

      const confettiColors =
        current.themeProfile === 'hombre'
          ? ['#3B82F6', '#10B981', '#F59E0B', '#94A3B8']
          : ['#F472B6', '#FBBF24', '#A78BFA', '#34D399'];

      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.55 },
          colors: confettiColors,
        });
      } catch {
        // ignore
      }

      const today = getTodayLocal();
      const newPomodorosTotal = current.completedPomodorosTotal + 1;
      const sessionMins = current.settings.focusDuration;

      const prevTodayStat: DailyStat = current.dailyHistory[today] || {
        date: today,
        focusMinutes: 0,
        completedPomodoros: 0,
        completedTasks: 0,
        goalReached: false,
      };
      const newTodayPomodoros = prevTodayStat.completedPomodoros + 1;
      const reachedGoalNow =
        !prevTodayStat.goalReached && newTodayPomodoros >= Math.max(1, current.dailyGoalPomodoros);
      const nextTodayStat: DailyStat = {
        ...prevTodayStat,
        focusMinutes: prevTodayStat.focusMinutes + sessionMins,
        completedPomodoros: newTodayPomodoros,
        goalReached: newTodayPomodoros >= Math.max(1, current.dailyGoalPomodoros),
      };

      const updatedHistory = {
        ...current.dailyHistory,
        [today]: nextTodayStat,
      };

      const streakAdvance = advanceStreakOnCompletion({
        currentStreakDays: current.currentStreakDays,
        bestStreakDays: current.bestStreakDays,
        lastActiveDate: current.lastActiveDate,
        streakFreezes: current.streakFreezes,
        streakFrozenDates: current.streakFrozenDates,
      });

      if (streakAdvance.earnedFreeze) {
        showToast('¡7 días seguidos! Ganaste +1 escudo protector de racha.', 'success');
      } else if (reachedGoalNow) {
        showToast(`¡Meta diaria alcanzada (${current.dailyGoalPomodoros} sesiones)!`, 'success');
      }

      let modifiedTask: Task | null = null;
      const updatedTasks = current.tasks.map((t) => {
        if (t.id === current.activeTaskId) {
          modifiedTask = { ...t, completedFish: t.completedFish + 1 };
          return modifiedTask;
        }
        return t;
      });

      const {
        updatedCats,
        updatedAchievements,
        newlyUnlockedCat,
        changedCats,
        changedAchievements,
      } = computeUnlockables(
        current,
        newPomodorosTotal,
        current.completedTasksTotal,
        streakAdvance.currentStreakDays,
        updatedHistory
      );

      const nextCycle = cycleCount + 1;
      setCycleCount(nextCycle);

      const nextState: AppState = {
        ...current,
        completedPomodorosTotal: newPomodorosTotal,
        currentStreakDays: streakAdvance.currentStreakDays,
        bestStreakDays: streakAdvance.bestStreakDays,
        lastActiveDate: streakAdvance.lastActiveDate,
        streakFreezes: streakAdvance.streakFreezes,
        dailyHistory: updatedHistory,
        tasks: updatedTasks,
        cats: updatedCats,
        achievements: updatedAchievements,
      };

      setAppState(nextState);
      StorageService.saveAutoBackup(nextState, `Sesión ${newPomodorosTotal} completada`);

      if (activeUser) {
        updateUserProfileFields(activeUser.uid, {
          completedPomodorosTotal: newPomodorosTotal,
          currentStreakDays: streakAdvance.currentStreakDays,
          bestStreakDays: streakAdvance.bestStreakDays,
          lastActiveDate: streakAdvance.lastActiveDate,
          streakFreezes: streakAdvance.streakFreezes,
        }).catch(reportCloudError);

        saveDailyStatToCloud(activeUser.uid, nextTodayStat, current.dailyGoalPomodoros).catch(
          reportCloudError
        );
        if (modifiedTask) {
          saveTaskToCloud(activeUser.uid, modifiedTask, false).catch(reportCloudError);
        }
        changedCats.forEach((c) => saveCatToCloud(activeUser.uid, c).catch(reportCloudError));
        changedAchievements.forEach((a) =>
          saveAchievementToCloud(activeUser.uid, a).catch(reportCloudError)
        );
      } else {
        StorageService.broadcastUpdate(nextState);
      }

      if (newlyUnlockedCat) {
        setUnlockedCatBanner(newlyUnlockedCat);
      }

      if (current.settings.pushNotificationsEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('Sesión de enfoque completada', {
            body: `Completaste ${sessionMins}m de concentración. Racha actual: ${streakAdvance.currentStreakDays} días.`,
          });
        }
      }

      const isLongBreak = nextCycle % current.settings.longBreakInterval === 0;
      const nextType: SessionType = isLongBreak ? 'longBreak' : 'shortBreak';
      setSessionType(nextType);
      setTimeLeft(
        isLongBreak
          ? current.settings.longBreakDuration * 60
          : current.settings.shortBreakDuration * 60
      );

      if (current.settings.autoStartBreaks) {
        setIsRunning(true);
      }
    } else {
      audioService.playSoftMeow('chirp');
      audioService.playChime(true);

      if (current.settings.pushNotificationsEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification('Descanso terminado', {
            body: 'Listo para una nueva sesión de enfoque.',
          });
        }
      }

      setSessionType('focus');
      setTimeLeft(current.settings.focusDuration * 60);

      if (current.settings.autoStartFocus) {
        setIsRunning(true);
      }
    }
  }, [sessionType, cycleCount, showToast, reportCloudError]);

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

  // Handlers
  const handleToggleDarkMode = useCallback(() => {
    setAppState((prev) => {
      const nextDark = !prev.darkMode;
      if (userRef.current) {
        updateUserProfileFields(userRef.current.uid, { darkMode: nextDark }).catch(reportCloudError);
      }
      return { ...prev, darkMode: nextDark };
    });
  }, [reportCloudError]);

  const handleChangeThemeProfile = useCallback(
    (profile: ThemeProfile) => {
      setAppState((prev) => {
        const next = { ...prev, themeProfile: profile };
        if (userRef.current) {
          updateUserProfileFields(userRef.current.uid, { themeProfile: profile }).catch(
            reportCloudError
          );
        } else {
          StorageService.broadcastUpdate(next);
        }
        return next;
      });
    },
    [reportCloudError]
  );

  const handleChangeDailyGoal = useCallback(
    (goal: number) => {
      const safeGoal = Math.min(12, Math.max(1, Math.round(goal)));
      setAppState((prev) => ({ ...prev, dailyGoalPomodoros: safeGoal }));
      if (userRef.current) {
        updateUserProfileFields(userRef.current.uid, { dailyGoalPomodoros: safeGoal }).catch(
          reportCloudError
        );
      }
    },
    [reportCloudError]
  );

  const handleUpdateSettings = useCallback(
    (settings: TimerSettings) => {
      setAppState((prev) => ({ ...prev, settings }));
      syncTimerToDuration(settings, sessionType);
      if (userRef.current) {
        updateUserProfileFields(userRef.current.uid, { settings }).catch(reportCloudError);
      }
    },
    [syncTimerToDuration, sessionType, reportCloudError]
  );

  const handleUpdateShortcuts = useCallback(
    (shortcuts: KeyboardShortcuts) => {
      setAppState((prev) => ({ ...prev, shortcuts }));
      if (userRef.current) {
        updateUserProfileFields(userRef.current.uid, { shortcuts }).catch(reportCloudError);
      }
    },
    [reportCloudError]
  );

  const handleSkipSession = useCallback(() => {
    setIsRunning(false);
    const s = stateRef.current.settings;
    if (sessionType === 'focus') {
      setSessionType('shortBreak');
      setTimeLeft(s.shortBreakDuration * 60);
    } else {
      setSessionType('focus');
      setTimeLeft(s.focusDuration * 60);
    }
  }, [sessionType]);

  const handleResetTimer = useCallback(() => {
    setIsRunning(false);
    const s = stateRef.current.settings;
    setTimeLeft(
      {
        focus: s.focusDuration * 60,
        shortBreak: s.shortBreakDuration * 60,
        longBreak: s.longBreakDuration * 60,
      }[sessionType]
    );
  }, [sessionType]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }
      const { shortcuts } = stateRef.current;
      const key = e.key === ' ' || e.code === 'Space' ? 'Space' : e.key.toLowerCase();

      if (key === shortcuts.toggleTimer || (shortcuts.toggleTimer === 'Space' && e.code === 'Space')) {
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
  }, [handleSkipSession, handleResetTimer, handleToggleDarkMode]);

  const handleAdjustTime = (deltaSeconds: number) => {
    setTimeLeft((prev) => Math.max(60, prev + deltaSeconds));
  };

  const handleSelectSessionType = (type: SessionType) => {
    setIsRunning(false);
    setSessionType(type);
    const s = appState.settings;
    setTimeLeft(
      {
        focus: s.focusDuration * 60,
        shortBreak: s.shortBreakDuration * 60,
        longBreak: s.longBreakDuration * 60,
      }[type]
    );
  };

  const handleSelectCompanion = (catId: string) => {
    setAppState((prev) => {
      const next = { ...prev, activeCatId: catId };
      if (!userRef.current) StorageService.broadcastUpdate(next);
      return next;
    });
    if (userRef.current) {
      updateUserProfileFields(userRef.current.uid, { activeCatId: catId }).catch(reportCloudError);
    }
    audioService.playSoftMeow('chirp');
  };

  const handleCatCreated = (newCat: CatAvatar) => {
    const customCat: CatAvatar = { ...newCat, isCustom: true };
    setAppState((prev) => {
      const next = {
        ...prev,
        cats: [customCat, ...prev.cats],
        activeCatId: customCat.id,
      };
      if (!userRef.current) StorageService.broadcastUpdate(next);
      return next;
    });
    if (userRef.current) {
      saveCatToCloud(userRef.current.uid, customCat).catch(reportCloudError);
      updateUserProfileFields(userRef.current.uid, { activeCatId: customCat.id }).catch(
        reportCloudError
      );
    }
  };

  const handleDeleteCustomCat = (catId: string) => {
    setAppState((prev) => {
      const remaining = prev.cats.filter((c) => c.id !== catId);
      const nextActive = prev.activeCatId === catId ? remaining[0]?.id || 'mochi' : prev.activeCatId;
      const next = { ...prev, cats: remaining, activeCatId: nextActive };
      if (!userRef.current) StorageService.broadcastUpdate(next);
      return next;
    });
    if (userRef.current) {
      deleteCustomCatFromCloud(userRef.current.uid, catId).catch(reportCloudError);
      if (stateRef.current.activeCatId === catId) {
        updateUserProfileFields(userRef.current.uid, { activeCatId: 'mochi' }).catch(
          reportCloudError
        );
      }
    }
  };

  const handleAddTask = (
    taskData: Omit<Task, 'id' | 'createdAt' | 'completedFish' | 'completed'>
  ) => {
    const newTask: Task = {
      ...taskData,
      id: `task_${Date.now()}`,
      completedFish: 0,
      completed: false,
      createdAt: Date.now(),
    };
    const nextActiveId = appState.activeTaskId || newTask.id;
    setAppState((prev) => {
      const next = {
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activeTaskId: prev.activeTaskId || newTask.id,
      };
      if (!userRef.current) StorageService.broadcastUpdate(next);
      return next;
    });
    if (userRef.current) {
      saveTaskToCloud(userRef.current.uid, newTask, true).catch(reportCloudError);
      if (!appState.activeTaskId) {
        updateUserProfileFields(userRef.current.uid, { activeTaskId: nextActiveId }).catch(
          reportCloudError
        );
      }
    }
  };

  const handleToggleCompleteTask = (taskId: string) => {
    const current = stateRef.current;
    const target = current.tasks.find((t) => t.id === taskId);
    if (!target) return;

    const nowCompleted = !target.completed;
    const updatedTask: Task = {
      ...target,
      completed: nowCompleted,
      completedAt: nowCompleted ? Date.now() : undefined,
    };
    const updatedTasks = current.tasks.map((t) => (t.id === taskId ? updatedTask : t));
    const newTotalTasks = nowCompleted
      ? current.completedTasksTotal + 1
      : Math.max(0, current.completedTasksTotal - 1);

    const today = getTodayLocal();
    const prevToday = current.dailyHistory[today] || {
      date: today,
      focusMinutes: 0,
      completedPomodoros: 0,
      completedTasks: 0,
      goalReached: false,
    };
    const nextTodayStat: DailyStat = {
      ...prevToday,
      completedTasks: Math.max(0, prevToday.completedTasks + (nowCompleted ? 1 : -1)),
    };
    const updatedHistory = { ...current.dailyHistory, [today]: nextTodayStat };

    const { updatedCats, updatedAchievements, newlyUnlockedCat, changedCats, changedAchievements } =
      computeUnlockables(
        current,
        current.completedPomodorosTotal,
        newTotalTasks,
        current.currentStreakDays,
        updatedHistory
      );

    const nextState: AppState = {
      ...current,
      tasks: updatedTasks,
      completedTasksTotal: newTotalTasks,
      dailyHistory: updatedHistory,
      cats: updatedCats,
      achievements: updatedAchievements,
    };

    setAppState(nextState);
    if (newlyUnlockedCat) setUnlockedCatBanner(newlyUnlockedCat);

    if (userRef.current) {
      saveTaskToCloud(userRef.current.uid, updatedTask, false).catch(reportCloudError);
      saveDailyStatToCloud(userRef.current.uid, nextTodayStat, current.dailyGoalPomodoros).catch(
        reportCloudError
      );
      updateUserProfileFields(userRef.current.uid, { completedTasksTotal: newTotalTasks }).catch(
        reportCloudError
      );
      changedCats.forEach((c) => saveCatToCloud(userRef.current!.uid, c).catch(reportCloudError));
      changedAchievements.forEach((a) =>
        saveAchievementToCloud(userRef.current!.uid, a).catch(reportCloudError)
      );
    } else {
      StorageService.broadcastUpdate(nextState);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    const wasActive = appState.activeTaskId === taskId;
    setAppState((prev) => {
      const next = {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        activeTaskId: prev.activeTaskId === taskId ? null : prev.activeTaskId,
      };
      if (!userRef.current) StorageService.broadcastUpdate(next);
      return next;
    });
    if (userRef.current) {
      deleteTaskFromCloud(userRef.current.uid, taskId).catch(reportCloudError);
      if (wasActive) {
        updateUserProfileFields(userRef.current.uid, { activeTaskId: null }).catch(
          reportCloudError
        );
      }
    }
  };

  const handleSelectActiveTask = (taskId: string) => {
    setAppState((prev) => ({ ...prev, activeTaskId: taskId }));
    if (userRef.current) {
      updateUserProfileFields(userRef.current.uid, { activeTaskId: taskId }).catch(
        reportCloudError
      );
    }
    setActiveTab('timer');
    audioService.playSoftMeow('chirp');
  };

  const handleCompleteActiveTask = () => {
    if (appState.activeTaskId) {
      handleToggleCompleteTask(appState.activeTaskId);
      audioService.playChime(true);
    }
  };

  const handleRestoreState = (restored: AppState) => {
    setAppState(restored);
    StorageService.saveStateLocally(restored);
    if (userRef.current) {
      pushFullSnapshotToCloud(userRef.current.uid, restored).catch(reportCloudError);
    }
  };

  const activeCat = appState.cats.find((c) => c.id === appState.activeCatId) || appState.cats[0];
  const activeTask = appState.tasks.find((t) => t.id === appState.activeTaskId) || null;
  const currentTotalDuration = {
    focus: appState.settings.focusDuration * 60,
    shortBreak: appState.settings.shortBreakDuration * 60,
    longBreak: appState.settings.longBreakDuration * 60,
  }[sessionType];

  const streakEval = evaluateStreakStatus({
    currentStreakDays: appState.currentStreakDays,
    bestStreakDays: appState.bestStreakDays,
    lastActiveDate: appState.lastActiveDate,
    streakFreezes: appState.streakFreezes,
    streakFrozenDates: appState.streakFrozenDates,
    dailyHistory: appState.dailyHistory,
  });

  const unlockedCount = appState.cats.filter((c) => c.unlocked).length;
  const navItems: { id: typeof activeTab; label: string; shortLabel: string; icon: typeof Clock }[] = [
    { id: 'timer', label: 'Temporizador', shortLabel: 'Timer', icon: Clock },
    { id: 'sanctuary', label: `Santuario (${unlockedCount})`, shortLabel: 'Santuario', icon: Heart },
    { id: 'tasks', label: `Tareas (${appState.completedTasksTotal})`, shortLabel: 'Tareas', icon: ListTodo },
    { id: 'stats', label: 'Estadísticas', shortLabel: 'Stats', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-200 pb-20 md:pb-10">
      {/* ============================================================== */}
      {/* TOP HEADER BAR */}
      {/* ============================================================== */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sm:gap-6"
        style={{
          backgroundColor: 'var(--bg-header)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          className="flex items-center gap-2 text-lg sm:text-xl font-extrabold whitespace-nowrap shrink-0"
          style={{ color: 'var(--text-primary)' }}
          onClick={() => setActiveTab('timer')}
        >
          <span
            className="w-8 h-8 flex items-center justify-center text-base"
            style={{
              borderRadius: 'var(--radius-chip)',
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
            }}
          >
            {appState.themeProfile === 'hombre' ? 'M' : '🐾'}
          </span>
          <span className="tracking-tight">MichiFocus</span>
        </button>

        {/* Zone 2: Desktop Single-line Navigation */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-semibold">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2"
                style={{
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  borderColor: active ? 'var(--accent)' : 'transparent',
                  fontWeight: active ? 700 : 600,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Actions + Theme Switcher + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Quick Mujer / Hombre Switcher */}
          <div
            className="hidden sm:flex items-center p-0.5 border"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-control)',
            }}
            title="Cambiar entre diseño Mujer y Hombre"
          >
            <button
              type="button"
              onClick={() => handleChangeThemeProfile('mujer')}
              className="px-2 py-1 text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: appState.themeProfile === 'mujer' ? 'var(--bg-surface)' : 'transparent',
                color: appState.themeProfile === 'mujer' ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
              aria-label="Diseño Mujer"
            >
              <Sparkles className="w-3 h-3" />
              <span className="hidden xl:inline">Mujer</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeThemeProfile('hombre')}
              className="px-2 py-1 text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: appState.themeProfile === 'hombre' ? 'var(--bg-surface)' : 'transparent',
                color: appState.themeProfile === 'hombre' ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
              aria-label="Diseño Hombre"
            >
              <Compass className="w-3 h-3" />
              <span className="hidden xl:inline">Hombre</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAmbientPanel(true)}
            className="mf-control p-2"
            title="Sonidos ambientales y maullidos"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowCloudModal(true)}
            className="mf-control p-2 hidden sm:flex"
            title="Nube y copias de seguridad"
          >
            <Cloud className="w-4 h-4" style={{ color: cloudSynced ? 'var(--break-accent)' : 'var(--text-secondary)' }} />
          </button>

          <button
            type="button"
            onClick={() => setShowAchievementsModal(true)}
            className="mf-control p-2 hidden sm:flex"
            title="Logros"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className="mf-control p-2 hidden lg:flex"
            title="Atajos de teclado"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="mf-control p-2"
            title="Ajustes y diseño"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleDarkMode}
            className="mf-control p-2"
            title="Alternar modo oscuro"
          >
            {appState.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <AccountMenu
            themeProfile={appState.themeProfile}
            cloudSynced={cloudSynced}
            onChangeThemeProfile={handleChangeThemeProfile}
            onOpenCloudModal={() => setShowCloudModal(true)}
          />
        </div>
      </header>

      {/* ============================================================== */}
      {/* TOAST / AUTH ERROR / UNLOCKED CAT BANNER */}
      {/* ============================================================== */}
      {(toast || authError) && (
        <div className="max-w-3xl w-full mx-auto px-4 pt-3">
          <div
            className="mf-surface px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-semibold shadow-sm"
            style={{
              borderColor:
                authError || toast?.tone === 'error'
                  ? '#EF4444'
                  : toast?.tone === 'warning'
                  ? 'var(--streak-accent)'
                  : toast?.tone === 'success'
                  ? 'var(--break-accent)'
                  : 'var(--accent)',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {authError || toast?.tone === 'error' || toast?.tone === 'warning' ? (
                <AlertCircle className="w-4 h-4 shrink-0" style={{ color: toast?.tone === 'warning' ? 'var(--streak-accent)' : '#EF4444' }} />
              ) : (
                <Shield className="w-4 h-4 shrink-0" style={{ color: toast?.tone === 'success' ? 'var(--break-accent)' : 'var(--accent)' }} />
              )}
              <span>{authError || toast?.text}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (authError) clearAuthError();
                setToast(null);
              }}
              className="p-1 opacity-70 hover:opacity-100 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {unlockedCatBanner && (
        <div className="max-w-4xl w-full mx-auto px-4 pt-3">
          <div
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md"
            style={{
              borderRadius: 'var(--radius-card)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <div>
              <p className="text-sm font-black">
                Nuevo gatito desbloqueado: {unlockedCatBanner.name} ({unlockedCatBanner.title})
              </p>
              <p className="text-xs opacity-90 mt-0.5">{unlockedCatBanner.bio}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleSelectCompanion(unlockedCatBanner.id);
                  setUnlockedCatBanner(null);
                }}
                className="px-3 py-1.5 text-xs font-bold bg-white text-slate-900 rounded-lg whitespace-nowrap"
              >
                Usar ahora
              </button>
              <button
                type="button"
                onClick={() => setUnlockedCatBanner(null)}
                className="p-1 opacity-85 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MAIN CONTENT */}
      {/* ============================================================== */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'timer' && (
          <div className="flex flex-col items-center space-y-6">
            <TimerDisplay
              sessionType={sessionType}
              timeLeft={timeLeft}
              totalDuration={currentTotalDuration}
              isRunning={isRunning}
              activeCat={activeCat}
              activeTask={activeTask}
              cycleCount={cycleCount}
              focusDuration={appState.settings.focusDuration}
              shortBreakDuration={appState.settings.shortBreakDuration}
              longBreakDuration={appState.settings.longBreakDuration}
              themeProfile={appState.themeProfile}
              onToggleTimer={() => setIsRunning((prev) => !prev)}
              onSkipSession={handleSkipSession}
              onResetTimer={handleResetTimer}
              onAdjustTime={handleAdjustTime}
              onSelectSessionType={handleSelectSessionType}
              onCompleteActiveTask={handleCompleteActiveTask}
              onOpenTasksModal={() => setActiveTab('tasks')}
            />

            {/* Compact Weekly Streak Widget */}
            <StreakWidget
              variant="compact"
              currentStreakDays={appState.currentStreakDays}
              bestStreakDays={appState.bestStreakDays}
              streakFreezes={appState.streakFreezes}
              streakFrozenDates={appState.streakFrozenDates}
              dailyGoalPomodoros={appState.dailyGoalPomodoros}
              dailyHistory={appState.dailyHistory}
              isAtRisk={streakEval.isAtRisk}
              onOpenStats={() => setActiveTab('stats')}
            />

            {/* Subtle Companion Bar */}
            <div
              className="w-full max-w-xl pt-4 border-t flex items-center justify-between gap-3 text-xs"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <span>
                Compañero: <strong style={{ color: 'var(--accent-text)' }}>{activeCat.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('sanctuary')}
                className="font-bold hover:underline"
                style={{ color: 'var(--accent-text)' }}
              >
                Ver santuario ({unlockedCount}) →
              </button>
            </div>
          </div>
        )}

        {activeTab === 'sanctuary' && (
          <CatSanctuary
            cats={appState.cats}
            activeCatId={appState.activeCatId}
            totalPomodoros={appState.completedPomodorosTotal}
            onSelectCompanion={handleSelectCompanion}
            onDeleteCustomCat={handleDeleteCustomCat}
            onOpenUploadPhotoModal={() => setShowUploadPhotoModal(true)}
          />
        )}

        {activeTab === 'tasks' && (
          <div className="max-w-3xl mx-auto">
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
          <ProductivityStats
            dailyHistory={appState.dailyHistory}
            completedPomodorosTotal={appState.completedPomodorosTotal}
            completedTasksTotal={appState.completedTasksTotal}
            currentStreakDays={appState.currentStreakDays}
            bestStreakDays={appState.bestStreakDays}
            streakFreezes={appState.streakFreezes}
            streakFrozenDates={appState.streakFrozenDates}
            dailyGoalPomodoros={appState.dailyGoalPomodoros}
            isStreakAtRisk={streakEval.isAtRisk}
            tasks={appState.tasks}
          />
        )}
      </main>

      {/* ============================================================== */}
      {/* MOBILE BOTTOM TAB BAR */}
      {/* ============================================================== */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t grid grid-cols-4 items-center h-16 px-2"
        style={{
          backgroundColor: 'var(--bg-header)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center justify-center h-full transition-colors"
              style={{ color: active ? 'var(--accent-text)' : 'var(--text-muted)' }}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-tight mt-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* MODALS */}
      {/* ============================================================== */}
      {showAmbientPanel && <AmbientSoundPanel onClose={() => setShowAmbientPanel(false)} />}

      {showCloudModal && (
        <CloudSyncModal
          appState={appState}
          peerCount={peerCount}
          cloudSynced={cloudSynced}
          onUpdateRoomCode={(newCode) => setAppState((prev) => ({ ...prev, roomCode: newCode }))}
          onRestoreState={handleRestoreState}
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
          onUpdateShortcuts={handleUpdateShortcuts}
          onClose={() => setShowShortcutsModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={appState.settings}
          darkMode={appState.darkMode}
          themeProfile={appState.themeProfile}
          dailyGoalPomodoros={appState.dailyGoalPomodoros}
          streakFreezes={appState.streakFreezes}
          onUpdateSettings={handleUpdateSettings}
          onToggleDarkMode={handleToggleDarkMode}
          onChangeThemeProfile={handleChangeThemeProfile}
          onChangeDailyGoal={handleChangeDailyGoal}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showUploadPhotoModal && (
        <UploadCatPhotoModal
          onCatCreated={handleCatCreated}
          onClose={() => setShowUploadPhotoModal(false)}
        />
      )}
    </div>
  );
}
