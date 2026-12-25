import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { Cat3DViewer } from './Cat3DViewer';
import { Camera, Sparkles, Upload, Check, Loader2 } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface UploadCat3DModalProps {
  onCatCreated: (newCat: CatAvatar) => void;
  onClose: () => void;
}

export const UploadCat3DModal: React.FC<UploadCat3DModalProps> = ({
  onCatCreated,
  onClose,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [generatedCat, setGeneratedCat] = useState<CatAvatar | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleTransform3D = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    audioService.playSoftMeow('chirp');

    try {
      const res = await fetch('/api/analyze-cat-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: selectedImage,
          name: catName.trim() || 'Michi 3D',
        }),
      });
      const data = await res.json();
      if (data.success && data.cat) {
        const raw = data.cat;
        const newCat: CatAvatar = {
          id: `cat_3d_${Date.now()}`,
          name: raw.name || catName.trim() || 'Michi 3D',
          title: raw.title || 'Gatito 3D Personalizado',
          bio: raw.bio || 'Creado a partir de la foto de tu propia mascota.',
          rarity: 'Legendario',
          unlocked: true,
          unlockRequirement: {
            type: 'pomodoros',
            value: 0,
            description: 'Tu gato personal en 3D desde una foto.',
          },
          imageSrc: selectedImage,
          colorTheme: {
            primary: raw.primaryColor || '#F97316',
            bg: '#FFF7ED',
            badge: '#FED7AA',
          },
          favoriteSnack: raw.favoriteSnack || 'Premios especiales',
          personality: raw.personality || 'Único y adorable',
          pawPower: raw.pawPower || 'Magia 3D personalizada',
        };
        // Attach color properties for 3D viewer
        (newCat as any).primaryColor = raw.primaryColor;
        (newCat as any).secondaryColor = raw.secondaryColor;
        (newCat as any).eyeColor = raw.eyeColor;

        setGeneratedCat(newCat);
        audioService.playChime(true);
      }
    } catch (err) {
      console.error('Error transforming cat to 3D:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToSanctuary = () => {
    if (generatedCat) {
      onCatCreated(generatedCat);
      audioService.playSoftMeow('happy');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                Transforma la foto de tu gato en 3D
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sube una foto y Gemini creará un modelo 3D interactivo y compañero de enfoque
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

        {!generatedCat ? (
          <div className="mt-5 space-y-5">
            {/* Name Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                Nombre de tu gatito:
              </label>
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ej. Michi, Pelusa, Simona..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>

            {/* Photo Upload Box */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                Foto de tu gato:
              </label>
              {selectedImage ? (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 h-52 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <img
                    src={selectedImage}
                    alt="Foto de tu gato"
                    className="w-full h-full object-cover"
                  />
                  <label className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold backdrop-blur-sm cursor-pointer shadow-md">
                    Cambiar foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : (
                <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-pink-400 dark:hover:border-pink-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="w-12 h-12 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-500 flex items-center justify-center mb-3">
                    <Upload className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Sube o arrastra la foto de tu gato
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    PNG, JPG o WEBP hasta 15MB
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

            {/* Transform Action Button */}
            <button
              onClick={handleTransform3D}
              disabled={!selectedImage || isAnalyzing}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-pink-500/25 transition-all"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analizando y esculpiendo en 3D con IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>¡Transformar en 3D ahora!</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5 animate-in fade-in duration-300">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
                ¡Transformación 3D Exitosa!
              </span>
              <h4 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                {generatedCat.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {generatedCat.personality}
              </p>
            </div>

            {/* Interactive 3D Cat Viewer */}
            <Cat3DViewer cat={generatedCat} />

            <div className="flex items-center gap-3">
              <button
                onClick={() => setGeneratedCat(null)}
                className="w-1/2 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 transition-colors"
              >
                Probar otra foto
              </button>
              <button
                onClick={handleSaveToSanctuary}
                className="w-1/2 py-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs shadow-md shadow-pink-500/20 flex items-center justify-center gap-2 transition-all"
              >
                <Check className="w-4 h-4" />
                <span>Añadir al Santuario</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
