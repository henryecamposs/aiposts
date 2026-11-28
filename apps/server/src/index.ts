// Fecha y hora: 2026-11-28 11:20:30-04:00
// Servidor Express AIPosts (Fase 2 Linveo VPS + Microservicio Opcional WhatsApp Baileys QR)

import express from 'express';
import cors from 'cors';
import QRCode from 'qrcode';
import { z } from 'zod';
import { BaileysSessionManager } from './baileys/baileys-manager.js';

const app = express();
app.use(cors());
app.use(express.json());

const baileys = new BaileysSessionManager();

const startSchema = z.object({
  workspaceId: z.string().min(1),
  riskConsentAccepted: z.literal(true),
  webhookForwardUrl: z.string().url().optional(),
});

const sendSchema = z.object({
  workspaceId: z.string().min(1),
  to: z.string().min(7),
  text: z.string().min(1).max(2000),
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'aiposts-server', timezone: 'America/Caracas' });
});

app.post('/api/baileys/session/start', async (req, res) => {
  const parsed = startSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Debes confirmar el consentimiento de alto riesgo para iniciar sesión QR.' });
    return;
  }
  try {
    const snapshot = await baileys.startSession(parsed.data);
    const qrDataUrl = snapshot.qrPayload ? await QRCode.toDataURL(snapshot.qrPayload) : null;
    res.json({ ...snapshot, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error iniciando sesión QR.' });
  }
});

app.get('/api/baileys/session/:workspaceId/status', async (req, res) => {
  const snapshot = baileys.getSessionSnapshot(req.params.workspaceId);
  const qrDataUrl = snapshot.qrPayload ? await QRCode.toDataURL(snapshot.qrPayload) : null;
  res.json({ ...snapshot, qrDataUrl });
});

app.post('/api/baileys/send', async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Datos de mensaje inválidos.' });
    return;
  }
  const result = await baileys.sendProtectedMessage(parsed.data.workspaceId, parsed.data.to, parsed.data.text);
  res.status(result.sent ? 200 : 429).json(result);
});

app.post('/api/baileys/session/:workspaceId/disconnect', async (req, res) => {
  await baileys.disconnectSession(req.params.workspaceId);
  res.json({ disconnected: true });
});

const port = Number(process.env.PORT ?? 4090);
app.listen(port, () => {
  console.log(`[AIPosts Server] Escuchando en puerto ${port} (America/Caracas)`);
});
