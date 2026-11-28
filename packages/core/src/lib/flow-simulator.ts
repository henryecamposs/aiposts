// Fecha y hora: 2026-11-28 08:38:00-04:00
// Motor local del Simulador de Chat en vivo para probar respuestas automáticas al instante

import type { AutomationFlow } from '../types/index.js';
import { formatCaracasTime } from './platform.js';

export interface SimulatedMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  quickReplies?: string[];
  tagAdded?: string;
  time: string;
}

export function runFlowSimulation(
  flow: AutomationFlow,
  incomingText: string
): SimulatedMessage[] {
  const normalized = incomingText.trim().toLowerCase();
  const time = formatCaracasTime();
  const matched =
    flow.triggerKeywords.length === 0 ||
    flow.triggerKeywords.some((kw) => normalized.includes(kw.toLowerCase()));

  if (!matched) {
    return [
      {
        id: `sim-bot-${Date.now()}`,
        sender: 'bot',
        text: `Para activar esta respuesta automática, escribe una de estas palabras: ${flow.triggerKeywords
          .map((k) => `"${k}"`)
          .join(', ')}.`,
        time,
      },
    ];
  }

  const ordered = [...flow.nodes]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .filter((node) => node.type !== 'trigger');

  const replies: SimulatedMessage[] = [];
  for (const node of ordered) {
    if (node.type === 'message' || node.type === 'ai_reply') {
      replies.push({
        id: `sim-${node.id}-${Date.now()}`,
        sender: 'bot',
        text: node.body,
        quickReplies: node.quickReplies,
        time,
      });
    } else if (node.type === 'action_tag' && node.tagToAdd) {
      replies.push({
        id: `sim-${node.id}-${Date.now()}`,
        sender: 'bot',
        text: `Cliente guardado automáticamente en "${node.tagToAdd}".`,
        tagAdded: node.tagToAdd,
        time,
      });
    }
  }

  if (replies.length === 0) {
    replies.push({
      id: `sim-default-${Date.now()}`,
      sender: 'bot',
      text: '¡Hola! Gracias por escribirnos. En un momento te ayudamos.',
      time,
    });
  }

  return replies;
}
