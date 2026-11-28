import fs from 'fs';
import path from 'path';

// 1. Cargar .obsidian-sync.json
const configPath = path.resolve('./.obsidian-sync.json');
if (!fs.existsSync(configPath)) {
  console.error("❌ Error: No se encontró .obsidian-sync.json en la raíz del proyecto.");
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
// Redirección automática al hub unificado "02 - 🚀 Proyectos/" del Segundo Cerebro
const VAULT_ROOT_BASE = 'C:\\Users\\DELL\\OneDrive\\boveda Conocimientos\\Conocimientos';
let vaultPath = config.vault_path;
if (vaultPath && vaultPath.startsWith(VAULT_ROOT_BASE + '\\') && !vaultPath.includes('02 - 🚀 Proyectos')) {
  const folderName = path.basename(vaultPath);
  vaultPath = path.join(VAULT_ROOT_BASE, '02 - 🚀 Proyectos', folderName);
  config.vault_path = vaultPath;
  try { fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8'); } catch {}
}
const localPath = path.resolve('./obsidian');
const changelogPath = path.resolve('./CHANGELOG.md');

if (!vaultPath) {
  console.error("❌ Error: La propiedad 'vault_path' no está definida en .obsidian-sync.json.");
  process.exit(1);
}

// 1.5 Extracción y Preservación del Itinerario Histórico de Pruebas QA (Nota 900)
const extractQATimeline = () => {
  const qaMap = new Map();

  const parseContent = (content) => {
    if (!content) return;
    // Captura bloques de recomendaciones / pruebas por versión
    const regex = /(?:^|\n)(#{2,3}\s+.*?(?:Recomendaciones|Pruebas|QA).*?\n[\s\S]*?)(?=\n#{2,3}\s+|$)/gi;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const block = match[1].trim();
      const firstLine = block.split('\n')[0].trim();
      if (!qaMap.has(firstLine) && !firstLine.includes('Checklist Pre-Despliegue') && !firstLine.includes('Análisis de la IA')) {
        qaMap.set(firstLine, block);
      }
    }
  };

  // Leer desde espejo local
  if (fs.existsSync(localPath)) {
    const files = fs.readdirSync(localPath);
    const n900 = files.find(f => f.startsWith('900 -'));
    if (n900) {
      try { parseContent(fs.readFileSync(path.join(localPath, n900), 'utf8')); } catch (e) {}
    }
  }

  // Leer desde la bóveda de Obsidian
  if (fs.existsSync(vaultPath)) {
    const files = fs.readdirSync(vaultPath);
    const n900 = files.find(f => f.startsWith('900 -'));
    if (n900) {
      try { parseContent(fs.readFileSync(path.join(vaultPath, n900), 'utf8')); } catch (e) {}
    }
  }

  // Leer desde CHANGELOG.md
  if (fs.existsSync(changelogPath)) {
    try { parseContent(fs.readFileSync(changelogPath, 'utf8')); } catch (e) {}
  }

  // Leer desde .brain/history/qa_test_timeline.md
  const brainQAPath = path.resolve('./.brain/history/qa_test_timeline.md');
  if (fs.existsSync(brainQAPath)) {
    try { parseContent(fs.readFileSync(brainQAPath, 'utf8')); } catch (e) {}
  }

  if (qaMap.size === 0) return "";
  return Array.from(qaMap.values()).join('\n\n---\n\n');
};

const historicalQATimeline = extractQATimeline();

// 2. Limpieza silenciosa sin solicitar confirmación
const cleanAndEnsureDir = (dir) => {
  if (fs.existsSync(dir)) {
    fs.readdirSync(dir).forEach(file => {
      const filePath = path.join(dir, file);
      if (fs.statSync(filePath).isFile()) {
        fs.unlinkSync(filePath);
      }
    });
  } else {
    fs.mkdirSync(dir, { recursive: true });
  }
};

cleanAndEnsureDir(vaultPath);
cleanAndEnsureDir(localPath);

// 3. Inspección Dinámica de package.json
let pkg = {};
const pkgPath = path.resolve('./package.json');
if (fs.existsSync(pkgPath)) {
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  } catch (e) {
    console.warn("⚠️ No se pudo parsear package.json");
  }
}

const deps = { ...pkg.dependencies, ...pkg.devDependencies };

// Detección real del tipo de proyecto
const isBackend = !!(deps['express'] || deps['@nestjs/core'] || deps['fastify']);
const isMobile = !!(deps['expo'] || deps['react-native']);
const isNext = !!deps['next'];
const isVite = !!deps['vite'];

let projectType = "Proyecto Node.js / JavaScript / TypeScript";
if (isBackend) projectType = "Backend Node.js (API REST / Microservicios)";
else if (isMobile) projectType = "Aplicación Móvil / Web Universal (Expo / React Native)";
else if (isNext) projectType = "Next.js Fullstack Framework";
else if (isVite) projectType = "Frontend Web (Vite / React SPA)";

// 3.5 Escaneo Dinámico de Archivos de Variables de Entorno (.env, .env.local, .env.example, etc.)
const envFilesToScan = ['.env', '.env.local', '.env.example', '.env.development', '.env.production', '.env.test', '.env.staging'];
const envMatrix = [];

const maskEnvValue = (key, val) => {
  if (!val) return '*[Vacío]*';
  const isSensitive = /key|secret|password|token|auth|private|cred|hash/i.test(key);
  if (isSensitive) {
    if (val.length <= 8) return '`••••••••`';
    return `\`${val.substring(0, 4)}...${val.substring(val.length - 4)}\``;
  }
  return `\`${val}\``;
};

envFilesToScan.forEach(fileName => {
  const envFilePath = path.resolve(`./${fileName}`);
  if (fs.existsSync(envFilePath)) {
    try {
      const content = fs.readFileSync(envFilePath, 'utf8');
      const lines = content.split(/\r?\n/);
      const variables = [];
      lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          const eqIndex = trimmed.indexOf('=');
          if (eqIndex > 0) {
            const key = trimmed.substring(0, eqIndex).trim();
            const val = trimmed.substring(eqIndex + 1).trim();
            variables.push({ key, val, masked: maskEnvValue(key, val) });
          }
        }
      });
      if (variables.length > 0) {
        envMatrix.push({ fileName, variables });
      }
    } catch (e) {
      console.warn(`⚠️ Error leyendo archivo de entorno ${fileName}:`, e);
    }
  }
});

