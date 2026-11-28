---
name: nodejs-all-in-one-packager
description: Empaquetador profesional todo-en-uno para aplicaciones Node.js (Full-Stack, Backend y APIs). Protege y cifra codigo con Bytecode binario V8 (.jsc / Bytenode), unifica dependencias con esbuild, embebe el frontend SPA (React/Vite) en memoria RAM, genera lanzadores nativos Win32 (C# con System Tray, mutex e icono) y compila un instalador Setup autonomo .exe interactivo con despliegue automatico, acceso directo y auto-start en Windows.
license: MIT
---

# Node.js All-in-One Packager & Setup Generator

Skill especializado para empaquetar, proteger y distribuir aplicaciones Node.js (backend puro o full-stack con React/Vite) como ejecutables nativos e instaladores autónomos `.exe` para Windows sin requerir dependencias preinstaladas en la máquina destino.

---

## 🎯 Capacidades Principales

1. **Cifrado y Ocultamiento de Código Fuente (Bytecode V8 .jsc):**
   - Transpila y unifica el código con `esbuild` en un único bundle CommonJS minificado.
   - Compila el bundle a instrucciones binarias de máquina virtual V8 (`.jsc`) con `bytenode`.
   - Elimina todo el código JavaScript/TypeScript en texto plano de producción (0% código expuesto).
2. **Frontend Embebido en Memoria RAM:**
   - Convierte los assets del frontend SPA (HTML, CSS, JS, imágenes, SVG) en constantes en memoria.
   - El servidor Express/Node despacha la interfaz directamente desde la memoria RAM sin archivos en disco.
3. **Lanzador Nativo Win32 sin Ventana de Consola (`<app>.exe`):**
   - Compilado en C# (.NET Framework 4.0 nativo de Windows 7/8/10/11) con `csc.exe`.
   - Incluye System Tray interactivo (`NotifyIcon`), control de instancia única (`Mutex`), soporte de hotkeys globales y arranque del runtime `node.exe` en segundo plano.
4. **Instalador Autónomo Todo-en-Uno (`<App>-Setup.exe` / `Instalar-<App>.exe`):**
   - Un solo ejecutable que contiene el payload comprimido incrustado en memoria (`Payload.zip`).
   - Asistente interactivo por consola CMD con colores:
     - Selección de directorio de instalación con ruta por defecto configurable (ej. `C:\<app>`).
     - Detección inteligente y preservación de configuraciones previas (`data/config.json`).
     - Creación de acceso directo en el Escritorio con icono oficial.
     - Registro de inicio automático con Windows (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`).
     - Verificación de salud y arranque automático con apertura del navegador.
5. **Aislamiento Total de Dependencias Nativas:**
   - Copia recursiva de módulos nativos C++ (`koffi`, `serialport`, etc.) resolviendo árboles transitivos.
   - Compatibilidad total con runtimes 32-bit (ia32) y 64-bit (x64).

---

## 🏗️ Flujo de Trabajo de Empaquetado

```mermaid
flowchart TD
    A[Inicio: npm run package] --> B[1. Compilar Frontend SPA con Vite]
    B --> C[2. Embeber Frontend en Memoria embeddedClient.ts]
    C --> D[3. Bundle Backend con esbuild a CJS]
    D --> E[4. Compilar Bytecode V8 app.jsc con Bytenode]
    E --> F[5. Eliminar JS Plano Intermedio]
    F --> G[6. Compilar Lanzador Nativo C# app.exe con csc.exe]
    G --> H[7. Estructurar dist_app con runtime node + libs + data + native modules]
    H --> I[8. Generar Payload.zip temporal]
    I --> J[9. Compilar C# Setup incrustando Payload.zip con csc.exe]
    J --> K[Fin: Instalador Autónomo .EXE Generado]
```

---

## 🚀 Guía de Uso Rápido

### Paso 1: Configurar Dependencias en el Proyecto
El proyecto debe contar con:
```bash
npm install bytenode
npm install --save-dev esbuild
```
Si la aplicación utiliza módulos nativos con DLLs (como `koffi` o `serialport`), estos se declaran como externos (`--external`) en `esbuild`.

### Paso 2: Ejecutar el Orquestador
Ejecutar el script empaquetador del skill o integrarlo en el `package.json` del proyecto objetivo:
```json
{
  "scripts": {
    "package": "node scripts/build-installer.js"
  }
}
```

Al invocar `npm run package`, el pipeline realiza automáticamente las 8 fases y genera:
- `dist_app/`: Directorio portable limpio para pruebas locales o distribución directa.
- `<App>-Setup.exe` e `Instalar-<App>.exe`: Instaladores autónomos listos para entregar al cliente final.

---

## 📚 Referencias y Plantillas Incluidas

Para detalles arquitectónicos y personalizaciones avanzadas, consultar:

- 📄 [**`references/bytecode-bytenode.md`**](references/bytecode-bytenode.md): Reglas de compilación de V8 bytecode, emparejamiento estricto de versión Node y micro-loaders CommonJS.
- 📄 [**`references/native-launcher.md`**](references/native-launcher.md): Arquitectura del lanzador Win32 C#, gestión de System Tray, Carita/Overlay flotante y mutex.
- 📄 [**`references/installer-setup.md`**](references/installer-setup.md): Diseño del instalador C# con compresión zip integrada, permisos de atributos normales y auto-start en registro.
- 📁 [**`assets/template-launcher.cs`**](assets/template-launcher.cs): Código base parametrizable para el lanzador nativo.
- 📁 [**`assets/template-installer.cs`**](assets/template-installer.cs): Código base parametrizable para el instalador setup.
- 🛠️ [**`scripts/package-orchestrator.js`**](scripts/package-orchestrator.js): Generador completo de pipeline de empaquetado.

---

## 🛡️ Reglas y Buenas Prácticas

1. **Paridad de Versión Node/V8:**
   - La compilación con `bytenode.compileFile()` **DEBE** ejecutarse con el mismo binario `node.exe` que se incluirá en el paquete distribuido, ya que V8 valida el hash de versión en el encabezado del bytecode.
2. **Cero Código Fuente en Disco:**
   - Los archivos `.cjs` intermedios generados por `esbuild` deben eliminarse inmediatamente tras compilar a `.jsc`.
3. **Persistencia y Datos Protegidos:**
   - Separar el código de ejecución (`bin/app.jsc`) de los archivos de configuración (`data/config.json`) y base de datos local para que las actualizaciones no sobreescriban los datos del cliente.
4. **Módulos Nativos:**
   - Los módulos C++ nativos (`.node`) no pueden compilarse a bytecode V8; deben empaquetarse en `node_modules` y marcarse como externos en el bundle.

