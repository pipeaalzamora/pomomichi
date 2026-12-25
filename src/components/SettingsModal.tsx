import React, { useState } from 'react';
import { TimerSettings, ThemeProfile } from '../types';
import { Settings, Bell, Moon, Sun, Shield, Target, Sparkles, Compass, Check } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface SettingsModalProps {
  settings: TimerSettings;
  darkMode: boolean;
  themeProfile: ThemeProfile;
  dailyGoalPomodoros: number;
  streakFreezes: number;
  onUpdateSettings: (settings: TimerSettings) => void;
  onToggleDarkMode: () => void;
  onChangeThemeProfile: (profile: ThemeProfile) => void;
  onChangeDailyGoal: (goal: number) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  darkMode,
  themeProfile,
  dailyGoalPomodoros,
  streakFreezes,
  onUpdateSettings,
  onToggleDarkMode,
  onChangeThemeProfile,
  onChangeDailyGoal,
  onClose,
}) => {
  const [notice, setNotice] = useState<string | null>(null);

  const handleRequestPushPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification('MichiFocus activado', {
          body: 'Las notificaciones suaves están listas para tus sesiones de enfoque.',
        });
        audioService.playSoftMeow('happy');
        onUpdateSettings({ ...settings, pushNotificationsEnabled: true });
        setNotice('Notificaciones activadas en este navegador.');
      } else {
        onUpdateSettings({ ...settings, pushNotificationsEnabled: false });
        setNotice('No se otorgó permiso de notificaciones en el navegador.');
      }
    } else {
      setNotice('Este navegador no soporta notificaciones de escritorio.');
    }
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="mf-surface max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 flex items-center justify-center"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
            >
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                Ajustes & Diseño
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Elige tu estilo visual, meta diaria de racha y tiempos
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

        <div className="mt-5 space-y-5">
          {/* Dual Theme Selector: Mujer vs Hombre */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: 'var(--text-muted)' }}>
              Diseño visual (Mujer / Hombre)
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeThemeProfile('mujer')}
                className="p-3.5 border text-left transition-all relative"
                style={{
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: themeProfile === 'mujer' ? 'rgba(220, 74, 125, 0.10)' : 'var(--bg-surface-muted)',
                  borderColor: themeProfile === 'mujer' ? '#DC4A7D' : 'var(--border-subtle)',
                }}
              >
                {themeProfile === 'mujer' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#DC4A7D] text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-4 h-4 text-[#DC4A7D]" />
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Mujer</span>
                </div>
                <p className="text-[11px] leading-snug mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                  Sakura Pastel: acogedor, bordes suaves y tonos cálidos.
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-2 rounded-full bg-[#FFF7F5] border border-[#F2DCE1]" />
                  <span className="w-5 h-2 rounded-full bg-[#DC4A7D]" />
                  <span className="w-5 h-2 rounded-full bg-[#1E9E7A]" />
                  <span className="w-5 h-2 rounded-full bg-[#7456C8]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onChangeThemeProfile('hombre')}
                className="p-3.5 border text-left transition-all relative"
                style={{
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: themeProfile === 'hombre' ? 'rgba(29, 78, 216, 0.10)' : 'var(--bg-surface-muted)',
                  borderColor: themeProfile === 'hombre' ? '#1D4ED8' : 'var(--border-subtle)',
                }}
              >
                {themeProfile === 'hombre' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-md bg-[#1D4ED8] text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="flex items-center gap-1.5 mb-2">
                  <Compass className="w-4 h-4 text-[#1D4ED8]" />
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Hombre</span>
                </div>
                <p className="text-[11px] leading-snug mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                  Grafito & Acero: preciso, sobrio y números monoespaciados.
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-2 rounded-xs bg-[#0B1018] border border-[#32445E]" />
                  <span className="w-5 h-2 rounded-xs bg-[#1D4ED8]" />
                  <span className="w-5 h-2 rounded-xs bg-[#047857]" />
                  <span className="w-5 h-2 rounded-xs bg-[#334155]" />
                </div>
              </button>
            </div>
          </div>

          {/* Daily Streak Goal & Shields */}
          <div className="pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="mf-surface-muted p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Target className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div className="min-w-0">
                  <span className="text-xs font-bold block" style={{ color: 'var(--text-primary)' }}>
                    Meta diaria
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Pomodoros por día
                  </span>
                </div>
              </div>
              <input
                type="number"
                min={1}
                max={12}
                value={dailyGoalPomodoros}
                onChange={(e) => {
                  const val = Math.min(12, Math.max(1, parseInt(e.target.value, 10) || 1));
                  onChangeDailyGoal(val);
                }}
                className="w-14 px-2 py-1 text-center font-bold mf-timer-digits border focus:outline-none"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="mf-surface-muted p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Shield className="w-4 h-4 shrink-0" style={{ color: 'var(--long-accent)' }} />
                <div className="min-w-0">
                  <span className="text-xs font-bold block" style={{ color: 'var(--text-primary)' }}>
                    Escudos de racha
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    +1 cada 7 días
                  </span>
                </div>
              </div>
              <span className="text-sm font-extrabold mf-timer-digits" style={{ color: 'var(--text-primary)' }}>
                {streakFreezes}/3
              </span>
            </div>
          </div>

          {/* Durations Configuration */}
          <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
              Duración de intervalos (minutos)
            </h4>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Enfoque', key: 'focusDuration' as const, max: 90, def: 25 },
                { label: 'Descanso corto', key: 'shortBreakDuration' as const, max: 30, def: 5 },
                { label: 'Descanso largo', key: 'longBreakDuration' as const, max: 60, def: 15 },
              ].map((item) => (
                <div key={item.key} className="mf-surface-muted p-3">
                  <span className="text-[11px] font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    {item.label}
                  </span>
                  <input
                    type="number"
                    min="1"
                    max={item.max}
                    value={settings[item.key]}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        [item.key]: Math.max(1, Math.min(item.max, parseInt(e.target.value, 10) || item.def)),
                      })
                    }
                    className="w-full text-base font-bold mf-timer-digits bg-transparent focus:outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Auto-start toggles */}
          <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="text-sm font-semibold block" style={{ color: 'var(--text-primary)' }}>
                  Iniciar descansos automáticamente
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Arranca el descanso al terminar una sesión
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoStartBreaks}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoStartBreaks: e.target.checked })
                }
                className="w-5 h-5 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="text-sm font-semibold block" style={{ color: 'var(--text-primary)' }}>
                  Iniciar enfoque automáticamente
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Vuelve al enfoque al terminar el descanso
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoStartFocus}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoStartFocus: e.target.checked })
                }
                className="w-5 h-5 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
            </label>
          </div>

          {/* Push Notifications */}
          <div
            className="p-4 border space-y-2.5"
            style={{
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-soft-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Notificaciones en navegador
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestPushPermission}
                className="mf-btn-primary px-3 py-1.5 font-bold text-xs whitespace-nowrap"
              >
                {settings.pushNotificationsEnabled ? 'Activas' : 'Activar'}
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Recibe avisos suaves y maullidos cuando termine cada intervalo.
            </p>
            {notice && (
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                {notice}
              </p>
            )}
          </div>

          {/* Dark Mode */}
          <div className="pt-4 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2.5">
              {darkMode ? (
                <Moon className="w-5 h-5" style={{ color: 'var(--long-accent)' }} />
              ) : (
                <Sun className="w-5 h-5" style={{ color: 'var(--streak-accent)' }} />
              )}
              <div>
                <span className="text-sm font-semibold block" style={{ color: 'var(--text-primary)' }}>
                  Modo oscuro
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Compatible con los diseños Mujer y Hombre
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              className="px-3.5 py-1.5 text-xs font-bold border transition-colors"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: darkMode ? 'var(--accent)' : 'var(--bg-surface-muted)',
                borderColor: darkMode ? 'var(--accent)' : 'var(--border-subtle)',
                color: darkMode ? 'var(--accent-contrast)' : 'var(--text-primary)',
              }}
            >
              {darkMode ? 'Activado' : 'Desactivado'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-3 border-t flex justify-end" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={onClose}
            className="mf-btn-primary px-5 py-2 text-xs font-bold"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
