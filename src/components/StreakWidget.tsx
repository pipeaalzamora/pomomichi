import React from 'react';
import { DailyStat } from '../types';
import {
  getCurrentWeekStreakDays,
  getNextStreakMilestone,
  getTodayLocal,
} from '../services/streakService';
import { Flame, Shield, AlertTriangle, Target, Trophy, Check } from 'lucide-react';

interface StreakWidgetProps {
  currentStreakDays: number;
  bestStreakDays: number;
  streakFreezes: number;
  streakFrozenDates: string[];
  dailyGoalPomodoros: number;
  dailyHistory: Record<string, DailyStat>;
  isAtRisk?: boolean;
  variant?: 'compact' | 'full';
  onOpenStats?: () => void;
}

export const StreakWidget: React.FC<StreakWidgetProps> = ({
  currentStreakDays,
  bestStreakDays,
  streakFreezes,
  streakFrozenDates,
  dailyGoalPomodoros,
  dailyHistory,
  isAtRisk = false,
  variant = 'compact',
  onOpenStats,
}) => {
  const today = getTodayLocal();
  const todayPomodoros = dailyHistory[today]?.completedPomodoros || 0;
  const safeGoal = Math.max(1, dailyGoalPomodoros);
  const dailyGoalPercent = Math.min(100, Math.round((todayPomodoros / safeGoal) * 100));
  const dailyGoalDone = todayPomodoros >= safeGoal;

  const weekDays = getCurrentWeekStreakDays(dailyHistory, streakFrozenDates, safeGoal);
  const { milestone, progressPercent, daysLeft } = getNextStreakMilestone(currentStreakDays);

  if (variant === 'compact') {
    return (
      <div className="mf-surface w-full max-w-xl p-4 sm:p-5 transition-colors">
        {/* Top Row: Streak · Shields · Daily Goal */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 flex items-center justify-center shrink-0"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: 'var(--streak-soft)',
                color: 'var(--streak-accent)',
                border: '1px solid var(--streak-border)',
              }}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-extrabold mf-timer-digits" style={{ color: 'var(--text-primary)' }}>
                  {currentStreakDays}
                </span>
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {currentStreakDays === 1 ? 'día de racha' : 'días de racha'}
                </span>
                <span className="text-xs hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                  · Récord {bestStreakDays}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Target className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  Meta hoy: {todayPomodoros}/{safeGoal}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Shield className="w-3 h-3" style={{ color: 'var(--long-accent)' }} />
                  {streakFreezes}/3 escudos
                </span>
              </div>
            </div>
          </div>

          {onOpenStats && (
            <button
              type="button"
              onClick={onOpenStats}
              className="text-xs font-semibold whitespace-nowrap shrink-0 hover:underline"
              style={{ color: 'var(--accent-text)' }}
            >
              Ver progreso →
            </button>
          )}
        </div>

        {/* At-risk reminder */}
        {isAtRisk && (
          <div
            className="mt-3 px-3 py-2 flex items-center gap-2 text-xs font-medium"
            style={{
              borderRadius: 'var(--radius-chip)',
              backgroundColor: 'var(--streak-soft)',
              border: '1px solid var(--streak-border)',
              color: 'var(--streak-accent)',
            }}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Tu racha está en riesgo hoy. Completa 1 sesión de enfoque para mantenerla activa.
            </span>
          </div>
        )}

        {/* 7-day Monday–Sunday strip */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mt-4">
          {weekDays.map((day) => {
            const hasActivity = day.pomodoros > 0;
            let bg = 'var(--bg-surface-muted)';
            let fg = 'var(--text-muted)';
            let border = '1px solid var(--border-subtle)';

            if (day.goalReached) {
              bg = 'var(--streak-accent)';
              fg = '#FFFFFF';
              border = '1px solid var(--streak-accent)';
            } else if (hasActivity) {
              bg = 'var(--streak-soft)';
              fg = 'var(--streak-accent)';
              border = '1px solid var(--streak-border)';
            } else if (day.isFrozen) {
              bg = 'var(--long-soft)';
              fg = 'var(--long-accent)';
              border = '1px solid var(--border-strong)';
            } else if (day.isToday) {
              border = '1.5px solid var(--accent)';
              fg = 'var(--accent-text)';
            }

            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.pomodoros} sesiones${day.isFrozen ? ' (escudo usado)' : ''}`}
                className="flex flex-col items-center justify-center py-2 transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: bg,
                  color: fg,
                  border,
                }}
              >
                <span className="text-[10px] font-bold uppercase opacity-90">{day.shortLabel}</span>
                <div className="mt-1 h-4 flex items-center justify-center">
                  {day.goalReached ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : day.isFrozen ? (
                    <Shield className="w-3 h-3" />
                  ) : (
                    <span className="text-[11px] font-bold mf-timer-digits">
                      {hasActivity ? day.pomodoros : day.dayNumber}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily Goal Slim Bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {dailyGoalDone ? '¡Meta diaria alcanzada!' : `Progreso de meta diaria`}
            </span>
            <span className="mf-timer-digits font-bold" style={{ color: dailyGoalDone ? 'var(--break-accent)' : 'var(--text-muted)' }}>
              {dailyGoalPercent}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--track-ring)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${dailyGoalPercent}%`,
                backgroundColor: dailyGoalDone ? 'var(--break-accent)' : 'var(--accent)',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Full expanded view for Statistics tab
  return (
    <div className="mf-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-12 h-12 flex items-center justify-center shrink-0"
            style={{
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--streak-soft)',
              color: 'var(--streak-accent)',
              border: '1px solid var(--streak-border)',
            }}
          >
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base sm:text-lg" style={{ color: 'var(--text-primary)' }}>
              Sistema de Rachas & Constancia
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Gana +1 escudo protector cada 7 días seguidos (máx. 3). Se usa automáticamente si faltas un día.
            </p>
          </div>
        </div>

        {/* Shield pips */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {[0, 1, 2].map((idx) => {
            const active = idx < streakFreezes;
            return (
              <div
                key={idx}
                title={active ? 'Escudo disponible' : 'Escudo vacío'}
                className="w-9 h-9 flex items-center justify-center border transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: active ? 'var(--long-soft)' : 'var(--bg-surface-muted)',
                  borderColor: active ? 'var(--border-strong)' : 'var(--border-subtle)',
                  color: active ? 'var(--long-accent)' : 'var(--text-muted)',
                  opacity: active ? 1 : 0.45,
                }}
              >
                <Shield className="w-4 h-4" />
              </div>
            );
          })}
        </div>
      </div>

      {/* At-risk banner */}
      {isAtRisk && (
        <div
          className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium"
          style={{
            borderRadius: 'var(--radius-chip)',
            backgroundColor: 'var(--streak-soft)',
            border: '1px solid var(--streak-border)',
            color: 'var(--streak-accent)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Aún no has completado ninguna sesión hoy. ¡Una sesión protege tu racha de {currentStreakDays} días!</span>
        </div>
      )}

      {/* 7-day strip */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Semana actual</span>
          <span className="mf-timer-digits" style={{ color: 'var(--text-muted)' }}>
            Hoy: {todayPomodoros} / {safeGoal} pomodoros
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const hasActivity = day.pomodoros > 0;
            let bg = 'var(--bg-surface-muted)';
            let fg = 'var(--text-muted)';
            let border = '1px solid var(--border-subtle)';

            if (day.goalReached) {
              bg = 'var(--streak-accent)';
              fg = '#FFFFFF';
              border = '1px solid var(--streak-accent)';
            } else if (hasActivity) {
              bg = 'var(--streak-soft)';
              fg = 'var(--streak-accent)';
              border = '1px solid var(--streak-border)';
            } else if (day.isFrozen) {
              bg = 'var(--long-soft)';
              fg = 'var(--long-accent)';
              border = '1px solid var(--border-strong)';
            } else if (day.isToday) {
              border = '1.5px solid var(--accent)';
              fg = 'var(--accent-text)';
            }

            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.pomodoros} sesiones · ${day.minutes} min${day.isFrozen ? ' · Escudo usado' : ''}`}
                className="flex flex-col items-center justify-center py-3 transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: bg,
                  color: fg,
                  border,
                }}
              >
                <span className="text-[11px] font-bold uppercase opacity-90">{day.shortLabel}</span>
                <div className="mt-1.5 h-5 flex items-center justify-center">
                  {day.goalReached ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : day.isFrozen ? (
                    <Shield className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-bold mf-timer-digits">
                      {hasActivity ? day.pomodoros : day.dayNumber}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-0.5 opacity-80">
                  {day.isFrozen ? 'Escudo' : day.goalReached ? 'Meta' : hasActivity ? `${day.minutes}m` : '·'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next Milestone Progress */}
      <div className="mf-surface-muted p-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--text-primary)' }}>
            <Trophy className="w-4 h-4" style={{ color: 'var(--streak-accent)' }} />
            <span>Próximo hito: {milestone.label} ({milestone.days} días)</span>
          </div>
          <span className="mf-timer-digits font-semibold whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
            {daysLeft === 0 ? '¡Alcanzado!' : `Faltan ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`}
          </span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--track-ring)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: 'var(--streak-accent)',
            }}
          />
        </div>
        <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Recompensa: <strong style={{ color: 'var(--text-primary)' }}>{milestone.reward}</strong>
        </p>
      </div>
    </div>
  );
};
