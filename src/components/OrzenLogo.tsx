import React from 'react';

export const ORIGINAL_ORZEN_LOGO_PATH =
  '/assets/aistudio/1796989616981_4143e132.jpg';

interface OrzenLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  logoUrl?: string;
  className?: string;
}

export const OrzenLogo: React.FC<OrzenLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showTagline = true,
  logoUrl,
  className = '',
}) => {
  const hasCustomLogo = Boolean(logoUrl && logoUrl.trim().length > 0);
  const src = hasCustomLogo ? (logoUrl as string).trim() : ORIGINAL_ORZEN_LOGO_PATH;
  const boxSize =
    size === 'sm'
      ? 'w-28 h-10'
      : size === 'lg'
        ? 'w-44 h-16 sm:w-52 sm:h-18'
        : 'w-32 h-11 sm:w-36 sm:h-12';
  const subColor = variant === 'light' ? 'text-[#CBBBB2]' : 'text-[#5C4948]';

  const imgEl = (
    <div className={`relative overflow-hidden ${boxSize}`}>
      <img
        src={src}
        alt="ORZEN — THE ART OF STYLE"
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover ${
          hasCustomLogo
            ? 'object-center mix-blend-multiply'
            : 'object-[50%_51%] scale-[1.08] mix-blend-multiply brightness-[1.18] contrast-[1.16]'
        }`}
      />
    </div>
  );

  return (
    <div className={`inline-flex flex-col items-center select-none leading-none ${className}`}>
      {variant === 'light' ? (
        <div className="bg-[#EFE9E2] px-3 py-1 border border-[#D8CCC2]/55 rounded-sm shadow-sm">
          {imgEl}
        </div>
      ) : (
        imgEl
      )}
      {showTagline && hasCustomLogo && (
        <span
          className={`mt-1 text-[8px] sm:text-[8.5px] tracking-[0.36em] uppercase font-medium ${subColor}`}
        >
          THE ART OF STYLE
        </span>
      )}
    </div>
  );
};
