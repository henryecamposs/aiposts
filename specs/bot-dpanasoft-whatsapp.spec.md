# Especificación SDD: Bot WhatsApp Oficial `botDpanaSoft` (Cloudflare Workers + D1 + Meta Cloud API)

> **Fecha y hora:** `2026-12-06 18:52:00-04:00`  
> **Proyecto:** `AIPosts` (`205 - 🚀 AIPosts`) / `dPana Soft, C.A.` (`dpana.com.ve`)  
> **Estado:** `APROBADA PARA EJECUCIÓN`  
> **Runtime:** Cloudflare Workers (`compatibility_date: 2026-12-06`, `nodejs_compat`) + Cloudflare D1 (`botdpanasoft-db`)  
> **Número WhatsApp Objetivo:** `+58 4147462136`  

---

## 1. Objetivo y Reglas de Negocio
Implementar un bot oficial de **WhatsApp Business Cloud API** para **dPana Soft, C.A.** alojado en **Cloudflare Workers** (`https://botdpanasoft.dpana.workers.dev`) con persistencia en **Cloudflare D1** (`botdpanasoft-db`), capaz de:
1. Responder automáticamente en menos de 2 segundos a mensajes entrantes 24/7.
2. Presentar menús interactivos nativos de WhatsApp (botones y listas) y responder preguntas abiertas mediante IA (Gemini) usando estrictamente el catálogo real almacenado en D1.
3. Ofrecer información real, dominios, precios y accesos demo de las **5 aplicaciones estrella** de dPanaSoft y sus servicios a medida:
   - **AIPOS Suite** (`https://aipossuite.com`, desde `$15/mes`, 1 mes demo gratis, Año 4 = `$0` licencia, SENIAT Dual 0071 & SNAT/2024/000102, offline < 3s, tasa BCV).
   - **AIPOS Express** (`https://aipossuite.com/aipos-express`, versión ágil en línea para facturación rápida y demo inmediata sin instalación).
   - **EsMasBarato.com** (`https://esmasbarato.com`, directorio comercial, ofertas hoy y comercios con Cashea en Venezuela — enCaracas · enCatia).
   - **qPones** (`https://qpones.esmasbarato.com`, billetera digital de fidelización, cupones y sellos de compra/vuelto con canje QR sin cartón ni papeles).
   - **¡Ya'staa!** (`https://yaestaa.com`, demo `https://yaestaa.com/register`, suite SaaS B2B para Sportbars & entretenimiento deportivo +18: POS gastronómico, subastas hípicas 3D en vivo y cupones QR).
   - **Servicios dPanaSoft (`https://www.dpana.com.ve`):** Landing Pages desde `$250`, Sistemas Web desde `$500`, Apps Móviles desde `$800`, Bots/IA desde `$500`, Pasarela R4 desde `$350`, UI/UX desde `$180`, Cloud/VPS desde `$150/mes`, SEO desde `$80/mes`, IoT Arduino desde `$200`.
4. Capturar prospectos (`leads`) y guardar todo el historial de conversaciones en D1, respetando pausa automática de 30 minutos si un humano responde (`smb_message_echoes`).

---

## 2. Esquema de Base de Datos Cloudflare D1 (`botdpanasoft-db`)
- `contacts`: `id`, `wa_id` (UNIQUE), `name`, `phone`, `company`, `created_at`, `updated_at`.
- `conversations`: `id`, `contact_id`, `status` (`bot_active` | `human_handoff`), `last_human_reply_at`, `last_message_at`.
- `messages`: `id`, `conversation_id`, `wa_message_id` (UNIQUE para idempotencia), `direction` (`inbound` | `outbound`), `msg_type`, `body`, `created_at`.
- `leads`: `id`, `contact_id`, `interest_app`, `notes`, `status` (`new` | `contacted` | `qualified`), `created_at`.
- `catalog_items`: `id`, `slug` (UNIQUE), `name`, `category` (`flagship` | `service`), `tagline`, `description`, `price_label`, `app_url`, `demo_url`, `is_active`, `sort_order`.

---

## 3. Contratos HTTP del Worker (`botdpanasoft`)
- `GET /health`: Estado del Worker y conteo rápido de registros en D1.
- `GET /webhook`: Handshake oficial de Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`).
- `POST /webhook`: Recepción de eventos WhatsApp Cloud API con verificación `x-hub-signature-256` (HMAC-SHA256 cuando `META_APP_SECRET` esté configurado), deduplicación por `wa_message_id`, enrutamiento de menú interactivo o respuesta Gemini grounded en D1.
- `GET /api/leads` y `GET /api/conversations`: Consulta autenticada vía `Authorization: Bearer <ADMIN_API_KEY>`.
- `GET /api/catalog`: Consulta pública del catálogo activo en D1.

---

## 4. Criterios de Aceptación
1. Base de datos D1 `botdpanasoft-db` creada, migrada y sembrada con las 5 apps estrella + servicios de `dpana.com.ve`.
2. Worker `botdpanasoft` desplegado en `https://botdpanasoft.dpana.workers.dev` con `observability.enabled = true` y `traces.enabled = true`.
3. App `botDpanaSoft` creada en Meta for Developers bajo `DPana Soft C.A.`, Webhook verificado (`200 OK`) y número `+58 4147462136` vinculado.
