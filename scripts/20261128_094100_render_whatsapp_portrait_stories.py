# Fecha y hora: 2026-11-28 09:41:00-04:00
"""
Generador de Imágenes Publicitarias Verticales (9:16 Portrait, 1080x1920) para WhatsApp Status y Redes Sociales.
Proyecto: AIPosts (205 - 🚀 AIPosts)
Renderiza mediante Playwright (Chrome Headless) con tipografía Plus Jakarta Sans y capturas de alta definición.
"""

import os
import sys
from playwright.sync_api import sync_playwright

OUTPUT_DIR = r"C:\Users\DELL\Documents\dPana Projects\AIPosts\docs\marketing"
PROTOTYPES_DIR = r"C:\Users\DELL\Documents\dPana Projects\AIPosts\docs\prototypes"
ARTIFACT_DIR = r"C:\Users\DELL\.gemini\antigravity\brain\4c83e2ff-93c1-4e67-a489-337b2ffcb3cd"
os.makedirs(OUTPUT_DIR, exist_ok=True)

CHROME_BIN = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

# Convert prototype images to absolute file URLs for Chrome
url_dash = f"file:///{os.path.join(PROTOTYPES_DIR, '01_dashboard_desktop_mobile.jpg').replace(os.sep, '/')}"
url_flow = f"file:///{os.path.join(PROTOTYPES_DIR, '02_flow_builder_desktop_mobile.jpg').replace(os.sep, '/')}"
url_inbox = f"file:///{os.path.join(PROTOTYPES_DIR, '03_inbox_crm_desktop_mobile.jpg').replace(os.sep, '/')}"
url_studio = f"file:///{os.path.join(PROTOTYPES_DIR, '04_studio_ai_brag_desktop_mobile.jpg').replace(os.sep, '/')}"
url_queues = f"file:///{os.path.join(PROTOTYPES_DIR, '05_queues_channels_drawer_desktop_mobile.jpg').replace(os.sep, '/')}"
url_showcase = f"file:///{os.path.join(PROTOTYPES_DIR, '06_dark_smoke_auth_responsive_showcase.jpg').replace(os.sep, '/')}"

BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  width: 1080px;
  height: 1920px;
  background-color: #0A0910;
  color: #FFFFFF;
  font-family: 'Plus Jakarta Sans', sans-serif;
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 80px 70px 90px 70px;
}

/* Background Gradients */
.bg-glow-purple {
  position: absolute;
  width: 700px;
  height: 700px;
  background: radial-gradient(circle, rgba(124, 58, 237, 0.28) 0%, rgba(124, 58, 237, 0) 70%);
  filter: blur(80px);
  z-index: 0;
  pointer-events: none;
}

.bg-glow-lime {
  position: absolute;
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(132, 204, 22, 0.2) 0%, rgba(132, 204, 22, 0) 70%);
  filter: blur(80px);
  z-index: 0;
  pointer-events: none;
}

/* Glassmorphism Cards */
.glass-pill {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 12px 26px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(20px);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.pill-purple {
  background: rgba(124, 58, 237, 0.2);
  border-color: rgba(167, 139, 250, 0.4);
  color: #DDD6FE;
}

.pill-lime {
  background: rgba(132, 204, 22, 0.2);
  border-color: rgba(163, 230, 53, 0.4);
  color: #BEF264;
}

.logo-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 10;
}

.headline {
  font-family: 'Outfit', sans-serif;
  font-size: 72px;
  line-height: 1.1;
  font-weight: 900;
  letter-spacing: -0.03em;
  z-index: 10;
}

.subheadline {
  font-size: 32px;
  line-height: 1.45;
  color: #C4B5FD;
  font-weight: 500;
  max-width: 900px;
  margin-top: 24px;
  z-index: 10;
}

.device-frame {
  position: relative;
  border-radius: 36px;
  overflow: hidden;
  border: 4px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 40px 100px rgba(0, 0, 0, 0.8), 0 0 60px rgba(124, 58, 237, 0.3);
  background: #12101E;
  z-index: 10;
}

