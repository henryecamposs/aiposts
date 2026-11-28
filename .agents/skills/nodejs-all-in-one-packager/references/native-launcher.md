# Arquitectura del Lanzador Nativo Win32 (C#)

## 1. Por qué C# (.NET 4.0 Nativo)
En entornos POS y terminales comerciales con Windows (desde Windows 7 hasta Windows 11), .NET Framework 4.0 viene preinstalado de fábrica. El compilador oficial `csc.exe` reside en:
`C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe`

Esto permite compilar ejecutables Win32 nativos sin requerir Visual Studio, MSBuild ni herramientas pesadas.

---

## 2. Responsabilidades del Lanzador

1. **Sin Ventana de Consola (`/target:winexe`):**
   - El ejecutable no muestra pantallas negras de consola CMD molestas para cajeros u operadores.
2. **Control de Instancia Única (`Mutex`):**
   - Evita múltiples ejecuciones simultáneas. Si la app ya está corriendo, enfoca la ventana existente o abre la URL del navegador.
3. **System Tray Permanente (`NotifyIcon`):**
   - Icono en el área de notificación junto al reloj de Windows.
   - Menú contextual interactivo para abrir panel web, alternar estados, ejecutar pruebas y cerrar la aplicación.
4. **Supervisión de Procesos:**
   - Lanza en segundo plano `bin\node.exe` ejecutando `bin\run.cjs`.
   - Si el usuario sale desde el menú del System Tray, el lanzador termina limpiamente los procesos de Node hijos.

---

## 3. Parámetros de Compilación Recomendados
```bash
C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe \
  /nologo \
  /target:winexe \
  /platform:anycpu \
  /optimize+ \
  /win32icon:app.ico \
  /reference:System.Windows.Forms.dll \
  /reference:System.Drawing.dll \
  /out:app.exe \
  Launcher.cs
```

