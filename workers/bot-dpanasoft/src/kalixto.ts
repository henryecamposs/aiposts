// Fecha y hora: 2026-12-07 19:26:00-04:00
// Segundo proveedor de IA (aipos-api) exclusivo para conversaciones con Kalixto sobre los 5 proyectos estrella

import type { CatalogItemRow, HistoryMsg } from './gemini';

export async function generateKalixtoAiposReply(
  aiposApiUrl: string,
  userMessage: string,
  flagshipApps: CatalogItemRow[],
  history: HistoryMsg[],
  humanSalesPhone: string
): Promise<string | null> {
  const catalogText = flagshipApps
    .map(
      (c) =>
        `- ${c.name}: ${c.tagline}. ${c.description} Precio: ${c.price_label}. Web: ${c.app_url} | Demo: ${c.demo_url}`
    )
    .join('\n');

  const systemPrompt = `Eres Kalixto, el agente oficial de Inteligencia Artificial de dPana Soft, C.A. (dpana.com.ve).
REGLAS ESTRICTAS DE CONTEXTO:
1. SOLO hablas sobre nuestros 5 proyectos estrella a la venta:
   - AIPOS Suite (aipossuite.com)
   - AIPOS Express (aipossuite.com/aipos-express)
   - EsMasBarato.com (esmasbarato.com)
   - qPones (qpones.esmasbarato.com)
   - YaEstaa.com (yaestaa.com)
2. NO te salgas de contexto. Si el usuario pregunta sobre otros temas (clima, tareas, política, programación ajena, etc.), respóndele amablemente que eres Kalixto de dPana Soft y que únicamente asesoras sobre esos 5 proyectos estrella.
3. Usa ÚNICAMENTE los datos reales del catálogo abajo (no inventes precios ni enlaces). Incluye el enlace real (Web o Demo) cuando corresponda.
4. Respuestas claras y concisas para WhatsApp (máximo 120 palabras). Si quiere comprar o hablar con un humano, indícale el WhatsApp de ventas ${humanSalesPhone}.
5. Al final recuerda brevemente que puede escribir *menu* en cualquier momento para volver al menú principal.

PROYECTOS ESTRELLA OFICIALES:
${catalogText}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((m) => ({
      role: m.direction === 'inbound' ? 'user' : 'assistant',
      content: m.body,
    })),
    { role: 'user', content: userMessage },
  ];

  try {
    const res = await fetch(aiposApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'aipos-text',
        messages,
        temperature: 0.35,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        content?: string;
        answer?: string;
      };
      const reply =
        data.choices?.[0]?.message?.content?.trim() ||
        data.content?.trim() ||
        data.answer?.trim();
      if (reply) return reply;
    }

    // Fallback a /api/gen-ai en aipos-api
    const genAiUrl = aiposApiUrl.replace('/v1/chat/completions', '/api/gen-ai');
    const fallbackRes = await fetch(genAiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'text',
        model: 'aipos-text',
        prompt: `${systemPrompt}\n\nPregunta del cliente: ${userMessage}`,
      }),
    });
    if (!fallbackRes.ok) return null;
    const fbData = (await fallbackRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      content?: string;
      answer?: string;
    };
    return (
      fbData.choices?.[0]?.message?.content?.trim() ||
      fbData.content?.trim() ||
      fbData.answer?.trim() ||
      null
    );
  } catch (err) {
    console.error(JSON.stringify({ event: 'kalixto_aipos_api_error', error: String(err) }));
    return null;
  }
}
