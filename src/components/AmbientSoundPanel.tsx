import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles, Music } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface AmbientTrack {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

const TRACKS: AmbientTrack[] = [
  { id: 'purr', name: 'Ronroneo Felino', emoji: '🐱', description: 'Vibración rítmica calmante de 24Hz' },
  { id: 'rain', name: 'Lluvia en la Ventana', emoji: '🌧️', description: 'Gotas suaves y ruido rosa relajante' },
  { id: 'cafe', name: 'Café Michi Lo-Fi', emoji: '☕', description: 'Calidez ambiental y murmullo tenue' },
  { id: 'night', name: 'Noche Estrellada', emoji: '🌌', description: 'Grillos lejanos bajo el cielo' },
  { id: 'fire', name: 'Chimenea Cálida', emoji: '🔥', description: 'Crepitar de leña y brasas suaves' },
  { id: 'breeze', name: 'Brisa del Jardín', emoji: '🍃', description: 'Viento susurrante entre las hojas' },
];

interface AmbientSoundPanelProps {
  onClose: () => void;
}

export const AmbientSoundPanel: React.FC<AmbientSoundPanelProps> = ({ onClose }) => {
  const [activeTracks, setActiveTracks] = useState<Record<string, boolean>>({});
  const [volumes, setVolumes] = useState<Record<string, number>>({
    purr: 0.7,
    rain: 0.5,
    cafe: 0.5,
    night: 0.4,
    fire: 0.5,
    breeze: 0.4,
  });
  const [isMuted, setIsMuted] = useState(audioService.getMuted());
  const [masterVol, setMasterVol] = useState(0.8);

  const toggleTrack = (id: string) => {
    const nextState = !activeTracks[id];
    setActiveTracks((prev) => ({ ...prev, [id]: nextState }));
    audioService.toggleAmbientSound(id, nextState, volumes[id] || 0.5);
  };

  const handleVolumeChange = (id: string, vol: number) => {
    setVolumes((prev) => ({ ...prev, [id]: vol }));
    audioService.updateAmbientVolume(id, vol);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioService.setMuted(next);
  };

  const handleMasterVolume = (vol: number) => {
    setMasterVol(vol);
    audioService.setMasterVolume(vol);
  };

  const testMeow = (variant: 'soft' | 'chirp' | 'happy') => {
    audioService.playSoftMeow(variant);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Paisajes Sonoros Relajantes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sintetizador acústico para máxima concentración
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

        {/* Master Controls & Meow Tester */}
        <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleMute}
                className={`p-2 rounded-xl transition-colors ${
                  isMuted
                    ? 'bg-rose-100 dark:bg-rose-950 text-rose-600'
                    : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-xs'
                }`}
                title={isMuted ? 'Desactivar silencio' : 'Silenciar todo'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Volumen General: {Math.round(masterVol * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={masterVol}
              onChange={(e) => handleMasterVolume(parseFloat(e.target.value))}
              className="w-28 accent-pink-500 cursor-pointer"
            />
          </div>

          {/* Test Soft Meow Buttons */}
          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
              Notificación con Maullido:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => testMeow('soft')}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-700 text-pink-600 dark:text-pink-400 hover:bg-pink-50 shadow-xs transition-colors"
              >
                Miau Suave
              </button>
              <button
                onClick={() => testMeow('chirp')}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 shadow-xs transition-colors"
              >
                Prr-Miau!
              </button>
            </div>
          </div>
        </div>

        {/* Ambient Sound Channels */}
        <div className="mt-4 space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {TRACKS.map((track) => {
            const isActive = !!activeTracks[track.id];
            const currentVol = volumes[track.id] || 0.5;

            return (
              <div
                key={track.id}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-pink-50/60 dark:bg-pink-950/20 border-pink-300 dark:border-pink-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl">{track.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                      {track.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {track.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {isActive && (
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={currentVol}
                      onChange={(e) => handleVolumeChange(track.id, parseFloat(e.target.value))}
                      className="w-16 sm:w-20 accent-pink-500 cursor-pointer"
                      title="Volumen individual"
                    />
                  )}

                  <button
                    onClick={() => toggleTrack(track.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-pink-500 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {isActive ? 'Activo' : 'Activar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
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
