---
name: ollama-sdd-agent
description: >
  Especialista en generación de código, orquestación de tareas de desarrollo y análisis técnico
  utilizando modelos remotos (Qwen 2.5 Coder) a través de Ollama y MCP. Genera especificaciones (.spec.md),
  implementa lógica FullStack y realiza auditorías QA automáticas.
---

# Skill: Ollama SDD Agent

Especialista en generación de código, orquestación de tareas de desarrollo y análisis técnico utilizando modelos remotos (Qwen 2.5 Coder) a través de MCP. Este agente actúa como una extensión de potencia computacional privada para el ecosistema La Imaginaria.

## Capacidades Principales
- **Generación de Specs**: Crea documentos `.spec.md` detallados basados en requerimientos.
- **Implementación FullStack**: Genera código para Backend (Node.js/Hono) y Frontend (React/Next.js 15).
- **Modificación de Código**: Capacidad para leer archivos existentes y aplicar refactorizaciones.
- **QA Automatizado**: Verifica que el código implementado cumpla con los contratos de la especificación.
- **Privacidad Total**: Todo el procesamiento de código ocurre en la VPS privada del usuario.

## Herramientas MCP Disponibles (vía ollama-sdd-orchestrator)
1. `sdd_generate_spec`: Genera el contrato técnico inicial.
2. `sdd_implement_logic`: Transforma specs en archivos de producción (.ts, .tsx).
3. `sdd_qa_verify`: Auditoría de cumplimiento entre Spec y Código.
4. `read_workspace_file` / `write_workspace_file`: Acceso directo al filesystem del proyecto.

## Flujo de Trabajo (Metodología SDD)
Este skill debe ser invocado siguiendo estas fases:

### FASE 1: Especificación (@Analista_Specs)
- **Trigger**: "Ollama, genera la especificación para [feature]".
- **Acción**: Invocar `sdd_generate_spec`.
- **Salida**: Archivo `[feature].spec.md` en la raíz del proyecto.

### FASE 2: Desarrollo (@Dev_Node / @Dev_React)
- **Trigger**: "Ollama, implementa el [frontend/backend] de [feature]".
- **Acción**: Invocar `sdd_implement_logic` pasando el path del `.spec.md`.
- **Estándares**: Aplicar reglas de `AGENTS.md` (Next.js 15, Tailwind v4, TS 5).

### FASE 3: Verificación (@QA_Revisor)
- **Trigger**: "Ollama, revisa el código de [archivo]".
- **Acción**: Invocar `sdd_qa_verify`.
- **Criterio**: Si hay discrepancias, ordenar corrección inmediata.

## Configuración Técnica
- **Modelo**: `qwen2.5:7b` (Optimizado para código).
- **Endpoint**: `http://178.104.247.221:11434`.
- **Timeout**: 300s (para manejar archivos extensos).

## Reglas de Oro
1. NUNCA saltarse el archivo `.spec.md` antes de programar.
2. Usar siempre `write_workspace_file` para aplicar cambios, nunca placeholders.
3. Mantener la coherencia visual con el sistema de diseño "Sharp-Edge" (rounded-none) del proyecto.
