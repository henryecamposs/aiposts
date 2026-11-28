# Fecha y hora: 2026-11-28 17:18:00-04:00
"""
Generador de Creativos Publicitarios Verticales (9:16 Portrait, 1080x1920) para WhatsApp Status y Redes Sociales.
Proyecto: AIPosts (205 - 🚀 AIPosts)
Convierte las capturas reales a base64 para garantizar renderizado perfecto sin bloqueos de seguridad en Chrome headless.
Texto ultra-directo y de alto impacto visual sin jerga técnica ni textos minúsculos.
"""

import os
import sys
import base64
from playwright.sync_api import sync_playwright

OUTPUT_DIR = r"C:\Users\DELL\Documents\dPana Projects\AIPosts\docs\marketing"
PROTOTYPES_DIR = r"C:\Users\DELL\Documents\dPana Projects\AIPosts\docs\prototypes"
ARTIFACT_DIR = r"C:\Users\DELL\.gemini\antigravity\brain\4c83e2ff-93c1-4e67-a489-337b2ffcb3cd"
os.makedirs(OUTPUT_DIR, exist_ok=True)

CHROME_BIN = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

def get_base64_image(filename):
    filepath = os.path.join(PROTOTYPES_DIR, filename)
    with open(filepath, "rb") as f:
        data = f.read()
    return f"data:image/jpeg;base64,{base64.b64encode(data).decode('utf-8')}"

b64_inbox = get_base64_image("03_inbox_crm_desktop_mobile.jpg")
b64_studio = get_base64_image("04_studio_ai_brag_desktop_mobile.jpg")
b64_dash = get_base64_image("01_dashboard_desktop_mobile.jpg")

SVG_LOGO = """
<div style="display: flex; align-items: center; gap: 18px;">
  <svg width="64" height="64" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M50 15L78 68H22L50 15Z" fill="#A3E635" />
    <path d="M50 15L78 68H50V15Z" fill="#84CC16" />
    <path d="M22 68L36 92H8L22 68Z" fill="#A78BFA" />
    <path d="M78 68L92 92H64L78 68Z" fill="#7C3AED" />
  </svg>
  <span style="font-family: 'Outfit', sans-serif; font-size: 52px; font-weight: 800; letter-spacing: -0.03em; color: #FFFFFF;">
    AIPosts
  </span>
</div>
"""

BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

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
  padding: 85px 70px 85px 70px;
}

/* Background Gradients */
.bg-glow-purple {
  position: absolute;
  width: 750px;
  height: 750px;
  background: radial-gradient(circle, rgba(124, 58, 237, 0.32) 0%, rgba(124, 58, 237, 0) 70%);
  filter: blur(90px);
  z-index: 0;
  pointer-events: none;
}

.bg-glow-lime {
  position: absolute;
  width: 650px;
  height: 650px;
  background: radial-gradient(circle, rgba(132, 204, 22, 0.25) 0%, rgba(132, 204, 22, 0) 70%);
  filter: blur(90px);
  z-index: 0;
  pointer-events: none;
}

.glass-pill {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 12px 28px;
  border-radius: 9999px;
  backdrop-filter: blur(20px);
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.pill-purple {
  background: rgba(124, 58, 237, 0.25);
  border: 1.5px solid rgba(167, 139, 250, 0.5);
  color: #DDD6FE;
}

.pill-lime {
  background: rgba(132, 204, 22, 0.22);
  border: 1.5px solid rgba(163, 230, 53, 0.5);
  color: #BEF264;
}

.headline {
  font-family: 'Outfit', sans-serif;
  font-size: 70px;
  font-weight: 900;
  line-height: 1.08;
  letter-spacing: -0.03em;
  margin-bottom: 22px;
}

.subheadline {
  font-size: 30px;
  font-weight: 500;
  line-height: 1.38;
  color: #E2E8F0;
  max-width: 940px;
}

.mockup-container {
  position: relative;
  width: 100%;
  height: 880px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.device-card {
  width: 900px;
  height: 800px;
  border-radius: 36px;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.16);
  background: #12101C;
  box-shadow: 0 35px 80px rgba(0, 0, 0, 0.8), 0 0 50px rgba(124, 58, 237, 0.25);
  position: relative;
}

.device-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
}

.floating-badge {
  position: absolute;
  background: rgba(15, 23, 42, 0.94);
  padding: 18px 28px;
  border-radius: 22px;
  backdrop-filter: blur(25px);
  box-shadow: 0 25px 50px rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 20;
}

