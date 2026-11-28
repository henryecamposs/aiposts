---
name: html-to-pdf-exporter
description: Exportador global autónomo de documentos HTML a PDF con calidad de impresión profesional. Soporta búsqueda automática de archivos HTML, detección de Chrome/Edge headless, reporte de páginas/tamaño y generación de copias espejo. Usar cuando el usuario pida "exportar pdf", "convertir html a pdf", "crea el pdf de exportación" o similar.
---

# 📄 HTML to PDF Exporter (Skill Global)

Este skill permite convertir de forma inmediata cualquier documento o página HTML en un archivo PDF vectorizado de alta definición manteniendo la fidelidad visual de CSS (Tailwind, Impeccable Light Theme, fondos gráficos y tipografías).

## 🚀 Uso Rápido

Para exportar un archivo HTML a PDF pasando simplemente el nombre del archivo o la ruta:

```bash
python "C:\Users\DELL\.gemini\config\skills\html-to-pdf-exporter\scripts\export_html_to_pdf.py" <nombre_o_ruta.html>
```

### Ejemplos

1. **Exportar pasando ruta relativa o absoluta:**
   ```bash
   python "C:\Users\DELL\.gemini\config\skills\html-to-pdf-exporter\scripts\export_html_to_pdf.py" "rag/modelos_negocio/b2b_emtop/html/propuesta_enterprise_10_tiendas_emtop.html"
   ```

2. **Exportar pasando únicamente el nombre del archivo:**
   ```bash
   python "C:\Users\DELL\.gemini\config\skills\html-to-pdf-exporter\scripts\export_html_to_pdf.py" "propuesta_enterprise_10_tiendas_emtop.html"
   ```

3. **Especificar destino personalizado y copia espejo:**
   ```bash
   python "C:\Users\DELL\.gemini\config\skills\html-to-pdf-exporter\scripts\export_html_to_pdf.py" "propuesta_enterprise_10_tiendas_emtop.html" --output "mis_docs/propuesta.pdf" --mirror "rag/pdf/propuesta.pdf"
   ```

## 🛠️ Características Automáticas
- **Detección del Navegador:** Detecta Chrome o Edge en Windows/macOS/Linux sin dependencias complejas.
- **Sin Encabezados/Pies por Defecto:** Desactiva fecha y URLs predeterminadas de impresión (`--no-pdf-header-footer`).
- **Renderizado de Fondos:** Procesa colores de fondo, gradientes y gráficos de Tailwind CSS (`background-graphics`).
- **Conteo de Páginas:** Verifica y reporta el número exacto de páginas y el peso del archivo resultante.
