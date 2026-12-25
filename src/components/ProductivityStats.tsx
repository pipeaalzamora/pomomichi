import React from 'react';
import { DailyStat, Task } from '../types';
import { getOffsetLocalDate, getTodayLocal } from '../services/streakService';
import { StreakWidget } from './StreakWidget';
import { Clock, Flame, Award, TrendingUp, Calendar, Zap, Shield } from 'lucide-react';

interface ProductivityStatsProps {
  dailyHistory: Record<string, DailyStat>;
  completedPomodorosTotal: number;
  completedTasksTotal: number;
  currentStreakDays: number;
  bestStreakDays: number;
  streakFreezes: number;
  streakFrozenDates: string[];
  dailyGoalPomodoros: number;
  isStreakAtRisk?: boolean;
  tasks: Task[];
}

export const ProductivityStats: React.FC<ProductivityStatsProps> = ({
  dailyHistory,
  completedPomodorosTotal,
  completedTasksTotal,
  currentStreakDays,
  bestStreakDays,
  streakFreezes,
  streakFrozenDates,
  dailyGoalPomodoros,
  isStreakAtRisk = false,
  tasks,
}) => {
  const todayStr = getTodayLocal();
  const totalFocusMinutes = Object.values(dailyHistory).reduce(
    (acc, cur) => acc + (cur.focusMinutes || 0),
    0
  );

  // Compute last 7 days using LOCAL calendar dates
  const last7Days: { label: string; date: string; minutes: number; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dateStr = getOffsetLocalDate(-i);
    const [y, m, dayNum] = dateStr.split('-').map(Number);
    const d = new Date(y, m - 1, dayNum, 12, 0, 0);
    const dayLabel = d.toLocaleDateString('es-ES', { weekday: 'short' });
    const stat = dailyHistory[dateStr];
    last7Days.push({
      label: dayLabel.replace('.', '').toUpperCase(),
      date: dateStr,
      minutes: stat?.focusMinutes || 0,
      count: stat?.completedPomodoros || 0,
    });
  }

  const maxMinutesInWeek = Math.max(1, ...last7Days.map((d) => d.minutes));

  // Compute 28-day activity heatmap using LOCAL calendar dates
  const heatmapDays: { date: string; count: number; level: number; isFrozen: boolean; goalReached: boolean }[] = [];
  for (let i = 27; i >= 0; i--) {
    const dateStr = getOffsetLocalDate(-i);
    const stat = dailyHistory[dateStr];
    const count = stat?.completedPomodoros || 0;
    const isFrozen = (streakFrozenDates || []).includes(dateStr);
    const goalReached = Boolean(stat?.goalReached || count >= Math.max(1, dailyGoalPomodoros));
    let level = 0;
    if (count >= 1 && count <= 2) level = 1;
    else if (count >= 3 && count <= 5) level = 2;
    else if (count > 5) level = 3;
    heatmapDays.push({ date: dateStr, count, level, isFrozen, goalReached });
  }

  // Category breakdown (completed tasks)
  const categoryTotals: Record<string, number> = {};
  tasks.forEach((t) => {
    if (t.completed) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + 1;
    }
  });
  const topCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  let rankTitle = 'Gatito Aprendiz';
  if (completedPomodorosTotal >= 20) rankTitle = 'Emperador del Enfoque';
  else if (completedPomodorosTotal >= 10) rankTitle = 'Gran Sabio';
  else if (completedPomodorosTotal >= 5) rankTitle = 'Michi Concentrado';

  return (
    <div className="w-full space-y-6">
      {/* Top 4 KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="mf-surface p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Tiempo de enfoque
            </span>
            <Clock className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold mf-timer-digits" style={{ color: 'var(--text-primary)' }}>
              {Math.floor(totalFocusMinutes / 60)}h {totalFocusMinutes % 60}m
            </div>
            <span className="text-[11px] mt-1 block" style={{ color: 'var(--text-muted)' }}>
              Acumulado total
            </span>
          </div>
        </div>

        <div className="mf-surface p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Sesiones completadas
            </span>
            <Zap className="w-4 h-4" style={{ color: 'var(--break-accent)' }} />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold mf-timer-digits" style={{ color: 'var(--text-primary)' }}>
              {completedPomodorosTotal}
            </div>
            <span className="text-[11px] mt-1 block" style={{ color: 'var(--text-muted)' }}>
              Meta diaria: {dailyGoalPomodoros}
            </span>
          </div>
        </div>

        <div className="mf-surface p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Racha actual
            </span>
            <Flame className="w-4 h-4" style={{ color: 'var(--streak-accent)' }} />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold mf-timer-digits flex items-baseline gap-1.5" style={{ color: 'var(--streak-accent)' }}>
              <span>{currentStreakDays}</span>
              <span className="text-sm font-sans font-medium" style={{ color: 'var(--text-muted)' }}>
                {currentStreakDays === 1 ? 'día' : 'días'}
              </span>
            </div>
            <span className="text-[11px] mt-1 block" style={{ color: 'var(--text-muted)' }}>
              Récord: {bestStreakDays} días
            </span>
          </div>
        </div>

        <div className="mf-surface p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Rango actual
            </span>
            <Award className="w-4 h-4" style={{ color: 'var(--long-accent)' }} />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {rankTitle}
            </div>
            <span className="text-[11px] mt-1 block mf-timer-digits" style={{ color: 'var(--text-muted)' }}>
              {completedTasksTotal} tareas terminadas
            </span>
          </div>
        </div>
      </div>

      {/* Expanded Streak Widget */}
      <StreakWidget
        variant="full"
        currentStreakDays={currentStreakDays}
        bestStreakDays={bestStreakDays}
        streakFreezes={streakFreezes}
        streakFrozenDates={streakFrozenDates}
        dailyGoalPomodoros={dailyGoalPomodoros}
        dailyHistory={dailyHistory}
        isAtRisk={isStreakAtRisk}
      />

      {/* 7-Day Focus Bar Chart */}
      <div className="mf-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <TrendingUp className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span>Actividad de los últimos 7 días</span>
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Minutos de enfoque registrados en tu horario local
            </p>
          </div>
          <span className="text-xs font-semibold mf-timer-digits" style={{ color: 'var(--text-muted)' }}>
            Total semana: {last7Days.reduce((a, c) => a + c.minutes, 0)} min
          </span>
        </div>

        <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 pt-4 px-1">
          {last7Days.map((day) => {
            const heightPercent = day.minutes > 0 ? Math.max(10, (day.minutes / maxMinutesInWeek) * 100) : 4;
            const isToday = day.date === todayStr;

            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <span
                  className="text-[10px] mf-timer-digits opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {day.minutes}m
                </span>

                <div
                  className="w-full max-w-[44px] h-full flex items-end overflow-hidden"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: 'var(--bg-surface-muted)',
                  }}
                >
                  <div
                    style={{
                      height: `${heightPercent}%`,
                      borderRadius: 'var(--radius-chip)',
                      backgroundColor: day.minutes === 0 ? 'transparent' : isToday ? 'var(--accent)' : 'var(--accent-soft-border)',
                    }}
                    className="w-full transition-all duration-500"
                  />
                </div>

                <span
                  className="text-[11px] font-semibold tracking-wider"
                  style={{ color: isToday ? 'var(--accent-text)' : 'var(--text-muted)' }}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 28-Day Heatmap Grid */}
      <div className="mf-surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Calendar className="w-4 h-4" style={{ color: 'var(--break-accent)' }} />
              <span>Mapa de constancia (28 días)</span>
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Sesiones por día y días protegidos con escudo de racha
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Menos</span>
            <div className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--bg-surface-muted)' }} />
            <div className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--accent-soft)' }} />
            <div className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--accent-soft-border)' }} />
            <div className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--accent)' }} />
            <span>Más</span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 pt-2">
          {heatmapDays.map((d) => {
            let bg = 'var(--bg-surface-muted)';
            let fg = 'var(--text-muted)';
            let border = '1px solid transparent';

            if (d.level === 1) {
              bg = 'var(--accent-soft)';
              fg = 'var(--accent-text)';
            } else if (d.level === 2) {
              bg = 'var(--accent-soft-border)';
              fg = 'var(--text-primary)';
            } else if (d.level === 3) {
              bg = 'var(--accent)';
              fg = 'var(--accent-contrast)';
            } else if (d.isFrozen) {
              bg = 'var(--long-soft)';
              fg = 'var(--long-accent)';
              border = '1px solid var(--border-strong)';
            }

            if (d.date === todayStr) {
              border = '1.5px solid var(--accent)';
            }

            return (
              <div
                key={d.date}
                className="h-9 flex items-center justify-center text-xs mf-timer-digits font-semibold transition-transform hover:scale-105 cursor-pointer"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: bg,
                  color: fg,
                  border,
                }}
                title={`${d.date}: ${d.count} sesiones${d.isFrozen ? ' (escudo usado)' : ''}${d.goalReached ? ' · Meta alcanzada' : ''}`}
              >
                {d.isFrozen && d.count === 0 ? <Shield className="w-3.5 h-3.5" /> : d.count > 0 ? d.count : '·'}
              </div>
            );
          })}
        </div>

        {topCategories.length > 0 && (
          <div className="mt-5 pt-4 border-t flex flex-wrap items-center gap-x-4 gap-y-2 text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Por categoría:</span>
            {topCategories.map(([cat, count], idx) => (
              <span key={cat} className="inline-flex items-center gap-1.5">
                {idx > 0 && <span style={{ color: 'var(--text-muted)' }}>·</span>}
                <span>{cat}</span>
                <span className="mf-timer-digits font-bold" style={{ color: 'var(--accent-text)' }}>{count}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
