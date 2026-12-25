import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { Camera, Sparkles, Upload, Check, Loader2, Heart, Fish } from 'lucide-react';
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
      unlockRequirement: {
        type: 'pomodoros',
        value: 0,
        description: 'Tu gato personal añadido desde una foto.',
      },
      imageSrc: selectedImage,
      colorTheme: {
        primary: '#F472B6',
        bg: '#FDF2F8',
        badge: '#FBCFE8',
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Agrega la foto de tu gato
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Usa la foto real de tu mascota como tu compañero de enfoque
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Photo Upload Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Foto de tu mascota:
            </label>
            {selectedImage ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 h-48 bg-slate-100 dark:bg-slate-800 flex items-center justify-center group">
                <img
                  src={selectedImage}
                  alt="Foto de tu gato"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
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
                    className="px-3 py-2 rounded-xl bg-pink-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5"
                  >
                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Auto-detectar con IA</span>
                  </button>
                </div>
              </div>
            ) : (
              <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/40">
                <div className="w-12 h-12 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-500 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Sube la foto de tu gato
                </span>
                <span className="text-xs text-slate-400 mt-1">
                  Haz clic aquí para seleccionar imagen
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

          {/* Name Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Nombre de tu gato:
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Ej. Michi, Copito, Luna..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          {/* Personality */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Personalidad / Notas:
            </label>
            <input
              type="text"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              placeholder="Ej. Juguetón, le gusta dormir en el teclado..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          {/* Favorite Snack */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Snack favorito:
            </label>
            <input
              type="text"
              value={favoriteSnack}
              onChange={(e) => setFavoriteSnack(e.target.value)}
              placeholder="Ej. Atún, sobres de salmón..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!selectedImage || !catName.trim()}
            className="w-full mt-2 py-3.5 rounded-2xl bg-pink-500 hover:bg-pink-600 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-pink-500/25 transition-all"
          >
            <Check className="w-4 h-4" />
            <span>¡Usar mi gatito como compañero!</span>
          </button>
        </form>
      </div>
    </div>
  );
};