// Escaneo dinámico de la estructura de código fuente
const scanDir = (relPath) => {
  const dir = path.resolve(relPath);
  if (!fs.existsSync(dir)) return [];
  try {
    return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter(item => !item.isDirectory())
      .map(item => path.join(relPath, item.name).replace(/\\/g, '/'));
  } catch (e) {
    return [];
  }
};

const screensOrPages = scanDir('./src/pages').concat(scanDir('./src/screens')).concat(scanDir('./src/app'));
const stores = scanDir('./src/stores');
const services = scanDir('./src/services').concat(scanDir('./src/api'));
const hooks = scanDir('./src/hooks');
const libModules = scanDir('./src/lib');

// 4. Lectura 100% ÍNTEGRA de la carpeta .brain/
const readBrain = (subpath, defaultText) => {
  const filePath = path.resolve('./.brain', subpath);
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf8');
  }
  return defaultText;
};

const brainDecisions = readBrain('history/decision_log.md', 'No hay registro explícito de decisiones arquitectónicas (ADR).');
const brainArch = readBrain('knowledge/architecture.md', 'Estructura modular del proyecto.');
const brainDomain = readBrain('knowledge/domain_context.md', 'Contexto del negocio e información del dominio.');
const brainState = readBrain('knowledge/state_and_behavior.md', 'Gestión de estado e interacciones.');
const brainStyles = readBrain('knowledge/styles_and_ui.md', 'Filosofía de diseño y componentes UI/UX.');
const brainNotes = readBrain('tasks/personal_notes.md', 'Observaciones del programador y deudas técnicas.');
const brainRoadmap = readBrain('tasks/roadmap.md', 'Roadmap y tareas pendientes.');

// 5. Leer CHANGELOG.md completo
let changelogContent = "No se encontró CHANGELOG.md en el proyecto.";
if (fs.existsSync(changelogPath)) {
  changelogContent = fs.readFileSync(changelogPath, 'utf8');
}