.cta-button {
  width: 100%;
  border-radius: 26px;
  padding: 30px 42px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 10;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5);
}
"""

# ==========================================
# POSTER 1: RESPUESTAS 24/7 EN 2 SEGUNDOS
# ==========================================
HTML_POSTER_1 = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>{BASE_CSS}</style>
</head>
<body>
  <div class="bg-glow-purple" style="top: -50px; left: -50px;"></div>
  <div class="bg-glow-lime" style="bottom: 120px; right: -50px;"></div>

  <!-- Header -->
  <div style="display: flex; justify-content: space-between; align-items: center; z-index: 10;">
    {SVG_LOGO}
    <div class="glass-pill pill-lime">⚡ ATENCIÓN EN 2 SEGUNDOS</div>
  </div>

  <!-- Hero Text -->
  <div style="z-index: 10; margin-top: 15px;">
    <div class="glass-pill pill-purple" style="margin-bottom: 22px;">
      WhatsApp • Instagram • Messenger
    </div>
    <h1 class="headline">
      ¿Cansado de <span style="color: #A78BFA;">perder ventas</span> por tardar en responder?
    </h1>
    <p class="subheadline">
      <strong>AIPosts</strong> atiende a tus clientes en menos de 2 segundos, califica el interés de compra y cierra ventas <strong>las 24 horas del día</strong>.
    </p>
  </div>

  <!-- Real Mockup Frame -->
  <div class="mockup-container">
    <div class="device-card">
      <img src="{b64_inbox}" alt="Bandeja Unificada y CRM AIPosts">
    </div>

    <!-- Floating Badge Top Left -->
    <div class="floating-badge" style="top: 30px; left: -15px; border: 2.5px solid #84CC16;">
      <div style="background: #84CC16; color: #000; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">⚡</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #BEF264;">Respuesta en 1.8s</div>
        <div style="font-size: 19px; color: #94A3B8;">Cero clientes esperando</div>
      </div>
    </div>

    <!-- Floating Badge Bottom Right -->
    <div class="floating-badge" style="bottom: 30px; right: -15px; border: 2.5px solid #7C3AED;">
      <div style="background: #7C3AED; color: #FFF; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">✓</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #DDD6FE;">Cliente Calificado</div>
        <div style="font-size: 19px; color: #94A3B8;">Catálogo enviado al instante</div>
      </div>
    </div>
  </div>

  <!-- Bottom CTA -->
  <div class="cta-button" style="background: #84CC16; color: #0A0910;">
    <div>
      <div style="font-family: 'Outfit', sans-serif; font-size: 38px; font-weight: 900; line-height: 1.1;">
        CONECTA TU NEGOCIO HOY
      </div>
      <div style="font-size: 23px; font-weight: 600; opacity: 0.88; margin-top: 4px;">
        Pide tu demostración gratuita por este chat
      </div>
    </div>
    <div style="background: #0A0910; color: #A3E635; padding: 16px 34px; border-radius: 18px; font-size: 26px; font-weight: 900;">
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
  <style>{BASE_CSS}</style>
</head>
<body>
  <div class="bg-glow-lime" style="top: -50px; right: -50px;"></div>
  <div class="bg-glow-purple" style="bottom: 120px; left: -50px;"></div>

  <!-- Header -->
  <div style="display: flex; justify-content: space-between; align-items: center; z-index: 10;">
    {SVG_LOGO}
    <div class="glass-pill pill-purple">🎬 ESTUDIO DE VIDEOS IA</div>
  </div>

  <!-- Hero Text -->
  <div style="z-index: 10; margin-top: 15px;">
    <div class="glass-pill pill-lime" style="margin-bottom: 22px;">
      Reels • TikTok • Shorts • Historias
    </div>
    <h1 class="headline">
      Tu negocio con <span style="color: #A3E635;">videos y reels</span> todos los días
    </h1>
    <p class="subheadline">
      Publica a diario sin pasar horas editando. Genera contenido profesional en 1 clic y déjalo programado en automático con <strong>AIPosts</strong>.
    </p>
  </div>

  <!-- Real Mockup Frame -->
  <div class="mockup-container">
    <div class="device-card">
      <img src="{b64_studio}" alt="Estudio de Creación de Contenido AIPosts">
    </div>

    <!-- Floating Badge Top Right -->
    <div class="floating-badge" style="top: 30px; right: -15px; border: 2.5px solid #A3E635;">
      <div style="background: #A3E635; color: #000; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">▶</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #BEF264;">Video en 1 Clic</div>
        <div style="font-size: 19px; color: #94A3B8;">Guion + Diseño + Animación</div>
      </div>
    </div>

    <!-- Floating Badge Bottom Left -->
    <div class="floating-badge" style="bottom: 30px; left: -15px; border: 2.5px solid #7C3AED;">
      <div style="background: #7C3AED; color: #FFF; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">⏱️</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #DDD6FE;">Colas Automáticas</div>
        <div style="font-size: 19px; color: #94A3B8;">Publicación activa sin esfuerzo</div>
      </div>
    </div>
  </div>

  <!-- Bottom CTA -->
  <div class="cta-button" style="background: linear-gradient(135deg, #7C3AED 0%, #9333EA 100%); color: #FFFFFF;">
    <div>
      <div style="font-family: 'Outfit', sans-serif; font-size: 38px; font-weight: 900; line-height: 1.1;">
        CREA CONTENIDO SIN ESFUERZO
      </div>
      <div style="font-size: 23px; font-weight: 600; opacity: 0.88; margin-top: 4px;">
        Multiplica tu alcance en redes sociales hoy
      </div>
    </div>
    <div style="background: #A3E635; color: #0A0910; padding: 16px 34px; border-radius: 18px; font-size: 26px; font-weight: 900;">
      VER EJEMPLOS →
    </div>
  </div>
</body>
</html>
"""

