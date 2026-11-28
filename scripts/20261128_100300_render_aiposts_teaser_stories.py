# Fecha y hora: 2026-11-28 10:03:00-04:00
"""
Generador de 3 Creativos Teaser Verticales (9:16 Portrait, 1080x1920) para Estados de WhatsApp e Instagram.
Enfoque: Directo al grano, pocas palabras, letras grandes y mockups de interfaz 100% nítidos sin dependencias externas rotas.
Proyecto: AIPosts (205 - 🚀 AIPosts)
"""

import os
from playwright.sync_api import sync_playwright

OUTPUT_DIR = r"C:\Users\DELL\Documents\dPana Projects\AIPosts\docs\marketing"
ARTIFACT_DIR = r"C:\Users\DELL\.gemini\antigravity\brain\4c83e2ff-93c1-4e67-a489-337b2ffcb3cd"
CHROME_BIN = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(ARTIFACT_DIR, exist_ok=True)

SVG_LOGO = """
<svg width="265" height="78" viewBox="0 0 340 100" fill="none">
  <g transform="translate(4, 2) scale(0.96)">
    <path d="M 50.00 12.16 Q 48.75 12.16 47.49 14.33 L 30.45 43.71 Q 28.54 47.00 31.82 48.91 L 47.75 58.19 Q 48.88 58.85 50.00 58.85 Z" fill="#A78BFA" />
    <path d="M 50.00 12.16 Q 51.25 12.16 52.51 14.33 L 69.55 43.71 Q 71.46 47.00 68.18 48.91 L 52.25 58.19 Q 51.12 58.85 50.00 58.85 Z" fill="#B4F82A" />
    <path d="M 22.34 57.69 Q 24.25 54.40 27.53 56.31 L 41.92 64.69 Q 45.20 66.60 43.29 69.89 L 31.05 91.00 Q 29.15 94.29 25.86 92.37 L 12.00 84.30 Q 8.19 82.08 10.40 78.27 Z" fill="#DDD6FE" />
    <path d="M 56.71 69.89 Q 54.80 66.60 58.08 64.69 L 72.47 56.31 Q 75.75 54.40 77.66 57.69 L 89.60 78.27 Q 91.81 82.08 88.00 84.30 L 74.14 92.37 Q 70.85 94.29 68.95 91.00 Z" fill="#B4F82A" />
  </g>
  <text x="110" y="69" font-family="'Outfit', 'Plus Jakarta Sans', sans-serif" font-size="58" font-weight="800" letter-spacing="-1.6">
    <tspan fill="#FFFFFF">AI</tspan><tspan fill="#A3E635">Posts</tspan>
  </text>
</svg>
"""

SVG_ISOTYPE_SM = """
<svg width="42" height="42" viewBox="0 0 100 100" fill="none">
  <path d="M 50.00 12.16 Q 48.75 12.16 47.49 14.33 L 30.45 43.71 Q 28.54 47.00 31.82 48.91 L 47.75 58.19 Q 48.88 58.85 50.00 58.85 Z" fill="#7C3AED" />
  <path d="M 50.00 12.16 Q 51.25 12.16 52.51 14.33 L 69.55 43.71 Q 71.46 47.00 68.18 48.91 L 52.25 58.19 Q 51.12 58.85 50.00 58.85 Z" fill="#84CC16" />
  <path d="M 22.34 57.69 Q 24.25 54.40 27.53 56.31 L 41.92 64.69 Q 45.20 66.60 43.29 69.89 L 31.05 91.00 Q 29.15 94.29 25.86 92.37 L 12.00 84.30 Q 8.19 82.08 10.40 78.27 Z" fill="#C4B5FD" />
  <path d="M 56.71 69.89 Q 54.80 66.60 58.08 64.69 L 72.47 56.31 Q 75.75 54.40 77.66 57.69 L 89.60 78.27 Q 91.81 82.08 88.00 84.30 L 74.14 92.37 Q 70.85 94.29 68.95 91.00 Z" fill="#84CC16" />
</svg>
"""

BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  width: 1080px;
  height: 1920px;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #0B0A12;
}

body {
  color: #FFFFFF;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 76px 68px 82px 68px;
}

/* Subtle architectural grid background */
.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(circle at 50% 45%, black 35%, transparent 82%);
  z-index: 0;
}

