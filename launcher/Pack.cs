// Build utility, run on the developer's machine only.
// The silhouette and facial marks follow the in-game shift-mode SVG.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Text;

static class Pack
{
    static readonly HashSet<string> allowed = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        ".html", ".css", ".js", ".mjs", ".json", ".yml", ".yaml", ".wgsl", ".glb", ".wav", ".wasm"
    };

    static void Collect(string folder, List<string> names)
    {
        foreach (var folderName in Directory.GetDirectories(folder))
        {
            if (Path.GetFileName(folderName).StartsWith(".") ||
                (File.GetAttributes(folderName) & FileAttributes.ReparsePoint) != 0) continue;
            Collect(folderName, names);
        }
        foreach (var p in Directory.GetFiles(folder))
        {
            string name = Path.GetFileName(p);
            if (name.StartsWith(".") || !allowed.Contains(Path.GetExtension(p)) ||
                name.StartsWith("test_", StringComparison.Ordinal) ||
                name == "test.mjs" || name == "server.mjs" || name == "launch.mjs" ||
                name == "verify.mjs" || name == "verify_webgpu.mjs") continue;
            if ((File.GetAttributes(p) & FileAttributes.ReparsePoint) != 0) continue;
            names.Add(p.Replace('\\', '/'));
        }
    }

    static void Polygon(Graphics g, Brush brush, params int[] p)
    {
        var pts = new Point[p.Length / 2];
        for (int i = 0; i < pts.Length; i++) pts[i] = new Point(p[i*2],p[i*2+1]);
        g.FillPolygon(brush, pts);
    }

    static byte[] IconImage(int size)
    {
        using (var b = new Bitmap(size, size, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(b))
        using (var fg = new SolidBrush(Color.FromArgb(255,158,83)))
        using (var bg = new SolidBrush(Color.FromArgb(22,26,31)))
        using (var outline = new GraphicsPath())
        using (var data = new MemoryStream())
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.ScaleTransform(size/44f,size/44f);
            outline.AddArc(0,0,18,18,180,90);
            outline.AddArc(26,0,18,18,270,90);
            outline.AddArc(26,26,18,18,0,90);
            outline.AddArc(0,26,18,18,90,90);
            outline.CloseFigure();
            g.FillPath(bg,outline);
            g.TranslateTransform(4,3);
            Polygon(g,fg, 12,3,18,1,24,3,27,11,24,22,18,27,12,22,9,11);
            Polygon(g,fg, 9,23,16,29,16,37,1,31,3,27);
            Polygon(g,fg, 27,23,33,27,35,31,20,37,20,29);
            Polygon(g,bg, 11,10,17,12,16,15,12,14);
            Polygon(g,bg, 25,10,24,14,20,15,19,12);
            Polygon(g,bg, 14,20,16,18,20,18,22,20,18,19);
            b.Save(data,ImageFormat.Png);
            return data.ToArray();
        }
    }

    static void Main(string[] args)
    {
        var list = new List<string>();
        Collect("runtime",list);
        Collect("aftershock-src",list);
        list.Sort(StringComparer.Ordinal);
        File.WriteAllText(Path.Combine(args[0],"game.list"),String.Join("\n",list)+"\n",new UTF8Encoding(false));
        Console.WriteLine("Indexed " + list.Count + " game resources.");
        int[] sizes = {16,20,24,32,40,48,64,128,256};
        var images = new List<byte[]>();
        using (var writer = new BinaryWriter(File.Create(Path.Combine(args[0],"game.ico"))))
        {
            writer.Write((short)0); writer.Write((short)1); writer.Write((short)sizes.Length);
            int offset = 6 + sizes.Length * 16;
            foreach (int size in sizes)
            {
                byte[] png = IconImage(size);
                images.Add(png);
                writer.Write((byte)(size%256)); writer.Write((byte)(size%256));
                writer.Write((short)0); writer.Write((short)1); writer.Write((short)32);
                writer.Write(png.Length); writer.Write(offset);
                offset += png.Length;
            }
            foreach (byte[] image in images) writer.Write(image);
        }
    }
}
