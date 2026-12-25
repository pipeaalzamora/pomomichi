import React, { useState, useEffect } from 'react';
import { AppState } from '../types';
import { StorageService } from '../services/storageService';
import { Cloud, Wifi, Download, Upload, Copy, Check, ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';

interface CloudSyncModalProps {
  appState: AppState;
  peerCount: number;
  onUpdateRoomCode: (newRoomCode: string) => void;
  onRestoreState: (restoredState: AppState) => void;
  onClose: () => void;
}

interface BackupItem {
  id: string;
  timestamp: number;
  label: string;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  appState,
  peerCount,
  onUpdateRoomCode,
  onRestoreState,
  onClose,
}) => {
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const fetchBackups = async () => {
    try {
      setLoadingBackups(true);
      const res = await fetch(`/api/backup/list/${encodeURIComponent(appState.roomCode)}`);
      const data = await res.json();
      if (data.backups) {
        setBackups(data.backups);
      }
    } catch {
      // ignore
    } finally {
      setLoadingBackups(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, [appState.roomCode]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(appState.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;
    onUpdateRoomCode(clean);
    setInputCode('');
  };

  const handleCreateNewRoom = () => {
    const newCode = `MICHI-${Math.floor(1000 + Math.random() * 9000)}`;
    onUpdateRoomCode(newCode);
  };

  const handleManualBackup = () => {
    StorageService.saveAutoBackup(appState, 'Copia de seguridad manual');
    setBackupMessage('¡Copia de seguridad creada con éxito en la nube y localmente!');
    setTimeout(() => setBackupMessage(null), 3000);
    fetchBackups();
  };

  const handleRestoreBackup = async (backupId: string) => {
    try {
      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: appState.roomCode, backupId }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        onRestoreState(data.data);
        setBackupMessage('¡Datos restaurados con éxito!');
        setTimeout(() => setBackupMessage(null), 3000);
      }
    } catch (e) {
      console.warn('Restore failed', e);
    }
  };

  const handleExportJSON = () => {
    StorageService.exportJSON(appState);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const restored = await StorageService.importJSON(file);
      onRestoreState(restored);
      setBackupMessage('¡Copia de seguridad restaurada desde el archivo!');
      setTimeout(() => setBackupMessage(null), 3000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al importar el archivo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Sincronización en la Nube & Copias
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Conecta múltiples dispositivos en tiempo real y protege tu colección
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

        {backupMessage && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>{backupMessage}</span>
          </div>
        )}

        {/* Real-time Room Sync Section */}
        <div className="mt-5 space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/60 to-purple-50/60 dark:from-indigo-950/20 dark:to-purple-950/20 border border-indigo-200/60 dark:border-indigo-900/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">
                Tu Sala de Sincronización
              </span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Wifi className="w-3.5 h-3.5 animate-pulse" />
                <span>{peerCount > 1 ? `${peerCount} dispositivos en vivo` : '1 dispositivo'}</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3 rounded-xl border border-indigo-100 dark:border-slate-700">
              <span className="font-mono text-lg font-black tracking-widest text-slate-900 dark:text-white">
                {appState.roomCode}
              </span>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '¡Copiado!' : 'Copiar Código'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Introduce este código en tu teléfono, tablet u otra pestaña para que tu temporizador y michis se sincronicen al instante.
            </p>
          </div>

          {/* Join another room */}
          <form onSubmit={handleJoinRoom} className="flex items-center gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Ingresa un código (ej. MICHI-1234)..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 uppercase tracking-wider font-mono placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={!inputCode.trim()}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs transition-all shadow-xs"
            >
              Conectar
            </button>
            <button
              type="button"
              onClick={handleCreateNewRoom}
              className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs"
              title="Generar nueva sala privada"
            >
              Nueva
            </button>
          </form>

          {/* Automatic Backup Section */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Copia de Seguridad Automática
                </h4>
              </div>
              <button
                onClick={handleManualBackup}
                className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline"
              >
                Crear copia ahora
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tus sesiones, tareas y michis desbloqueados se respaldan automáticamente de forma continua.
            </p>

            {/* List of recent cloud snapshots */}
            <div className="mt-3 space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {loadingBackups ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  Cargando copias...
                </div>
              ) : backups.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  No hay copias previas guardadas en esta sala. Haz clic en &ldquo;Crear copia ahora&rdquo; para generar la primera.
                </div>
              ) : (
                backups.slice(0, 5).map((b) => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        {b.label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(b.timestamp).toLocaleString('es-ES', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRestoreBackup(b.id)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-[11px] font-bold"
                    >
                      Restaurar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Export / Import File Section */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.json)</span>
            </button>

            <label className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer text-center">
              <Upload className="w-3.5 h-3.5" />
              <span>Importar (.json)</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
