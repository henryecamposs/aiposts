// Fecha y hora: 2026-12-06 18:54:00-04:00
// Asistente Gemini AI grounded exclusivamente con el catálogo real en Cloudflare D1

export interface CatalogItemRow {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  price_label: string;
  app_url: string;
  demo_url: string;
}

export interface HistoryMsg {
  direction: string;
  body: string;
}

export async function generateGroundedReply(
  apiKey: string,
  userMessage: string,
  catalog: CatalogItemRow[],
  history: HistoryMsg[],
  humanSalesPhone: string
): Promise<string | null> {
  if (!apiKey) return null;

  const catalogText = catalog
    .map(
      (c) =>
        `- ${c.name} [${c.category}]: ${c.tagline}. ${c.description} Precio: ${c.price_label}. Web: ${c.app_url} | Demo: ${c.demo_url}`
    )
    .join('\n');

  const historyText = history
    .slice(-6)
    .map((m) => `${m.direction === 'inbound' ? 'Cliente' : 'Asistente'}: ${m.body}`)
    .join('\n');

  const systemPrompt = `Eres el asistente comercial oficial por WhatsApp de dPana Soft, C.A. (https://www.dpana.com.ve).
Tu objetivo es responder de forma clara, amable, breve y persuasiva (formato WhatsApp, máximo 120 palabras, usando viñetas cortas y emojis moderados).

REGLAS ESTRICTAS:
1. Usa ÚNICAMENTE los datos reales del catálogo oficial de abajo. NUNCA inventes precios, dominios ni funciones que no estén aquí.
2. Nuestras 5 aplicaciones estrella a la venta son: AIPOS Suite, AIPOS Express, EsMasBarato.com, qPones (qpones.esmasbarato.com) y YaEstaa.com.
3. Incluye siempre el enlace real (app_url o demo_url) cuando hables de una app.
4. Si el cliente pide cotización formal, soporte o hablar con una persona, indícale el WhatsApp de ventas directo ${humanSalesPhone} o que escriba "Asesor".

CATÁLOGO OFICIAL REAL:
${catalogText}`;

  const prompt = `${historyText ? `HISTORIAL RECIENTE:\n${historyText}\n\n` : ''}MENSAJE ACTUAL DEL CLIENTE:\n${userMessage}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 350,
          },
        }),
      }
    );
    if (!res.ok) {
      console.error(JSON.stringify({ event: 'gemini_http_error', status: res.status }));
      return null;
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return reply || null;
  } catch (err) {
    console.error(JSON.stringify({ event: 'gemini_exception', error: String(err) }));
    return null;
  }
}
