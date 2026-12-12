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
      ? 'w-28 h-11'
      : size === 'lg'
        ? 'w-48 h-20 sm:w-56 sm:h-22'
        : 'w-36 h-13 sm:w-40 sm:h-14';
  const subColor = variant === 'light' ? 'text-[#E6D8CE]' : 'text-[#5D413E]';

  const imgEl = (
    <div className={`relative overflow-hidden ${boxSize}`}>
      <img
        src={src}
        alt="ORZEN — THE ART OF STYLE"
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover ${
          hasCustomLogo
            ? 'object-center mix-blend-multiply'
            : 'object-[50%_52.5%] scale-100 mix-blend-multiply brightness-[1.15] contrast-[1.14]'
        }`}
      />
    </div>
  );

  return (
    <div className={`inline-flex flex-col items-center select-none leading-none ${className}`}>
      {variant === 'light' ? (
        <div className="bg-[#FAF5EE] px-3.5 py-1 border border-[#D8C9BA]/80 rounded-sm shadow-sm">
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
