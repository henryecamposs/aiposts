using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using Microsoft.Win32;

class StandaloneSetup
{
    private const string AppName = "MyNodeApp";
    private const string DefaultDir = @"C:\app";
    private const int AppPort = 3850;

    static void PrintBanner()
    {
        try { Console.Clear(); } catch {}
        Console.ForegroundColor = ConsoleColor.Cyan;
        Console.WriteLine("======================================================================");
        Console.WriteLine("   🚀 " + AppName.ToUpper() + " - INSTALADOR AUTONOMO PORTABLE (WINDOWS)");
        Console.WriteLine("   Setup Todo-en-Uno | Bytecode V8 Protegido | Node Integrado");
        Console.WriteLine("======================================================================");
        Console.ResetColor();
        Console.WriteLine();
    }

    static string AskInput(string prompt, string defaultValue)
    {
        Console.ForegroundColor = ConsoleColor.Yellow;
        Console.Write(prompt);
        Console.ResetColor();
        string input = Console.ReadLine();
        if (string.IsNullOrWhiteSpace(input)) return defaultValue;
        return input.Trim();
    }

    static bool AskYesNo(string prompt, bool defaultYes)
    {
        string suffix = defaultYes ? " [S/N] (Enter = S): " : " [S/N] (Enter = N): ";
        Console.ForegroundColor = ConsoleColor.Yellow;
        Console.Write(prompt + suffix);
        Console.ResetColor();
        string input = Console.ReadLine();
        if (string.IsNullOrWhiteSpace(input)) return defaultYes;
        input = input.Trim().ToUpperInvariant();
        return input.StartsWith("S") || input.StartsWith("Y") || input == "1";
    }

    static void StopRunningInstancesInDir(string targetDir)
    {
        try
        {
            string normalizedTarget = Path.GetFullPath(targetDir).TrimEnd('\\', '/').ToLowerInvariant();
            foreach (var procName in new[] { AppName.ToLowerInvariant(), "node" })
            {
                foreach (var p in Process.GetProcessesByName(procName))
                {
                    try
                    {
                        string modPath = p.MainModule.FileName.ToLowerInvariant();
                        if (modPath.StartsWith(normalizedTarget))
                        {
                            p.Kill();
                            p.WaitForExit(1500);
                        }
                    }
                    catch {}
                }
            }
        }
        catch {}
    }

    static bool ExtractEmbeddedPayload(string installDir, bool preserveCfg)
    {
        try
        {
            Directory.CreateDirectory(installDir);
            StopRunningInstancesInDir(installDir);

            using (Stream zipStream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Payload.zip"))
            {
                if (zipStream == null)
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("   [!] Error: No se encontro el recurso Payload.zip incrustado.");
                    Console.ResetColor();
                    return false;
                }

                using (ZipArchive archive = new ZipArchive(zipStream, ZipArchiveMode.Read))
                {
                    int total = archive.Entries.Count;
                    int count = 0;
                    Console.Write("   ⏳ Desempaquetando archivos en " + installDir + " ... ");

                    foreach (ZipArchiveEntry entry in archive.Entries)
                    {
                        count++;
                        string destPath = Path.Combine(installDir, entry.FullName);

                        if (string.IsNullOrEmpty(entry.Name))
                        {
                            Directory.CreateDirectory(destPath);
                            continue;
                        }

                        string parentDir = Path.GetDirectoryName(destPath);
                        if (!Directory.Exists(parentDir))
                        {
                            Directory.CreateDirectory(parentDir);
                        }

                        if (preserveCfg && File.Exists(destPath) &&
                            entry.Name.Equals("config.json", StringComparison.OrdinalIgnoreCase))
                        {
                            continue;
                        }

                        if (File.Exists(destPath))
                        {
                            try { File.SetAttributes(destPath, FileAttributes.Normal); } catch {}
                        }

                        entry.ExtractToFile(destPath, true);
                        try { File.SetAttributes(destPath, FileAttributes.Normal); } catch {}
                    }

                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("¡LISTO! (" + count + " archivos)");
                    Console.ResetColor();
                    return true;
                }
            }
        }
        catch (Exception ex)
        {
            Console.ForegroundColor = ConsoleColor.Red;
            Console.WriteLine("\n   [!] Error al desempaquetar archivos: " + ex.Message);
            Console.ResetColor();
            return false;
        }
    }

    static bool CreateDesktopShortcut(string targetExePath, string workingDir)
    {
        try
        {
            string desktopDir = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            string shortcutPath = Path.Combine(desktopDir, AppName + ".lnk");
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            dynamic shell = Activator.CreateInstance(shellType);
            dynamic shortcut = shell.CreateShortcut(shortcutPath);
            shortcut.TargetPath = targetExePath;
            shortcut.WorkingDirectory = workingDir;
            shortcut.Description = AppName + " - Servidor y Aplicacion";
            string iconPath = Path.Combine(workingDir, "app.ico");
            if (File.Exists(iconPath))
            {
                shortcut.IconLocation = iconPath + ",0";
            }
            else
            {
                shortcut.IconLocation = targetExePath + ",0";
            }
            shortcut.Save();
            return File.Exists(shortcutPath);
        }
        catch (Exception ex)
        {
            Console.ForegroundColor = ConsoleColor.Red;
            Console.WriteLine("   [!] Error creando acceso directo: " + ex.Message);
            Console.ResetColor();
            return false;
        }
    }

