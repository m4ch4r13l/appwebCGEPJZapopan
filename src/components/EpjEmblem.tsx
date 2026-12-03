import React, { useState } from 'react';

interface EpjEmblemProps {
  className?: string;
}

export const EPJ_LOGO_SRC = '/assets/aistudio/logo_EPJ_82df8c19.jpg';

/**
 * Official Centro Guía EPJ - Zapopan emblem with clean circular framing and SVG fallback.
 */
export const EpjEmblem: React.FC<EpjEmblemProps> = ({ className = 'w-10 h-10' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Logo EPJ Zapopan"
      >
        <circle cx="32" cy="32" r="28" fill="#FFFFFF" />
        <circle cx="32" cy="32" r="20" stroke="#0F294A" strokeWidth="3.5" />
        <path d="M32 18V46M22 27H42" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-slate-200/80 shrink-0 ${className}`}
    >
      <img
        src={EPJ_LOGO_SRC}
        alt="Logo oficial Encuentros de Promoción Juvenil Zapopan"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full rounded-full object-contain"
      />
    </div>
  );
};
