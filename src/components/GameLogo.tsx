import React from 'react';

export const GAME_EMBLEM_SRC = '/src/assets/images/geeko_galaga_emblem_1796556965168.jpg';
export const SPACE_BACKDROP_SRC = '/src/assets/images/geeko_space_backdrop_1796556964984.jpg';

interface GameLogoProps {
  variant?: 'header' | 'hero' | 'spotlight' | 'compact';
  className?: string;
}

/**
 * Crisp 24x24 8-bit/16-bit Pixel-Art Geeko Starfighter Sprite Emblem.
 * Uses shapeRendering="crispEdges" so every pixel stays razor-sharp like a 1984 arcade ROM.
 */
const PixelGeekoEmblemSvg: React.FC<{ className?: string; title?: string }> = ({
  className = 'h-full w-full',
  title = 'Geeko Galaga Pixel Starfighter Emblem',
}) => (
  <svg
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    role={title ? 'img' : undefined}
    aria-label={title || undefined}
    aria-hidden={title ? undefined : true}
  >
    {/* Deep CRT night space backdrop */}
    <rect x="0" y="0" width="24" height="24" fill="#050814" />

    {/* Subtle retro horizontal space horizon bands */}
    <rect x="0" y="16" width="24" height="3" fill="#091426" />
    <rect x="0" y="19" width="24" height="5" fill="#0A1D24" />
    <rect x="0" y="19" width="24" height="1" fill="#184D3D" />

    {/* Twinkling 8-bit arcade stars */}
    <rect x="2" y="2" width="1" height="1" fill="#FFD700" />
    <rect x="20" y="3" width="1" height="1" fill="#FFFFFF" />
    <rect x="5" y="6" width="1" height="1" fill="#38BDF8" />
    <rect x="19" y="8" width="1" height="1" fill="#4ADE80" />
    <rect x="2" y="13" width="1" height="1" fill="#FFFFFF" />
    <rect x="21" y="14" width="1" height="1" fill="#FFD700" />

    {/* Blaster laser tips firing upward */}
    <rect x="5" y="4" width="1" height="3" fill="#90EBCD" />
    <rect x="18" y="4" width="1" height="3" fill="#90EBCD" />
    <rect x="5" y="3" width="1" height="1" fill="#FFFFFF" />
    <rect x="18" y="3" width="1" height="1" fill="#FFFFFF" />

    {/* Twin wing cannon barrels */}
    <rect x="5" y="8" width="2" height="5" fill="#166534" />
    <rect x="17" y="8" width="2" height="5" fill="#166534" />
    <rect x="5" y="8" width="1" height="4" fill="#90EBCD" />
    <rect x="18" y="8" width="1" height="4" fill="#90EBCD" />

    {/* Dark pixel hull shadow / 3D extrusion */}
    <rect x="3" y="13" width="18" height="4" fill="#0A291D" />
    <rect x="2" y="15" width="20" height="2" fill="#071E16" />

    {/* Outer delta wings */}
    <rect x="4" y="11" width="16" height="4" fill="#15803D" />
    <rect x="3" y="12" width="18" height="3" fill="#16A34A" />
    <rect x="2" y="14" width="4" height="2" fill="#22C55E" />
    <rect x="18" y="14" width="4" height="2" fill="#22C55E" />
    {/* Wing leading-edge bright mint highlights */}
    <rect x="6" y="10" width="12" height="1" fill="#4ADE80" />
    <rect x="4" y="11" width="3" height="1" fill="#86EFAC" />
    <rect x="17" y="11" width="3" height="1" fill="#86EFAC" />

    {/* Central Geeko chameleon head & fuselage */}
    <rect x="11" y="2" width="2" height="2" fill="#86EFAC" />
    <rect x="10" y="4" width="4" height="2" fill="#4ADE80" />
    <rect x="9" y="6" width="6" height="2" fill="#30BA78" />
    <rect x="8" y="8" width="8" height="7" fill="#30BA78" />
    <rect x="9" y="15" width="6" height="2" fill="#16A34A" />
    <rect x="10" y="17" width="4" height="1" fill="#15803D" />

    {/* Dorsal chameleon spine highlight */}
    <rect x="11" y="4" width="2" height="9" fill="#86EFAC" />
    <rect x="11" y="5" width="1" height="6" fill="#DCFCE7" />

    {/* Iconic Geeko twin chameleon eyes (dark sockets + yellow-white pixel pupils) */}
    <rect x="8" y="7" width="3" height="3" fill="#050814" />
    <rect x="13" y="7" width="3" height="3" fill="#050814" />
    <rect x="9" y="7" width="2" height="2" fill="#FFD700" />
    <rect x="13" y="7" width="2" height="2" fill="#FFD700" />
    <rect x="9" y="7" width="1" height="1" fill="#FFFFFF" />
    <rect x="13" y="7" width="1" height="1" fill="#FFFFFF" />

    {/* Curled Geeko tail pixel emblem on aft fuselage */}
    <rect x="10" y="13" width="4" height="1" fill="#06281B" />
    <rect x="13" y="14" width="1" height="2" fill="#06281B" />
    <rect x="10" y="15" width="3" height="1" fill="#06281B" />
    <rect x="10" y="14" width="1" height="1" fill="#06281B" />

    {/* Twin blazing 8-bit pixel thruster flames */}
    <rect x="7" y="17" width="2" height="2" fill="#FFFFFF" />
    <rect x="15" y="17" width="2" height="2" fill="#FFFFFF" />
    <rect x="7" y="19" width="2" height="2" fill="#FFD700" />
    <rect x="15" y="19" width="2" height="2" fill="#FFD700" />
    <rect x="8" y="21" width="1" height="2" fill="#FF5500" />
    <rect x="15" y="21" width="1" height="2" fill="#FF5500" />
  </svg>
);

export const GameLogo: React.FC<GameLogoProps> = ({
  variant = 'header',
  className = '',
}) => {
  if (variant === 'hero' || variant === 'spotlight') {
    const sizeClass = variant === 'spotlight' ? 'h-24 w-24' : 'h-28 w-28';
    return (
      <div className={`relative flex flex-col items-center p-2.5 ${className}`}>
        <div className={`pixel-logo-frame flex ${sizeClass} items-center justify-center p-1`}>
          <PixelGeekoEmblemSvg title="Geeko Galaga Pixel Starfighter Crest" />
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className={`pixel-logo-frame-sm flex h-7 w-7 shrink-0 items-center justify-center p-0.5 ${className}`}
      >
        <PixelGeekoEmblemSvg title="" />
      </div>
    );
  }

  // Retro 1980s Arcade Header Lockup (pixel-notched emblem + arcade wordmark)
  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 ${className}`}>
      <span className="pixel-logo-frame-sm ml-0.5 flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center p-0.5">
        <PixelGeekoEmblemSvg title="Geeko Galaga logo" />
      </span>
      <span className="font-arcade text-[10px] sm:text-sm tracking-tight leading-none drop-shadow-[2px_2px_0_#020306]">
        <span className="text-[#4ADE80]">GEEKO</span>
        <span className="hidden sm:inline text-[#FFD700]"> GALAGA</span>
      </span>
    </span>
  );
};
