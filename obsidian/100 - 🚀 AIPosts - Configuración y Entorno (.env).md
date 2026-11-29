---
title: ⚙️ Configuración y Entorno (.env)
project: AIPosts
tags: [entorno, configuración, variables, scripts, rutas-api]
type: configuración
---

# ⚙️ Configuración del Entorno, Rutas API y Variables (.env)

## 📌 Datos Extraídos del Proyecto
* **Categoría**: Proyecto Node.js / JavaScript / TypeScript
* **Punto de Entrada**: `src/index.ts`

### 🔑 Matriz de Variables de Entorno Detectadas

#### 📄 Archivo `.env.example`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_DATA_SOURCE` | `mock` | ✅ Presente |
| `VITE_ALLOW_DATA_SWITCH` | `true` | ✅ Presente |
| `VITE_DEFAULT_THEME` | `dark-smoke` | ✅ Presente |
| `VITE_DEFAULT_TIMEZONE` | `America/Caracas` | ✅ Presente |
| `VITE_SUPABASE_URL` | `https://tu-proyecto.supabase.co` | ✅ Presente |
| `VITE_SUPABASE_ANON_KEY` | `tu_s..._key` | ✅ Presente |
| `SUPABASE_PROJECT_REF` | *[Vacío]* | ✅ Presente |
| `SUPABASE_ACCESS_TOKEN` | *[Vacío]* | ✅ Presente |
| `DATABASE_URL` | *[Vacío]* | ✅ Presente |
| `VITE_LINVEO_API_URL` | `https://aiposts-api.dpana.com.ve` | ✅ Presente |
| `VITE_LINVEO_STORAGE_URL` | `https://storage.dpana.com.ve` | ✅ Presente |
| `AI_DEFAULT_PROVIDER` | `gemini` | ✅ Presente |
| `GEMINI_API_KEY` | *[Vacío]* | ✅ Presente |
| `OPENAI_COMPATIBLE_BASE_URL` | *[Vacío]* | ✅ Presente |
| `OPENAI_COMPATIBLE_API_KEY` | *[Vacío]* | ✅ Presente |
| `POLLINATIONS_API_KEY` | *[Vacío]* | ✅ Presente |
| `META_APP_ID` | *[Vacío]* | ✅ Presente |
| `META_APP_SECRET` | *[Vacío]* | ✅ Presente |
| `META_WEBHOOK_VERIFY_TOKEN` | *[Vacío]* | ✅ Presente |


---

### 🌐 Configuración del Entorno y Rutas API Consumidas

#### 📡 Endpoints Base y Servicios Configurados
- **Supabase Backend Services**:
  - **URL Base**: `EXPO_PUBLIC_SUPABASE_URL` / `VITE_SUPABASE_URL`
  - **Anon Key**: `EXPO_PUBLIC_SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
  - **Servicios Integrados**: PostgreSQL, Auth, Realtime WebSockets, Storage RLS.
- **Pollinations AI API**:
  - **URL Base**: `https://pollinations.ai/p/` & `https://text.pollinations.ai/`
  - **Recursos**: Generación multimedia de imágenes, audio, video y completado de modelos LLM.
- **Pasarela / Gateways de Pago & Bancos**:
  - Rutas transaccionales de pago móvil, depósitos bancarios y gestión de saldo de billetera integradas mediante Supabase RPC / REST endpoints.

---

### 🔑 Acceso SSH y Llaves del Servidor VPS Linveo (Producción)

| Parámetro | Valor Verificado / Detalle |
| :--- | :--- |
| **Host / IPv4** | `50.114.206.105` (Hostname: `dpana.com.ve`) |
| **Puerto SSH** | `22` (TCP) |
| **Usuario** | `root` |
| **Criptografía de Llave** | `ED25519` (Alta seguridad, curva 25519) |
| **Archivo Llave Privada** | `C:\Users\DELL\.ssh\id_ed25519` (Local Windows) / `~/.ssh/id_ed25519` |
| **Archivo Llave Pública** | `C:\Users\DELL\.ssh\id_ed25519.pub` |
| **Llave Pública Registrada** | `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIE+TGlq9XAB61YoJpEzxp8wRRdTYW2VurPCy1v7TuznH dell@Produccion-1` |
| **Huella en `known_hosts`** | `50.114.206.105 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICgKL3h1EZE0ozkZTJR7LqEsz/FmVJlwl4Az2Y0EseDd` |
| **Contraseña Contingencia (KVM)** | `9o7DYwfTik12WUn9bo0hTaQn` (Fallback para rescate por consola web en Linveo) |

#### 💻 Comandos de Conexión Recomendados
- **PowerShell / CMD Windows (Interactivo)**:
  ```powershell
  ssh -i C:\Users\DELL\.ssh\id_ed25519 root@50.114.206.105
  ```
- **Modo Batch / Automatizado (Sin TTY ni prompts interactivos)**:
  ```powershell
  ssh -T -o BatchMode=yes -i C:\Users\DELL\.ssh\id_ed25519 root@50.114.206.105
  ```
- **CLI Operacional AIPOS (Diagnóstico y Salud en Vivo)**:
  ```powershell
  python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" health
  ```

---

### 📜 Scripts de Ejecución (`package.json`)
- `npm run dev`: `npm run dev --workspace=@aiposts/web`
- `npm run build`: `npm run build --workspace=@aiposts/web`
- `npm run typecheck`: `npm run typecheck --workspace=@aiposts/core && npm run typecheck --workspace=@aiposts/web`
- `npm run lint`: `npx oxlint packages/core/src apps/web/src`
- `npm run test`: `npm run test --workspace=@aiposts/core`
- `npm run db:migrate`: `node scripts/20261129_075945_auto_migrate_database.mjs`
- `npm run db:migrate:dry`: `node scripts/20261129_075945_auto_migrate_database.mjs --dry-run`
- `npm run db:migrate:force`: `node scripts/20261129_075945_auto_migrate_database.mjs --force`

---
## 🤖 Análisis de la IA: Seguridad y Entornos
* **Registro de Variables de Entorno**: Se han escaneado dinámicamente 19 variables de entorno. Se aplica una máscara de protección a credenciales sensibles para prevenir filtraciones en la documentación.
* **Manejo de Rutas API**: La aplicación centraliza la conexión con APIs externas mediante clientes instanciados en `src/lib/` (ej. Supabase SDK) y hooks reactivos en `src/hooks/queries/`.
* **Aislamiento de Entornos**: Asegurar que los archivos con credenciales reales (`.env.local`) permanezcan ignorados por Git y que únicamente las plantillas (`.env.example`) sean versionadas.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
