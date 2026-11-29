// Fecha y hora: 2026-11-29 07:27:45-04:00
// Esquemas Zod para Bots Engine, Tienda (Manual + API Import), Sucursales, Métodos de Pago, Variables, CRM y Widget Web

import { z } from 'zod';

export const botTriggerTypeSchema = z.enum([
  'post_comment_or_like',
  'post_comment',
  'post_like_reaction',
  'story_reply_mention',
  'whatsapp_welcome',
  'whatsapp_cart_checkout',
  'keyword_message',
  'new_follower',
  'bot_handoff',
  'incoming_webhook',
  'comment_keyword',
  'dm_keyword',
  'story_mention',
  'whatsapp_inbound',
]);

export const storeProductSchema = z.object({
  sku: z.string().min(2, 'Ingresa un código o SKU').max(40),
  name: z.string().min(2, 'Ingresa el nombre del producto').max(120),
  description: z.string().min(4, 'Agrega una descripción breve').max(500),
  priceUsd: z.coerce.number().min(0.1, 'El precio debe ser mayor a 0'),
  stock: z.coerce.number().int().min(0, 'Stock inválido'),
  category: z.string().min(2, 'Categoría requerida').max(60),
  imageUrl: z.string().url('Ingresa una URL de imagen válida (https://...)'),
  rating: z.coerce.number().min(1, 'Mínimo 1.0').max(5, 'Máximo 5.0'),
  position: z.coerce.number().int().min(1, 'Posición mínima 1'),
  active: z.boolean().default(true),
});

export const apiProductImportSchema = z.object({
  apiUrl: z.string().url('Ingresa una URL válida de API (https://...)'),
  responsePath: z.string().min(1, 'Ruta del array en el JSON (ej: items o products)'),
  defaultCategory: z.string().min(2, 'Categoría por defecto'),
  nameField: z.string().min(1, 'Campo nombre'),
  priceField: z.string().min(1, 'Campo precio'),
  stockField: z.string().min(1, 'Campo stock'),
  imageField: z.string().min(1, 'Campo imagen'),
  ratingField: z.string().min(1, 'Campo valoración'),
  positionField: z.string().min(1, 'Campo posición'),
});

export const storeBranchSchema = z.object({
  name: z.string().min(2, 'Nombre de la sucursal requerido').max(80),
  city: z.string().min(2, 'Ciudad requerida').max(60),
  address: z.string().min(5, 'Dirección completa requerida').max(220),
  hours: z.string().min(3, 'Horario de atención requerido').max(100),
  phone: z.string().min(6, 'Teléfono de contacto requerido').max(40),
  mapsUrl: z.string().url('Enlace válido de Google Maps (https://...)'),
  active: z.boolean().default(true),
});

export const paymentMethodSchema = z.object({
  kind: z.enum(['pago_movil', 'zelle', 'transferencia', 'efectivo', 'link_pago']),
  label: z.string().min(2, 'Nombre del método de pago').max(80),
  instructions: z.string().min(5, 'Escribe los datos para que el cliente pague').max(400),
  requiresReference: z.boolean().default(true),
  externalPayUrl: z.string().optional(),
  active: z.boolean().default(true),
});

export const botVariableSchema = z.object({
  key: z
    .string()
    .min(2, 'Clave requerida')
    .max(50)
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Usa solo letras, números, guion bajo o punto'),
  label: z.string().min(2, 'Nombre descriptivo requerido').max(80),
  scope: z.enum(['global_presaved', 'contact_field', 'system_array']),
  valueType: z.enum(['text', 'number', 'json', 'url', 'array']),
  defaultValue: z.string().min(1, 'Valor inicial o pre-guardado requerido'),
  description: z.string().optional(),
});

export const webWidgetSchema = z.object({
  name: z.string().min(2, 'Nombre del botón web').max(80),
  mode: z.enum(['hybrid_chat_and_channels', 'chat_only', 'channels_only']),
  assignedBotId: z.string().min(1, 'Selecciona el bot que atenderá en la web'),
  position: z.enum(['bottom-right', 'bottom-left']),
  accentColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color HEX válido (#7C3AED)'),
  launcherLabel: z.string().min(2, 'Texto del botón').max(40),
  welcomeTitle: z.string().min(2, 'Título de bienvenida').max(80),
  welcomeMessage: z.string().min(4, 'Mensaje de bienvenida').max(240),
  whatsappNumber: z.string().optional(),
  whatsappPrefill: z.string().optional(),
  instagramHandle: z.string().optional(),
  facebookPageSlug: z.string().optional(),
  active: z.boolean().default(true),
});

export const contactObservationSchema = z.object({
  text: z.string().min(3, 'Escribe una observación clara del cliente').max(400),
});

export type StoreProductFormValues = z.infer<typeof storeProductSchema>;
export type ApiProductImportFormValues = z.infer<typeof apiProductImportSchema>;
export type StoreBranchFormValues = z.infer<typeof storeBranchSchema>;
export type PaymentMethodFormValues = z.infer<typeof paymentMethodSchema>;
export type BotVariableFormValues = z.infer<typeof botVariableSchema>;
export type WebWidgetFormValues = z.infer<typeof webWidgetSchema>;
export type ContactObservationFormValues = z.infer<typeof contactObservationSchema>;
