// Fecha y hora: 2026-11-28 08:44:00-04:00
// Suite de hooks detectores de tamaño, breakpoints, orientación y modo Dual (Desktop / vs Móvil /m)

import { useEffect, useState } from 'react';

export type BreakpointName = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const BREAKPOINT_VALUES: Record<BreakpointName, number> = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

function resolveBreakpoint(width: number): BreakpointName {
  if (width >= 1536) return '2xl';
  if (width >= 1280) return 'xl';
  if (width >= 1024) return 'lg';
  if (width >= 768) return 'md';
  if (width >= 640) return 'sm';
  return 'xs';
}

export function useViewport() {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setSize({ width: window.innerWidth, height: window.innerHeight });
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return {
    width: size.width,
    height: size.height,
    orientation: size.width >= size.height ? ('landscape' as const) : ('portrait' as const),
  };
}

export function useBreakpoint() {
  const { width } = useViewport();
  const current = resolveBreakpoint(width);

  const isAtLeast = (bp: BreakpointName) => width >= BREAKPOINT_VALUES[bp];
  const isBelow = (bp: BreakpointName) => width < BREAKPOINT_VALUES[bp];

  // Control determinístico de columnas y escala tipográfica por dispositivo
  const kpiColumns = isAtLeast('lg') ? 4 : 2;
  const cardColumns = isAtLeast('xl') ? 3 : isAtLeast('md') ? 2 : 1;
  const headingClass = isAtLeast('lg') ? 'text-[26px] leading-tight' : isAtLeast('md') ? 'text-[22px] leading-tight' : 'text-[20px] leading-snug';
  const bodyClass = isAtLeast('lg') ? 'text-[15px]' : 'text-[14px]';

  return {
    width,
    current,
    isAtLeast,
    isBelow,
    kpiColumns,
    cardColumns,
    headingClass,
    bodyClass,
  };
}

export function useDeviceCapabilities() {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    setIsTouch(coarse || 'ontouchstart' in window);
  }, []);

  return { isTouch };
}

export function useResponsiveMode() {
  const { width } = useViewport();
  const [manualMode, setManualMode] = useState<'auto' | 'mobile' | 'desktop'>('auto');

  const detectedMobile = width < 768;
  const isMobile = manualMode === 'auto' ? detectedMobile : manualMode === 'mobile';
  const isTablet = !isMobile && width >= 768 && width < 1024;
  const isDesktop = !isMobile;

  return {
    width,
    isMobile,
    isTablet,
    isDesktop,
    manualMode,
    setManualMode,
    routePrefix: isMobile ? '/m' : '',
  };
}
