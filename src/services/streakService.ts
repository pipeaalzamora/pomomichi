import { DailyStat } from '../types';

export function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLocal(): string {
  return formatLocalDate(new Date());
}

export function getOffsetLocalDate(daysOffset: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysOffset);
  return formatLocalDate(d);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDateStr) || !/^\d{4}-\d{2}-\d{2}$/.test(toDateStr)) {
    return 999;
  }
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export interface StreakMilestone {
  days: number;
  label: string;
  reward: string;
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  { days: 3, label: 'Constancia inicial', reward: 'Desbloquea a Kuro' },
  { days: 7, label: 'Primera semana', reward: '+1 Escudo protector' },
  { days: 14, label: 'Hábito sólido', reward: '+1 Escudo protector' },
  { days: 30, label: 'Mes completo', reward: 'Rango Leyenda' },
  { days: 60, label: 'Disciplina de acero', reward: 'Maestría absoluta' },
];

export function getNextStreakMilestone(currentStreak: number): {
  milestone: StreakMilestone;
  progressPercent: number;
  daysLeft: number;
} {
  const next =
    STREAK_MILESTONES.find((m) => m.days > currentStreak) ||
    STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  const prevTarget =
    STREAK_MILESTONES.filter((m) => m.days <= currentStreak).slice(-1)[0]?.days || 0;
  const span = Math.max(1, next.days - prevTarget);
  const progress = Math.min(100, Math.max(0, Math.round(((currentStreak - prevTarget) / span) * 100)));
  return {
    milestone: next,
    progressPercent: currentStreak >= next.days ? 100 : progress,
    daysLeft: Math.max(0, next.days - currentStreak),
  };
}

export interface StreakEvaluation {
  currentStreakDays: number;
  bestStreakDays: number;
  streakFreezes: number;
  streakFrozenDates: string[];
  usedFreezeToday: boolean;
  isAtRisk: boolean; // Active streak from yesterday, 0 sessions today
  todayCompleted: number;
}

/**
 * Evaluates streak status on app load/sync, automatically consuming a freeze
 * shield if the user missed exactly 1 calendar day.
 */
export function evaluateStreakStatus(params: {
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string;
  streakFreezes: number;
  streakFrozenDates: string[];
  dailyHistory: Record<string, DailyStat>;
}): StreakEvaluation {
  const today = getTodayLocal();
  const yesterday = getOffsetLocalDate(-1);
  const todayCount = params.dailyHistory[today]?.completedPomodoros || 0;
  const diff = diffCalendarDays(params.lastActiveDate, today);

  let streak = params.currentStreakDays;
  let freezes = params.streakFreezes;
  let frozenDates = [...(params.streakFrozenDates || [])];
  let usedFreezeToday = false;

  if (diff <= 0) {
    // Active today
    return {
      currentStreakDays: streak,
      bestStreakDays: Math.max(params.bestStreakDays, streak),
      streakFreezes: freezes,
      streakFrozenDates: frozenDates,
      usedFreezeToday: false,
      isAtRisk: todayCount === 0 && streak > 0,
      todayCompleted: todayCount,
    };
  }

  if (diff === 1) {
    // Last active yesterday -> streak alive, at risk until 1 pomodoro completed today
    return {
      currentStreakDays: streak,
      bestStreakDays: Math.max(params.bestStreakDays, streak),
      streakFreezes: freezes,
      streakFrozenDates: frozenDates,
      usedFreezeToday: false,
      isAtRisk: todayCount === 0 && streak > 0,
      todayCompleted: todayCount,
    };
  }

  if (diff === 2 && streak > 0 && freezes > 0 && !frozenDates.includes(yesterday)) {
    // Missed exactly 1 day -> consume 1 freeze shield automatically!
    freezes -= 1;
    frozenDates = [yesterday, ...frozenDates].slice(0, 30);
    usedFreezeToday = true;
    return {
      currentStreakDays: streak,
      bestStreakDays: Math.max(params.bestStreakDays, streak),
      streakFreezes: freezes,
      streakFrozenDates: frozenDates,
      usedFreezeToday,
      isAtRisk: todayCount === 0,
      todayCompleted: todayCount,
    };
  }

  // Missed more than 1 day (or no freeze available) -> reset streak
  if (todayCount > 0) {
    streak = 1;
  } else {
    streak = 0;
  }

  return {
    currentStreakDays: streak,
    bestStreakDays: Math.max(params.bestStreakDays, streak),
    streakFreezes: freezes,
    streakFrozenDates: frozenDates,
    usedFreezeToday: false,
    isAtRisk: false,
    todayCompleted: todayCount,
  };
}

/**
 * Advances streak when a focus session is completed today.
 */
export function advanceStreakOnCompletion(params: {
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string;
  streakFreezes: number;
  streakFrozenDates: string[];
}): {
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string;
  streakFreezes: number;
  earnedFreeze: boolean;
} {
  const today = getTodayLocal();
  const yesterday = getOffsetLocalDate(-1);
  const diff = diffCalendarDays(params.lastActiveDate, today);

  let nextStreak = params.currentStreakDays;
  let nextFreezes = params.streakFreezes;
  let earnedFreeze = false;

  if (diff === 0 && nextStreak > 0) {
    // Already counted today
    return {
      currentStreakDays: nextStreak,
      bestStreakDays: Math.max(params.bestStreakDays, nextStreak),
      lastActiveDate: today,
      streakFreezes: nextFreezes,
      earnedFreeze: false,
    };
  }

  if (diff === 1 || (diff === 2 && params.streakFrozenDates.includes(yesterday))) {
    nextStreak = Math.max(1, nextStreak + 1);
  } else {
    nextStreak = 1;
  }

  // Grant 1 freeze shield every 7 consecutive days (capped at 3)
  if (nextStreak > 0 && nextStreak % 7 === 0 && nextFreezes < 3) {
    nextFreezes += 1;
    earnedFreeze = true;
  }

  return {
    currentStreakDays: nextStreak,
    bestStreakDays: Math.max(params.bestStreakDays, nextStreak),
    lastActiveDate: today,
    streakFreezes: nextFreezes,
    earnedFreeze,
  };
}

export interface WeekDayStatus {
  date: string;
  shortLabel: string;
  dayNumber: number;
  pomodoros: number;
  minutes: number;
  isToday: boolean;
  isFuture: boolean;
  isFrozen: boolean;
  goalReached: boolean;
}

export function getCurrentWeekStreakDays(
  dailyHistory: Record<string, DailyStat>,
  frozenDates: string[],
  dailyGoalPomodoros: number
): WeekDayStatus[] {
  const today = new Date();
  const todayStr = formatLocalDate(today);
  const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  const days: WeekDayStatus[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setHours(12, 0, 0, 0);
    d.setDate(today.getDate() + mondayOffset + i);
    const dateStr = formatLocalDate(d);
    const stat = dailyHistory[dateStr];
    const poms = stat?.completedPomodoros || 0;
    const isFuture = diffCalendarDays(todayStr, dateStr) > 0;
    days.push({
      date: dateStr,
      shortLabel: labels[i],
      dayNumber: d.getDate(),
      pomodoros: poms,
      minutes: stat?.focusMinutes || 0,
      isToday: dateStr === todayStr,
      isFuture,
      isFrozen: (frozenDates || []).includes(dateStr),
      goalReached: poms >= Math.max(1, dailyGoalPomodoros),
    });
  }
  return days;
}
