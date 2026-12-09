// Fecha y hora: 2026-11-28 08:36:30-04:00
// Esquemas Zod compartidos para validación de formularios (React Hook Form) y contratos de datos

import { z } from 'zod';

export const socialChannelSchema = z.enum(['instagram', 'facebook', 'whatsapp', 'tiktok']);
export const priorityTierSchema = z.enum(['urgent_1m', 'immediate_5m', 'scheduled_5h']);
export const contentKindSchema = z.enum(['post', 'video', 'carousel']);
export const contentFormatSchema = z.enum(['1:1', '4:5', '9:16']);

export const loginSchema = z.object({
  email: z.string().email('Escribe un correo válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

export const createPostSchema = z.object({
  title: z.string().min(3, 'Escribe un título corto').max(120),
  caption: z.string().min(5, 'Escribe el mensaje de tu publicación').max(2200),
  kind: contentKindSchema,
  format: contentFormatSchema,
  channels: z.array(socialChannelSchema).min(1, 'Elige al menos una red social'),
  priorityTier: priorityTierSchema,
});

export const createFlowSchema = z.object({
  name: z.string().min(3, 'Dale un nombre fácil de recordar').max(80),
  triggerKeyword: z.string().min(2, 'Escribe la palabra clave').max(40),
  replyMessage: z.string().min(5, 'Escribe la respuesta automática').max(600),
  channels: z.array(socialChannelSchema).min(1, 'Elige al menos una red'),
});

export const createContactSchema = z.object({
  fullName: z.string().min(2, 'Escribe el nombre'),
  handle: z.string().min(2, 'Escribe el usuario o teléfono'),
  primaryChannel: socialChannelSchema,
  phone: z.string().optional(),
  city: z.string().optional(),
  tag: z.string().optional(),
});

export const workspaceSettingsSchema = z.object({
  name: z.string().min(2, 'Nombre del negocio requerido'),
  category: z.string().min(2, 'Rubro requerido'),
  voiceTone: z.string().min(3, 'Describe el tono de tu marca'),
  whatsappContact: z.string().optional(),
});

export const workspaceAiSettingsSchema = z.object({
  providerMode: z.enum(['aipos_api', 'gemini', 'openai']),
  autoReplyEnabled: z.boolean(),
  modelName: z.string().min(2, 'Selecciona o escribe un modelo'),
  apiKey: z.string().optional(),
  businessTemplate: z.enum([
    'generic',
    'sales',
    'support',
    'personal_brand',
    'health',
    'restaurant',
    'real_estate',
    'saas_tech',
  ]),
  genericSystemPrompt: z.string().min(10, 'Escribe el prompt genérico (mínimo 10 caracteres)'),
  whatsappPrompt: z.string().optional(),
  instagramPrompt: z.string().optional(),
  facebookPrompt: z.string().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type CreatePostFormValues = z.infer<typeof createPostSchema>;
export type CreateFlowFormValues = z.infer<typeof createFlowSchema>;
export type CreateContactFormValues = z.infer<typeof createContactSchema>;
export type WorkspaceSettingsFormValues = z.infer<typeof workspaceSettingsSchema>;
export type WorkspaceAiSettingsFormValues = z.infer<typeof workspaceAiSettingsSchema>;