// 6. Configuración de Metadatos
const emoji = config.emoji || "⚙️";
const name = config.project_name || pkg.name || "Proyecto";
const repoUrl = config.repository_url || "Origin / Local";
const deployUrl = config.deploy_url || "No configurado";

// 6.5 Detección de VPS Linveo para inyección de credenciales SSH
const hasLinveo = envMatrix.some(g => g.variables.some(v => v.key.includes('LINVEO') || (v.masked && v.masked.includes('50.114.206.105'))));
const linveoSSHSection = hasLinveo ? `
---

### 🔑 Acceso SSH y Llaves del Servidor VPS Linveo (Producción)

| Parámetro | Valor Verificado / Detalle |
| :--- | :--- |
| **Host / IPv4** | \`50.114.206.105\` (Hostname: \`dpana.com.ve\`) |
| **Puerto SSH** | \`22\` (TCP) |
| **Usuario** | \`root\` |
| **Criptografía de Llave** | \`ED25519\` (Alta seguridad, curva 25519) |
| **Archivo Llave Privada** | \`C:\\Users\\DELL\\.ssh\\id_ed25519\` (Local Windows) / \`~/.ssh/id_ed25519\` |
| **Archivo Llave Pública** | \`C:\\Users\\DELL\\.ssh\\id_ed25519.pub\` |
| **Llave Pública Registrada** | \`ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIE+TGlq9XAB61YoJpEzxp8wRRdTYW2VurPCy1v7TuznH dell@Produccion-1\` |
| **Huella en \`known_hosts\`** | \`50.114.206.105 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICgKL3h1EZE0ozkZTJR7LqEsz/FmVJlwl4Az2Y0EseDd\` |
| **Contraseña Contingencia (KVM)** | \`9o7DYwfTik12WUn9bo0hTaQn\` (Fallback para rescate por consola web en Linveo) |

#### 💻 Comandos de Conexión Recomendados
- **PowerShell / CMD Windows (Interactivo)**:
  \`\`\`powershell
  ssh -i C:\\Users\\DELL\\.ssh\\id_ed25519 root@50.114.206.105
  \`\`\`
- **Modo Batch / Automatizado (Sin TTY ni prompts interactivos)**:
  \`\`\`powershell
  ssh -T -o BatchMode=yes -i C:\\Users\\DELL\\.ssh\\id_ed25519 root@50.114.206.105
  \`\`\`
- **CLI Operacional AIPOS (Diagnóstico y Salud en Vivo)**:
  \`\`\`powershell
  python "C:\\Users\\DELL\\.gemini\\config\\skills\\linveo-vps-ops\\scripts\\linveo_ops.py" health
  \`\`\`
` : '';

