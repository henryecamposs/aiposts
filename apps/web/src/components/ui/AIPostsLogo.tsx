// Fecha y hora: 2026-11-28 08:44:30-04:00
// Componente oficial AIPostsLogo (Isotipo geométrico limpio en "A" + Fonotipo sólido CamelCase)

import React from 'react';
import { useAppStore } from '@aiposts/core';
import { cn } from '@/lib/cn';

interface AIPostsLogoProps {
  variant?: 'full' | 'compact' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const ICON_SIZES = {
  sm: 28,
  md: 36,
  lg: 46,
  xl: 60,
};

const TEXT_SIZES = {
  sm: 'text-lg',
  md: 'text-[22px]',
  lg: 'text-[28px]',
  xl: 'text-[36px]',
};

export const AIPostsLogo: React.FC<AIPostsLogoProps> = ({
  variant = 'full',
  size = 'md',
  className,
}) => {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'dark-smoke';

  const colors = isDark
    ? { lila: '#A78BFA', lilaSuave: '#DDD6FE', accentIcon: '#B4F82A', accentText: '#B4F82A' }
    : { lila: '#7C3AED', lilaSuave: '#C4B5FD', accentIcon: '#A3E635', accentText: '#7CC412' };

  const iconDim = ICON_SIZES[size];

  const isotype = (
    <svg
      width={iconDim}
      height={iconDim}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Superior Izquierda (Lila) */}
      <path
        d="M 50.00 12.16 Q 48.75 12.16 47.49 14.32 L 30.45 43.71 Q 28.54 47.00 31.82 48.91 L 47.76 58.19 Q 48.88 58.85 50.00 58.85 Z"
        fill={colors.lila}
      />
      {/* Superior Derecha (Accent Lime) */}
      <path
        d="M 50.00 12.16 Q 51.25 12.16 52.51 14.32 L 69.55 43.71 Q 71.46 47.00 68.18 48.91 L 52.24 58.19 Q 51.12 58.85 50.00 58.85 Z"
        fill={colors.accentIcon}
      />
      {/* Pata Inferior Izquierda (Lila Suave) */}
      <path
        d="M 22.34 57.69 Q 24.25 54.40 27.53 56.31 L 41.92 64.69 Q 45.20 66.60 43.29 69.89 L 31.08 90.96 Q 29.17 94.25 25.89 92.34 L 12.02 84.26 Q 8.22 82.05 10.43 78.24 Z"
        fill={colors.lilaSuave}
      />
      {/* Pata Inferior Derecha (Accent Lime) */}
      <path
        d="M 58.08 64.69 Q 54.80 66.60 56.71 69.89 L 68.92 90.96 Q 70.83 94.25 74.11 92.34 L 87.98 84.26 Q 91.78 82.05 89.57 78.24 L 77.66 57.69 Q 75.75 54.40 72.47 56.31 Z"
        fill={colors.accentIcon}
      />
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={cn('inline-flex items-center justify-center select-none', className)} aria-label="AIPosts">
        {isotype}
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-center select-none', variant === 'compact' ? 'gap-2' : 'gap-2.5', className)}>
      {isotype}
      <span className={cn('font-sans font-bold tracking-tight leading-none', TEXT_SIZES[size])}>
        <span style={{ color: colors.lila }}>AI</span>
        <span style={{ color: colors.accentText }}>Posts</span>
      </span>
    </span>
  );
};
