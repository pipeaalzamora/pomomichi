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
  toggleTheme: 'Alternar modo oscuro',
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="mf-surface max-w-md w-full p-6 shadow-2xl relative">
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
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                Atajos de Teclado
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Personaliza tus teclas rápidas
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

        <div className="mt-4 space-y-2.5">
          {(Object.keys(shortcuts) as Array<keyof KeyboardShortcuts>).map((key) => {
            const isListening = listeningKey === key;
            const currentVal = shortcuts[key];

            return (
              <div
                key={key}
                className="mf-surface-muted p-3 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {SHORTCUT_LABELS[key]}
                </span>

                <button
                  type="button"
                  onClick={() => setListeningKey(isListening ? null : key)}
                  className="px-3 py-1.5 font-mono text-xs font-bold border transition-colors whitespace-nowrap"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: isListening ? 'var(--accent)' : 'var(--bg-surface)',
                    borderColor: isListening ? 'var(--accent)' : 'var(--border-strong)',
                    color: isListening ? 'var(--accent-contrast)' : 'var(--text-primary)',
                  }}
                >
                  {isListening ? 'Presiona una tecla...' : currentVal.toUpperCase()}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => onUpdateShortcuts(DEFAULT_SHORTCUTS)}
            className="text-xs font-semibold flex items-center gap-1.5 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer</span>
          </button>

          <button type="button" onClick={onClose} className="mf-btn-primary px-5 py-2 text-xs font-bold">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};