    static bool ConfigureWindowsAutoStart(string targetExePath, bool enable)
    {
        const string runKeyPath = @"Software\Microsoft\Windows\CurrentVersion\Run";
        try
        {
            using (RegistryKey key = Registry.CurrentUser.OpenSubKey(runKeyPath, true))
            {
                if (key == null) return false;
                if (enable)
                {
                    key.SetValue(AppName, "\"" + targetExePath + "\"");
                }
                else
                {
                    if (key.GetValue(AppName) != null)
                    {
                        key.DeleteValue(AppName, false);
                    }
                }
            }
            return true;
        }
        catch (Exception ex)
        {
            Console.ForegroundColor = ConsoleColor.Red;
            Console.WriteLine("   [!] Error configurando registro de Auto-Start: " + ex.Message);
            Console.ResetColor();
            return false;
        }
    }

    static bool TestTcpPort(string host, int port, int timeoutMs)
    {
        try
        {
            using (var client = new TcpClient())
            {
                var ar = client.BeginConnect(host, port, null, null);
                bool ok = ar.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(timeoutMs));
                if (!ok) return false;
                client.EndConnect(ar);
                return true;
            }
        }
        catch
        {
            return false;
        }
    }

    static void Main(string[] args)
    {
        try { Console.OutputEncoding = Encoding.UTF8; } catch {}
        try { Console.Title = AppName + " - Instalador Setup Portable"; } catch {}
        PrintBanner();

        // PASO 1: CARPETA DE INSTALACIÓN
        Console.ForegroundColor = ConsoleColor.Cyan;
        Console.WriteLine(" [PASO 1/4] CARPETA DE INSTALACION");
        Console.ResetColor();
        string installDir = AskInput(" > Ruta de instalacion [Enter = " + DefaultDir + "]: ", DefaultDir);
        installDir = Path.GetFullPath(installDir).TrimEnd('\\', '/');

        bool preserveCfg = false;
        if (Directory.Exists(installDir) && File.Exists(Path.Combine(installDir, "data", "config.json")))
        {
            preserveCfg = AskYesNo(" > Se detecto configuracion previa en " + installDir + ". ¿Conservar datos y configuracion?", true);
        }

        if (!ExtractEmbeddedPayload(installDir, preserveCfg))
        {
            Console.WriteLine("\nPresione cualquier tecla para salir...");
            try { Console.ReadKey(); } catch { Console.ReadLine(); }
            return;
        }

        string targetExe = Path.Combine(installDir, AppName.ToLowerInvariant() + ".exe");
        Console.WriteLine();

        // PASO 2: ACCESO DIRECTO EN EL ESCRITORIO
        Console.ForegroundColor = ConsoleColor.Cyan;
        Console.WriteLine(" [PASO 2/4] ACCESO DIRECTO EN EL ESCRITORIO");
        Console.ResetColor();
        if (AskYesNo(" > ¿Desea crear el acceso directo '" + AppName + "' en el Escritorio?", true))
        {
            if (CreateDesktopShortcut(targetExe, installDir))
            {
                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine("   ✔ Acceso directo creado en el Escritorio.");
                Console.ResetColor();
            }
        }
        Console.WriteLine();

        // PASO 3: AUTO-START CON WINDOWS
        Console.ForegroundColor = ConsoleColor.Cyan;
        Console.WriteLine(" [PASO 3/4] INICIO AUTOMATICO AL ENCENDER WINDOWS");
        Console.ResetColor();
        bool wantAutoStart = AskYesNo(" > ¿Desea iniciar automaticamente con Windows?", true);
        if (ConfigureWindowsAutoStart(targetExe, wantAutoStart))
        {
            Console.ForegroundColor = ConsoleColor.Green;
            Console.WriteLine(wantAutoStart ? "   ✔ Auto-Start activado." : "   ✔ Auto-Start desactivado.");
            Console.ResetColor();
        }
        Console.WriteLine();

        // PASO 4: INICIAR SERVICIO
        Console.ForegroundColor = ConsoleColor.Cyan;
        Console.WriteLine(" [PASO 4/4] INICIAR SERVICIO Y VERIFICAR PANEL WEB");
        Console.ResetColor();
        if (AskYesNo(" > ¿Desea iniciar la aplicacion ahora?", true))
        {
            var psi = new ProcessStartInfo { FileName = targetExe, WorkingDirectory = installDir, UseShellExecute = false };
            Process.Start(psi);

            bool serverUp = false;
            for (int i = 0; i < 20; i++)
            {
                Thread.Sleep(500);
                if (TestTcpPort("127.0.0.1", AppPort, 300))
                {
                    serverUp = true;
                    break;
                }
            }

            if (serverUp)
            {
                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine("   ✔ Servicio activo en http://127.0.0.1:" + AppPort);
                Console.ResetColor();
                try { Process.Start("http://127.0.0.1:" + AppPort); } catch {}
            }
        }

        Console.WriteLine();
        Console.ForegroundColor = ConsoleColor.Green;
        Console.WriteLine("======================================================================");
        Console.WriteLine("  🎉 ¡INSTALACION COMPLETADA EXITOSAMENTE!");
        Console.WriteLine("     📁 Carpeta instalada : " + installDir);
        Console.WriteLine("     🚀 Ejecutable        : " + targetExe);
        Console.WriteLine("======================================================================");
        Console.ResetColor();

        if (args.Length == 0 || args[0] != "--no-pause")
        {
            Console.WriteLine("\nPresione cualquier tecla para cerrar...");
            try { Console.ReadKey(); } catch { Console.ReadLine(); }
        }
    }
}