.device-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cta-banner {
  background: linear-gradient(135deg, #84CC16 0%, #A3E635 100%);
  color: #0F172A;
  padding: 30px 48px;
  border-radius: 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 20px 50px rgba(132, 204, 22, 0.35);
  font-family: 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 36px;
  z-index: 10;
}
"""

SVG_LOGO = """
<svg width="240" height="70" viewBox="0 0 340 100" fill="none">
  <g transform="translate(4, 2) scale(0.96)">
    <path d="M 50.00 12.16 Q 48.75 12.16 47.49 14.33 L 30.45 43.71 Q 28.54 47.00 31.82 48.91 L 47.75 58.19 Q 48.88 58.85 50.00 58.85 Z" fill="#A78BFA" />
    <path d="M 50.00 12.16 Q 51.25 12.16 52.51 14.33 L 69.55 43.71 Q 71.46 47.00 68.18 48.91 L 52.25 58.19 Q 51.12 58.85 50.00 58.85 Z" fill="#B4F82A" />
    <path d="M 22.34 57.69 Q 24.25 54.40 27.53 56.31 L 41.92 64.69 Q 45.20 66.60 43.29 69.89 L 31.05 91.00 Q 29.15 94.29 25.86 92.37 L 12.00 84.30 Q 8.19 82.08 10.40 78.27 Z" fill="#DDD6FE" />
    <path d="M 56.71 69.89 Q 54.80 66.60 58.08 64.69 L 72.47 56.31 Q 75.75 54.40 77.66 57.69 L 89.60 78.27 Q 91.81 82.08 88.00 84.30 L 74.14 92.37 Q 70.85 94.29 68.95 91.00 Z" fill="#B4F82A" />
  </g>
  <text x="110" y="69" font-family="'Plus Jakarta Sans', sans-serif" font-size="56" font-weight="700" letter-spacing="-1.6">
    <tspan fill="#FFFFFF">AI</tspan><tspan fill="#A3E635">Posts</tspan>
  </text>
</svg>
"""

# ==========================================
# POSTER 1: RESPUESTAS AUTOMÁTICAS 24/7
# ==========================================
HTML_POSTER_1 = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    {BASE_CSS}
  </style>
</head>
<body>
  <div class="bg-glow-purple" style="top: -100px; left: -100px;"></div>
  <div class="bg-glow-lime" style="bottom: 100px; right: -100px;"></div>

  <div class="logo-header">
    {SVG_LOGO}
    <div class="glass-pill pill-lime">⚡ ATENCIÓN EN 2 SEGUNDOS</div>
  </div>

  <div style="z-index: 10; margin-top: 10px;">
    <div class="glass-pill pill-purple" style="margin-bottom: 20px; font-size: 22px;">
      WhatsApp • Instagram • Messenger
    </div>
    <h1 class="headline">
      ¿Cansado de <span style="color: #A78BFA;">perder ventas</span> por tardar en responder?
    </h1>
    <p class="subheadline">
      <strong>AIPosts</strong> responde a tus clientes en menos de 2 segundos, califica el interés de compra y envía tu catálogo las 24 horas del día.
    </p>
  </div>

  <!-- Showcase Device with Floating Badges -->
  <div style="position: relative; width: 100%; height: 860px; z-index: 10; display: flex; align-items: center; justify-content: center;">
    <div class="device-frame" style="width: 820px; height: 760px;">
      <img src="{url_inbox}" alt="Bandeja Unificada y CRM AIPosts">
    </div>

    <!-- Floating Badge 1 -->
    <div style="position: absolute; top: 80px; left: -10px; background: rgba(15, 23, 42, 0.9); border: 2px solid #84CC16; padding: 18px 28px; border-radius: 20px; backdrop-filter: blur(20px); box-shadow: 0 20px 40px rgba(0,0,0,0.6); display: flex; align-items: center; gap: 16px;">
      <div style="background: #84CC16; color: #000; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800;">⚡</div>
      <div>
        <div style="font-size: 22px; font-weight: 800; color: #BEF264;">Respuesta Inmediata</div>
        <div style="font-size: 18px; color: #94A3B8;">Tiempo promedio: 1.8 segundos</div>
      </div>
    </div>

    <!-- Floating Badge 2 -->
    <div style="position: absolute; bottom: 80px; right: -10px; background: rgba(15, 23, 42, 0.9); border: 2px solid #7C3AED; padding: 18px 28px; border-radius: 20px; backdrop-filter: blur(20px); box-shadow: 0 20px 40px rgba(0,0,0,0.6); display: flex; align-items: center; gap: 16px;">
      <div style="background: #7C3AED; color: #FFF; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800;">✓</div>
      <div>
        <div style="font-size: 22px; font-weight: 800; color: #DDD6FE;">Prospecto Calificado</div>
        <div style="font-size: 18px; color: #94A3B8;">Catálogo enviado en automático</div>
      </div>
    </div>
  </div>

  <div class="cta-banner">
    <div>
      <div style="font-size: 34px; font-weight: 900;">CONECTA TU NEGOCIO HOY</div>
      <div style="font-size: 22px; font-weight: 600; opacity: 0.85;">Pide tu demostración en vivo por este chat</div>
    </div>
    <div style="background: #0F172A; color: #A3E635; padding: 14px 28px; border-radius: 16px; font-size: 26px; font-weight: 800;">
      DEMO GRATIS →
    </div>
  </div>
</body>
</html>
"""

# ==========================================
# POSTER 2: VIDEOS Y REELS EN AUTOMÁTICO
# ==========================================
HTML_POSTER_2 = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    {BASE_CSS}
  </style>
</head>
<body>
  <div class="bg-glow-lime" style="top: -80px; right: -80px;"></div>
  <div class="bg-glow-purple" style="bottom: 80px; left: -80px;"></div>

  <div class="logo-header">
    {SVG_LOGO}
    <div class="glass-pill pill-purple">🎬 ESTUDIO DE VIDEOS</div>
  </div>

  <div style="z-index: 10; margin-top: 10px;">
    <div class="glass-pill pill-lime" style="margin-bottom: 20px; font-size: 22px;">
      Reels • TikTok • Shorts • Historias
    </div>
    <h1 class="headline">
      Tu negocio con <span style="color: #A3E635;">videos y reels</span> todos los días
    </h1>
    <p class="subheadline">
      Publica a diario sin pasar horas editando. Genera contenido visual con un solo clic y déjalo programado en las colas automáticas de <strong>AIPosts</strong>.
    </p>
  </div>

  <!-- Showcase Device with Studio & Queues -->
  <div style="position: relative; width: 100%; height: 860px; z-index: 10; display: flex; align-items: center; justify-content: center;">
    <div class="device-frame" style="width: 820px; height: 760px;">
      <img src="{url_studio}" alt="Estudio de Creación de Contenido AIPosts">
    </div>

    <!-- Floating Badge 1 -->
    <div style="position: absolute; top: 90px; right: -10px; background: rgba(15, 23, 42, 0.9); border: 2px solid #A3E635; padding: 18px 28px; border-radius: 20px; backdrop-filter: blur(20px); box-shadow: 0 20px 40px rgba(0,0,0,0.6); display: flex; align-items: center; gap: 16px;">
      <div style="background: #A3E635; color: #000; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800;">▶</div>
      <div>
        <div style="font-size: 22px; font-weight: 800; color: #BEF264;">Video Listo en 1 Clic</div>
        <div style="font-size: 18px; color: #94A3B8;">Guion + Diseño + Animación</div>
      </div>
    </div>

    <!-- Floating Badge 2 -->
    <div style="position: absolute; bottom: 90px; left: -10px; background: rgba(15, 23, 42, 0.9); border: 2px solid #7C3AED; padding: 18px 28px; border-radius: 20px; backdrop-filter: blur(20px); box-shadow: 0 20px 40px rgba(0,0,0,0.6); display: flex; align-items: center; gap: 16px;">
      <div style="background: #7C3AED; color: #FFF; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 800;">⏱️</div>
      <div>
        <div style="font-size: 22px; font-weight: 800; color: #DDD6FE;">Colas de Publicación</div>
        <div style="font-size: 18px; color: #94A3B8;">Distribución activa las 24 horas</div>
      </div>
    </div>
  </div>

  <div class="cta-banner" style="background: linear-gradient(135deg, #7C3AED 0%, #9333EA 100%); color: #FFFFFF; box-shadow: 0 20px 50px rgba(124, 58, 237, 0.4);">
    <div>
      <div style="font-size: 34px; font-weight: 900;">CREA CONTENIDO SIN ESFUERZO</div>
      <div style="font-size: 22px; font-weight: 600; color: #DDD6FE;">Multiplica tu visibilidad en redes sociales</div>
    </div>
    <div style="background: #A3E635; color: #0F172A; padding: 14px 28px; border-radius: 16px; font-size: 26px; font-weight: 800;">
      VER EJEMPLOS →
    </div>
  </div>
</body>
</html>
"""

# ==========================================
# POSTER 3: OFERTA DIRECTA Y LLAMADO A LA ACCIÓN
# ==========================================
HTML_POSTER_3 = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    {BASE_CSS}
  </style>
</head>
<body>
  <div class="bg-glow-purple" style="top: 200px; left: 100px;"></div>
  <div class="bg-glow-lime" style="bottom: 0px; right: 0px;"></div>

  <div class="logo-header">
    {SVG_LOGO}
    <div class="glass-pill pill-lime" style="font-size: 26px;">🔥 DESDE $29 / MES</div>
  </div>

  <div style="z-index: 10; margin-top: 10px;">
    <div class="glass-pill pill-purple" style="margin-bottom: 20px; font-size: 22px;">
      Plataforma Todo en Uno para Negocios
    </div>
    <h1 class="headline">
      Haz que tu negocio <span style="color: #A3E635;">venda en piloto automático</span>
    </h1>
    <p class="subheadline">
      Atención 24/7 en WhatsApp e Instagram, CRM de clientes y creación de videos en una sola plataforma intuitiva.
    </p>
  </div>

  <!-- Showcase Device with Responsive Dashboard -->
  <div style="position: relative; width: 100%; height: 860px; z-index: 10; display: flex; align-items: center; justify-content: center;">
    <div class="device-frame" style="width: 860px; height: 760px;">
      <img src="{url_showcase}" alt="AIPosts Dashboard Ejecutivo">
    </div>

    <!-- 3 Metrics Cards -->
    <div style="position: absolute; bottom: 50px; left: 20px; right: 20px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px;">
      <div style="background: rgba(15, 23, 42, 0.92); border: 2px solid rgba(124, 58, 237, 0.4); border-radius: 20px; padding: 18px; text-align: center; backdrop-filter: blur(20px);">
        <div style="font-size: 38px; font-weight: 900; color: #A78BFA; font-family: 'Outfit';">+67%</div>
        <div style="font-size: 16px; font-weight: 700; color: #E2E8F0;">Cierres de Venta</div>
      </div>

      <div style="background: rgba(15, 23, 42, 0.92); border: 2px solid rgba(132, 204, 22, 0.4); border-radius: 20px; padding: 18px; text-align: center; backdrop-filter: blur(20px);">
        <div style="font-size: 38px; font-weight: 900; color: #BEF264; font-family: 'Outfit';">24 / 7</div>
        <div style="font-size: 16px; font-weight: 700; color: #E2E8F0;">Atención Continua</div>
      </div>

      <div style="background: rgba(15, 23, 42, 0.92); border: 2px solid rgba(124, 58, 237, 0.4); border-radius: 20px; padding: 18px; text-align: center; backdrop-filter: blur(20px);">
        <div style="font-size: 38px; font-weight: 900; color: #A78BFA; font-family: 'Outfit';">0 Seg</div>
        <div style="font-size: 16px; font-weight: 700; color: #E2E8F0;">Tiempo Perdido</div>
      </div>
    </div>
  </div>

  <div class="cta-banner" style="background: linear-gradient(135deg, #84CC16 0%, #A3E635 100%);">
    <div>
      <div style="font-size: 32px; font-weight: 900;">RESPONDE A ESTE ESTADO</div>
      <div style="font-size: 22px; font-weight: 600; color: #1E293B;">Te enviamos una DEMO GRATIS para tu negocio</div>
    </div>
    <div style="background: #0F172A; color: #A3E635; padding: 16px 28px; border-radius: 18px; font-size: 26px; font-weight: 900;">
      ESCRIBIR AHORA 💬
    </div>
  </div>
</body>
</html>
"""

def render_posters():
    posters = [
        ("01_aiposts_whatsapp_story_respuestas_24_7.png", HTML_POSTER_1),
        ("02_aiposts_whatsapp_story_videos_reels.png", HTML_POSTER_2),
        ("03_aiposts_whatsapp_story_oferta_demo.png", HTML_POSTER_3),
    ]

    print("[INICIO] Renderizando 3 posters para WhatsApp Status (1080x1920)...")
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME_BIN, headless=True)
        for filename, html_content in posters:
            page = browser.new_page(viewport={"width": 1080, "height": 1920})
            page.set_content(html_content, wait_until="networkidle")
            out_path = os.path.join(OUTPUT_DIR, filename)
            page.screenshot(path=out_path, full_page=True)
            # Copy to artifact directory as well
            artifact_copy = os.path.join(ARTIFACT_DIR, filename)
            page.screenshot(path=artifact_copy, full_page=True)
            print(f"  [OK] Guardado: {out_path} ({os.path.getsize(out_path)} bytes)")
            page.close()
        browser.close()
    print("[COMPLETADO] Las 3 imágenes fueron generadas exitosamente con calidad Retina.")

if __name__ == "__main__":
    render_posters()
