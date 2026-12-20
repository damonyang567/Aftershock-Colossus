// The Windows launcher serves only the files listed at build time. No request
// path is converted to a disk path. All browser traffic stays on IPv4 loopback.
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;

namespace Aftershock
{
    sealed class LocalGame : IDisposable
    {
        private readonly Dictionary<string, string> files = new Dictionary<string, string>(StringComparer.Ordinal);
        private readonly SemaphoreSlim slots = new SemaphoreSlim(32, 32);
        private volatile bool stopping;
        private TcpListener listener;
        private string host;
        internal string Origin { get { return "http://" + host; } }

        internal LocalGame(string root)
        {
            using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("game.list"))
            using (var reader = new StreamReader(input))
            {
                string name;
                while ((name = reader.ReadLine()) != null)
                {
                    if (!name.StartsWith("runtime/", StringComparison.Ordinal) &&
                        !name.StartsWith("aftershock-src/", StringComparison.Ordinal)) continue;
                    if (name.Contains("..") || name.Contains(":") || name.Contains("\\")) continue;
                    files.Add("/" + name, Path.Combine(root, name.Replace('/', Path.DirectorySeparatorChar)));
                }
            }
            var checkedDirs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var entry in files)
            {
                try
                {
                    var parent = Path.GetDirectoryName(entry.Value);
                    while (!String.Equals(parent, root, StringComparison.OrdinalIgnoreCase) &&
                           !String.IsNullOrEmpty(parent) && checkedDirs.Add(parent))
                    {
                        if ((File.GetAttributes(parent) & FileAttributes.ReparsePoint) != 0)
                            throw new IOException("Linked game directory.");
                        parent = Path.GetDirectoryName(parent);
                    }
                    if ((File.GetAttributes(entry.Value) & (FileAttributes.ReparsePoint | FileAttributes.Directory)) != 0)
                        throw new IOException("Linked game file.");
                }
                catch (Exception e)
                {
                    throw new IOException("Please extract the entire ZIP before playing.\n请先将整个 ZIP 全部解压到同一文件夹。\n\n" +
                        "Missing or inaccessible file: " + entry.Key, e);
                }
            }
            if (!files.ContainsKey("/runtime/index.html") || !files.ContainsKey("/aftershock-src/world.yml"))
                throw new InvalidDataException("Incomplete game index.");
        }

        internal void Start()
        {
            for (int i = 0; i <= 10; ++i)
            {
                // Prefer the original port for saved settings. If all ten are in
                // use, ask Windows for a spare port. Never open someone else's URL.
                int port = i == 10 ? 0 : 8736 + i;
                var candidate = new TcpListener(IPAddress.Loopback, port);
                try
                {
                    candidate.ExclusiveAddressUse = true;
                    candidate.Start(64);
                    listener = candidate;
                    break;
                }
                catch (SocketException)
                {
                    candidate.Stop();
                    if (port == 0) throw;
                }
            }
            host = "127.0.0.1:" + ((IPEndPoint)listener.LocalEndpoint).Port;
            new Thread(Accept) { IsBackground = true, Name = "Aftershock local files" }.Start();
        }

        private void Accept()
        {
            while (!stopping)
            {
                try
                {
                    var client = listener.AcceptTcpClient();
                    if (!slots.Wait(0)) { client.Close(); continue; }
                    ThreadPool.QueueUserWorkItem(Serve, client);
                }
                catch (SocketException) { if (!stopping) Thread.Sleep(50); }
                catch (ObjectDisposedException) { return; }
                catch (InvalidOperationException) { return; }
            }
        }

        private static string ContentType(string path)
        {
            switch (Path.GetExtension(path).ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".mjs": case ".js": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json";
                case ".wav": return "audio/wav";
                case ".glb": return "model/gltf-binary";
                case ".wasm": return "application/wasm";
                default: return "text/plain; charset=utf-8";
            }
        }

        // Bounded HTTP/1.x requests, one at a time per browser connection.
        private static string ReadHeader(Stream input, byte[] header)
        {
            for (int i = 0; i < header.Length; ++i)
            {
                int b = input.ReadByte();
                if (b < 0 || b == 0) return null;
                header[i] = (byte)b;
                if (i >= 3 && b == 10 && header[i-1] == 13 && header[i-2] == 10 && header[i-3] == 13)
                    return Encoding.ASCII.GetString(header, 0, i-3);
            }
            return null;
        }

        private static void Reply(Stream stream, string status, string type, long size, bool keep, string extra)
        {
            var bytes = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nContent-Length: " + size +
                "\r\nContent-Type: " + type + "\r\nConnection: " + (keep ? "keep-alive" : "close") +
                "\r\nCache-Control: no-store\r\nX-Aftershock-Edition: colossus-60m" +
                "\r\nCross-Origin-Resource-Policy: same-origin\r\nX-Content-Type-Options: nosniff" +
                "\r\nX-Frame-Options: DENY\r\n" + extra + "\r\n");
            stream.Write(bytes, 0, bytes.Length);
        }

        private void Serve(object state)
        {
            using (var client = (TcpClient)state)
            try
            {
                client.ReceiveTimeout = 12000;
                client.SendTimeout = 15000;
                client.NoDelay = true;
                var stream = client.GetStream();
                var input = new BufferedStream(stream, 8192);
                byte[] header = new byte[16384], transfer = new byte[65536];
                for (int n = 0; !stopping && n < 256; ++n)
                {
                    string raw = ReadHeader(input, header);
                    if (raw == null) return;
                    string[] lines = raw.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                    string[] request = lines[0].Split(' ');
                    if (request.Length != 3 || (request[2] != "HTTP/1.1" && request[2] != "HTTP/1.0")) return;
                    bool keep = request[2] == "HTTP/1.1" && n < 255;
                    bool hadHost = false, forbidden = false;
                    for (int k = 1; k < lines.Length; ++k)
                    {
                        int sep = lines[k].IndexOf(':');
                        if (sep <= 0 || Char.IsWhiteSpace(lines[k][0])) return;
                        var key = lines[k].Substring(0, sep).Trim().ToLowerInvariant();
                        string value = lines[k].Substring(sep + 1).Trim();
                        if (key == "host")
                        {
                            if (hadHost || value != host) forbidden = true;
                            hadHost = true;
                        }
                        if (key == "origin" && value != Origin) forbidden = true;
                        if (key == "transfer-encoding" || (key == "content-length" && value != "0")) forbidden = true;
                        if (key == "connection" && value.Equals("close", StringComparison.OrdinalIgnoreCase)) keep = false;
                    }
                    if (!hadHost || forbidden)
                    {
                        Reply(stream, "403 Forbidden", "text/plain", 0, false, ""); return;
                    }
                    if (request[0] != "GET" && request[0] != "HEAD")
                    {
                        Reply(stream, "405 Method Not Allowed", "text/plain", 0, false, "Allow: GET, HEAD\r\n"); return;
                    }
                    string keyPath = request[1].Split('?')[0];
                    string file;
                    if (keyPath == "/" || keyPath == "/index.html")
                        Reply(stream, "302 Found", "text/plain", 0, keep, "Location: /runtime/index.html?map=103\r\n");
                    else if (keyPath == "/favicon.ico")
                        Reply(stream, "204 No Content", "image/x-icon", 0, keep, "");
                    else if (!files.TryGetValue(keyPath, out file))
                        Reply(stream, "404 Not Found", "text/plain", 0, keep, "");
                    else
                    {
                        using (var source = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read))
                        {
                            Reply(stream, "200 OK", ContentType(file), source.Length, keep, "");
                            if (request[0] == "GET")
                            {
                                int count;
                                while ((count = source.Read(transfer, 0, transfer.Length)) > 0)
                                    stream.Write(transfer, 0, count);
                            }
                        }
                    }
                    if (!keep) return;
                }
            }
            catch (IOException) { } // Closed tabs and idle keep-alive sockets.
            catch (SocketException) { }
            catch (ObjectDisposedException) { }
            catch (UnauthorizedAccessException) { }
            finally { slots.Release(); }
        }

        public void Dispose()
        {
            stopping = true;
            if (listener != null) listener.Stop();
        }
    }
}
