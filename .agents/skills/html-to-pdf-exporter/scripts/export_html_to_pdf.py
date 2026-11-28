#!/usr/bin/env python3
"""
HTML to PDF Exporter Script
Uso:
  python export_html_to_pdf.py <ruta_o_nombre_archivo.html> [--output <ruta_salida.pdf>] [--mirror <ruta_espejo.pdf>]

Ejemplo:
  python export_html_to_pdf.py "rag/modelos_negocio/b2b_emtop/html/propuesta_enterprise_10_tiendas_emtop.html"
"""

import sys
import os
import subprocess
import argparse
import re
import shutil

# Forzar encoding UTF-8 en stdout/stderr para Windows
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8')

def find_browser_binary():
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "google-chrome",
        "chromium-browser",
        "chromium",
        "msedge"
    ]
    for c in candidates:
        if os.path.isabs(c):
            if os.path.exists(c):
                return c
        else:
            path = shutil.which(c)
            if path:
                return path
    return None

def find_html_file(target):
    if os.path.exists(target):
        return os.path.abspath(target)
    
    filename = os.path.basename(target)
    for root, _, files in os.walk("."):
        if filename in files:
            return os.path.abspath(os.path.join(root, filename))
            
    return None

def export_pdf(html_path, output_path=None, mirror_path=None):
    abs_html = find_html_file(html_path)
    if not abs_html:
        print(f"[ERROR] No se encontro el archivo HTML: '{html_path}'")
        sys.exit(1)
        
    if not output_path:
        output_path = os.path.splitext(abs_html)[0] + ".pdf"
    else:
        output_path = os.path.abspath(output_path)
        
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    browser_bin = find_browser_binary()
    if not browser_bin:
        print("[ERROR] No se encontro ningun navegador (Chrome o Edge) instalado en el sistema.")
        sys.exit(1)
        
    file_url = f"file:///{abs_html.replace(os.sep, '/')}"
    print(f"[HTML] Procesando HTML: {abs_html}")
    print(f"[NAV] Usando navegador: {browser_bin}")
    print(f"[OUT] Guardando PDF en: {output_path}")

    # Método 1: Intentar con Playwright para renderizado perfecto con networkidle y print_background
    used_playwright = False
    try:
        from playwright.sync_api import sync_playwright
        print("[MOTOR] Renderizando con Playwright (networkidle + print_background)...")
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=browser_bin, headless=True)
            page = browser.new_page(viewport={"width": 1280, "height": 1800})
            page.goto(file_url, wait_until="networkidle", timeout=30000)
            page.emulate_media(media="print")
            page.pdf(
                path=output_path,
                format="A4",
                print_background=True,
                margin={"top": "0mm", "right": "0mm", "bottom": "0mm", "left": "0mm"}
            )
            browser.close()
        used_playwright = True
    except Exception as e:
        print(f"[AVISO] Playwright no disponible o con error ({e}). Usando modo Chrome CLI directo...")

    # Método 2: Fallback a Chrome CLI
    if not used_playwright:
        cmd = [
            browser_bin,
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--run-all-compositor-stages-before-draw",
            "--virtual-time-budget=6000",
            f"--print-to-pdf={output_path}",
            file_url
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print(f"[ERROR] Error al generar el PDF con Chrome CLI.")
            print(f"STDERR: {res.stderr}")
            sys.exit(1)
    is_success = (used_playwright or (res and res.returncode == 0))
    if is_success and os.path.exists(output_path) and os.path.getsize(output_path) > 0:
        pdf_size = os.path.getsize(output_path)
        
        page_count = 0
        try:
            with open(output_path, 'rb') as f:
                content = f.read()
            pages = re.findall(b'/Type /Page[^s]', content)
            page_count = len(pages)
        except Exception:
            pass
            
        print(f"\n[EXITO] PDF generado correctamente:")
        print(f"   * Ruta PDF: {output_path}")
        print(f"   * Tamano: {pdf_size / 1024:.2f} KB ({pdf_size} bytes)")
        if page_count > 0:
            print(f"   * Total de Paginas: {page_count}")
            
        if mirror_path:
            mirror_abs = os.path.abspath(mirror_path)
            os.makedirs(os.path.dirname(mirror_abs), exist_ok=True)
            shutil.copy2(output_path, mirror_abs)
            print(f"   * Copia espejo guardada en: {mirror_abs}")
            
        return output_path
    else:
        print(f"[ERROR] Error al generar el PDF.")
        print(f"STDERR: {res.stderr}")
        print(f"STDOUT: {res.stdout}")
        sys.exit(1)

def main():
    parser = argparse.ArgumentParser(description="Exporta un archivo HTML a PDF con calidad de impresion profesional.")
    parser.add_argument("html_file", help="Ruta o nombre del archivo HTML a exportar")
    parser.add_argument("--output", "-o", help="Ruta de salida para el PDF (Opcional)")
    parser.add_argument("--mirror", "-m", help="Ruta espejo opcional para guardar una segunda copia del PDF")
    
    args = parser.parse_args()
    export_pdf(args.html_file, args.output, args.mirror)

if __name__ == "__main__":
    main()
