using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace GenericAppLauncher
{
    static class Program
    {
        private static Mutex singleInstanceMutex = null;

        [STAThread]
        static void Main(string[] args)
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\', '/');
            Directory.SetCurrentDirectory(baseDir);

            bool createdNew = false;
            try
            {
                singleInstanceMutex = new Mutex(true, "App_Single_Instance_Mutex", out createdNew);
            }
            catch
            {
                createdNew = true;
            }

            if (!createdNew)
            {
                // Ya en ejecución: abrir navegador en puerto local y salir
                try { Process.Start("http://127.0.0.1:3850"); } catch {}
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            Application.Run(new LauncherApplicationContext(baseDir));
        }
    }

    public class LauncherApplicationContext : ApplicationContext
    {
        private NotifyIcon trayIcon;
        private Process nodeProcess;
        private string appDir;
        private const int AppPort = 3850;

        public LauncherApplicationContext(string baseDir)
        {
            this.appDir = baseDir;
            StartNodeServer();
            InitSystemTray();
        }

        private void StartNodeServer()
        {
            string nodeExe = Path.Combine(appDir, "bin", "node.exe");
            if (!File.Exists(nodeExe)) nodeExe = "node";

            string script = Path.Combine(appDir, "bin", "run.cjs");
            if (!File.Exists(script)) script = Path.Combine(appDir, "index.js");

            var psi = new ProcessStartInfo
            {
                FileName = nodeExe,
                Arguments = "\"" + script + "\"",
                WorkingDirectory = appDir,
                UseShellExecute = false,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden
            };

            try
            {
                nodeProcess = Process.Start(psi);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Error iniciando runtime de Node: " + ex.Message, "Error VPOSn", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void InitSystemTray()
        {
            trayIcon = new NotifyIcon();
            string iconPath = Path.Combine(appDir, "app.ico");
            if (File.Exists(iconPath))
            {
                try { trayIcon.Icon = new Icon(iconPath); } catch { trayIcon.Icon = SystemIcons.Application; }
            }
            else
            {
                trayIcon.Icon = SystemIcons.Application;
            }

            trayIcon.Text = "App Service - Activo";
            trayIcon.Visible = true;

            ContextMenuStrip menu = new ContextMenuStrip();
            ToolStripMenuItem itemOpen = new ToolStripMenuItem("Abrir Panel Web");
            itemOpen.Font = new Font(itemOpen.Font, FontStyle.Bold);
            itemOpen.Click += (s, e) => { try { Process.Start("http://127.0.0.1:" + AppPort); } catch {} };

            ToolStripMenuItem itemExit = new ToolStripMenuItem("Salir");
            itemExit.Click += (s, e) => {
                trayIcon.Visible = false;
                try { if (nodeProcess != null && !nodeProcess.HasExited) nodeProcess.Kill(); } catch {}
                Application.Exit();
            };

            menu.Items.Add(itemOpen);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(itemExit);
            trayIcon.ContextMenuStrip = menu;
            trayIcon.DoubleClick += (s, e) => { try { Process.Start("http://127.0.0.1:" + AppPort); } catch {} };
        }
    }
}

