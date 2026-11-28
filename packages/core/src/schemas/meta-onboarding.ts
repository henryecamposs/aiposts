// Fecha y hora: 2026-11-28 11:16:00-04:00
// Esquemas Zod para validación de conexión de canales (WhatsApp Cloud/BYO/Baileys QR, Instagram, Facebook y Enlace Mágico)

import { z } from 'zod';

export const whatsappByoSchema = z.object({
  accountName: z.string().min(2, 'Escribe el nombre de tu WhatsApp (mín. 2 letras).').max(60),
  phoneDisplay: z.string().min(7, 'Escribe el número con código de país (ej. +58 412...).').max(30),
  phoneNumberId: z.string().min(6, 'Ingresa el ID de número proporcionado por WhatsApp.').max(64),
  wabaId: z.string().min(6, 'Ingresa el ID de cuenta comercial (WABA).').max(64),
  accessToken: z.string().min(20, 'Pega la llave de acceso completa.').max(1024),
});

export type WhatsAppByoInput = z.infer<typeof whatsappByoSchema>;

export const baileysConsentSchema = z.object({
  accountName: z.string().min(2, 'Escribe un nombre para identificar esta línea.').max(60),
  phoneDisplay: z.string().min(7, 'Indica el número que vas a vincular.').max(30),
  riskConsentAccepted: z.literal(true, {
    errorMap: () => ({
      message: 'Debes confirmar que tu empresa autoriza esta conexión experimental de alto riesgo.',
    }),
  }),
});

export type BaileysConsentInput = z.infer<typeof baileysConsentSchema>;

export const socialByoTokenSchema = z.object({
  accountName: z.string().min(2, 'Escribe el nombre visible de la cuenta.').max(60),
  handle: z.string().min(2, 'Escribe el @usuario o dirección de la página.').max(60),
  externalAccountId: z.string().min(5, 'Ingresa el ID numérico de la cuenta o página.').max(64),
  accessToken: z.string().min(20, 'Pega la llave de acceso completa.').max(1024),
});

export type SocialByoTokenInput = z.infer<typeof socialByoTokenSchema>;

export const createMagicLinkSchema = z.object({
  workspaceId: z.string().min(1),
  allowedChannels: z.array(z.enum(['instagram', 'facebook', 'whatsapp', 'tiktok'])).min(1),
});
