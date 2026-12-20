using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Aftershock Colossus")]
[assembly: AssemblyDescription("Offline game launcher for Windows")]
[assembly: AssemblyProduct("Aftershock Colossus")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace Aftershock
{
    static class Program
    {
        internal static readonly string[] Names = { "中山大学南校园", "Meridian", "Twin Spires" };

        internal static string Address(LocalGame server, int map)
        {
            return server.Origin + "/runtime/index.html" + (map == 0 ? "?map=103" : map == 2 ? "?map=100" : "");
        }

        // The browser is always given a local URL computed by this launcher.
        internal static bool OpenBrowser(string address)
        {
            string[] paths = {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Microsoft\Edge\Application\msedge.exe")
            };
            foreach (string path in paths)
            {
                if (!Path.IsPathRooted(path) || !File.Exists(path)) continue;
                try
                {
                    var process = Process.Start(new ProcessStartInfo(path,address) {
                        UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(path)
                    });
                    if (process != null) process.Dispose();
                    return true;
                }
                catch (System.ComponentModel.Win32Exception) { }
                catch (InvalidOperationException) { }
            }
            try
            {
                using (Process.Start(new ProcessStartInfo(address) { UseShellExecute = true })) { }
                return true;
            }
            catch (System.ComponentModel.Win32Exception) { return false; }
            catch (InvalidOperationException) { return false; }
        }

        private static string InstanceName(string folder)
        {
            using (var hash = SHA256.Create())
                return @"Local\Aftershock-" + BitConverter.ToString(hash.ComputeHash(
                    Encoding.UTF8.GetBytes(folder.ToUpperInvariant()))).Replace("-", "");
        }

        [STAThread]
        private static int Main(string[] args)
        {
            bool quiet = Array.IndexOf(args,"--server-only") >= 0;
            int map = Array.IndexOf(args,"--sysu") >= 0 ? 0 :
                      Array.IndexOf(args,"--twin") >= 0 ? 2 :
                      Array.IndexOf(args,"--meridian") >= 0 ? 1 : 0;
            string root = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
            try
            {
                if (quiet)
                {
                    using (var server = new LocalGame(root))
                    {
                        server.Start();
                        Console.WriteLine(Address(server, map));
                        Console.Out.Flush();
                        // For tests and command-line users. EOF or Enter shuts down the listener.
                        Console.ReadLine();
                    }
                    return 0;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                string key = InstanceName(root);
                bool first;
                using (var instance = new Mutex(false,key,out first))
                {
                    if (!first)
                    {
                        for (int n=0; n<40; ++n)
                        {
                            EventWaitHandle existing;
                            if (EventWaitHandle.TryOpenExisting(key+"-"+map,out existing))
                            {
                                using (existing) existing.Set();
                                return 0;
                            }
                            Thread.Sleep(75);
                        }
                        throw new IOException("The launcher is still starting. Please try again.\n启动器正在准备，请稍后重试。");
                    }
                    var signals = new EventWaitHandle[Names.Length];
                    try
                    {
                        for (int i=0;i<signals.Length;++i)
                            signals[i] = new EventWaitHandle(false, EventResetMode.AutoReset, key+"-"+i);
                        using (var server = new LocalGame(root))
                        {
                            server.Start();
                            using (var form = new GameWindow(server, map, signals))
                                Application.Run(form);
                        }
                    }
                    finally { foreach (var signal in signals) if (signal != null) signal.Dispose(); }
                }
                return 0;
            }
            catch (Exception e)
            {
                if (quiet) Console.Error.WriteLine(e.Message);
                else MessageBox.Show(e.Message, "Aftershock  ·  启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }
    }
}
