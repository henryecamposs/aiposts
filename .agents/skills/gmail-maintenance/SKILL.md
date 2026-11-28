---
name: gmail-maintenance
description: Mantenimiento profesional, depuración y organización de cuentas Gmail. Escanea el buzón en paralelo vía streaming, detecta tasas de lectura (interés real vs aperturas accidentales), protege 100% facturas y suscripciones, separa bonos/beneficios, archiva correos de trabajo/WhatsApp/antiguos, envía ruido a la Papelera, elimina etiquetas vacías y genera reglas automáticas mailFilters.xml para desviar correos futuros fuera de la bandeja de entrada. Usar cuando el usuario pida "limpiar gmail", "organizar correos", "mantenimiento de gmail", "filtrar spam o promociones" o gestionar múltiples cuentas conectadas.
---

# 🧹 Gmail Maintenance (`gmail-maintenance`)

Skill profesional para auditoría, depuración, resguardo de información crítica y automatización de reglas en cuentas de **Gmail**. Funciona tanto para la cuenta principal como para cuentas adicionales mediante la variable `AGY_ACCOUNT`.

---

## 🌟 Principios Fundamentales del Mantenimiento

1. **Protección Cero Pérdidas (Inviolable):**
   - **Facturas y Recibos:** Jamás se eliminan facturas, compras o estados de cuenta, aun cuando provengan de dominios de tiendas o suscripciones canceladas. Se archivan y etiquetan en `Facturas y Suscripciones`.
   - **Suscripciones Activas:** Se aíslan comprobantes y correos sobre el estado del servicio (`has been paused`, `is winding down`, `trial expires`).
   - **Seguridad y Acceso:** Alertas de seguridad, códigos 2FA y accesos se conservan y permanecen visibles en `INBOX`.
2. **Heurística de Interés Real:**
   - Si un remitente tiene `> 2` correos leídos históricamente, indica interés real recurrente.
   - Si tiene `0 a 2` correos leídos pero decenas de no leídos, usualmente representa aperturas accidentales o confirmaciones de registro.
3. **Redirección Futura Inteligente:**
   - La API de Gmail solo modifica mensajes existentes (`gmail.modify`); para que los correos futuros no vuelvan a ensuciar la bandeja de entrada, se genera un archivo estándar **`mailFilters.xml`** listo para importar en la web de Gmail en 3 clics.
4. **Listas Rápidas de Vaciar:**
   - La publicidad y los boletines que sigan llegando se desvían a subetiquetas bajo `Limpieza Facil/` (`Ofertas y Tiendas`, `IA y Newsletters`, `Ofertas de Trabajo`) para que el usuario pueda vaciarlas en 2 clics periódicamente sin revisar uno por uno.

---

## 🚀 Flujo de Trabajo en 4 Fases

```mermaid
flowchart TD
    A["Fase 1: Auditoría y Streaming"] --> B["Fase 2: Diagnóstico y Aprobación"]
    B --> C["Fase 3: Ejecución Batch y Resguardo"]
    C --> D["Fase 4: Reglas mailFilters.xml y Verificación"]
```

### Fase 1: Auditoría y Streaming
Escanea el buzón utilizando `gmail readonly stream` en lotes paralelos (`-c 25`) para no agotar cuotas ni bloquear la consola:
```powershell
python "C:\Users\DELL\.gemini\config\skills\gmail-maintenance\scripts\audit_mailbox.py" "<directorio_scratch>" "<cuenta_opcional>"
```
El script extrae:
- Remitentes únicos, tasas de lectura (leídos vs no leídos).
- Detección de palabras clave de facturas, recibos, bonos y relaciones de trabajo.
- Correos antiguos (>10 años) y respaldos de mensajería (WhatsApp).

### Fase 2: Diagnóstico y Consulta al Usuario
Antes de alterar el buzón, presenta un resumen estructurado al usuario:
- Cantidad de correos leídos protegidos.
- Alertas críticas de seguridad o vencimientos encontradas en los no leídos.
- Volumen propuesto para enviar a Papelera vs correos a archivar en grupos.
- Consulta sobre el destino de los correos antiguos y ofertas de empleo.

### Fase 3: Ejecución Determinística y Segura
Usa el módulo `executor.py` para aplicar las operaciones:
1. **Creación de Etiquetas:** Aplica la paleta oficial (ver `references/classification_patterns.md`).
2. **Resguardo y Archivador:**
   - Facturas → `Facturas y Suscripciones` (remover `INBOX`).
   - Bonos y beneficios → `Bonos y Beneficios` (remover `INBOX`).
   - Clientes/trabajo → `Trabajo` (remover `INBOX`).
   - DevOps/Infra → `DevOps e Infra` (remover `INBOX`).
   - Seguridad → `Seguridad y Cuentas` (mantener en `INBOX`).
3. **Depuración a Papelera:**
   - Envío concurrente con reintentos para errores transitorios HTTP 502 / EOF.
4. **Eliminación de Etiquetas Vacías:**
   - Comprueba `messagesTotal == 0` antes de borrar.

### Fase 4: Generación de Filtros Automáticos (`mailFilters.xml`)
Ejecuta `generate_filters_xml.py` para generar las reglas automáticas personalizadas:
- Regla 1: Facturas y recibos → `Facturas y Suscripciones` + Omitir Recibidos.
- Regla 2: Ofertas de trabajo → `Limpieza Facil/Ofertas de Trabajo` + Omitir Recibidos.
- Regla 3: Tiendas y marcas → `Limpieza Facil/Ofertas y Tiendas` + Omitir Recibidos.
- Regla 4: Newsletters IA y Tech → `Limpieza Facil/IA y Newsletters` + Omitir Recibidos.
- Regla 5: Redes sociales → `Redes y Empleo` + Omitir Recibidos.
- Regla 6: Notificaciones CI (GitHub Actions) → `DevOps e Infra/GitHub CI` + Omitir Recibidos.
- Regla 7: Alertas Cloud/Servidores → `DevOps e Infra` + Omitir Recibidos.
- Regla 8: Seguridad y Acceso → `Seguridad y Cuentas` + Nunca enviar a Spam + Mantener en Inbox.

---

## 🛠️ Herramientas y Scripts Incluidos

| Script / Recurso | Función |
|---|---|
| `scripts/audit_mailbox.py` | Auditoría de alta velocidad por streaming; genera estadísticas por dominio y remitente. |
| `scripts/executor.py` | Ejecutor batch resiliente con creación de etiquetas, archivado, trashing concurrente y limpieza de etiquetas huérfanas. |
| `scripts/generate_filters_xml.py` | Generador del archivo XML estándar para importación directa en la interfaz web de Gmail. |
| `references/classification_patterns.md` | Diccionario de patrones regex, palabras clave de negocio y paleta hex permitida por Gmail. |

---

## 🔒 Manejo de Cuentas Múltiples (`AGY_ACCOUNT`)
Para cuentas secundarias o corporativas:
```powershell
$env:AGY_ACCOUNT = "otra_cuenta@gmail.com"
gmail readonly labels --json
```
Todos los scripts de `gmail-maintenance` aceptan el parámetro opcional `account` para operar sobre la cuenta deseada sin interferir con la principal.
