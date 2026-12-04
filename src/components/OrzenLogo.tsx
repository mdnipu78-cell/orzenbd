import React from 'react';

export const ORIGINAL_ORZEN_LOGO_PATH =
  '/assets/aistudio/FB_IMG_1793135060372_4c86d690.jpg';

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
  const src = logoUrl && logoUrl.trim().length > 0 ? logoUrl : ORIGINAL_ORZEN_LOGO_PATH;
  const boxSize =
    size === 'sm'
      ? 'w-24 h-7'
      : size === 'lg'
        ? 'w-40 h-11 sm:w-44 sm:h-12'
        : 'w-28 h-8 sm:w-32 sm:h-9';
  const subColor = variant === 'light' ? 'text-[#A3A3A3]' : 'text-[#5C5C5C]';

  return (
    <div className={`inline-flex flex-col items-center select-none leading-none ${className}`}>
      <div className={`relative overflow-hidden ${boxSize}`}>
        <img
          src={src}
          alt="ORZEN — THE ART OF STYLE"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-center ${
            variant === 'light'
              ? 'invert mix-blend-screen'
              : 'mix-blend-multiply'
          }`}
        />
      </div>
      {showTagline && (
        <span
          className={`mt-1 text-[8px] sm:text-[8.5px] tracking-[0.36em] uppercase font-medium ${subColor}`}
        >
          THE ART OF STYLE
        </span>
      )}
    </div>
  );
};
