import React, { useState, useEffect } from 'react';
import { AppState } from '../types';
import { StorageService } from '../services/storageService';
import { pushFullSnapshotToCloud } from '../services/firestoreService';
import { useAuth } from '../contexts/AuthContext';
import {
  Cloud,
  Wifi,
  Download,
  Upload,
  Copy,
  Check,
  ShieldCheck,
  LogIn,
  LogOut,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface CloudSyncModalProps {
  appState: AppState;
  peerCount: number;
  cloudSynced: boolean;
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
  cloudSynced,
  onUpdateRoomCode,
  onRestoreState,
  onClose,
}) => {
  const { user, isSigningIn, authError, signInWithGoogle, signOutUser } = useAuth();
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchBackups = async () => {
    try {
      setLoadingBackups(true);
      const res = await fetch(`/api/backup/list/${encodeURIComponent(appState.roomCode)}`);
      const data = await res.json();
      if (data.backups) setBackups(data.backups);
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

  const handlePushToFirestore = async () => {
    if (!user) return;
    setSyncingCloud(true);
    setErrorMessage(null);
    try {
      await pushFullSnapshotToCloud(user.uid, appState);
      setBackupMessage('Todos tus datos, rachas y gatitos se sincronizaron con Firestore.');
      setTimeout(() => setBackupMessage(null), 4000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'No se pudo sincronizar con Firestore.');
    } finally {
      setSyncingCloud(false);
    }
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
    setBackupMessage('Copia de seguridad creada correctamente.');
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
        setBackupMessage('Datos restaurados con éxito.');
        setTimeout(() => setBackupMessage(null), 3000);
      }
    } catch {
      setErrorMessage('No se pudo restaurar la copia seleccionada.');
    }
  };

  const handleExportJSON = () => {
    StorageService.exportJSON(appState);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const restored = await StorageService.importJSON(file);
      onRestoreState(restored);
      setBackupMessage('Copia de seguridad restaurada desde archivo JSON.');
      setTimeout(() => setBackupMessage(null), 3000);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Error al importar el archivo.');
    }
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
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                Nube & Copias de Seguridad
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Guarda tu progreso, rachas y gatitos en Firestore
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

        {backupMessage && (
          <div
            className="mt-4 p-3 border text-xs font-semibold flex items-center gap-2"
            style={{
              borderRadius: 'var(--radius-chip)',
              backgroundColor: 'var(--break-soft)',
              borderColor: 'var(--break-accent)',
              color: 'var(--break-accent)',
            }}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{backupMessage}</span>
          </div>
        )}

        {(errorMessage || authError) && (
          <div
            className="mt-4 p-3 border border-rose-500/40 bg-rose-500/10 text-xs font-semibold text-rose-500"
            style={{ borderRadius: 'var(--radius-chip)' }}
          >
            {errorMessage || authError}
          </div>
        )}

        <div className="mt-5 space-y-5">
          {/* Firebase Auth + Firestore Account Card */}
          <div
            className="p-4 border space-y-3"
            style={{
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-soft-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                Cuenta en la nube (Firestore)
              </span>
              {user && (
                <span
                  className="text-[11px] font-semibold flex items-center gap-1"
                  style={{ color: 'var(--break-accent)' }}
                >
                  <Check className="w-3.5 h-3.5" />
                  {cloudSynced ? 'Conectado' : 'Sincronizando'}
                </span>
              )}
            </div>

            {user ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Usuario'}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 object-cover shrink-0"
                        style={{ borderRadius: 'var(--radius-chip)' }}
                      />
                    ) : (
                      <div
                        className="w-10 h-10 flex items-center justify-center font-bold text-sm shrink-0"
                        style={{
                          borderRadius: 'var(--radius-chip)',
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        {(user.displayName || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {user.displayName || 'Usuario MichiFocus'}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {user.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handlePushToFirestore}
                    disabled={syncingCloud}
                    className="mf-btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {syncingCloud ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>Subir copia a Firestore</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => signOutUser()}
                    className="mf-control px-3 py-2 text-xs font-semibold flex items-center gap-1.5 text-rose-500"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Inicia sesión con Google para guardar automáticamente tus tareas, rachas, escudos, fotos de gatos y preferencias entre todos tus dispositivos.
                </p>
                <button
                  type="button"
                  onClick={() => signInWithGoogle()}
                  disabled={isSigningIn}
                  className="mf-btn-primary w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>Continuar con Google</span>
                </button>
              </div>
            )}
          </div>

          {/* Guest Multi-Device Room Sync */}
          <div className="mf-surface-muted p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Sala rápida (sin cuenta)
              </span>
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--break-accent)' }}>
                <Wifi className="w-3.5 h-3.5" />
                <span>{peerCount > 1 ? `${peerCount} en vivo` : '1 dispositivo'}</span>
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-3 p-3 border"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span className="mf-timer-digits text-base font-black tracking-widest" style={{ color: 'var(--text-primary)' }}>
                {appState.roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            {!user && (
              <form onSubmit={handleJoinRoom} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="Código (ej. MICHI-1234)"
                  className="flex-1 px-3 py-2 text-xs uppercase font-mono border focus:outline-none"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!inputCode.trim()}
                  className="mf-btn-primary px-3 py-2 text-xs font-bold disabled:opacity-40"
                >
                  Unir
                </button>
                <button
                  type="button"
                  onClick={handleCreateNewRoom}
                  className="mf-control px-3 py-2 text-xs font-semibold"
                >
                  Nueva
                </button>
              </form>
            )}
          </div>

          {/* Local/Server Backups */}
          <div className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--break-accent)' }} />
                <h4 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                  Copias automáticas locales
                </h4>
              </div>
              <button
                type="button"
                onClick={handleManualBackup}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-text)' }}
              >
                Crear copia ahora
              </button>
            </div>

            <div className="mt-2 space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {loadingBackups ? (
                <div className="text-center py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Cargando copias...
                </div>
              ) : backups.length === 0 ? (
                <div className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
                  Sin copias previas en esta sala.
                </div>
              ) : (
                backups.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="mf-surface-muted p-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold block" style={{ color: 'var(--text-primary)' }}>
                        {b.label}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(b.timestamp).toLocaleString('es-ES', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreBackup(b.id)}
                      className="mf-control px-2.5 py-1 text-[11px] font-bold"
                    >
                      Restaurar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Export / Import */}
          <div className="pt-3 border-t flex flex-col sm:flex-row items-center gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={handleExportJSON}
              className="mf-control w-full sm:w-1/2 py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.json)</span>
            </button>

            <label className="mf-control w-full sm:w-1/2 py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer text-center">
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
