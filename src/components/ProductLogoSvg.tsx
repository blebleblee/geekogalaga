import React from 'react';
import type { EnemyType } from '../game/types';

interface ProductLogoSvgProps {
  kind: EnemyType | 'geeko';
  size?: number;
  className?: string;
}

export const ProductLogoSvg: React.FC<ProductLogoSvgProps> = ({
  kind,
  size = 36,
  className = '',
}) => {
  switch (kind) {
    case 'geeko':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M24 4L33 16L43 30L39 40L32 36L24 41L16 36L9 40L5 30L15 16L24 4Z"
            fill="#0C322C"
            stroke="#30BA78"
            strokeWidth="2"
          />
          <path
            d="M24 7C31 14 34 21 34 29L29 34L24 31L19 34L14 29C14 21 17 14 24 7Z"
            fill="#30BA78"
          />
          <path d="M24 11V29" stroke="#90EBCD" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="19" cy="19" r="3" fill="#070E0D" />
          <circle cx="29" cy="19" r="3" fill="#070E0D" />
          <circle cx="19" cy="18.5" r="1.3" fill="#E9F3EE" />
          <circle cx="29" cy="18.5" r="1.3" fill="#E9F3EE" />
          <path d="M24 27A4 4 0 1 1 20.5 30" stroke="#0C322C" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'k3s':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <polygon
            points="24,6 38,13 41,28 31,40 17,40 7,28 10,13"
            fill="#082F49"
            stroke="#38BDF8"
            strokeWidth="2.2"
          />
          <circle cx="24" cy="24" r="11" stroke="#7DD3FC" strokeWidth="1.2" strokeDasharray="3 3" />
          <text
            x="24"
            y="27"
            textAnchor="middle"
            fill="#E0F2FE"
            fontSize="11"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            K3s
          </text>
        </svg>
      );

    case 'rke2':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <polygon
            points="17,7 31,7 41,17 41,31 31,41 17,41 7,31 7,17"
            fill="#0F2E2B"
            stroke="#2DD4BF"
            strokeWidth="2.2"
          />
          <circle cx="24" cy="24" r="12" stroke="#99F6E4" strokeWidth="1.2" />
          <text
            x="24"
            y="27"
            textAnchor="middle"
            fill="#CCFBF1"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            RKE2
          </text>
        </svg>
      );

    case 'rancher':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14 17C5 13 6 6 9 4C11 10 15 13 18 14H30C33 13 37 10 39 4C42 6 43 13 34 17L37 28L31 39H17L11 28L14 17Z"
            fill="#0284C7"
            stroke="#BAE6FD"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="24" r="2.6" fill="#070E0D" />
          <circle cx="29" cy="24" r="2.6" fill="#070E0D" />
          <rect x="19" y="31" width="10" height="3" rx="1" fill="#E0F2FE" />
        </svg>
      );

    case 'harvester':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <polygon
            points="24,5 41,14.5 41,33.5 24,43 7,33.5 7,14.5"
            fill="#064E3B"
            stroke="#10B981"
            strokeWidth="2.2"
          />
          <rect x="14" y="15" width="20" height="3.5" rx="1" fill="#34D399" />
          <rect x="12" y="22" width="24" height="3.5" rx="1" fill="#34D399" />
          <rect x="15" y="29" width="18" height="3.5" rx="1" fill="#34D399" />
        </svg>
      );

    case 'observability':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5 24C12 11 36 11 43 24C36 37 12 37 5 24Z"
            fill="#2E1065"
            stroke="#A78BFA"
            strokeWidth="2.2"
          />
          <circle cx="24" cy="24" r="8.5" fill="#8B5CF6" />
          <circle cx="24" cy="24" r="3.8" fill="#34D399" />
          <path
            d="M11 24H18L21 18L26 30L29 24H37"
            stroke="#E9F3EE"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'neuvector':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M24 5L40 13L38 30L24 43L10 30L8 13L24 5Z"
            fill="#064E3B"
            stroke="#10B981"
            strokeWidth="2.2"
          />
          <path
            d="M16 17L24 32L32 17"
            stroke="#F59E0B"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'longhorn':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14 15C6 13 3 7 2 14C5 19 10 21 15 22Z"
            fill="#FBBF24"
            stroke="#991B1B"
            strokeWidth="1.3"
          />
          <path
            d="M34 15C42 13 45 7 46 14C43 19 38 21 33 22Z"
            fill="#FBBF24"
            stroke="#991B1B"
            strokeWidth="1.3"
          />
          <path
            d="M24 9L36 14L38 27L32 39L24 43L16 39L10 27L12 14L24 9Z"
            fill="#B91C1C"
            stroke="#FCA5A5"
            strokeWidth="2"
          />
          <rect x="16" y="15" width="4.5" height="3.2" fill="#F97316" />
          <rect x="21.8" y="15" width="4.5" height="3.2" fill="#F97316" />
          <rect x="27.5" y="15" width="4.5" height="3.2" fill="#F97316" />
          <polygon points="15,24 21,26.5 16,29" fill="#FEF08A" />
          <polygon points="33,24 27,26.5 32,29" fill="#FEF08A" />
          <path d="M20 35A4 4 0 0 0 28 35" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
