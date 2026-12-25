import React from 'react';
import { SessionType, CatAvatar, Task } from '../types';
import { CatAvatarRenderer } from './CatAvatarRenderer';
import { Play, Pause, SkipForward, RotateCcw, Plus, Minus, CheckCircle2 } from 'lucide-react';

interface TimerDisplayProps {
  sessionType: SessionType;
  timeLeft: number;
  totalDuration: number;
  isRunning: boolean;
  activeCat: CatAvatar;
  activeTask: Task | null;
  cycleCount: number;
  onToggleTimer: () => void;
  onSkipSession: () => void;
  onResetTimer: () => void;
  onAdjustTime: (deltaSeconds: number) => void;
  onSelectSessionType: (type: SessionType) => void;
  onCompleteActiveTask?: () => void;
  onOpenTasksModal: () => void;
}

export const TimerDisplay: React.FC<TimerDisplayProps> = ({
  sessionType,
  timeLeft,
  totalDuration,
  isRunning,
  activeCat,
  activeTask,
  cycleCount,
  onToggleTimer,
  onSkipSession,
  onResetTimer,
  onAdjustTime,
  onSelectSessionType,
  onCompleteActiveTask,
  onOpenTasksModal,
}) => {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const progress = totalDuration > 0 ? (totalDuration - timeLeft) / totalDuration : 0;
  const radius = 135;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progress * circumference;

  const sessionColors = {
    focus: {
      ring: '#F472B6', // pastel pink
      bgLight: 'from-pink-50 to-orange-50',
      activeTab: 'bg-pink-500 text-white shadow-sm shadow-pink-500/20',
      tag: 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300',
      mood: 'focusing' as const,
    },
    shortBreak: {
      ring: '#34D399', // soft mint
      bgLight: 'from-emerald-50 to-teal-50',
      activeTab: 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20',
      tag: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      mood: 'sleeping' as const,
    },
    longBreak: {
      ring: '#818CF8', // cozy periwinkle lavender
      bgLight: 'from-indigo-50 to-purple-50',
      activeTab: 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/20',
      tag: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      mood: 'sleeping' as const,
    },
  }[sessionType];

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto">
      {/* Session Type Segmented Selector */}
      <div className="flex items-center gap-1.5 p-1.5 bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs backdrop-blur-md mb-8">
        <button
          onClick={() => onSelectSessionType('focus')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
            sessionType === 'focus'
              ? sessionColors.activeTab
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Enfoque Michi (25m)
        </button>
        <button
          onClick={() => onSelectSessionType('shortBreak')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
            sessionType === 'shortBreak'
              ? sessionColors.activeTab
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Descanso Corto (5m)
        </button>
        <button
          onClick={() => onSelectSessionType('longBreak')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap ${
            sessionType === 'longBreak'
              ? sessionColors.activeTab
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Descanso Largo (15m)
        </button>
      </div>

      {/* Main Circular Timer Display with Companion Cat Inside */}
      <div className="relative flex items-center justify-center w-80 h-80 sm:w-88 sm:h-88">
        {/* Ambient Glow */}
        <div
          className={`absolute inset-4 rounded-full opacity-35 blur-2xl transition-all duration-700 ${
            sessionType === 'focus'
              ? 'bg-pink-300 dark:bg-pink-900/30'
              : sessionType === 'shortBreak'
              ? 'bg-emerald-300 dark:bg-emerald-900/30'
              : 'bg-indigo-300 dark:bg-indigo-900/30'
          }`}
        />

        {/* Circular Progress SVG */}
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 320 320">
          {/* Background circle track */}
          <circle
            cx="160"
            cy="160"
            r={radius}
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth="10"
            fill="transparent"
          />
          {/* Animated progress circle */}
          <circle
            cx="160"
            cy="160"
            r={radius}
            stroke={sessionColors.ring}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-500 ease-linear"
          />
        </svg>

        {/* Interior Container: Kitten Avatar + Countdown */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          {/* Interactive Companion Cat */}
          <div className="mb-2">
            <CatAvatarRenderer
              cat={activeCat}
              size="hero"
              mood={isRunning ? sessionColors.mood : 'normal'}
              className="drop-shadow-sm"
            />
          </div>

          {/* Time digits with tabular numerals */}
          <div className="font-mono tabular-nums text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 drop-shadow-xs">
            {formattedTime}
          </div>

          {/* Cycle counter indicator (Paws) */}
          <div className="flex items-center gap-1.5 mt-2">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`text-xs transition-opacity ${
                  step <= (cycleCount % 4 || (cycleCount > 0 && cycleCount % 4 === 0 ? 4 : 0))
                    ? 'opacity-100 scale-110 text-pink-500 dark:text-pink-400'
                    : 'opacity-30 text-slate-400 dark:text-slate-600'
                }`}
                title={`Pomodoro ${step} de 4 en este ciclo`}
              >
                🐾
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Tactile Timer Controls */}
      <div className="flex items-center justify-center gap-4 mt-8">
        {/* Quick -5 min button */}
        <button
          onClick={() => onAdjustTime(-300)}
          className="w-11 h-11 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all shadow-xs"
          title="Restar 5 minutos"
        >
          <Minus className="w-4 h-4" />
        </button>

        {/* Reset Button */}
        <button
          onClick={onResetTimer}
          className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all shadow-xs"
          title="Reiniciar temporizador"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Big Primary Play/Pause CTA */}
        <button
          onClick={onToggleTimer}
          className={`px-8 h-14 rounded-2xl font-bold text-base flex items-center gap-3 text-white transition-all transform active:scale-95 shadow-md ${
            isRunning
              ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/25'
              : 'bg-pink-500 hover:bg-pink-600 shadow-pink-500/25'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-5 h-5 fill-current" />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-current ml-0.5" />
              <span>Comenzar</span>
            </>
          )}
        </button>

        {/* Skip to Next Session */}
        <button
          onClick={onSkipSession}
          className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all shadow-xs"
          title="Saltar al siguiente intervalo"
        >
          <SkipForward className="w-5 h-5" />
        </button>

        {/* Quick +5 min button */}
        <button
          onClick={() => onAdjustTime(300)}
          className="w-11 h-11 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all shadow-xs"
          title="Sumar 5 minutos"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Active Focus Task Card */}
      <div className="w-full mt-7 p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onCompleteActiveTask}
            disabled={!activeTask || activeTask.completed}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors shrink-0 ${
              activeTask?.completed
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
            }`}
            title="Marcar tarea como completada"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Tarea en foco
            </span>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
              {activeTask ? activeTask.title : 'Ninguna tarea seleccionada'}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenTasksModal}
          className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:text-pink-700 dark:hover:text-pink-300 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-950/40 hover:bg-pink-100 transition-colors whitespace-nowrap shrink-0"
        >
          {activeTask ? 'Cambiar' : 'Elegir Tarea'}
        </button>
      </div>
    </div>
  );
};