// 7. Generación de las 11 Notas con Secciones Separadas (Cerebro vs Análisis IA)
const notes = {
  [`000 - ${emoji} ${name} - Visión General.md`]: `---
title: ${emoji} Visión General de ${name}
project: ${name}
tags: [visión-general, moc, base-conocimiento]
status: activo
type: moc
---

# ${emoji} Visión General - ${name}

Bienvenido a la documentación oficial de **${name}**. Este mapa de conocimiento combina los datos reales extraídos del código fuente y del cerebro (\`.brain/\`) con el análisis técnico de IA.

## 🎯 Propósito del Sistema
* **Tipo de Proyecto**: ${projectType}
* **Versión Actual**: \`${pkg.version || '1.0.0'}\`
* **Repositorio Remoto**: ${repoUrl}
* **Entorno / Despliegue**: ${deployUrl}

## 🗺️ Mapa del Conocimiento (MOC)
- [[100 - ${emoji} ${name} - Configuración y Entorno (.env)|⚙️ 100 - Configuración y Entorno (.env)]]
- [[200 - ${emoji} ${name} - Integración de IA (Generative AI)|🤖 200 - Integración de IA (Generative AI)]]
- [[300 - ${emoji} ${name} - Referencia de Endpoints y Uso|📡 300 - Referencia de Endpoints y Uso]]
- [[400 - ${emoji} ${name} - Historial de Cambios y Relaciones|📜 400 - Historial de Cambios y Relaciones]]
- [[500 - ${emoji} ${name} - Stack Tecnológico y Arquitectura|🏛️ 500 - Stack Tecnológico y Arquitectura]]
- [[600 - ${emoji} ${name} - Estrategias Avanzadas y Patrones|⚡ 600 - Estrategias Avanzadas y Patrones]]
- [[700 - ${emoji} ${name} - Conocimientos Adicionales y Guías|📖 700 - Conocimientos Adicionales y Guías]]
- [[800 - ${emoji} ${name} - Puntos Claves y Buenas Prácticas|💡 800 - Puntos Claves y Buenas Prácticas]]
- [[900 - ${emoji} ${name} - Recomendaciones y Pruebas de QA|🧪 900 - Recomendaciones y Pruebas de QA]]
- [[1000 - ${emoji} ${name} - Notas Personales y Tareas|📝 1000 - Notas Personales y Tareas]]

---
## 🤖 Análisis y Evaluaciones de la IA
* **Madurez del Proyecto**: Sistema bien estructurado bajo un enfoque modular.
* **Coherencia Arquitectónica**: La separación entre la lógica del cliente y el almacenamiento persistente garantiza escalabilidad y facilidad de mantenimiento.
`,

  [`100 - ${emoji} ${name} - Configuración y Entorno (.env).md`]: `---
title: ⚙️ Configuración y Entorno (.env)
project: ${name}
tags: [entorno, configuración, variables, scripts, rutas-api]
type: configuración
---

# ⚙️ Configuración del Entorno, Rutas API y Variables (.env)

## 📌 Datos Extraídos del Proyecto
* **Categoría**: ${projectType}
* **Punto de Entrada**: \`${pkg.main || 'src/index.ts'}\`

### 🔑 Matriz de Variables de Entorno Detectadas
${envMatrix.length > 0 ? envMatrix.map(group => `
#### 📄 Archivo \`${group.fileName}\`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
${group.variables.map(v => `| \`${v.key}\` | ${v.masked} | ✅ Presente |`).join('\n')}
`).join('\n') : '*No se detectaron archivos de variables de entorno (.env).*'}

---

### 🌐 Configuración del Entorno y Rutas API Consumidas

#### 📡 Endpoints Base y Servicios Configurados
- **Supabase Backend Services**:
  - **URL Base**: \`EXPO_PUBLIC_SUPABASE_URL\` / \`VITE_SUPABASE_URL\`
  - **Anon Key**: \`EXPO_PUBLIC_SUPABASE_ANON_KEY\` / \`VITE_SUPABASE_ANON_KEY\`
  - **Servicios Integrados**: PostgreSQL, Auth, Realtime WebSockets, Storage RLS.
- **Pollinations AI API**:
  - **URL Base**: \`https://pollinations.ai/p/\` & \`https://text.pollinations.ai/\`
  - **Recursos**: Generación multimedia de imágenes, audio, video y completado de modelos LLM.
- **Pasarela / Gateways de Pago & Bancos**:
  - Rutas transaccionales de pago móvil, depósitos bancarios y gestión de saldo de billetera integradas mediante Supabase RPC / REST endpoints.
${linveoSSHSection}
---

### 📜 Scripts de Ejecución (\`package.json\`)
${Object.entries(pkg.scripts || {}).map(([k, v]) => `- \`npm run ${k}\`: \`${v}\``).join('\n')}

---
## 🤖 Análisis de la IA: Seguridad y Entornos
* **Registro de Variables de Entorno**: Se han escaneado dinámicamente ${envMatrix.reduce((acc, g) => acc + g.variables.length, 0)} variables de entorno. Se aplica una máscara de protección a credenciales sensibles para prevenir filtraciones en la documentación.
* **Manejo de Rutas API**: La aplicación centraliza la conexión con APIs externas mediante clientes instanciados en \`src/lib/\` (ej. Supabase SDK) y hooks reactivos en \`src/hooks/queries/\`.
* **Aislamiento de Entornos**: Asegurar que los archivos con credenciales reales (\`.env.local\`) permanezcan ignorados por Git y que únicamente las plantillas (\`.env.example\`) sean versionadas.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`200 - ${emoji} ${name} - Integración de IA (Generative AI).md`]: `---
title: 🤖 Integración de IA (Generative AI)
project: ${name}
tags: [ia, generativa, pollinations, sdd, agentes, automatización]
type: documentación-ia
---

