import React from 'react';
import { DailyStat, Task } from '../types';
import { Clock, Flame, Award, CheckCircle2, TrendingUp, Calendar, Zap } from 'lucide-react';

interface ProductivityStatsProps {
  dailyHistory: Record<string, DailyStat>;
  completedPomodorosTotal: number;
  completedTasksTotal: number;
  currentStreakDays: number;
  bestStreakDays: number;
  tasks: Task[];
}

export const ProductivityStats: React.FC<ProductivityStatsProps> = ({
  dailyHistory,
  completedPomodorosTotal,
  completedTasksTotal,
  currentStreakDays,
  bestStreakDays,
  tasks,
}) => {
  // Calculate total focus minutes across all time
  const totalFocusMinutes = Object.values(dailyHistory).reduce(
    (acc, cur) => acc + (cur.focusMinutes || 0),
    0
  );

  // Compute last 7 days metrics
  const last7Days: { label: string; date: string; minutes: number; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('es-ES', { weekday: 'short' });
    const stat = dailyHistory[dateStr];
    last7Days.push({
      label: dayLabel.toUpperCase(),
      date: dateStr,
      minutes: stat?.focusMinutes || 0,
      count: stat?.completedPomodoros || 0,
    });
  }

  const maxMinutesInWeek = Math.max(1, ...last7Days.map((d) => d.minutes));

  // Compute 28-day activity heatmap grid (4 weeks of 7 days)
  const heatmapDays: { date: string; count: number; level: number }[] = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const count = dailyHistory[dateStr]?.completedPomodoros || 0;
    let level = 0;
    if (count >= 1 && count <= 2) level = 1;
    else if (count >= 3 && count <= 5) level = 2;
    else if (count > 5) level = 3;

    heatmapDays.push({ date: dateStr, count, level });
  }

  // Category breakdown
  const categoryCounts: Record<string, number> = {};
  tasks.forEach((t) => {
    categoryCounts[t.category] = (categoryCounts[t.category] || 0) + (t.completed ? 1 : 0);
  });

  // Feline Productivity Rank
  let rankTitle = 'Gatito Aprendiz';
  let rankEmoji = '🐾';
  if (completedPomodorosTotal >= 20) {
    rankTitle = 'Emperador del Enfoque';
    rankEmoji = '👑';
  } else if (completedPomodorosTotal >= 10) {
    rankTitle = 'Gran Sabio de Bigotes';
    rankEmoji = '🧙‍♂️';
  } else if (completedPomodorosTotal >= 5) {
    rankTitle = 'Michi Concentrado';
    rankEmoji = '⭐';
  }

  return (
    <div className="w-full space-y-6">
      {/* Top 4 KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Focus Time */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-semibold">Tiempo de Enfoque</span>
            <Clock className="w-4 h-4 text-pink-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {Math.floor(totalFocusMinutes / 60)}h {totalFocusMinutes % 60}m
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Acumulado total
            </span>
          </div>
        </div>

        {/* Metric 2: Completed Pomodoros */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-semibold">Sesiones Michi</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {completedPomodorosTotal}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Pomodoros de 25m
            </span>
          </div>
        </div>

        {/* Metric 3: Current Streak */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-semibold">Racha Diaria</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-orange-500 dark:text-orange-400 font-mono tabular-nums flex items-center gap-1.5">
              <span>{currentStreakDays}</span>
              <span className="text-base font-sans font-medium text-slate-500">días</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Récord: {bestStreakDays} días seguidos
            </span>
          </div>
        </div>

        {/* Metric 4: Tasks Done & Rank */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-xs font-semibold">Rango Felino</span>
            <Award className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
              <span>{rankEmoji}</span>
              <span className="truncate">{rankTitle}</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block font-mono tabular-nums">
              {completedTasksTotal} tareas terminadas
            </span>
          </div>
        </div>
      </div>

      {/* 7-Day Focus Bar Chart */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-pink-500" />
              <span>Actividad de los Últimos 7 Días</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Minutos de enfoque registrados por día
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            Total semana: {last7Days.reduce((a, c) => a + c.minutes, 0)} min
          </span>
        </div>

        {/* Bar Chart Container */}
        <div className="h-44 flex items-end justify-between gap-2 sm:gap-4 pt-6 px-2">
          {last7Days.map((day) => {
            const heightPercent = Math.max(8, (day.minutes / maxMinutesInWeek) * 100);
            const isToday = day.date === new Date().toISOString().split('T')[0];

            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                {/* Tooltip value */}
                <span className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  {day.minutes}m
                </span>

                {/* Animated bar */}
                <div className="w-full max-w-[42px] bg-slate-100 dark:bg-slate-800 rounded-xl relative overflow-hidden flex items-end h-full">
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-xl transition-all duration-500 ${
                      isToday
                        ? 'bg-gradient-to-t from-pink-500 to-rose-400 shadow-xs'
                        : 'bg-gradient-to-t from-pink-300 to-pink-200 dark:from-pink-900/60 dark:to-pink-700/60'
                    }`}
                  />
                </div>

                {/* Day label */}
                <span
                  className={`text-[11px] font-semibold tracking-wider ${
                    isToday
                      ? 'text-pink-600 dark:text-pink-400 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 28-Day Consistency Heatmap Grid */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" />
              <span>Mapa de Calor de Constancia (Últimas 4 Semanas)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cada cuadro representa tu constancia diaria en el santuario
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>Menos</span>
            <div className="w-2.5 h-2.5 rounded-xs bg-slate-100 dark:bg-slate-800" />
            <div className="w-2.5 h-2.5 rounded-xs bg-pink-200 dark:bg-pink-900/60" />
            <div className="w-2.5 h-2.5 rounded-xs bg-pink-400 dark:bg-pink-700" />
            <div className="w-2.5 h-2.5 rounded-xs bg-pink-600 dark:bg-pink-500" />
            <span>Más</span>
          </div>
        </div>

        {/* 4x7 grid */}
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 pt-2">
          {heatmapDays.map((d) => {
            const levelBg = {
              0: 'bg-slate-100 dark:bg-slate-800/80 text-transparent',
              1: 'bg-pink-200 dark:bg-pink-900/60 text-pink-700 dark:text-pink-200',
              2: 'bg-pink-400 dark:bg-pink-600 text-white',
              3: 'bg-pink-600 dark:bg-pink-500 text-white font-bold',
            }[d.level];

            return (
              <div
                key={d.date}
                className={`h-9 rounded-xl flex items-center justify-center text-xs font-mono tabular-nums transition-transform hover:scale-110 cursor-pointer ${levelBg}`}
                title={`${d.date}: ${d.count} sesiones de pomodoro completadas`}
              >
                {d.count > 0 ? d.count : '·'}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
