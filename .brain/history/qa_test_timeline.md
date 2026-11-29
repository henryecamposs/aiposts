# Línea de Tiempo Histórica de QA y Pruebas — AIPosts

## [v2.1.0] - 2026-11-29 — Motor de Bots ManyChat Pro, Tienda, CRM y UI Polish

### Escenarios de Prueba Clave (@QA_Revisor)
1. **Pruebas de Estrés en Lienzo (Grafos > 25 nodos):**
   - Validar rendimiento de renderizado al conectar más de 20 nodos y ejecutar `Organizar Lienzo` (`autoLayoutFlowNodes`).
   - Comprobar que `fitView` encuadra correctamente los nodos periféricos sin cortar etiquetas de handles (`yes`, `no`, `success`, `on_buy`).
2. **Escenarios Límite de Variables:**
   - Inyectar variables inexistentes (ej. `{{variable_inexistente}}`) en nodos de texto y verificar que el simulador y el motor de ejecución muestren un fallback seguro sin romper la ejecución.
   - En variables tipo `array`, probar inyección de JSON malformado para garantizar que el modal de visualización haga fallback a texto plano sin lanzar excepciones en `JSON.parse`.
3. **Validación de Seguridad y RLS en Supabase:**
   - Confirmar que las llamadas a `workspace_subscriptions`, `bot_variables` y `store_orders` aíslen estrictamente los datos por `company_id` / `workspace_id` bajo usuarios con rol `agent` o `editor`.
   - Verificar que los tokens de Instagram/Meta nunca se expongan en las consultas del frontend (`connected_channels_public`).
4. **Pruebas de Regresión Multi-Canal:**
   - Comprobar que el `ChannelCatalogAdapter` formatee adecuadamente las listas en WhatsApp (máximo 3 botones por fila) vs el carrusel en Instagram (tarjetas 1:1 con ratio cuadrado).
   - Verificar que al pausar un bot, los webhooks entrantes de Meta no disparen respuestas automáticas.
5. **Verificación Visual:**
   - Confirmar un único scrollbar en el diálogo de configuración de nodos.
   - Comprobar alineación al ras de la paleta de nodos con el lienzo.
   - Probar copia al portapapeles y edición reactiva de variables pre-guardadas.

---

## [v1.0.0] - 2026-11-28 — Lanzamiento MVP y Conexión 1-Clic Meta
- 13/13 tests unitarios Vitest en verde.
- Pruebas de compatibilidad con Webhooks Meta (`meta-webhook`).
- Pruebas de UI responsiva Desktop y Móvil `/m`.
