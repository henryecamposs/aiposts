# DESIGN.md — Sistema Visual AIPosts (Dual Smoke: Light + Dark)

> **Dirección de arte:** Limpieza editorial y claridad de `aipossuite.com` fusionada con una estética SaaS contemporánea en **Smoke + Lila + Lila Suave + Lime Accent**. Cero "AI Slop", cero textos extensos innecesarios, 100% basado en contenedores `Card` modulares y tokens semánticos Tailwind v4.

## 1. Tokens Semánticos Obligatorios (Prohibido Hardcodear Colores)

### A. Modo Predeterminado — **Light Smoke** (`:root` / `[data-theme="light-smoke"]`)
| Token CSS | Valor HEX | Rol Semántico |
| :--- | :---: | :--- |
| `--background` | `#F2F3F7` | Fondo principal Smoke claro, suave y neutral |
| `--foreground` | `#0F172A` | Texto principal Deep Ink de alto contraste |
| `--card` | `#FFFFFF` | Superficie de tarjetas modulares |
| `--card-foreground` | `#0F172A` | Contenido principal en Card |
| `--muted` | `#E8EAF0` | Superficies secundarias, inputs en reposo y separadores suaves |
| `--muted-foreground` | `#525C70` | Metadatos, etiquetas auxiliares y timestamps |
| `--primary` | `#7C3AED` | **Lila Principal** — marca, estado activo, enlaces y nodos clave |
| `--primary-foreground` | `#FFFFFF` | Texto sobre Lila Principal |
| `--secondary` | `#EDE9FE` | **Lila Suave** — chips, fondos activos de navegación, badges de apoyo |
| `--secondary-foreground` | `#4C1D95` | Texto legible sobre Lila Suave |
| `--accent` | `#A3E635` | **Lime Accent** — CTAs de acción rápida, estado *Live*, botones "Publicar Ya / Tomar Control" |
| `--accent-foreground` | `#0F172A` | Contraste oscuro estricto WCAG AAA sobre Lime |
| `--border` | `#E2E5EE` | Bordes finos y precisos en Cards y paneles |
| `--destructive` | `#E11D48` | Errores, pausas críticas y acciones destructivas |

### B. Modo Alterno Instantáneo — **Dark Smoke** (`[data-theme="dark-smoke"]`)
| Token CSS | Valor HEX | Rol Semántico |
| :--- | :---: | :--- |
| `--background` | `#14151C` | Fondo carbón ahumado (Dark Smoke) |
| `--foreground` | `#F8FAFC` | Texto principal nítido |
| `--card` | `#1D1F2A` | Tarjetas elevadas Dark Smoke |
| `--card-foreground` | `#F8FAFC` | Contenido en Card |
| `--muted` | `#262938` | Superficies secundarias e inputs |
| `--muted-foreground` | `#9CA3B8` | Metadatos y etiquetas |
| `--primary` | `#A78BFA` | **Lila Luminoso** calibrado para contraste oscuro |
| `--primary-foreground` | `#14151C` | Contraste nítido sobre Lila en modo oscuro |
| `--secondary` | `#2A2145` | **Lila Suave Oscuro** para estados activos y chips |
| `--secondary-foreground` | `#DDD6FE` | Texto legible sobre Lila Suave Oscuro |
| `--accent` | `#B4F82A` | **Lime Accent** optimizado para Dark Smoke |
| `--accent-foreground` | `#0F172A` | Contraste oscuro estricto sobre Lime |
| `--border` | `#2D3142` | Bordes sutiles de precisión |
| `--destructive` | `#FB7185` | Alertas y errores en Dark Smoke |

## 2. Tipografía y Escala Responsiva Controlada
- **Display / Títulos:** `'Outfit', sans-serif` (`letter-spacing: -0.025em`)
- **UI / Cuerpo:** `'Plus Jakarta Sans', sans-serif`
- **Métricas / Relojes UTC-4 / IDs:** `'JetBrains Mono', monospace` (`font-variant-numeric: tabular-nums`)

| Rol Tipográfico | Móvil (`xs/sm` < 768px) | Tablet (`md` 768–1023px) | Desktop (`lg/xl` ≥ 1024px) |
| :--- | :---: | :---: | :---: |
| Page Title (`h1`) | `1.25rem` (20px) | `1.5rem` (24px) | `1.75rem` (28px) |
| Section / Card Title (`h2/h3`) | `0.95rem` (15px) | `1rem` (16px) | `1.125rem` (18px) |
| Body UI | `0.875rem` (14px) | `0.875rem` (14px) | `0.9375rem` (15px) |
| Micro / Chip / Caption | `0.75rem` (12px) | `0.75rem` (12px) | `0.75rem` (12px) |
| KPI Stat Value (`font-mono`) | `1.375rem` (22px) | `1.625rem` (26px) | `1.875rem` (30px) |

## 3. Reglas de Contenedores Card y Grillas Adaptativas
- **Radio estándar:** `rounded-2xl` (16px) en Cards principales, `rounded-xl` (12px) en botones/inputs, `rounded-t-3xl` (24px) en Bottom Drawers móviles.
- **Densidad de texto:** Máximo 2 líneas por descripción en tarjetas (`line-clamp-2`); priorizar pills de estado, iconos `lucide-react` y acciones directas.
- **Columnas dinámicas por hook (`useResponsiveMode` / `useBreakpoint`):**
  - KPI Grid: `xs: 2 cols` → `md: 2 cols` → `lg: 4 cols`
  - Post Queue Cards: `xs: 1 col` → `md: 2 cols` → `xl: 3 cols`
  - Studio AI / Inbox: `xs: 1 col + Bottom Sheets` → `md: 2 cols` → `xl: 3 cols`
- **Target táctil móvil:** mínimo `44×44px` en todos los botones e iconos de la barra inferior `/m` + respeto estricto de `env(safe-area-inset-bottom)`.
