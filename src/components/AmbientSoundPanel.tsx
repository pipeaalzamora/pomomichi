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
  { id: 'cafe', name: 'Café Lo-Fi', emoji: '☕', description: 'Calidez ambiental y murmullo tenue' },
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="mf-surface max-w-lg w-full p-6 shadow-2xl relative">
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
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                Sonidos Ambientales
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Mezclador acústico y maullidos suaves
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

        <div className="mt-4 mf-surface-muted p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                className="mf-control p-2"
                style={{
                  color: isMuted ? '#EF4444' : 'var(--text-primary)',
                }}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="text-xs font-semibold mf-timer-digits" style={{ color: 'var(--text-primary)' }}>
                Volumen general: {Math.round(masterVol * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={masterVol}
              onChange={(e) => handleMasterVolume(parseFloat(e.target.value))}
              className="w-28 cursor-pointer"
              style={{ accentColor: 'var(--accent)' }}
            />
          </div>

          <div
            className="pt-2 border-t flex items-center justify-between gap-2 flex-wrap"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              Probar maullido:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => audioService.playSoftMeow('soft')}
                className="mf-control px-2.5 py-1 text-xs font-semibold"
                style={{ color: 'var(--accent-text)' }}
              >
                Miau suave
              </button>
              <button
                type="button"
                onClick={() => audioService.playSoftMeow('chirp')}
                className="mf-control px-2.5 py-1 text-xs font-semibold"
                style={{ color: 'var(--long-accent)' }}
              >
                Prr-Miau
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {TRACKS.map((track) => {
            const isActive = !!activeTracks[track.id];
            const currentVol = volumes[track.id] || 0.5;

            return (
              <div
                key={track.id}
                className="p-3 border flex items-center justify-between gap-3 transition-colors"
                style={{
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl">{track.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {track.name}
                    </p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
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
                      className="w-16 sm:w-20 cursor-pointer"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => toggleTrack(track.id)}
                    className="px-3 py-1.5 text-xs font-bold transition-colors"
                    style={{
                      borderRadius: 'var(--radius-chip)',
                      backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-surface-muted)',
                      color: isActive ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                    }}
                  >
                    {isActive ? 'Activo' : 'Activar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t flex justify-end" style={{ borderColor: 'var(--border-subtle)' }}>
          <button type="button" onClick={onClose} className="mf-btn-primary px-5 py-2 text-xs font-bold">
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
