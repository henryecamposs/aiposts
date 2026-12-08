// Fecha y hora: 2026-12-08 16:18:00-04:00
// Renderizador HTML5 Canvas -> JPEG de alta resolución (1080px) para publicación directa en Instagram Graph API

import type { ContentFormat } from '@aiposts/core';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.length > 0) {
    const last = lines[maxLines - 1];
    if (!last.endsWith('...') && testRemaining(words, lines)) {
      lines[maxLines - 1] = `${last.slice(0, Math.max(0, last.length - 3))}...`;
    }
  }
  return lines;
}

function testRemaining(words: string[], lines: string[]): boolean {
  const used = lines.join(' ').split(/\s+/).length;
  return words.length > used;
}

export async function renderPostCardToJpegBlob(params: {
  title: string;
  caption: string;
  format: ContentFormat;
  brandLabel?: string;
}): Promise<Blob> {
  const width = 1080;
  const height = params.format === '1:1' ? 1080 : params.format === '9:16' ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el renderizador gráfico.');

  // Fondo degradado profesional Dual Smoke + Marca
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#18132B');
  grad.addColorStop(0.5, '#5B21B6');
  grad.addColorStop(1, '#7C3AED');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Halo decorativo verde lima neón
  const glow = ctx.createRadialGradient(width * 0.85, height * 0.18, 40, width * 0.85, height * 0.18, 460);
  glow.addColorStop(0, 'rgba(190, 242, 100, 0.38)');
  glow.addColorStop(1, 'rgba(190, 242, 100, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const pad = 86;

  // Pill superior de marca
  const badgeText = (params.brandLabel || '@dpanasoftve · dPana Soft').toUpperCase();
  ctx.font = 'bold 28px system-ui, -apple-system, Segoe UI, sans-serif';
  const badgeW = Math.min(width - pad * 2, ctx.measureText(badgeText).width + 64);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.roundRect(pad, pad, badgeW, 66, 33);
  ctx.fill();
  ctx.fillStyle = '#BEF264';
  ctx.fillText(badgeText, pad + 32, pad + 43);

  // Título principal
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px system-ui, -apple-system, Segoe UI, sans-serif';
  const titleLines = wrapLines(ctx, params.title || 'dPana Soft, C.A.', width - pad * 2, 4);
  let y = Math.round(height * 0.32);
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 84;
  }

  // Subtítulo / Copy resumido
  y += 28;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '500 36px system-ui, -apple-system, Segoe UI, sans-serif';
  const cleanCaption = params.caption.replace(/\n+/g, ' ').trim();
  const capLines = wrapLines(ctx, cleanCaption, width - pad * 2, 5);
  for (const line of capLines) {
    ctx.fillText(line, pad, y);
    y += 52;
  }

  // Barra CTA inferior
  const barH = 112;
  const barY = height - pad - barH;
  ctx.fillStyle = 'rgba(15, 14, 24, 0.55)';
  ctx.beginPath();
  ctx.roundRect(pad, barY, width - pad * 2, barH, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText('Escríbenos "INFO" al DM o WhatsApp', pad + 38, barY + 68);

  ctx.fillStyle = '#BEF264';
  ctx.font = '800 34px system-ui, -apple-system, Segoe UI, sans-serif';
  const cta = 'dpana.com.ve →';
  const ctaW = ctx.measureText(cta).width;
  ctx.fillText(cta, width - pad - 38 - ctaW, barY + 68);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo exportar la imagen JPEG.'))),
      'image/jpeg',
      0.92
    );
  });
}