.orb-purple {
  position: absolute;
  width: 780px;
  height: 780px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(124, 58, 237, 0.42) 0%, rgba(124, 58, 237, 0) 70%);
  filter: blur(70px);
  z-index: 1;
}

.orb-lime {
  position: absolute;
  width: 680px;
  height: 680px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(163, 230, 53, 0.28) 0%, rgba(163, 230, 53, 0) 70%);
  filter: blur(70px);
  z-index: 1;
}

.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  z-index: 20;
}

.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  border-radius: 9999px;
  font-family: 'Outfit', sans-serif;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.tag-lime {
  background: rgba(163, 230, 53, 0.16);
  border: 2px solid rgba(163, 230, 53, 0.55);
  color: #BEF264;
}

.tag-purple {
  background: rgba(124, 58, 237, 0.22);
  border: 2px solid rgba(167, 139, 250, 0.55);
  color: #DDD6FE;
}

.hero-copy {
  position: relative;
  z-index: 20;
  text-align: center;
  margin-top: 12px;
}

.hero-title {
  font-family: 'Outfit', sans-serif;
  font-size: 94px;
  line-height: 1.03;
  font-weight: 900;
  letter-spacing: -0.035em;
  color: #FFFFFF;
}

.hero-sub {
  margin-top: 22px;
  font-size: 34px;
  font-weight: 600;
  color: #C4B5FD;
  letter-spacing: 0.01em;
}

