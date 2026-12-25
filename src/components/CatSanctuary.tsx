import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { CatAvatarRenderer } from './CatAvatarRenderer';
import { Lock, Sparkles, Check, Heart, Fish, Plus, Trash2 } from 'lucide-react';

interface CatSanctuaryProps {
  cats: CatAvatar[];
  activeCatId: string;
  totalPomodoros: number;
  onSelectCompanion: (catId: string) => void;
  onDeleteCustomCat: (catId: string) => void;
  onOpenUploadPhotoModal: () => void;
}

export const CatSanctuary: React.FC<CatSanctuaryProps> = ({
  cats,
  activeCatId,
  totalPomodoros,
  onSelectCompanion,
  onDeleteCustomCat,
  onOpenUploadPhotoModal,
}) => {
  const [selectedCat, setSelectedCat] = useState<CatAvatar | null>(null);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const unlockedCount = cats.filter((c) => c.unlocked).length;
  const filteredCats = cats.filter((c) => {
    if (filter === 'unlocked') return c.unlocked;
    if (filter === 'locked') return !c.unlocked;
    return true;
  });

  const isCustomCat = (cat: CatAvatar) =>
    Boolean(cat.isCustom || cat.id.startsWith('my_cat_') || cat.id.startsWith('cat_3d_'));

  return (
    <div className="w-full space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Santuario de Gatitos
            </h2>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
              · {unlockedCount} de {cats.length} rescatados
            </span>
          </div>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Cada sesión completada desbloquea nuevos compañeros. También puedes subir la foto de tu propio gato.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenUploadPhotoModal}
            className="mf-btn-primary px-4 py-2.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar foto de mi gato</span>
          </button>

          <div
            className="flex items-center gap-1 p-1 border"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {(
              [
                { id: 'all', label: `Todos (${cats.length})` },
                { id: 'unlocked', label: `Activos (${unlockedCount})` },
                { id: 'locked', label: `Bloqueados (${cats.length - unlockedCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className="px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: filter === item.id ? 'var(--bg-surface)' : 'transparent',
                  color: filter === item.id ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Cats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredCats.map((cat) => {
          const isActive = cat.id === activeCatId;
          const isUnlocked = cat.unlocked;
          const custom = isCustomCat(cat);

          return (
            <div
              key={cat.id}
              onClick={() => setSelectedCat(cat)}
              className="group relative p-4 border transition-all cursor-pointer flex flex-col items-center text-center"
              style={{
                borderRadius: 'var(--radius-card)',
                backgroundColor: isActive
                  ? 'var(--accent-soft)'
                  : isUnlocked
                  ? 'var(--bg-surface)'
                  : 'var(--bg-surface-muted)',
                borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
                borderStyle: isUnlocked ? 'solid' : 'dashed',
                opacity: isUnlocked ? 1 : 0.78,
              }}
            >
              {isActive && (
                <span
                  className="absolute top-3 right-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <Check className="w-3 h-3" />
                  Activo
                </span>
              )}

              {custom && !isActive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteCustomCat(cat.id);
                  }}
                  className="absolute top-3 right-3 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity hover:text-rose-500"
                  style={{ color: 'var(--text-muted)' }}
                  title="Eliminar gato personalizado"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <span className="text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                {custom ? 'Foto propia' : cat.rarity}
              </span>

              <div className="relative my-2">
                <CatAvatarRenderer
                  cat={cat}
                  size="lg"
                  interactive={false}
                  className={!isUnlocked ? 'grayscale contrast-75' : ''}
                />
                {!isUnlocked && (
                  <div
                    className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center text-white"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <Lock className="w-6 h-6" />
                  </div>
                )}
              </div>

              <h3 className="font-bold text-base mt-2" style={{ color: 'var(--text-primary)' }}>
                {cat.name}
              </h3>
              <p className="text-xs truncate max-w-full" style={{ color: 'var(--text-secondary)' }}>
                {cat.title}
              </p>

              {!isUnlocked && (
                <div
                  className="mt-3 pt-2 border-t w-full text-[11px] font-medium"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--streak-accent)' }}
                >
                  {cat.unlockRequirement.description}
                </div>
              )}

              {isUnlocked && !isActive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCompanion(cat.id);
                  }}
                  className="mt-3 w-full py-1.5 px-3 text-xs font-semibold transition-colors"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: 'var(--bg-surface-muted)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Elegir compañero
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Cat Detail Modal */}
      {selectedCat && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="mf-surface max-w-md w-full p-6 shadow-2xl relative overflow-hidden">
            <div className="flex items-start justify-between">
              <span
                className="text-xs font-bold uppercase tracking-wider px-2.5 py-1"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                {isCustomCat(selectedCat) ? 'Foto propia' : selectedCat.rarity}
              </span>
              <button
                type="button"
                onClick={() => setSelectedCat(null)}
                className="mf-control w-8 h-8 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col items-center text-center mt-2">
              <CatAvatarRenderer
                cat={selectedCat}
                size="lg"
                interactive={true}
                className="mb-3 shadow-md"
              />
              <h3 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
                {selectedCat.name}
              </h3>
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                {selectedCat.title}
              </p>

              <p className="text-sm mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {selectedCat.bio}
              </p>

              <div className="mf-surface-muted w-full mt-4 space-y-2 text-left p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <Fish className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    Snack favorito:
                  </span>
                  <span className="font-semibold text-right" style={{ color: 'var(--text-primary)' }}>
                    {selectedCat.favoriteSnack}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <Heart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    Personalidad:
                  </span>
                  <span className="font-semibold text-right" style={{ color: 'var(--text-primary)' }}>
                    {selectedCat.personality}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--streak-accent)' }} />
                    Poder Michi:
                  </span>
                  <span className="font-semibold text-right" style={{ color: 'var(--streak-accent)' }}>
                    {selectedCat.pawPower}
                  </span>
                </div>
              </div>

              {selectedCat.unlocked ? (
                <div className="mt-5 w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCompanion(selectedCat.id);
                      setSelectedCat(null);
                    }}
                    disabled={selectedCat.id === activeCatId}
                    className="flex-1 py-3 font-bold text-sm transition-all disabled:opacity-55"
                    style={{
                      borderRadius: 'var(--radius-control)',
                      backgroundColor: selectedCat.id === activeCatId ? 'var(--bg-surface-muted)' : 'var(--accent)',
                      color: selectedCat.id === activeCatId ? 'var(--text-secondary)' : 'var(--accent-contrast)',
                    }}
                  >
                    {selectedCat.id === activeCatId ? 'Compañero activo' : 'Elegir como compañero'}
                  </button>

                  {isCustomCat(selectedCat) && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCustomCat(selectedCat.id);
                        setSelectedCat(null);
                      }}
                      className="p-3 border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 transition-colors"
                      style={{ borderRadius: 'var(--radius-control)' }}
                      title="Eliminar gato"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className="mt-5 w-full p-3.5 border text-center"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    backgroundColor: 'var(--streak-soft)',
                    borderColor: 'var(--streak-border)',
                  }}
                >
                  <div className="flex items-center justify-center gap-2 text-xs font-bold" style={{ color: 'var(--streak-accent)' }}>
                    <Lock className="w-4 h-4" />
                    <span>Requisito para desbloquear</span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {selectedCat.unlockRequirement.description}
                  </p>
                  <p className="text-[11px] mt-1.5 mf-timer-digits" style={{ color: 'var(--text-muted)' }}>
                    Progreso actual: {totalPomodoros} sesiones completadas
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
