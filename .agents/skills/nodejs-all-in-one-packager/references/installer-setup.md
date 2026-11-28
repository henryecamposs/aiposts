# Arquitectura del Instalador Autónomo Todo-en-Uno (Setup .EXE)

## 1. Concepto y Funcionamiento

El instalador autónomo es un binario ejecutable único (`Setup.exe` / `Instalar.exe`) que encapsula todos los archivos de la distribución comprimidos como un recurso embebido en ensamblado C# (`/resource:Payload.zip,Payload.zip`).

Al ejecutarse en la máquina del cliente:
1. Lee `Assembly.GetExecutingAssembly().GetManifestResourceStream("Payload.zip")` en memoria.
2. Desempaqueta mediante `System.IO.Compression.ZipArchive` directamente al directorio seleccionado sin extraer primero archivos temporales a disco.

---

## 2. Flujo Interactivo Paso a Paso

### Paso 1: Selección de Directorio Destino
- Permite al usuario confirmar la ruta sugerida por defecto (ej. `C:\vpsn` o `C:\aipos-tray`) simplemente presionando `Enter`.
- Si se ingresa una ruta personalizada, la normaliza y crea los directorios padres si no existen.
- Si detecta configuración previa (`data/config.json`), consulta al usuario si desea conservarla intacta para no sobrescribir parámetros de producción.

### Paso 2: Creación de Acceso Directo
- Utiliza la interfaz COM de `WScript.Shell` (`Type.GetTypeFromProgID("WScript.Shell")`) para generar un archivo `.lnk` en el Escritorio del usuario actual (`Environment.SpecialFolder.DesktopDirectory`).
- Configura `TargetPath`, `WorkingDirectory`, `Description` e `IconLocation`.

### Paso 3: Auto-Start con Windows
- Registra el ejecutable en el Registro de Windows:
  `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`
- Clave: Nombre de la aplicación (ej. `VPOSn` o `AIPOSTray`).
  Valor: `"<Ruta>\app.exe"`.

### Paso 4: Arranque y Verificación de Salud
- Inicia el proceso en segundo plano.
- Realiza un sondeo TCP mediante `TcpClient` al puerto local (ej. 3850 o 3000) por hasta 10 segundos.
- Al verificar que el socket está abierto, abre automáticamente el navegador en la URL del Panel de Control.

---

## 3. Parámetros de Compilación del Setup

```bash
C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe \
  /nologo \
  /target:exe \
  /platform:x86 \
  /optimize+ \
  /win32icon:app.ico \
  /resource:Payload.zip,Payload.zip \
  /reference:C:\Windows\Microsoft.NET\Framework\v4.0.30319\System.IO.Compression.dll \
  /reference:C:\Windows\Microsoft.NET\Framework\v4.0.30319\System.IO.Compression.FileSystem.dll \
  /out:Setup.exe \
  Installer.cs
```