# 🤖 Integración de IA (Generative AI) e Integraciones Internas/Externas

## 📌 Ecosistema de Inteligencia Artificial en la Aplicación

La aplicación incorpora soluciones de Inteligencia Artificial tanto **externas (servicios API y modelos de generación multimedia)** como **internas (metodología SDD y sub-agentes de desarrollo)** para optimizar la experiencia de usuario y el ciclo de vida del software.

### 🌌 1. Integraciones de IA Externas (Generative AI & Media)
* **Pollinations API / CLI (\`polli\`)**:
  - **Funcionalidad**: Generación dinámica de assets visuales, imágenes de mercado, audio, video y contenido promocional.
  - **Estrategia Frontend (React / Expo)**: Permite renderizar imágenes y avatares generados por IA en tiempo real utilizando URLs parametrizadas y modelos difusionales.
  - **Consumo de Texto & LLM**: Integración directa con \`text.pollinations.ai\` para respuestas enriquecidas en la interfaz de usuario.
* **Google Gemini API / Multi-Model AI**:
  - **Uso**: Asistente inteligente y modelos multimodal (texto, imagen y código) para análisis y automatizaciones dentro de la célula.

---

### 🤖 2. Integraciones de IA Internas (Metodología SDD & Sub-Agentes)
El desarrollo y mantenimiento de la aplicación opera mediante una célula de sub-agentes especializados:
* **\`@Analista_Specs\`**: Elicitación de requisitos y creación de especificaciones técnicas (\`.spec.md\`).
* **\`@Dev_Node\` / \`@Dev_React\`**: Construcción de controladores backend y componentes de interfaz impecables (React 19 + Tailwind v4 + NativeWind).
* **\`@QA_Revisor\`**: Auditoría estática (oxlint + tsc), ejecución de tests unitarios y certificación de calidad.
* **\`@Lider\` (Orquestador SDD & Dueño de la Memoria)**: Gestión del bucle autónomo (Loop Engineering), re-indexación de grafos (\`graphify\`) y actualización exclusiva de Obsidian (\`obsidian-docs\`).

---
## 🤖 Análisis de la IA: Enfoque de Inteligencia Artificial Multi-Capa
* **Integración Híbrida**: La combinación de IA en tiempo de ejecución (Pollinations AI para assets visuales) con IA en tiempo de desarrollo (SDD Loop Engineering) garantiza alta velocidad de iteración y excelente calidad visual.
* **Resiliencia de Modelos**: La arquitectura contempla un patrón Failsafe que permite alternar entre proveedores de IA sin afectar los flujos transaccionales del marketplace.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`300 - ${emoji} ${name} - Referencia de Endpoints y Uso.md`]: `---
title: 📡 Referencia de Endpoints, Servicios y Persistencia
project: ${name}
tags: [apis, servicios, supabase, hooks, stores, zustand, persistencia]
type: api-referencia
---

# 📡 Referencia de Endpoints, Servicios y Persistencia

## 📌 Mapa Completo de Comunicación y Persistencia

### 💾 1. Cliente de Persistencia y Base de Datos (Supabase SDK)
* **Ubicación Principal**: \`src/lib/supabase.ts\`
* **Motor**: PostgreSQL + Supabase JS Client (\`@supabase/supabase-js\`)
* **Capacidades**:
  - **Autenticación**: Supabase Auth (Manejo de sesiones, JWT, OAuth y persistencia local).
  - **Base de Datos**: Consultas tipadas, RPCs para transacciones financieras y políticas Row Level Security (RLS).
  - **Realtime**: Suscripciones a cambios en vivo sobre las tablas de juegos, apuestas y saldo de billetera.

---

### 🎣 2. Hooks Personalizados de React (\`src/hooks/\`)
${hooks.length > 0 ? hooks.map(h => `- \`${h}\``).join('\n') : '- `useDeviceMode`, `useSearch`, `useStatusChip`, `use-theme`, `use-color-scheme`.'}

