using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

// Repinta apenas o botão flutuante da janela clássica. O próprio botão
// continua responsável pelo clique, pelo arraste e pela posição salva.
static class IconeMini
{
    const int ExStyle = -20, Layered = 0x80000, UlwAlpha = 2;
    [StructLayout(LayoutKind.Sequential, Pack=1)]
    struct Blend { public byte Operation, Flags, Opacity, Format; }
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetStyle(IntPtr h,int index);
    [DllImport("user32.dll",EntryPoint="SetWindowLongW",SetLastError=true)] static extern int SetStyle(IntPtr h,int index,int value);
    [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr h,IntPtr region,bool redraw);
    [DllImport("user32.dll",SetLastError=true)] static extern bool UpdateLayeredWindow(
        IntPtr h,IntPtr destination,IntPtr position,ref Size size,IntPtr source,ref Point origin,
        uint key,ref Blend blend,uint flags);
    [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc,IntPtr item);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr item);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);

    internal static Bitmap Render(int side)
    {
        // Mesmo PNG e proporção de canto do Android (16 dp em 54 dp).
        float d=side*32f/54f;
        using(var file=typeof(IconeMini).Assembly.GetManifestResourceStream("POKEGIO.icon.png"))
        using(var logo=new Bitmap(file))
        using(var scaled=new Bitmap(side,side,PixelFormat.Format32bppPArgb))
        using(var path=new GraphicsPath()){
            using(var g=Graphics.FromImage(scaled))
            using(var attr=new ImageAttributes()){
                attr.SetWrapMode(WrapMode.TileFlipXY);
                g.InterpolationMode=InterpolationMode.HighQualityBicubic;
                g.PixelOffsetMode=PixelOffsetMode.HighQuality;
                g.DrawImage(logo,new Rectangle(0,0,side,side),0,0,logo.Width,logo.Height,GraphicsUnit.Pixel,attr);
            }
            path.AddArc(0,0,d,d,180,90);
            path.AddArc(side-d,0,d,d,270,90);
            path.AddArc(side-d,side-d,d,d,0,90);
            path.AddArc(0,side-d,d,d,90,90);
            path.CloseFigure();
            var result=new Bitmap(side,side,PixelFormat.Format32bppPArgb);
            using(var g=Graphics.FromImage(result))
            using(var brush=new TextureBrush(scaled,WrapMode.Clamp)){
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.PixelOffsetMode=PixelOffsetMode.HighQuality;
                g.FillPath(brush,path);
            }
            return result;
        }
    }

    internal static bool Apply(IntPtr h,int side)
    {
        using(var image=Render(side)){
            IntPtr dc=CreateCompatibleDC(IntPtr.Zero);
            if(dc==IntPtr.Zero)return false;
            IntPtr bitmap=IntPtr.Zero, old=IntPtr.Zero;
            try{
                bitmap=image.GetHbitmap(Color.FromArgb(0));
                old=SelectObject(dc,bitmap);
                if(old==IntPtr.Zero)return false;
                var size=new Size(side,side);
                var point=Point.Empty;
                var blend=new Blend {Opacity=255,Format=1};
                int style=GetStyle(h,ExStyle);
                bool add=(style&Layered)==0;
                if(add && SetStyle(h,ExStyle,style|Layered)==0 && Marshal.GetLastWin32Error()!=0)return false;
                // Retire a máscara elíptica só depois de obter a imagem com alfa.
                if(UpdateLayeredWindow(h,IntPtr.Zero,IntPtr.Zero,ref size,dc,ref point,0,ref blend,UlwAlpha)
                    && SetWindowRgn(h,IntPtr.Zero,true)!=0)return true;
                if(add)SetStyle(h,ExStyle,style);
                return false;
            }finally{
                if(old!=IntPtr.Zero)SelectObject(dc,old);
                if(bitmap!=IntPtr.Zero)DeleteObject(bitmap);
                DeleteDC(dc);
            }
        }
    }
}
