import React from 'react';
import { TimerSettings } from '../types';
import { Settings, Bell, Moon, Sun, Sparkles, Volume2 } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface SettingsModalProps {
  settings: TimerSettings;
  darkMode: boolean;
  onUpdateSettings: (settings: TimerSettings) => void;
  onToggleDarkMode: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  darkMode,
  onUpdateSettings,
  onToggleDarkMode,
  onClose,
}) => {
  const handleRequestPushPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification('🐾 ¡MichiFocus activado!', {
          body: '¡Miau! Las notificaciones suaves están listas para tus sesiones de enfoque.',
          icon: '/favicon.ico',
        });
        audioService.playSoftMeow('happy');
        onUpdateSettings({ ...settings, pushNotificationsEnabled: true });
      } else {
        alert('Las notificaciones no fueron autorizadas en el navegador.');
        onUpdateSettings({ ...settings, pushNotificationsEnabled: false });
      }
    } else {
      alert('Tu navegador no soporta notificaciones de escritorio.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Ajustes & Personalización
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personaliza tiempos, maullidos, notificaciones y tema
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Durations Configuration */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
              Duración de Intervalos (Minutos)
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Enfoque
                </span>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={settings.focusDuration}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      focusDuration: Math.max(1, parseInt(e.target.value) || 25),
                    })
                  }
                  className="w-full text-base font-bold font-mono text-slate-900 dark:text-white bg-transparent focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Descanso Corto
                </span>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={settings.shortBreakDuration}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      shortBreakDuration: Math.max(1, parseInt(e.target.value) || 5),
                    })
                  }
                  className="w-full text-base font-bold font-mono text-slate-900 dark:text-white bg-transparent focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  Descanso Largo
                </span>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.longBreakDuration}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      longBreakDuration: Math.max(1, parseInt(e.target.value) || 15),
                    })
                  }
                  className="w-full text-base font-bold font-mono text-slate-900 dark:text-white bg-transparent focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Toggles: Auto-start */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  Iniciar descansos automáticamente
                </span>
                <span className="text-xs text-slate-400">
                  Comienza el temporizador de descanso al terminar un pomodoro
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoStartBreaks}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoStartBreaks: e.target.checked })
                }
                className="w-5 h-5 rounded accent-pink-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  Iniciar enfoque automáticamente
                </span>
                <span className="text-xs text-slate-400">
                  Comienza la siguiente sesión de enfoque al terminar un descanso
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoStartFocus}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, autoStartFocus: e.target.checked })
                }
                className="w-5 h-5 rounded accent-pink-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Push Notifications Configuration */}
          <div className="p-4 rounded-2xl bg-pink-50/50 dark:bg-pink-950/20 border border-pink-200/60 dark:border-pink-900/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Notificaciones Push en Navegador
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestPushPermission}
                className="px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs shadow-xs transition-colors"
              >
                Activar Permisos
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Recibe avisos suaves y maullidos cuando termine cada intervalo, incluso si estás en otra ventana.
            </p>
          </div>

          {/* Theme Switcher: Dark Mode ("Noche Michi") */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {darkMode ? (
                <Moon className="w-5 h-5 text-indigo-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <div>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                  Modo Noche Michi
                </span>
                <span className="text-xs text-slate-400">
                  Paleta nocturna descansada para sesiones nocturnas
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                darkMode
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {darkMode ? 'Activado' : 'Desactivado'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Guardar y Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
