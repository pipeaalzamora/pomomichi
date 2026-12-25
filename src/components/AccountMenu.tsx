import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeProfile } from '../types';
import { Cloud, LogOut, LogIn, Loader2, Check, Sparkles, Compass } from 'lucide-react';

interface AccountMenuProps {
  themeProfile: ThemeProfile;
  cloudSynced: boolean;
  onChangeThemeProfile: (profile: ThemeProfile) => void;
  onOpenCloudModal: () => void;
}

export const AccountMenu: React.FC<AccountMenuProps> = ({
  themeProfile,
  cloudSynced,
  onChangeThemeProfile,
  onOpenCloudModal,
}) => {
  const { user, authReady, isSigningIn, signInWithGoogle, signOutUser } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!authReady) {
    return (
      <div
        className="w-9 h-9 flex items-center justify-center mf-control opacity-60"
        aria-label="Cargando cuenta"
      >
        <Loader2 className="w-4 h-4 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => signInWithGoogle()}
        disabled={isSigningIn}
        className="mf-btn-primary px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
        title="Iniciar sesión con Google para guardar tus datos en Firestore"
      >
        {isSigningIn ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <LogIn className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline">Iniciar sesión</span>
        <span className="sm:hidden">Entrar</span>
      </button>
    );
  }

  const initial = (user.displayName || user.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mf-control h-9 pl-1 pr-2.5 flex items-center gap-2 whitespace-nowrap shrink-0"
        title={user.displayName || 'Mi cuenta'}
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Avatar'}
            referrerPolicy="no-referrer"
            className="w-7 h-7 object-cover"
            style={{ borderRadius: 'var(--radius-chip)' }}
          />
        ) : (
          <div
            className="w-7 h-7 flex items-center justify-center text-xs font-bold"
            style={{
              borderRadius: 'var(--radius-chip)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            {initial}
          </div>
        )}
        <span className="hidden lg:inline text-xs font-semibold max-w-[96px] truncate" style={{ color: 'var(--text-primary)' }}>
          {user.displayName?.split(' ')[0] || 'Cuenta'}
        </span>
      </button>

      {open && (
        <div
          className="mf-surface absolute right-0 mt-2 w-64 p-3 shadow-xl z-50 space-y-3"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          {/* User info */}
          <div className="pb-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {user.displayName || 'Usuario MichiFocus'}
            </p>
            <p className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {user.email}
            </p>
            <div
              className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: 'var(--break-soft)',
                color: 'var(--break-accent)',
              }}
            >
              <Check className="w-3 h-3" />
              <span>{cloudSynced ? 'Firestore sincronizado' : 'Conectando...'}</span>
            </div>
          </div>

          {/* Theme Profile Quick Switcher */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Diseño
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeThemeProfile('mujer')}
                className="px-2.5 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: themeProfile === 'mujer' ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                  borderColor: themeProfile === 'mujer' ? 'var(--accent)' : 'var(--border-subtle)',
                  color: themeProfile === 'mujer' ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mujer</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeThemeProfile('hombre')}
                className="px-2.5 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: themeProfile === 'hombre' ? 'var(--accent-soft)' : 'var(--bg-surface-muted)',
                  borderColor: themeProfile === 'hombre' ? 'var(--accent)' : 'var(--border-subtle)',
                  color: themeProfile === 'hombre' ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Hombre</span>
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCloudModal();
              }}
              className="w-full px-3 py-2 text-xs font-semibold flex items-center gap-2 transition-colors hover:opacity-90"
              style={{
                borderRadius: 'var(--radius-chip)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-surface-muted)',
              }}
            >
              <Cloud className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Nube y copias de seguridad</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                setOpen(false);
                await signOutUser();
              }}
              className="w-full px-3 py-2 text-xs font-semibold flex items-center gap-2 transition-colors hover:bg-rose-500/10 text-rose-500"
              style={{ borderRadius: 'var(--radius-chip)' }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