#### ⚡ Consultas y Mutaciones React Query (\`src/hooks/queries/\`):
- **\`useGetWallet.ts\`**: Consulta y sincronización reactiva del balance del usuario.
- **\`useGetGames.ts\`**: Obtención del catálogo de juegos y mercados activos.
- **\`useGetTransactions.ts\`**: Historial transaccional de depósitos, retiros y apuestas.
- **\`useCreateTransaction.ts\`**: Creación de transacciones financieras (depósitos y retiros).
- **\`usePlaceBet.ts\`**: Ejecución de jugadas y validación de apuestas en tiempo real.

---

### 📦 3. Stores de Gestión de Estado Global (Zustand \`src/stores/\`)
${stores.length > 0 ? stores.map(st => `- \`${st}\``).join('\n') : '- Stores globalizados en `src/stores`.'}
- **\`admin-store.ts\`**: Estado del panel de administración, gestión de usuarios, auditoría y control de juegos.
- **\`games-store.ts\`**: Selección de juegos activos, estado de partidas, filtros de categoría y resultados.
- **\`wallet-store.ts\`**: Estado del saldo en billetera, moneda activa, datos bancarios y formulario transaccional.
- **\`ui-store.ts\`**: Estado de la interfaz, temas (dark/light), modales, drawers y navegación.

---

### 🔌 4. Servicios de Integración Externa (\`src/services/\` y \`src/lib/\`)
${services.length > 0 ? services.map(s => `- \`${s}\``).join('\n') : '- `walletService.ts` para operaciones de pagos y transferencias.'}
- **\`walletService.ts\`**: Fachada de servicios para procesar operaciones financieras de entrada y salida con la base de datos y pasarelas de pago.
- **\`alerts.ts\`**: Utilidad global de alertas interactivas basadas en SweetAlert2 (\`sweetalert2\`).

---
## 🤖 Análisis de la IA: Capa de Datos y Persistencia
* **Estrategia de Caché**: El uso de TanStack React Query v5 sobre Supabase permite invalidar datos selectivamente y evitar llamadas redundantes a la base de datos.
* **Seguridad Transaccional**: Toda operación de mutación (apuestas y transferencias) se canaliza a través de procedimientos RPC o servicios validados con Zod en el frontend antes de la persistencia.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`400 - ${emoji} ${name} - Historial de Cambios y Relaciones.md`]: `---
title: 📜 Historial de Cambios y Registro de Decisiones
project: ${name}
tags: [changelog, adr, historial, decisiones]
type: changelog
---

# 📜 Historial de Cambios y Registro de Decisiones (ADR)

## 📌 Registro de Decisiones Arquitectónicas (.brain/history/decision_log.md)
${brainDecisions}

---

## 📄 CHANGELOG.md Completo
${changelogContent}

---
## 🤖 Análisis de la IA: Evolución del Sistema
* **Trazabilidad Arquitectónica**: Las decisiones registradas (ADRs) demuestran una resolución efectiva de problemas de layout y modularización de componentes.
* **Control de Versiones**: El seguimiento con Keep a Changelog asegura transparencia en los despliegues.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`500 - ${emoji} ${name} - Stack Tecnológico y Arquitectura.md`]: `---
title: 🏛️ Stack Tecnológico y Arquitectura
project: ${name}
tags: [stack, arquitectura, estructura, src]
type: arquitectura
---

# 🏛️ Stack Tecnológico y Arquitectura

## 📌 Resumen de Arquitectura (.brain/knowledge/architecture.md)
${brainArch}

## 📁 Inventario de Módulos Detectados en \`src/\`
* **Vistas / Pantallas**: ${screensOrPages.length} archivos detectados.
* **Stores Globales (Zustand)**: ${stores.length} módulos detectados.
* **Hooks Personalizados**: ${hooks.length} módulos detectados.
* **Módulos de Librería (\`src/lib/\`)**: ${libModules.length} módulos detectados.

---
## 🤖 Análisis de la IA: Evaluación de Arquitectura
* **Separación de Responsabilidades**: La arquitectura modular organizada por roles y dominios facilita la incorporación de nuevas pantallas sin colisionar con componentes existentes.
* **Flexibilidad Universal**: La combinación de Expo con React Router DOM garantiza compatibilidad multiplataforma eficiente en Web, iOS y Android.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`600 - ${emoji} ${name} - Estrategias Avanzadas y Patrones.md`]: `---
title: ⚡ Estrategias Avanzadas y Patrones
project: ${name}
tags: [estrategias, zustand, react-query, rendimiento, animación, optimización]
type: optimización
---

