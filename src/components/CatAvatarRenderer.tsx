import React, { useState } from 'react';
import { CatAvatar } from '../types';
import { audioService } from '../services/audioSynthesizer';
import { Sparkles, Heart } from 'lucide-react';

interface CatAvatarRendererProps {
  cat: CatAvatar;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  mood?: 'normal' | 'focusing' | 'sleeping' | 'celebrating';
  interactive?: boolean;
  className?: string;
  onClick?: () => void;
}

export const CatAvatarRenderer: React.FC<CatAvatarRendererProps> = ({
  cat,
  size = 'md',
  mood = 'normal',
  interactive = true,
  className = '',
  onClick,
}) => {
  const [isPetted, setIsPetted] = useState(false);
  const [heartAnim, setHeartAnim] = useState(false);

  const handlePet = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (interactive) {
      setIsPetted(true);
      setHeartAnim(true);
      audioService.playSoftMeow('chirp');
      setTimeout(() => setIsPetted(false), 600);
      setTimeout(() => setHeartAnim(false), 900);
    }
    if (onClick) onClick();
  };

  const sizeClasses = {
    sm: 'w-10 h-10 text-xs',
    md: 'w-16 h-16 text-sm',
    lg: 'w-24 h-24 text-base',
    hero: 'w-44 h-44 sm:w-52 sm:h-52 text-lg',
  }[size];

  return (
    <div
      onClick={handlePet}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      className={`relative group inline-flex items-center justify-center rounded-3xl select-none transition-transform duration-300 ${
        interactive ? 'cursor-pointer active:scale-95 hover:scale-105' : ''
      } ${sizeClasses} ${className}`}
      title={interactive ? `¡Haz clic para acariciar a ${cat.name}!` : cat.name}
    >
      {/* Floating Petting Heart Reaction */}
      {heartAnim && (
        <div
          className="absolute -top-6 animate-bounce z-30 pointer-events-none drop-shadow-md"
          style={{ color: 'var(--accent)' }}
        >
          <Heart className="w-6 h-6 fill-current" />
        </div>
      )}

      {/* Mood indicator badge if hero */}
      {size === 'hero' && mood === 'focusing' && (
        <div
          className="absolute top-2 right-2 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1 z-20 backdrop-blur-sm"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
        >
          <Sparkles className="w-3 h-3" />
          <span>Enfocado</span>
        </div>
      )}

      {size === 'hero' && mood === 'sleeping' && (
        <div
          className="absolute top-2 right-2 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1 z-20 backdrop-blur-sm"
          style={{ backgroundColor: 'var(--break-accent)' }}
        >
          <span>Descanso</span>
        </div>
      )}

      {/* Image Artwork or Handcrafted Illustrated Cat SVG */}
      {cat.imageSrc ? (
        <div className="w-full h-full rounded-2xl overflow-hidden relative shadow-inner ring-2 ring-white/60 dark:ring-slate-700/60">
          <img
            src={cat.imageSrc}
            alt={cat.name}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isPetted ? 'scale-110' : 'group-hover:scale-105'
            }`}
          />
          {mood === 'sleeping' && (
            <div className="absolute inset-0 bg-indigo-950/30 backdrop-blur-[1px] flex items-center justify-center">
              <span className="text-2xl font-bold text-white drop-shadow-md animate-bounce">💤</span>
            </div>
          )}
        </div>
      ) : (
        /* Handcrafted cute SVG Kitten with breathing & mood animations */
        <div
          className="w-full h-full rounded-2xl flex items-center justify-center relative overflow-hidden shadow-sm"
          style={{ backgroundColor: cat.colorTheme.bg }}
        >
          <svg
            viewBox="0 0 100 100"
            className={`w-[85%] h-[85%] transition-transform duration-300 ${
              isPetted ? 'scale-115 rotate-2' : ''
            }`}
          >
            {/* Soft shadow */}
            <ellipse cx="50" cy="88" rx="35" ry="7" fill="rgba(0,0,0,0.08)" />

            {/* Cat Body */}
            <path
              d="M30,85 C25,65 30,50 40,46 C44,44 56,44 60,46 C70,50 75,65 70,85 Z"
              fill={cat.colorTheme.primary}
            />

            {/* Belly patch */}
            <path
              d="M38,82 C35,68 40,58 50,58 C60,58 65,68 62,82 Z"
              fill="#FFFFFF"
              opacity="0.85"
            />

            {/* Cat Head */}
            <circle cx="50" cy="40" r="24" fill={cat.colorTheme.primary} />

            {/* Ears */}
            <polygon
              points="30,30 22,12 40,22"
              fill={cat.colorTheme.primary}
            />
            <polygon points="30,28 25,16 38,23" fill="#FCA5A5" />

            <polygon
              points="70,30 78,12 60,22"
              fill={cat.colorTheme.primary}
            />
            <polygon points="70,28 75,16 62,23" fill="#FCA5A5" />

            {/* Mood Eyes */}
            {mood === 'sleeping' ? (
              // Sleeping curved gentle closed eyes (^ ^)
              <g stroke="#374151" strokeWidth="2.5" strokeLinecap="round" fill="none">
                <path d="M38,40 Q43,36 46,40" />
                <path d="M54,40 Q57,36 62,40" />
              </g>
            ) : mood === 'focusing' ? (
              // Cute focused eyes with tiny scholar glasses!
              <g>
                <circle cx="42" cy="38" r="3.5" fill="#1E293B" />
                <circle cx="43" cy="37" r="1.2" fill="#FFFFFF" />
                <circle cx="58" cy="38" r="3.5" fill="#1E293B" />
                <circle cx="59" cy="37" r="1.2" fill="#FFFFFF" />
                {/* Tiny spectacles */}
                <circle cx="42" cy="38" r="6" stroke="#475569" strokeWidth="1.2" fill="none" />
                <circle cx="58" cy="38" r="6" stroke="#475569" strokeWidth="1.2" fill="none" />
                <line x1="48" y1="38" x2="52" y2="38" stroke="#475569" strokeWidth="1.2" />
              </g>
            ) : (
              // Big sparkling kitten eyes
              <g>
                <circle cx="42" cy="38" r="4.5" fill="#1E293B" />
                <circle cx="43.5" cy="36.5" r="1.8" fill="#FFFFFF" />
                <circle cx="40.5" cy="40" r="0.8" fill="#FFFFFF" />

                <circle cx="58" cy="38" r="4.5" fill="#1E293B" />
                <circle cx="59.5" cy="36.5" r="1.8" fill="#FFFFFF" />
                <circle cx="56.5" cy="40" r="0.8" fill="#FFFFFF" />
              </g>
            )}

            {/* Cute pink button nose */}
            <polygon points="48,44 52,44 50,47" fill="#F43F5E" />

            {/* Kitty mouth */}
            <path
              d="M46,48 Q50,51 50,47 Q50,51 54,48"
              stroke="#374151"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />

            {/* Cheeks */}
            <circle cx="36" cy="44" r="3" fill="#FDA4AF" opacity="0.6" />
            <circle cx="64" cy="44" r="3" fill="#FDA4AF" opacity="0.6" />

            {/* Whiskers */}
            <g stroke="#4B5563" strokeWidth="1" strokeLinecap="round" opacity="0.7">
              <line x1="28" y1="44" x2="16" y2="42" />
              <line x1="28" y1="47" x2="18" y2="48" />
              <line x1="72" y1="44" x2="84" y2="42" />
              <line x1="72" y1="47" x2="82" y2="48" />
            </g>

            {/* Tail */}
            <path
              d="M68,76 Q82,70 82,56"
              stroke={cat.colorTheme.primary}
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      )}
    </div>
  );
};
