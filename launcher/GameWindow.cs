using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.Threading;
using System.Windows.Forms;

namespace Aftershock
{
    // This window owns the server lifetime. Closing it leaves no background agent.
    sealed class GameWindow : Form
    {
        readonly LocalGame server;
        readonly EventWaitHandle[] signals;
        readonly System.Windows.Forms.Timer events = new System.Windows.Forms.Timer { Interval = 300 };
        readonly bool zh = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh";
        readonly Color amber = Color.FromArgb(255, 164, 88);
        readonly Color white = Color.FromArgb(248, 246, 242);
        readonly Color muted = Color.FromArgb(184, 194, 207);
        readonly Color line = Color.FromArgb(55, 65, 77);
        readonly float scale;
        readonly Button copy;
        readonly TextBox url;
        readonly Icon badge;
        int map, ticks;
        bool failed;

        int U(int pixels) { return (int)Math.Round(pixels * scale); }
        Rectangle R(int x,int y,int w,int h) { return new Rectangle(U(x), U(y), U(w), U(h)); }
        string L(string cn,string en) { return zh ? cn : en; }
        Font Face(string family, int pixels, bool bold)
        {
            return new Font(family, pixels * scale, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Pixel);
        }
        string BodyFont { get { return L("Microsoft YaHei UI","Segoe UI"); } }

        internal GameWindow(LocalGame server, int map, EventWaitHandle[] signals)
        {
            this.server=server; this.signals=signals;
            using (var g=Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96f;
            AutoScaleMode=AutoScaleMode.None;
            FormBorderStyle=FormBorderStyle.FixedSingle;
            MaximizeBox=false;
            StartPosition=FormStartPosition.CenterScreen;
            ClientSize=new Size(U(480),U(282));
            Text=L("Aftershock · 巨人版","Aftershock Colossus");
            badge=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            if (badge!=null) Icon=badge;
            BackColor=Color.FromArgb(21,26,32);
            DoubleBuffered=true;
            url=new TextBox {
                Bounds=R(36,163,407,24), BackColor=Color.FromArgb(13,17,22), ForeColor=white,
                ReadOnly=true, BorderStyle=BorderStyle.None, Font=Face("Consolas",14,false),
                AccessibleName=L("本机网址","Game URL"), TabIndex=3
            };
            Controls.Add(url);
            var play = AddButton(L("打开游戏","Open game"),24,154,0,true);
            copy = AddButton(L("复制网址","Copy URL"),188,126,1,false);
            var quit = AddButton(L("退出启动器","Exit launcher"),324,132,2,false);
            play.Click += delegate { Visit(); };
            quit.Click += delegate { Close(); };
            copy.Click += delegate {
                try { Clipboard.SetText(url.Text); copy.Text=L("已复制","Copied"); }
                catch (System.Runtime.InteropServices.ExternalException) { url.Focus();url.SelectAll();copy.Text="Ctrl + C"; }
                ticks=6;
            };
            SelectMap(map);
            Shown += delegate { play.Focus(); events.Start(); BeginInvoke(new Action(Visit)); };
            events.Tick += delegate {
                if (ticks>0 && --ticks==0) copy.Text=L("复制网址","Copy URL");
                for(int i=0;i<signals.Length;i++)
                    if(signals[i].WaitOne(0)) { SelectMap(i); Visit(); }
            };
        }

        void SelectMap(int slot)
        {
            map=slot;
            url.Text=Program.Address(server,slot);
            Invalidate();
        }

        void Visit()
        {
            failed=!Program.OpenBrowser(url.Text);
            Invalidate();
        }

        Button AddButton(string label,int x,int width,int order,bool primary)
        {
            var button = new Button { Bounds=R(x,218,width,40), Text=label, TabIndex=order, FlatStyle=FlatStyle.Flat,
                Font=Face(BodyFont,14,true), BackColor=primary ? amber : Color.FromArgb(34,41,50),
                ForeColor=primary ? Color.FromArgb(30,21,15) : white, Cursor=Cursors.Hand, UseVisualStyleBackColor=false };
            button.FlatAppearance.BorderSize=primary?0:1;
            button.FlatAppearance.BorderColor=line;
            button.FlatAppearance.MouseOverBackColor=primary?Color.FromArgb(255,182,115):line;
            button.FlatAppearance.MouseDownBackColor=primary?Color.FromArgb(235,135,61):Color.FromArgb(44,52,63);
            Controls.Add(button);
            return button;
        }

        void Write(Graphics g,string label,Rectangle bounds,string family,int size,Color color,bool bold)
        {
            using(var font=Face(family,size,bold))
                TextRenderer.DrawText(g,label,font,bounds,color,TextFormatFlags.Left|TextFormatFlags.VerticalCenter|
                    TextFormatFlags.SingleLine|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPadding|TextFormatFlags.NoPrefix);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            var g=e.Graphics;
            g.SmoothingMode=SmoothingMode.AntiAlias;
            if(badge!=null) g.DrawIcon(badge,R(20,14,40,40));
            Write(g,"AFTERSHOCK",R(68,14,135,39),"Segoe UI",19,white,true);
            Write(g,"COLOSSUS",R(204,16,110,37),"Consolas",16,amber,true);
            using(var b=new SolidBrush(Color.FromArgb(113,222,178))) g.FillEllipse(b,R(350,31,8,8));
            Write(g,L("本地运行中","Local server"),R(366,14,94,40),BodyFont,13,muted,false);
            using(var b=new SolidBrush(line)) g.FillRectangle(b,R(24,66,432,1));
            Write(g,map==0&&!zh ? "SYSU South Campus" : Program.Names[map],R(24,79,432,35),BodyFont,23,white,true);
            string help=failed ? L("请复制下方网址，在 Chrome 或 Edge 中打开。","Copy the address below into Chrome or Edge.") :
                L("游戏在浏览器中运行。游玩时请保留此窗口，可最小化。","Keep this window open while playing. You can minimize it.");
            Write(g,help,R(24,114,432,26),BodyFont,14,failed?amber:muted,false);
            using(var b=new SolidBrush(url.BackColor)) g.FillRectangle(b,R(24,151,432,42));
            using(var pen=new Pen(line,Math.Max(1,scale))) g.DrawRectangle(pen,R(24,151,432,42));
        }

        protected override void Dispose(bool disposing)
        {
            if(disposing) { events.Dispose(); if(badge!=null)badge.Dispose(); }
            base.Dispose(disposing);
        }
    }
}