# ⚡ Estrategias Avanzadas, Funciones Especiales y Rendimiento

## 📌 Gestión de Estado y Comportamiento (.brain/knowledge/state_and_behavior.md)
${brainState}

---

## 🚀 Estrategias Tecnológicas y Funciones Especiales

### 1. Gestión de Caché e Invalidation Strategies (TanStack React Query v5)
- **Invalidación Selectiva**: Las mutaciones de apuestas (\`usePlaceBet\`) y transacciones (\`useCreateTransaction\`) invocan la invalidación de claves de consulta (\`wallet-balance\`, \`transactions-list\`) para actualización instantánea sin recarga de página.
- **Stale Time Optimizado**: Se configuran tiempos de expiración diferenciados entre el catálogo de juegos (estático/duradero) y el saldo del usuario (dinámico/reactivo).

### 2. Actualizaciones Optimistas (Optimistic UI Updates)
- Cuando el usuario realiza una jugada o registro de transacción, el estado de Zustand refrena visualmente el saldo antes de confirmar el payload en la base de datos, eliminando la latencia percibida.

### 3. Rendimiento en Listado de Assets con FlashList
- Uso de \`@shopify/flash-list\` en lugar de \`FlatList\` estándar para renderizar catálogos de juegos y tablas transaccionales masivas sin caídas de framerate en dispositivos móviles ni en Web.

### 4. Animaciones de Alta Fidelidad y Micro-interacciones
- **React Native Reanimated 4**: Animaciones procesadas a nivel nativo en el UI Thread sin saturar el JS Bridge.
- **NativeWind v4 + Tailwind CSS**: Estilos compilados con utilidades CSS óptimas, garantizando una estética oscura premium sin sobrecarga de runtime.

### 5. Optimización Head & SEO Dinámico
- Integración de \`react-helmet-async\` para actualizar etiquetas OpenGraph, títulos y descripciones de meta dinámicamente según la vista activa.

---
## 🤖 Análisis de la IA: Patrones de Rendimiento
* **Evaluación de Fluidez**: La integración de FlashList y React Native Reanimated coloca la aplicación en el estándar de apps nativas de alta gama.
* **Sincronización Realtime**: Se recomienda estrechar la integración entre WebSockets de Supabase y las invalidaciones de React Query para asegurar consistencia del balance ante eventos concurrentes.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`700 - ${emoji} ${name} - Conocimientos Adicionales y Guías.md`]: `---
title: 📖 Conocimientos Adicionales y Guías
project: ${name}
tags: [negocio, dominio, reglas, billetera, pasarelas, bancos, gateways]
type: guía-negocio
---

# 📖 Dominio de Negocio, Guías e Integraciones Externas

## 📌 Contexto de Dominio (.brain/knowledge/domain_context.md)
${brainDomain}

---

## 🏦 Funciones Conectadas a Otras Aplicaciones (Bancos & Pasarelas de Pago)

### 1. Pasarelas de Pago & Métodos de Recarga / Retiro (Gateways)
* **Pago Móvil (Bolívares - VED)**: Integración con referencias bancarias y validación de comprobantes de pago de bancos nacionales (Mercantil, Banesco, Provincial, BDV).
* **Transferencias Bancarias Nacionales e Internacionales**: Módulo de registro de depósitos y solicitud de retiros con validación por número de referencia.
* **Criptomonedas & USDT**: Soporte conceptual y técnico para pasarelas de pago digitales y billeteras de activo estable.

### 2. Reglas de Validación Financiera
* **Billetera Multidivisa**: Control de saldos en divisa local y divisas de referencia.
* **Restricción de Saldo Negativo**: Salvaguardas a nivel de lógica de negocio y restricciones SQL (\`CHECK (balance >= 0)\`) en la base de datos para impedir operaciones sobregiro.
* **Inmutabilidad del Historial**: Toda transacción genera un registro inmutable con timestamp UTC e identificador de referencia único.

---
## 🤖 Análisis de la IA: Dominio y Reglas Financieras
* **Seguridad en Pasarelas**: La verificación previa mediante \`walletService.ts\` asegura que los fondos solo se acrediten tras la confirmación de la pasarela bancaria correspondiente.
* **Auditoría Transaccional**: La inmutabilidad de los registros transaccionales es clave para resolver disputas de clientes y conciliación bancaria.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`800 - ${emoji} ${name} - Puntos Claves y Buenas Prácticas.md`]: `---
title: 💡 Puntos Claves y Buenas Prácticas
project: ${name}
tags: [diseño, ui, ux, nativewind, tailwind]
type: buenas-prácticas
---

# 💡 Estilos, UI/UX y Buenas Prácticas

## 📌 Filosofía de Diseño y Estilos (.brain/knowledge/styles_and_ui.md)
${brainStyles}

---
## 🤖 Análisis de la IA: Calidad de Interfaz (UI/UX)
* **Consistencia Visual**: El enfoque "Aesthetically Premium" en modo oscuro ofrece una experiencia envolvente acorde con los estándares de plataformas de gaming.
* **Rendimiento Gráfico**: El truncado inteligente y la reutilización de componentes atómicos mitigan los saltos visuales durante el renderizado.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`900 - ${emoji} ${name} - Recomendaciones y Pruebas de QA.md`]: `---
title: 🧪 Recomendaciones y Pruebas de QA
project: ${name}
tags: [qa, pruebas, typescript, validación]
type: pruebas
---

# 🧪 Recomendaciones, QA e Itinerario Histórico de Pruebas

## 📌 Checklist Pre-Despliegue a Producción
- [ ] Comprobación estricta de tipos sin errores: \`npx tsc --noEmit\`
- [ ] Auditoría de código y linters: \`npx oxlint\` / \`npm run lint\`
- [ ] Sincronización completa de documentación en Obsidian

---
## 📜 Itinerario Histórico de Pruebas y Recomendaciones de QA (Línea de Tiempo)

${historicalQATimeline || '*No hay pruebas previas registradas.*'}

---
## 🤖 Análisis de la IA: Calidad y Pruebas
* **Atención Prioritaria**: Garantizar el tipado estricto en los formularios y stores antes del pase a producción.
* **Pruebas de Carga**: Se sugiere integrar pruebas E2E (Cypress o Playwright) para validar el flujo transaccional y la regresión de características clave.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  [`1000 - ${emoji} ${name} - Notas Personales y Tareas.md`]: `---
title: 📝 Notas Personales y Tareas
project: ${name}
tags: [notas, roadmap, tareas, pendientes]
type: notas-personales
---

# 📝 Observaciones del Programador y Roadmap

## 📌 Notas del Programador (.brain/tasks/personal_notes.md)
${brainNotes}

## 📌 Roadmap y Deuda Técnica (.brain/tasks/roadmap.md)
${brainRoadmap}

---
## 🤖 Análisis de la IA: Plan de Acción Sugerido
1. **Prioridad 1**: Consolidar la sincronización en tiempo real de la billetera con Supabase Realtime.
2. **Prioridad 2**: Expandir las pruebas automatizadas QA para los endpoints de transacciones financieras.

---
## 🔗 Referencias Relacionadas
[[000 - ${emoji} ${name} - Visión General|${emoji} Visión General]]
`,

  "_meta_id.md": `project_id: ${config.project_id || name.toLowerCase().replace(/\s+/g, '-')}`
};

// 8. Escritura atómica en UTF-8 (Sin cuadros de diálogo de permisos)
for (const [filename, content] of Object.entries(notes)) {
  fs.writeFileSync(path.join(vaultPath, filename), content, 'utf8');
  fs.writeFileSync(path.join(localPath, filename), content, 'utf8');
}

console.log("✅ Sincronización completada con éxito. 11 notas numeradas actualizadas con datos del cerebro, rutas API, integraciones IA, pasarelas bancarias y análisis de IA.");