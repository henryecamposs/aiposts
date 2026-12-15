// Fecha y hora: 2026-11-28 08:45:00-04:00
// Primitivas optimizadas del Design System AIPosts (Card, Button, Badge, ChannelBadge, BottomDrawer, ModalDialog)

import React from 'react';
import { X, Instagram, Facebook, MessageCircle, Clapperboard, Globe } from 'lucide-react';
import type { DomainBadgeTone, SocialChannelType } from '@aiposts/core';
import { cn } from '@/lib/cn';

/* --- CARD --- */
export const Card: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean; padding?: 'none' | 'sm' | 'md' | 'lg' }
> = ({ className, interactive = false, padding = 'md', children, ...props }) => {
  const padClass = { none: '', sm: 'p-3.5', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-6' }[padding];
  return (
    <div
      className={cn('aiposts-card rounded-2xl', interactive && 'aiposts-card-interactive', padClass, className)}
      {...props}
    >
      {children}
    </div>
  );
};

/* --- BUTTON --- */
type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
  }
> = ({ variant = 'primary', size = 'md', className, children, ...props }) => {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-primary-foreground hover:opacity-95 shadow-sm',
    accent: 'bg-accent text-accent-foreground hover:brightness-95 font-bold shadow-sm',
    secondary: 'bg-secondary text-secondary-foreground hover:opacity-90',
    outline: 'bg-card text-foreground border border-border hover:border-primary/40 hover:bg-secondary/40',
    ghost: 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-muted/70',
    danger: 'bg-destructive/10 text-destructive hover:bg-destructive/20',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-3 text-xs rounded-xl gap-1.5',
    md: 'h-10 px-4 text-sm rounded-xl gap-2',
    lg: 'h-11 px-5 text-sm rounded-xl gap-2',
    icon: 'h-10 w-10 rounded-xl justify-center',
  };
  return (
    <button
      type={props.type ?? 'button'}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

/* --- BADGE --- */
type BadgeTone = 'lila' | 'soft' | 'lime' | 'neutral' | 'danger';

export const Badge: React.FC<React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }> = ({
  tone = 'soft',
  className,
  children,
  ...props
}) => {
  const tones: Record<BadgeTone, string> = {
    lila: 'bg-primary text-primary-foreground',
    soft: 'bg-secondary text-secondary-foreground',
    lime: 'bg-accent text-accent-foreground font-bold',
    neutral: 'bg-muted text-muted-foreground',
    danger: 'bg-destructive/15 text-destructive',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap',
        tones[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

/* --- CHANNEL BADGE & BRAND ICON --- */
const CHANNEL_META: Record<
  SocialChannelType,
  { label: string; short: string; colorClass: string; bgBadgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  instagram: {
    label: 'Instagram',
    short: 'IG',
    colorClass: 'text-[#E1306C]',
    bgBadgeClass: 'bg-[#E1306C]/15 text-[#E1306C] border-[#E1306C]/30',
    Icon: Instagram,
  },
  facebook: {
    label: 'Facebook',
    short: 'FB',
    colorClass: 'text-[#1877F2]',
    bgBadgeClass: 'bg-[#1877F2]/15 text-[#1877F2] border-[#1877F2]/30',
    Icon: Facebook,
  },
  whatsapp: {
    label: 'WhatsApp',
    short: 'WA',
    colorClass: 'text-[#25D366]',
    bgBadgeClass: 'bg-[#25D366]/15 text-[#25D366] border-[#25D366]/30',
    Icon: MessageCircle,
  },
  tiktok: {
    label: 'TikTok',
    short: 'TT',
    colorClass: 'text-[#06B6D4]',
    bgBadgeClass: 'bg-[#06B6D4]/15 text-[#06B6D4] border-[#06B6D4]/30',
    Icon: Clapperboard,
  },
  web_widget: {
    label: 'Web',
    short: 'WEB',
    colorClass: 'text-primary',
    bgBadgeClass: 'bg-primary/15 text-primary border-primary/30',
    Icon: Globe,
  },
};

export const ChannelBrandIcon: React.FC<{
  channel: SocialChannelType;
  className?: string;
}> = ({ channel, className }) => {
  const { Icon, colorClass } = CHANNEL_META[channel];
  return <Icon className={cn('w-4 h-4 shrink-0', colorClass, className)} />;
};

export const ChannelBadge: React.FC<{
  channel: SocialChannelType;
  compact?: boolean;
  className?: string;
}> = ({ channel, compact = false, className }) => {
  const { label, short, Icon, bgBadgeClass } = CHANNEL_META[channel];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap border',
        bgBadgeClass,
        className
      )}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{compact ? short : label}</span>
    </span>
  );
};

export function getChannelLabel(channel: SocialChannelType): string {
  return CHANNEL_META[channel]?.label ?? channel;
}

const SYSTEM_TONE_CLASSES: Record<DomainBadgeTone | 'muted', string> = {
  lime: 'bg-accent/15 text-accent-foreground dark:text-accent border-accent/40',
  lila: 'bg-primary/15 text-primary border-primary/35',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
  muted: 'bg-muted text-muted-foreground border-border',
};

export const SystemOriginBadge: React.FC<{
  label: string;
  tone?: DomainBadgeTone | 'muted';
  domain?: string;
  className?: string;
}> = ({ label, tone = 'lila', domain, className }) => (
  <span
    title={domain ? `Sistema: ${label} · Origen: ${domain}` : `Sistema: ${label}`}
    className={cn(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-tight whitespace-nowrap border',
      SYSTEM_TONE_CLASSES[tone] ?? SYSTEM_TONE_CLASSES.lila,
      className
    )}
  >
    <Globe className="w-2.5 h-2.5 shrink-0" />
    <span>{label}</span>
  </span>
);

/* --- INPUT / TEXTAREA --- */
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    className={cn(
      'w-full h-10 rounded-xl bg-background border border-border px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition',
      className
    )}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...props }) => (
  <textarea
    className={cn(
      'w-full rounded-xl bg-background border border-border p-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition resize-none',
      className
    )}
    {...props}
  />
);

/* --- BOTTOM DRAWER MÓVIL --- */
export const BottomDrawer: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/45 backdrop-blur-[2px] flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-card border-t border-x border-border rounded-t-3xl p-5 pb-safe shadow-2xl animate-drawer-up max-h-[86vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-11 h-1.5 rounded-full bg-muted mx-auto mb-4" />
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold font-display text-foreground">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar">
            <X className="w-4 h-4" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
};

/* --- MODAL ESTÁNDAR (Pilar UI border-t border-primary) --- */
export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ open, title, subtitle, maxWidth = 'lg', onClose, footer, children }) => {
  if (!open) return null;

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/45 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-fast"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col',
          maxWidthClasses[maxWidth]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
          <div>
            <h3 className="text-base font-bold font-display text-foreground">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-primary/30 bg-background/60 flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
