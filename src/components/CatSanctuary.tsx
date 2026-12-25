import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { CatAvatarRenderer } from './CatAvatarRenderer';
import { Lock, Sparkles, Check, Heart, Trophy, Fish } from 'lucide-react';

interface CatSanctuaryProps {
  cats: CatAvatar[];
  activeCatId: string;
  totalPomodoros: number;
  onSelectCompanion: (catId: string) => void;
  onOpenUpload3DModal: () => void;
}

export const CatSanctuary: React.FC<CatSanctuaryProps> = ({
  cats,
  activeCatId,
  totalPomodoros,
  onSelectCompanion,
  onOpenUpload3DModal,
}) => {
  const [selectedCat, setSelectedCat] = useState<CatAvatar | null>(null);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const unlockedCount = cats.filter((c) => c.unlocked).length;
  const filteredCats = cats.filter((c) => {
    if (filter === 'unlocked') return c.unlocked;
    if (filter === 'locked') return !c.unlocked;
    return true;
  });

  return (
    <div className="w-full">
      {/* Header and Progress Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Santuario de Gatitos</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
              {unlockedCount} de {cats.length} rescatados
            </span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Cada sesión de enfoque completada desbloquea nuevos compañeros o puedes subir la foto de tu propio gato para usarlo como compañero.
          </p>
        </div>

        {/* Action Button: Add cat photo */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onOpenUpload3DModal}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-pink-500/25 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>➕ Agregar foto de mi gato</span>
          </button>
        </div>

        {/* Filter Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Todos ({cats.length})
          </button>
          <button
            onClick={() => setFilter('unlocked')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'unlocked'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Desbloqueados ({unlockedCount})
          </button>
          <button
            onClick={() => setFilter('locked')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'locked'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Por Descubrir ({cats.length - unlockedCount})
          </button>
        </div>
      </div>

      {/* Grid of Cats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredCats.map((cat) => {
          const isActive = cat.id === activeCatId;
          const isUnlocked = cat.unlocked;

          return (
            <div
              key={cat.id}
              onClick={() => setSelectedCat(cat)}
              className={`group relative p-4 rounded-3xl border transition-all cursor-pointer flex flex-col items-center text-center ${
                isActive
                  ? 'bg-gradient-to-b from-pink-50 to-white dark:from-pink-950/20 dark:to-slate-900 border-pink-400 dark:border-pink-500/50 shadow-md shadow-pink-500/10 ring-2 ring-pink-400/30'
                  : isUnlocked
                  ? 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-pink-300 dark:hover:border-slate-700 hover:shadow-md'
                  : 'bg-slate-50/70 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-slate-800 opacity-75 hover:opacity-95'
              }`}
            >
              {/* Active Badge */}
              {isActive && (
                <span className="absolute top-3 right-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-pink-500 text-white shadow-xs">
                  <Check className="w-3 h-3" />
                  Activo
                </span>
              )}

              {/* Rarity Tag */}
              <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-2">
                {cat.rarity}
              </span>

              {/* Avatar Thumbnail */}
              <div className="relative my-2">
                <CatAvatarRenderer
                  cat={cat}
                  size="lg"
                  interactive={false}
                  className={!isUnlocked ? 'grayscale contrast-75' : ''}
                />
                {!isUnlocked && (
                  <div className="absolute inset-0 bg-slate-900/50 rounded-2xl backdrop-blur-[1px] flex items-center justify-center text-white">
                    <Lock className="w-6 h-6" />
                  </div>
                )}
              </div>

              {/* Cat Name and Title */}
              <h3 className="font-bold text-base text-slate-900 dark:text-white mt-2 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
                {cat.title}
              </p>

              {/* Unlock requirement footnote */}
              {!isUnlocked && (
                <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800/80 w-full text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  {cat.unlockRequirement.description}
                </div>
              )}

              {isUnlocked && !isActive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCompanion(cat.id);
                  }}
                  className="mt-3 w-full py-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-pink-500 hover:text-white dark:hover:bg-pink-600 rounded-xl transition-all"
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Ambient background splash */}
            <div
              className="absolute -top-24 -right-24 w-52 h-52 rounded-full opacity-20 blur-2xl"
              style={{ backgroundColor: selectedCat.colorTheme.primary }}
            />

            <div className="flex items-start justify-between relative z-10">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {selectedCat.rarity}
              </span>
              <button
                onClick={() => setSelectedCat(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col items-center text-center mt-2 relative z-10">
              <CatAvatarRenderer
                cat={selectedCat}
                size="lg"
                interactive={true}
                className="ring-4 ring-pink-100 dark:ring-slate-800 mb-3 shadow-md"
              />
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                {selectedCat.name}
              </h3>
              <p className="text-xs font-semibold text-pink-600 dark:text-pink-400">
                {selectedCat.title}
              </p>

              <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                {selectedCat.bio}
              </p>

              {/* Attributes list */}
              <div className="w-full mt-4 space-y-2 text-left bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Fish className="w-3.5 h-3.5 text-pink-500" />
                    Snack favorito:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedCat.favoriteSnack}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-pink-500" />
                    Personalidad:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedCat.personality}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Poder Michi:
                  </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400 text-right">
                    {selectedCat.pawPower}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              {selectedCat.unlocked ? (
                <button
                  onClick={() => {
                    onSelectCompanion(selectedCat.id);
                    setSelectedCat(null);
                  }}
                  className={`mt-6 w-full py-3 rounded-2xl font-bold text-sm transition-all shadow-md ${
                    selectedCat.id === activeCatId
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-default'
                      : 'bg-pink-500 hover:bg-pink-600 text-white shadow-pink-500/25 active:scale-98'
                  }`}
                >
                  {selectedCat.id === activeCatId
                    ? 'Compañero activo actual'
                    : 'Elegir como compañero'}
                </button>
              ) : (
                <div className="mt-6 w-full p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-center">
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <Lock className="w-4 h-4" />
                    <span>Requisito para desbloquear:</span>
                  </div>
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                    {selectedCat.unlockRequirement.description}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
                    Tu progreso actual: {totalPomodoros} sesiones completadas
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
