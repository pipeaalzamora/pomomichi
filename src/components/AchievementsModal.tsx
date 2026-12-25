import React from 'react';
import { Achievement } from '../types';
import { Trophy, CheckCircle, Lock } from 'lucide-react';

interface AchievementsModalProps {
  achievements: Achievement[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievements,
  onClose,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="mf-surface max-w-lg w-full p-6 shadow-2xl relative max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 flex items-center justify-center"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: 'var(--streak-soft)',
                color: 'var(--streak-accent)',
              }}
            >
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <span>Logros</span>
                <span className="text-xs font-semibold mf-timer-digits" style={{ color: 'var(--text-muted)' }}>
                  · {unlockedCount}/{achievements.length}
                </span>
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Desbloquea medallas completando rachas y sesiones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mf-control w-8 h-8 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {achievements.map((ach) => {
            const percent = Math.min(100, Math.round((ach.progress / ach.maxProgress) * 100));

            return (
              <div
                key={ach.id}
                className="p-4 border flex items-start gap-3.5"
                style={{
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: ach.unlocked ? 'var(--streak-soft)' : 'var(--bg-surface-muted)',
                  borderColor: ach.unlocked ? 'var(--streak-border)' : 'var(--border-subtle)',
                }}
              >
                <div
                  className="w-11 h-11 flex items-center justify-center text-xl shrink-0"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: ach.unlocked ? 'var(--streak-accent)' : 'var(--bg-surface)',
                    color: ach.unlocked ? '#FFFFFF' : 'var(--text-muted)',
                  }}
                >
                  {ach.unlocked ? ach.icon : <Lock className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {ach.title}
                    </h4>
                    {ach.unlocked ? (
                      <span
                        className="text-[11px] font-bold flex items-center gap-1 shrink-0"
                        style={{ color: 'var(--streak-accent)' }}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Hecho
                      </span>
                    ) : (
                      <span className="text-[11px] mf-timer-digits shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {ach.progress}/{ach.maxProgress}
                      </span>
                    )}
                  </div>

                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {ach.description}
                  </p>

                  {!ach.unlocked && (
                    <div
                      className="w-full h-1.5 rounded-full mt-2 overflow-hidden"
                      style={{ backgroundColor: 'var(--track-ring)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: 'var(--streak-accent)',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t flex justify-end" style={{ borderColor: 'var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="mf-btn-primary px-5 py-2 text-xs font-bold">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