.accent-lime { color: #A3E635; }
.accent-purple { color: #A78BFA; }

/* Stage containing iPhone + Floating Badges */
.stage {
  position: relative;
  z-index: 20;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 26px 0;
}

/* Realistic Sleek iPhone 16 Pro Frame */
.iphone {
  position: relative;
  width: 590px;
  height: 1030px;
  border-radius: 76px;
  background: linear-gradient(145deg, #3A374E 0%, #171523 35%, #2C283E 100%);
  padding: 15px;
  box-shadow:
    0 50px 110px rgba(0, 0, 0, 0.82),
    0 0 0 2px rgba(255, 255, 255, 0.14),
    0 0 90px rgba(124, 58, 237, 0.35);
  z-index: 25;
}

.iphone-screen {
  width: 100%;
  height: 100%;
  border-radius: 62px;
  background: #F2F3F7;
  color: #11101B;
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 22px 26px 28px 26px;
}

.iphone-screen-dark {
  background: #141320;
  color: #FFFFFF;
}

.dynamic-island {
  width: 158px;
  height: 36px;
  background: #09090D;
  border-radius: 999px;
  margin: 0 auto 22px auto;
  flex-shrink: 0;
}

/* Floating Chips ALWAYS ABOVE Phone (z-index: 40) */
.float-chip {
  position: absolute;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 30px;
  border-radius: 26px;
  background: rgba(16, 15, 26, 0.92);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 54px rgba(0, 0, 0, 0.65);
  font-family: 'Outfit', sans-serif;
  font-size: 30px;
  font-weight: 800;
  color: #FFFFFF;
  white-space: nowrap;
}

.float-lime {
  border: 2.5px solid #A3E635;
}

.float-purple {
  border: 2.5px solid #8B5CF6;
}

.chip-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  flex-shrink: 0;
}

/* Bottom Footer Banner */
.bottom-bar {
  position: relative;
  z-index: 30;
  border-radius: 32px;
  padding: 32px 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bottom-lime {
  background: linear-gradient(135deg, #84CC16 0%, #B4F82A 100%);
  color: #0B0A12;
  box-shadow: 0 24px 60px rgba(163, 230, 53, 0.32);
}

.bottom-purple {
  background: linear-gradient(135deg, #6D28D9 0%, #8B5CF6 100%);
  color: #FFFFFF;
  box-shadow: 0 24px 60px rgba(124, 58, 237, 0.42);
}

.bottom-dark {
  background: rgba(255, 255, 255, 0.06);
  border: 2px solid rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
  justify-content: center;
  text-align: center;
}

.bottom-title {
  font-family: 'Outfit', sans-serif;
  font-size: 38px;
  font-weight: 900;
  letter-spacing: -0.02em;
}

.bottom-cta-pill {
  padding: 18px 34px;
  border-radius: 20px;
  font-family: 'Outfit', sans-serif;
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}
"""

# ==============================================================================
# HISTORIA 1: ANUNCIO / LO QUE ESTAMOS CREANDO (AL GRANO)
# ==============================================================================
HTML_STORY_1 = f"""
<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><style>{BASE_CSS}</style></head>
<body>
  <div class="bg-grid"></div>
  <div class="orb-purple" style="top: -120px; left: -140px;"></div>
  <div class="orb-lime" style="bottom: 180px; right: -160px;"></div>

  <div class="top-bar">
    {SVG_LOGO}
    <div class="tag-pill tag-lime">🚀 MUY PRONTO</div>
  </div>

  <div class="hero-copy">
    <h1 class="hero-title">
      Tus redes en<br/>
      <span class="accent-lime">piloto automático.</span>
    </h1>
    <div class="hero-sub">WhatsApp · Instagram · Facebook</div>
  </div>

  <div class="stage">
    <!-- Floating Badge Top Left -->
    <div class="float-chip float-lime" style="top: 40px; left: 0px;">
      <div class="chip-icon" style="background: #A3E635; color: #0B0A12;">⚡</div>
      <span>Responde en 2 seg</span>
    </div>

    <!-- Floating Badge Bottom Right -->
    <div class="float-chip float-purple" style="bottom: 18px; right: 0px;">
      <div class="chip-icon" style="background: #7C3AED; color: #FFFFFF;">🤖</div>
      <span>Trabaja 24 / 7</span>
    </div>

    <!-- Crisp Real App Screen Inside iPhone -->
    <div class="iphone">
      <div class="iphone-screen">
        <div class="dynamic-island"></div>

        <!-- App Header -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
          <div style="display:flex; align-items:center; gap:12px;">
            {SVG_ISOTYPE_SM}
            <span style="font-family:'Outfit'; font-size:32px; font-weight:900; color:#11101B;">AIPosts</span>
          </div>
          <div style="background:#ECFCCB; color:#3F6212; padding:8px 18px; border-radius:999px; font-size:20px; font-weight:800; display:flex; align-items:center; gap:8px;">
            <span style="width:12px; height:12px; border-radius:50%; background:#65A30D; display:inline-block;"></span>
            Activo
          </div>
        </div>

        <!-- Big KPI Row -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-bottom:22px;">
          <div style="background:#FFFFFF; border-radius:26px; padding:24px; border:2px solid #E5E7EB; box-shadow:0 8px 20px rgba(0,0,0,0.04);">
            <div style="font-family:'Outfit'; font-size:56px; font-weight:900; color:#7C3AED; line-height:1;">1,428</div>
            <div style="font-size:21px; font-weight:700; color:#52526B; margin-top:8px;">Mensajes hoy</div>
          </div>
          <div style="background:#FFFFFF; border-radius:26px; padding:24px; border:2px solid #E5E7EB; box-shadow:0 8px 20px rgba(0,0,0,0.04);">
            <div style="font-family:'Outfit'; font-size:56px; font-weight:900; color:#65A30D; line-height:1;">98%</div>
            <div style="font-size:21px; font-weight:700; color:#52526B; margin-top:8px;">Respondidos</div>
          </div>
        </div>

        <!-- Connected Channels List -->
        <div style="background:#FFFFFF; border-radius:28px; padding:24px; border:2px solid #E5E7EB; flex:1; display:flex; flex-direction:column; justify-content:space-between;">
          <div style="font-family:'Outfit'; font-size:24px; font-weight:800; color:#11101B; margin-bottom:10px;">Canales Activos</div>

          <div style="display:flex; align-items:center; justify-content:space-between; background:#F8FAFC; padding:20px 22px; border-radius:20px;">
            <div style="display:flex; align-items:center; gap:16px;">
              <div style="width:52px; height:52px; border-radius:16px; background:#22C55E; color:#FFF; display:flex; align-items:center; justify-content:center; font-size:28px; font-weight:900;">W</div>
              <div>
                <div style="font-size:24px; font-weight:800; color:#11101B;">WhatsApp</div>
                <div style="font-size:19px; font-weight:600; color:#64748B;">Bot activo 24/7</div>
              </div>
            </div>
            <div style="width:18px; height:18px; border-radius:50%; background:#22C55E; box-shadow:0 0 12px #22C55E;"></div>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; background:#F8FAFC; padding:20px 22px; border-radius:20px;">
            <div style="display:flex; align-items:center; gap:16px;">
              <div style="width:52px; height:52px; border-radius:16px; background:linear-gradient(135deg,#F59E0B,#EC4899,#7C3AED); color:#FFF; display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:900;">IG</div>
              <div>
                <div style="font-size:24px; font-weight:800; color:#11101B;">Instagram</div>
                <div style="font-size:19px; font-weight:600; color:#64748B;">DMs + Reels</div>
              </div>
            </div>
            <div style="width:18px; height:18px; border-radius:50%; background:#22C55E; box-shadow:0 0 12px #22C55E;"></div>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; background:#F8FAFC; padding:20px 22px; border-radius:20px;">
            <div style="display:flex; align-items:center; gap:16px;">
              <div style="width:52px; height:52px; border-radius:16px; background:#2563EB; color:#FFF; display:flex; align-items:center; justify-content:center; font-size:28px; font-weight:900;">f</div>
              <div>
                <div style="font-size:24px; font-weight:800; color:#11101B;">Facebook</div>
                <div style="font-size:19px; font-weight:600; color:#64748B;">Publicando solo</div>
              </div>
            </div>
            <div style="width:18px; height:18px; border-radius:50%; background:#22C55E; box-shadow:0 0 12px #22C55E;"></div>
          </div>

          <!-- Big Action Pill -->
          <div style="background:#A3E635; color:#0B0A12; text-align:center; padding:20px; border-radius:20px; font-family:'Outfit'; font-size:25px; font-weight:900; margin-top:8px;">
            + Crear publicación ahora
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="bottom-bar bottom-dark">
    <div class="bottom-title">Lo nuevo en lo que estamos trabajando ✨</div>
  </div>
</body>
</html>
"""

# ==============================================================================
# HISTORIA 2: RESPUESTAS AUTOMÁTICAS 24/7 (CHAT REAL GIGANTE)
# ==============================================================================
HTML_STORY_2 = f"""
<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><style>{BASE_CSS}</style></head>
<body>
  <div class="bg-grid"></div>
  <div class="orb-purple" style="top: 120px; right: -160px;"></div>
  <div class="orb-lime" style="bottom: 120px; left: -160px;"></div>

  <div class="top-bar">
    {SVG_LOGO}
    <div class="tag-pill tag-purple">💬 ATENCIÓN 24/7</div>
  </div>

  <div class="hero-copy">
    <h1 class="hero-title">
      Responde y vende<br/>
      <span class="accent-purple">mientras duermes.</span>
    </h1>
    <div class="hero-sub">Sin dejar clientes en visto</div>
  </div>

  <div class="stage">
    <!-- Floating Badge Top Right -->
    <div class="float-chip float-lime" style="top: 36px; right: 0px;">
      <div class="chip-icon" style="background: #A3E635; color: #0B0A12;">⚡</div>
      <span>En 2 segundos</span>
    </div>

    <!-- Floating Badge Bottom Left -->
    <div class="float-chip float-purple" style="bottom: 16px; left: 0px;">
      <div class="chip-icon" style="background: #7C3AED; color: #FFFFFF;">🔥</div>
      <span>Cero ventas perdidas</span>
    </div>

    <!-- Crisp Live Chat iPhone Mockup -->
    <div class="iphone">
      <div class="iphone-screen" style="background:#F4F5F9;">
        <div class="dynamic-island"></div>

        <!-- Chat Header -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding-bottom:20px; border-bottom:2px solid #E5E7EB; margin-bottom:26px;">
          <div style="display:flex; align-items:center; gap:16px;">
            <div style="width:62px; height:62px; border-radius:50%; background:linear-gradient(135deg,#7C3AED,#C084FC); color:#FFF; display:flex; align-items:center; justify-content:center; font-family:'Outfit'; font-size:28px; font-weight:900;">M</div>
            <div>
              <div style="font-size:26px; font-weight:800; color:#11101B;">María G.</div>
              <div style="font-size:19px; font-weight:700; color:#16A34A;">WhatsApp · En línea</div>
            </div>
          </div>
          <div style="background:#A3E635; color:#0B0A12; padding:10px 18px; border-radius:999px; font-size:19px; font-weight:900;">
            Bot Activo
          </div>
        </div>

        <!-- Chat Bubbles (BIG & READABLE) -->
        <div style="flex:1; display:flex; flex-direction:column; gap:24px;">
          <!-- Incoming Customer -->
          <div style="align-self:flex-start; max-width:90%; background:#FFFFFF; border:2px solid #E5E7EB; padding:24px 28px; border-radius:28px 28px 28px 8px; box-shadow:0 8px 20px rgba(0,0,0,0.04);">
            <div style="font-size:27px; font-weight:700; color:#11101B; line-height:1.3;">
              Hola! ¿Precio y envíos? 👀
            </div>
            <div style="font-size:17px; font-weight:600; color:#94A3B8; margin-top:8px;">10:42 PM</div>
          </div>

          <!-- Outgoing Instant Bot -->
          <div style="align-self:flex-end; max-width:88%; background:linear-gradient(135deg,#7C3AED,#6D28D9); color:#FFFFFF; padding:26px 28px; border-radius:28px 28px 8px 28px; box-shadow:0 16px 34px rgba(124,58,237,0.32);">
            <div style="font-size:27px; font-weight:700; line-height:1.32;">
              ¡Hola María! 👋 Sí tenemos envíos hoy.<br/>Aquí tienes el catálogo:
            </div>
            <div style="margin-top:18px; background:#A3E635; color:#0B0A12; text-align:center; padding:16px 20px; border-radius:18px; font-family:'Outfit'; font-size:24px; font-weight:900;">
              📦 Ver Catálogo y Comprar
            </div>
            <div style="font-size:17px; font-weight:700; color:#DDD6FE; margin-top:12px; text-align:right;">
              ⚡ Enviado en 2 seg · AIPosts
            </div>
          </div>

          <!-- Customer Reply -->
          <div style="align-self:flex-start; max-width:82%; background:#FFFFFF; border:2px solid #E5E7EB; padding:22px 28px; border-radius:28px 28px 28px 8px;">
            <div style="font-size:27px; font-weight:700; color:#11101B; line-height:1.3;">
              ¡Qué rápido! Quiero 2 🙌
            </div>
          </div>
        </div>

        <!-- Bottom Tag -->
        <div style="background:#EDE9FE; color:#5B21B6; border-radius:20px; padding:18px 22px; text-align:center; font-size:22px; font-weight:800; margin-top:12px; margin-bottom:28px;">
          ✅ Cliente calificado y guardado
        </div>
      </div>
    </div>
  </div>

  <div class="bottom-bar bottom-purple">
    <div class="bottom-title">WhatsApp · Instagram · Messenger</div>
    <div class="bottom-cta-pill" style="background:#A3E635; color:#0B0A12;">24 / 7</div>
  </div>
</body>
</html>
"""

# ==============================================================================
# HISTORIA 3: CREA REELS Y PUBLICA SOLO + CTA DIRECTO
# ==============================================================================
HTML_STORY_3 = f"""
<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><style>{BASE_CSS}</style></head>
<body>
  <div class="bg-grid"></div>
  <div class="orb-lime" style="top: -100px; right: -120px;"></div>
  <div class="orb-purple" style="bottom: 120px; left: -120px;"></div>

  <div class="top-bar">
    {SVG_LOGO}
    <div class="tag-pill tag-lime">🎬 CREA Y PUBLICA</div>
  </div>

  <div class="hero-copy">
    <h1 class="hero-title">
      Crea Reels y publica<br/>
      <span class="accent-lime">en un solo clic.</span>
    </h1>
    <div class="hero-sub">Sin pasar horas editando</div>
  </div>

  <div class="stage">
    <!-- Floating Badge Top Left -->
    <div class="float-chip float-purple" style="top: 38px; left: 0px;">
      <div class="chip-icon" style="background: #7C3AED; color: #FFFFFF;">✨</div>
      <span>Videos y Posts</span>
    </div>

    <!-- Floating Badge Bottom Right -->
    <div class="float-chip float-lime" style="bottom: 14px; right: 0px;">
      <div class="chip-icon" style="background: #A3E635; color: #0B0A12;">📅</div>
      <span>Publicación diaria</span>
    </div>

    <!-- Crisp Studio & Queue iPhone Mockup -->
    <div class="iphone">
      <div class="iphone-screen iphone-screen-dark">
        <div class="dynamic-island" style="background:#000000;"></div>

        <!-- Top label -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <span style="font-family:'Outfit'; font-size:28px; font-weight:800; color:#FFFFFF;">Crear Video</span>
          <span style="background:rgba(163,230,53,0.18); color:#BEF264; border:1.5px solid rgba(163,230,53,0.45); padding:8px 18px; border-radius:999px; font-size:19px; font-weight:800;">Listo ✓</span>
        </div>

        <!-- Vibrant Vertical Reel Preview Card -->
        <div style="flex:1; border-radius:34px; background:linear-gradient(155deg, #4C1D95 0%, #7C3AED 45%, #1E1B4B 100%); position:relative; overflow:hidden; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px; border:2px solid rgba(255,255,255,0.16); margin-bottom:22px;">
          <!-- Decorative glow inside video preview -->
          <div style="position:absolute; width:340px; height:340px; border-radius:50%; background:radial-gradient(circle, rgba(163,230,53,0.45), transparent 70%); bottom:-80px; right:-60px;"></div>

          <div style="background:rgba(0,0,0,0.35); border:1.5px solid rgba(255,255,255,0.25); padding:10px 22px; border-radius:999px; font-size:20px; font-weight:800; color:#BEF264; margin-bottom:28px; letter-spacing:0.06em;">
            REEL AUTOMÁTICO · 9:16
          </div>

          <!-- Big Glowing Lime Play Button -->
          <div style="width:132px; height:132px; border-radius:50%; background:#A3E635; display:flex; align-items:center; justify-content:center; box-shadow:0 0 60px rgba(163,230,53,0.7); margin-bottom:32px;">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="#0B0A12">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>

          <div style="font-family:'Outfit'; font-size:44px; font-weight:900; text-align:center; line-height:1.1; color:#FFFFFF; position:relative; z-index:2;">
            TU MARCA<br/><span style="color:#A3E635;">TODOS LOS DÍAS</span>
          </div>
        </div>

        <!-- Clean Queue Slots -->
        <div style="display:flex; flex-direction:column; gap:14px; margin-bottom:34px;">
          <div style="background:#1F1D2E; border:1.5px solid rgba(255,255,255,0.1); border-radius:22px; padding:18px 22px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:22px; font-weight:800; color:#FFFFFF;">Reel Instagram</div>
              <div style="font-size:18px; font-weight:600; color:#94A3B8;">Hoy · 6:00 PM</div>
            </div>
            <span style="background:#A3E635; color:#0B0A12; padding:8px 18px; border-radius:12px; font-size:18px; font-weight:900;">En cola</span>
          </div>

          <div style="background:#1F1D2E; border:1.5px solid rgba(255,255,255,0.1); border-radius:22px; padding:18px 22px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:22px; font-weight:800; color:#FFFFFF;">Post Facebook</div>
              <div style="font-size:18px; font-weight:600; color:#94A3B8;">Mañana · 10:00 AM</div>
            </div>
            <span style="background:#7C3AED; color:#FFFFFF; padding:8px 18px; border-radius:12px; font-size:18px; font-weight:900;">Programado</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="bottom-bar bottom-lime">
    <div class="bottom-title">¿Quieres probarlo primero?</div>
    <div class="bottom-cta-pill" style="background:#0B0A12; color:#A3E635;">ESCRÍBEME 💬</div>
  </div>
</body>
</html>
"""


def render_all():
    stories = [
        ("01_aiposts_whatsapp_story_respuestas_24_7.png", HTML_STORY_1),
        ("02_aiposts_whatsapp_story_videos_reels.png", HTML_STORY_2),
        ("03_aiposts_whatsapp_story_oferta_demo.png", HTML_STORY_3),
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME_BIN, headless=True)
        for filename, html in stories:
            page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page.set_content(html, wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            out_path = os.path.join(OUTPUT_DIR, filename)
            art_path = os.path.join(ARTIFACT_DIR, filename)
            clip_box = {"x": 0, "y": 0, "width": 1080, "height": 1920}
            page.screenshot(path=out_path, clip=clip_box)
            page.screenshot(path=art_path, clip=clip_box)
            print(f"[OK] {out_path} ({os.path.getsize(out_path)} bytes, exact 1080x1920)")
            page.close()
        browser.close()


if __name__ == "__main__":
    render_all()
