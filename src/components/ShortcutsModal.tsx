import React, { useState, useEffect } from 'react';
import { KeyboardShortcuts } from '../types';
import { Keyboard, RotateCcw } from 'lucide-react';

interface ShortcutsModalProps {
  shortcuts: KeyboardShortcuts;
  onUpdateShortcuts: (updated: KeyboardShortcuts) => void;
  onClose: () => void;
}

const SHORTCUT_LABELS: Record<keyof KeyboardShortcuts, string> = {
  toggleTimer: 'Iniciar / Pausar temporizador',
  skipSession: 'Saltar al siguiente intervalo',
  resetTimer: 'Reiniciar sesión actual',
  toggleMute: 'Silenciar / Activar sonidos',
  quickTask: 'Abrir lista de tareas rápidas',
  toggleTheme: 'Alternar Modo Noche / Pastel',
};

const DEFAULT_SHORTCUTS: KeyboardShortcuts = {
  toggleTimer: 'Space',
  skipSession: 's',
  resetTimer: 'r',
  toggleMute: 'm',
  quickTask: 't',
  toggleTheme: 'd',
};

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  shortcuts,
  onUpdateShortcuts,
  onClose,
}) => {
  const [listeningKey, setListeningKey] = useState<keyof KeyboardShortcuts | null>(null);

  useEffect(() => {
    if (!listeningKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      let keyName = e.key;
      if (e.code === 'Space' || keyName === ' ') {
        keyName = 'Space';
      } else {
        keyName = keyName.toLowerCase();
      }

      onUpdateShortcuts({
        ...shortcuts,
        [listeningKey]: keyName,
      });
      setListeningKey(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [listeningKey, shortcuts, onUpdateShortcuts]);

  const handleResetDefaults = () => {
    onUpdateShortcuts(DEFAULT_SHORTCUTS);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Atajos de Teclado
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personaliza las teclas rápidas para operar sin tocar el ratón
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

        {/* Shortcuts list */}
        <div className="mt-4 space-y-2.5">
          {(Object.keys(shortcuts) as Array<keyof KeyboardShortcuts>).map((key) => {
            const isListening = listeningKey === key;
            const currentVal = shortcuts[key];

            return (
              <div
                key={key}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {SHORTCUT_LABELS[key]}
                </span>

                <button
                  onClick={() => setListeningKey(isListening ? null : key)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all shadow-xs ${
                    isListening
                      ? 'bg-purple-600 text-white animate-pulse'
                      : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 hover:border-purple-400'
                  }`}
                  title="Haz clic para reasignar"
                >
                  {isListening ? 'Presiona una tecla...' : currentVal.toUpperCase()}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer with Reset */}
        <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={handleResetDefaults}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer valores</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};
