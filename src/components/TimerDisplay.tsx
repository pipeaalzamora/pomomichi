import React from 'react';
import { SessionType, CatAvatar, Task, ThemeProfile } from '../types';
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
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  themeProfile: ThemeProfile;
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
  focusDuration,
  shortBreakDuration,
  longBreakDuration,
  themeProfile,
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

  const sessionTheme = {
    focus: {
      ring: 'var(--accent)',
      glow: 'var(--accent-glow)',
      soft: 'var(--accent-soft)',
      contrast: 'var(--accent-contrast)',
      mood: 'focusing' as const,
      label: themeProfile === 'hombre' ? 'Enfoque Profundo' : 'Enfoque Michi',
    },
    shortBreak: {
      ring: 'var(--break-accent)',
      glow: 'var(--break-glow)',
      soft: 'var(--break-soft)',
      contrast: '#FFFFFF',
      mood: 'sleeping' as const,
      label: 'Descanso Corto',
    },
    longBreak: {
      ring: 'var(--long-accent)',
      glow: 'var(--long-glow)',
      soft: 'var(--long-soft)',
      contrast: '#FFFFFF',
      mood: 'sleeping' as const,
      label: 'Descanso Largo',
    },
  }[sessionType];

  const isHombre = themeProfile === 'hombre';
  const filledSteps = cycleCount % 4 || (cycleCount > 0 && cycleCount % 4 === 0 ? 4 : 0);

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto">
      {/* Session Type Segmented Selector */}
      <div
        className="mf-surface flex items-center gap-1 p-1.5 shadow-xs mb-7"
        style={{ borderRadius: 'var(--radius-control)' }}
      >
        <button
          type="button"
          onClick={() => onSelectSessionType('focus')}
          className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
          style={{
            borderRadius: 'var(--radius-chip)',
            backgroundColor: sessionType === 'focus' ? 'var(--accent)' : 'transparent',
            color: sessionType === 'focus' ? 'var(--accent-contrast)' : 'var(--text-secondary)',
          }}
        >
          {isHombre ? 'Enfoque' : 'Enfoque'} ({focusDuration}m)
        </button>
        <button
          type="button"
          onClick={() => onSelectSessionType('shortBreak')}
          className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
          style={{
            borderRadius: 'var(--radius-chip)',
            backgroundColor: sessionType === 'shortBreak' ? 'var(--break-accent)' : 'transparent',
            color: sessionType === 'shortBreak' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          Corto ({shortBreakDuration}m)
        </button>
        <button
          type="button"
          onClick={() => onSelectSessionType('longBreak')}
          className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap"
          style={{
            borderRadius: 'var(--radius-chip)',
            backgroundColor: sessionType === 'longBreak' ? 'var(--long-accent)' : 'transparent',
            color: sessionType === 'longBreak' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          Largo ({longBreakDuration}m)
        </button>
      </div>

      {/* Main Circular Timer Display */}
      <div className="relative flex items-center justify-center w-80 h-80 sm:w-[340px] sm:h-[340px]">
        {/* Ambient Glow */}
        <div
          className="absolute inset-5 rounded-full blur-2xl transition-all duration-700"
          style={{ backgroundColor: sessionTheme.glow }}
        />

        {/* Circular Progress SVG */}
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 320 320">
          <circle
            cx="160"
            cy="160"
            r={radius}
            strokeWidth={isHombre ? '8' : '11'}
            fill="transparent"
            style={{ stroke: 'var(--track-ring)' }}
          />
          <circle
            cx="160"
            cy="160"
            r={radius}
            strokeWidth={isHombre ? '8' : '11'}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap={isHombre ? 'butt' : 'round'}
            fill="transparent"
            className="transition-all duration-500 ease-linear"
            style={{ stroke: sessionTheme.ring }}
          />
        </svg>

        {/* Interior Container */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <div className="mb-2">
            <CatAvatarRenderer
              cat={activeCat}
              size="hero"
              mood={isRunning ? sessionTheme.mood : 'normal'}
              className="drop-shadow-sm"
            />
          </div>

          <div
            className="mf-timer-digits text-4xl sm:text-5xl font-extrabold"
            style={{ color: 'var(--text-primary)' }}
          >
            {formattedTime}
          </div>

          {/* Cycle progress indicator */}
          <div className="flex items-center gap-2 mt-2.5">
            {[1, 2, 3, 4].map((step) => {
              const active = step <= filledSteps;
              if (isHombre) {
                return (
                  <span
                    key={step}
                    className="h-1.5 w-5 rounded-xs transition-all"
                    style={{
                      backgroundColor: active ? sessionTheme.ring : 'var(--track-ring)',
                    }}
                    title={`Ciclo ${step} de 4`}
                  />
                );
              }
              return (
                <span
                  key={step}
                  className="text-xs transition-all"
                  style={{
                    opacity: active ? 1 : 0.25,
                    transform: active ? 'scale(1.12)' : 'scale(1)',
                  }}
                  title={`Pomodoro ${step} de 4 en este ciclo`}
                >
                  🐾
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tactile Timer Controls */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 mt-7">
        <button
          type="button"
          onClick={() => onAdjustTime(-300)}
          className="mf-control w-11 h-11 flex items-center justify-center active:scale-95"
          title="Restar 5 minutos"
        >
          <Minus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onResetTimer}
          className="mf-control w-12 h-12 flex items-center justify-center active:scale-95"
          title="Reiniciar temporizador"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleTimer}
          className="px-8 h-14 font-bold text-base flex items-center gap-2.5 transition-all active:scale-95 whitespace-nowrap"
          style={{
            borderRadius: 'var(--radius-control)',
            backgroundColor: isRunning ? 'var(--streak-accent)' : 'var(--accent)',
            color: isRunning ? '#FFFFFF' : 'var(--accent-contrast)',
            boxShadow: `0 10px 24px -10px var(--accent-shadow)`,
          }}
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

        <button
          type="button"
          onClick={onSkipSession}
          className="mf-control w-12 h-12 flex items-center justify-center active:scale-95"
          title="Saltar al siguiente intervalo"
        >
          <SkipForward className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onAdjustTime(300)}
          className="mf-control w-11 h-11 flex items-center justify-center active:scale-95"
          title="Sumar 5 minutos"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Active Focus Task Card */}
      <div className="mf-surface w-full mt-7 p-4 flex items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCompleteActiveTask}
            disabled={!activeTask || activeTask.completed}
            className="w-7 h-7 flex items-center justify-center border transition-colors shrink-0 disabled:opacity-50"
            style={{
              borderRadius: 'var(--radius-chip)',
              backgroundColor: activeTask?.completed ? 'var(--break-accent)' : 'transparent',
              borderColor: activeTask?.completed ? 'var(--break-accent)' : 'var(--border-strong)',
              color: activeTask?.completed ? '#FFFFFF' : 'var(--text-muted)',
            }}
            title="Marcar tarea como completada"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <span
              className="text-[11px] font-bold uppercase tracking-wider block"
              style={{ color: 'var(--text-muted)' }}
            >
              Tarea en foco
            </span>
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {activeTask ? activeTask.title : 'Ninguna tarea seleccionada'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTasksModal}
          className="text-xs font-bold px-3 py-1.5 transition-colors whitespace-nowrap shrink-0 hover:opacity-85"
          style={{
            borderRadius: 'var(--radius-chip)',
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent-text)',
          }}
        >
          {activeTask ? 'Cambiar' : 'Elegir tarea'}
        </button>
      </div>
    </div>
  );
};
