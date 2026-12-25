import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { Camera, Sparkles, Upload, Check, Loader2 } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface UploadCatPhotoModalProps {
  onCatCreated: (newCat: CatAvatar) => void;
  onClose: () => void;
}

export const UploadCatPhotoModal: React.FC<UploadCatPhotoModalProps> = ({
  onCatCreated,
  onClose,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [personality, setPersonality] = useState('Cariñoso, curioso y dormilón');
  const [favoriteSnack, setFavoriteSnack] = useState('Churru de atún y salmón');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAutoDetect = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    audioService.playSoftMeow('chirp');

    try {
      const res = await fetch('/api/analyze-cat-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: selectedImage,
          name: catName.trim() || 'Mi Gatito',
        }),
      });
      const data = await res.json();
      if (data.success && data.cat) {
        if (data.cat.name && !catName) setCatName(data.cat.name);
        if (data.cat.personality) setPersonality(data.cat.personality);
        if (data.cat.favoriteSnack) setFavoriteSnack(data.cat.favoriteSnack);
      }
    } catch {
      // ignore
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedImage) return;

    const newCat: CatAvatar = {
      id: `my_cat_${Date.now()}`,
      name: catName.trim() || 'Mi Gatito',
      title: 'Compañero Personal',
      bio: 'Tu propio gatito real acompañándote en cada sesión de enfoque y productividad.',
      rarity: 'Legendario',
      unlocked: true,
      isCustom: true,
      unlockRequirement: {
        type: 'pomodoros',
        value: 0,
        description: 'Tu gato personal añadido desde una foto.',
      },
      imageSrc: selectedImage,
      colorTheme: {
        primary: '#2563EB',
        bg: '#EFF6FF',
        badge: '#BFDBFE',
      },
      favoriteSnack,
      personality,
      pawPower: 'Amor incondicional y ronroneo motivacional',
    };

    onCatCreated(newCat);
    audioService.playSoftMeow('happy');
    audioService.playChime(true);
    onClose();
  };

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
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                Agrega la foto de tu gato
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Usa la foto real de tu mascota como compañero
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Foto de tu mascota
            </label>
            {selectedImage ? (
              <div
                className="relative overflow-hidden border h-48 flex items-center justify-center group"
                style={{
                  borderRadius: 'var(--radius-control)',
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-muted)',
                }}
              >
                <img
                  src={selectedImage}
                  alt="Foto de tu gato"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <label className="px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold cursor-pointer shadow-md">
                    Cambiar foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoDetect}
                    disabled={isAnalyzing}
                    className="mf-btn-primary px-3 py-2 text-xs font-bold shadow-md flex items-center gap-1.5"
                  >
                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Auto-completar</span>
                  </button>
                </div>
              </div>
            ) : (
              <label
                className="border-2 border-dashed p-8 flex flex-col items-center justify-center cursor-pointer transition-colors"
                style={{
                  borderRadius: 'var(--radius-control)',
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface-muted)',
                }}
              >
                <div
                  className="w-12 h-12 flex items-center justify-center mb-3"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <Upload className="w-6 h-6" />
                </div>
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Sube la foto de tu gato
                </span>
                <span className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Haz clic para seleccionar una imagen
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Nombre
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Ej. Michi, Copito, Luna..."
              className="w-full px-4 py-2.5 text-sm border focus:outline-none"
              style={{
                borderRadius: 'var(--radius-control)',
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Personalidad
            </label>
            <input
              type="text"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border focus:outline-none"
              style={{
                borderRadius: 'var(--radius-control)',
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Snack favorito
            </label>
            <input
              type="text"
              value={favoriteSnack}
              onChange={(e) => setFavoriteSnack(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border focus:outline-none"
              style={{
                borderRadius: 'var(--radius-control)',
                backgroundColor: 'var(--bg-surface-muted)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!selectedImage || !catName.trim()}
            className="mf-btn-primary w-full mt-2 py-3.5 disabled:opacity-40 font-bold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Usar mi gato como compañero</span>
          </button>
        </form>
      </div>
    </div>
  );
};