# ==========================================
# POSTER 3: PILOTO AUTOMÁTICO TODO EN UNO
# ==========================================
HTML_POSTER_3 = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>{BASE_CSS}</style>
</head>
<body>
  <div class="bg-glow-purple" style="top: -50px; right: -50px;"></div>
  <div class="bg-glow-lime" style="bottom: 120px; left: -50px;"></div>

  <!-- Header -->
  <div style="display: flex; justify-content: space-between; align-items: center; z-index: 10;">
    {SVG_LOGO}
    <div class="glass-pill pill-lime">🔥 DESDE $29 / MES</div>
  </div>

  <!-- Hero Text -->
  <div style="z-index: 10; margin-top: 15px;">
    <div class="glass-pill pill-purple" style="margin-bottom: 22px;">
      Plataforma Todo en Uno para Empresas
    </div>
    <h1 class="headline">
      Haz que tu negocio venda en <span style="color: #A3E635;">piloto automático</span>
    </h1>
    <p class="subheadline">
      Atención 24/7 en WhatsApp e Instagram, CRM de clientes y creación de reels en una sola plataforma sencilla y potente.
    </p>
  </div>

  <!-- Real Mockup Frame -->
  <div class="mockup-container">
    <div class="device-card">
      <img src="{b64_dash}" alt="AIPosts Dashboard Ejecutivo">
    </div>

    <!-- Floating Badge Top Left -->
    <div class="floating-badge" style="top: 30px; left: -15px; border: 2.5px solid #84CC16;">
      <div style="background: #84CC16; color: #000; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">📈</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #BEF264;">+340% Conversión</div>
        <div style="font-size: 19px; color: #94A3B8;">Más ventas con menos trabajo</div>
      </div>
    </div>

    <!-- Floating Badge Bottom Right -->
    <div class="floating-badge" style="bottom: 30px; right: -15px; border: 2.5px solid #A78BFA;">
      <div style="background: #7C3AED; color: #FFF; width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 800;">🚀</div>
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #DDD6FE;">Activación Rápida</div>
        <div style="font-size: 19px; color: #94A3B8;">Listo en menos de 5 minutos</div>
      </div>
    </div>
  </div>

  <!-- Bottom CTA -->
  <div class="cta-button" style="background: #84CC16; color: #0A0910;">
    <div>
      <div style="font-family: 'Outfit', sans-serif; font-size: 38px; font-weight: 900; line-height: 1.1;">
        RESPONDE A ESTE ESTADO
      </div>
      <div style="font-size: 23px; font-weight: 600; opacity: 0.88; margin-top: 4px;">
        Te activamos una DEMO GRATIS para tu negocio
      </div>
    </div>
    <div style="background: #0A0910; color: #A3E635; padding: 16px 34px; border-radius: 18px; font-size: 26px; font-weight: 900;">
      ESCRIBIR AHORA 💬
    </div>
  </div>
</body>
</html>
"""

posters = [
    ("01_aiposts_whatsapp_story_respuestas_24_7.png", HTML_POSTER_1),
    ("02_aiposts_whatsapp_story_videos_reels.png", HTML_POSTER_2),
    ("03_aiposts_whatsapp_story_oferta_demo.png", HTML_POSTER_3),
]

print("[INICIO] Renderizando 3 posters para WhatsApp Status (1080x1920) con base64 embebido...")

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=CHROME_BIN,
        headless=True,
        args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
    )
    
    for filename, html_content in posters:
        page = browser.new_page(
            viewport={"width": 1080, "height": 1920},
            device_scale_factor=1
        )
        page.set_content(html_content, wait_until="networkidle")
        page.wait_for_timeout(1000) # Ensure webfonts & layout settle
        
        target_path = os.path.join(OUTPUT_DIR, filename)
        page.screenshot(path=target_path, type="png")
        size = os.path.getsize(target_path)
        print(f"  [OK] Guardado en marketing: {target_path} ({size} bytes)")
        
        # Copy to artifact dir for direct preview
        artifact_path = os.path.join(ARTIFACT_DIR, filename)
        with open(target_path, "rb") as src, open(artifact_path, "wb") as dst:
            dst.write(src.read())
        print(f"  [OK] Guardado en artefactos: {artifact_path}")
        
        page.close()
        
    browser.close()

print("[COMPLETADO] Todas las imágenes fueron generadas exitosamente con imágenes reales embebidas.")
