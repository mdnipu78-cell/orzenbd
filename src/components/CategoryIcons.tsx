import React from 'react';
import { CategoryIconKey } from '../types/store';

interface CategoryIconProps {
  iconKey: CategoryIconKey | string;
  className?: string;
}

export const CategoryLineIcon: React.FC<CategoryIconProps> = ({
  iconKey,
  className = 'w-9 h-9',
}) => {
  const common = {
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.35',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (iconKey) {
    case 'shirts':
      return (
        <svg {...common}>
          <path d="M18 8l6 5 6-5" />
          <path d="M18 8l-9 5-3 9 6 2v16h24V24l6-2-3-9-9-5" />
          <line x1="24" y1="13" x2="24" y2="40" />
          <circle cx="24" cy="19" r="0.7" fill="currentColor" />
          <circle cx="24" cy="25" r="0.7" fill="currentColor" />
          <circle cx="24" cy="31" r="0.7" fill="currentColor" />
        </svg>
      );

    case 't-shirts':
      return (
        <svg {...common}>
          <path d="M17 10c2 3.5 12 3.5 14 0l9 4-4 8-4-2v20H16V20l-4 2-4-8 9-4z" />
          <path d="M17 10c2 2.5 12 2.5 14 0" />
        </svg>
      );

    case 'polos':
      return (
        <svg {...common}>
          <path d="M17 9l7 4 7-4 9 4-3.5 8.5-4.5-2V40H16V19.5l-4.5 2L8 13l9-4z" />
          <path d="M17 9l3.5 6 3.5-2 3.5 2L31 9" />
          <line x1="24" y1="13" x2="24" y2="23" />
        </svg>
      );

    case 'pants':
      return (
        <svg {...common}>
          <rect x="14" y="8" width="20" height="4" />
          <path d="M14 12l-2 29h8l4-18 4 18h8l-2-29" />
          <line x1="24" y1="12" x2="24" y2="19" />
          <line x1="18" y1="12" x2="18" y2="17" />
          <line x1="30" y1="12" x2="30" y2="17" />
        </svg>
      );

    case 'jeans':
      return (
        <svg {...common}>
          <path d="M14 8h20l2 33h-8.5L24 22l-3.5 19H12L14 8z" />
          <line x1="14" y1="13" x2="34" y2="13" />
          <path d="M14.5 18c2.5 0 4-1.5 4.5-4" />
          <path d="M33.5 18c-2.5 0-4-1.5-4.5-4" />
          <line x1="24" y1="13" x2="24" y2="22" />
        </svg>
      );

    case 'panjabi':
      return (
        <svg {...common}>
          <path d="M19 8h10v3.5H19V8z" />
          <path d="M19 9.5L10 14l-2 14 5 1v12h22V29l5-1-2-14-9-4.5" />
          <line x1="24" y1="11.5" x2="24" y2="26" />
          <path d="M14 35v6M34 35v6" />
          <circle cx="24" cy="15.5" r="0.7" fill="currentColor" />
          <circle cx="24" cy="20" r="0.7" fill="currentColor" />
        </svg>
      );

    case 'formal-shoes':
      return (
        <svg {...common}>
          <path d="M8 31h32c1 0 2-1 2-2.5 0-2-2.5-3.5-7-4l-9-7.5c-2.5 2-6 2.5-9.5 1.5L10 17 8 31z" />
          <path d="M8 31v3h9v-2h5v2h20v-3" />
          <line x1="22" y1="20" x2="25" y2="18.5" />
          <line x1="24" y1="22" x2="27" y2="20.5" />
        </svg>
      );

    case 'sneakers':
      return (
        <svg {...common}>
          <path d="M8 30c0-4 1-11 2-13l6 4c4 1 7-1 9-4l7 8c4 .5 8 2 8 5v3H8v-3z" />
          <line x1="8" y1="33" x2="40" y2="33" />
          <line x1="8" y1="36" x2="40" y2="36" />
          <path d="M22 22l3-2M25 24l3-2" />
        </svg>
      );

    case 'jackets':
      return (
        <svg {...common}>
          <path d="M17 8l7 5 7-5 9 6 2 14-5 1-1-9v20H12V20l-1 9-5-1 2-14 9-6z" />
          <line x1="24" y1="13" x2="24" y2="40" />
          <path d="M15 26h5v6h-5zM28 26h5v6h-5z" />
        </svg>
      );

    case 'hoodies':
      return (
        <svg {...common}>
          <path d="M17 13c0-5 3-7 7-7s7 2 7 7" />
          <path d="M17 13l-8 4-3 14 5 1 2-9v17h22V23l2 9 5-1-3-14-8-4" />
          <path d="M18 31h12l2 6H16l2-6z" />
          <line x1="21" y1="14" x2="21" y2="20" />
          <line x1="27" y1="14" x2="27" y2="20" />
        </svg>
      );

    case 'watches':
      return (
        <svg {...common}>
          <rect x="19" y="6" width="10" height="8" />
          <rect x="19" y="34" width="10" height="8" />
          <circle cx="24" cy="24" r="10" />
          <polyline points="24 18 24 24 28 26" />
          <line x1="35" y1="22" x2="35" y2="26" />
        </svg>
      );

    case 'wallets':
      return (
        <svg {...common}>
          <rect x="8" y="14" width="32" height="22" rx="2" />
          <path d="M11 14l23-5v5" />
          <path d="M31 22h9v6h-9a3 3 0 0 1 0-6z" />
          <circle cx="32" cy="25" r="0.8" fill="currentColor" />
        </svg>
      );

    case 'belts':
      return (
        <svg {...common}>
          <ellipse cx="24" cy="24" rx="16" ry="9" />
          <rect x="19" y="29" width="10" height="8" rx="1" />
          <line x1="24" y1="29" x2="24" y2="33" />
          <circle cx="31" cy="33" r="0.7" fill="currentColor" />
          <circle cx="35" cy="32" r="0.7" fill="currentColor" />
        </svg>
      );

    case 'accessories':
    default:
      return (
        <svg {...common}>
          <path d="M9 22h11a2 2 0 0 1 2 2v3a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5v-5z" />
          <path d="M28 22h11v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5v-3a2 2 0 0 1 2-2z" />
          <path d="M22 24c1.5-1 2.5-1 4 0" />
          <line x1="9" y1="22" x2="14" y2="15" />
          <line x1="39" y1="22" x2="34" y2="15" />
        </svg>
      );
  }
};
