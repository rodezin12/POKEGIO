// Controle da janela 1.5 distribuída no mesmo ZIP. Conserva o perfil original do WebView2.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

sealed class Opacidade : Form
{
    const int ExStyle = -20, Layered = 0x80000, Alpha = 2;
    [StructLayout(LayoutKind.Sequential)]
    struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Rect r);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string cls,string title);

    // A janela 1.5 pode ter uma proprietária oculta. MainWindowHandle a ignora nesse caso.
    IntPtr GuideFrame()
    {
        IntPtr h=IntPtr.Zero;
        uint pid;
        if(owner.Handle!=IntPtr.Zero && GetWindowThreadProcessId(owner.Handle,out pid)!=0 && pid==app.Id)
            return owner.Handle;
        while((h=FindWindowEx(IntPtr.Zero,h,"PG15GuideFrame",null))!=IntPtr.Zero)
            if(GetWindowThreadProcessId(h,out pid)!=0 && pid==app.Id)return h;
        return IntPtr.Zero;
    }
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetStyle(IntPtr h,int index);
    [DllImport("user32.dll",EntryPoint="SetWindowLongW")] static extern int SetStyle(IntPtr h,int index,int value);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h, uint color, byte opacity, uint flags);

    sealed class OwnerWindow : IWin32Window { public IntPtr Handle {get;set;} }
    readonly Process app;
    readonly OwnerWindow owner = new OwnerWindow();
    readonly Timer tick = new Timer {Interval=80};
    readonly Button toggle = new Button {Text="◐", AccessibleName="Ajustar opacidade"};
    readonly Button reset = new Button {Text="100%", AccessibleName="Restaurar opacidade total"};
    readonly Label label = new Label {TextAlign=ContentAlignment.MiddleLeft};
    readonly TrackBar slider = new TrackBar {Minimum=30, Maximum=100, TickStyle=TickStyle.None,
        AccessibleName="Opacidade da janela em porcentagem", AutoSize=false};
    readonly ToolTip hint = new ToolTip();
    readonly string config = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "POKEGIO","opacidade.txt");
    int size, widthOpen, applied = -1;
    bool expanded;

    [STAThread]
    static void Main()
    {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string dir=AppDomain.CurrentDomain.BaseDirectory;
        string exe=Path.Combine(dir,"POKEGIO-Janela.exe");
        if(!File.Exists(exe) || !File.Exists(Path.Combine(dir,"POKEGIO.html"))){
            MessageBox.Show("Extraia todo o ZIP antes de abrir o guia.","POKEGIO");return;
        }
        Atualizador.Iniciar(dir);
        using(var child=Process.Start(new ProcessStartInfo(exe){WorkingDirectory=dir,UseShellExecute=false}))
        using(var control=new Opacidade(child)) Application.Run();
        Atualizador.Instalar();
    }

    Opacidade(Process child)
    {
        app=child;
        Text="POKEGIO · Opacidade";
        FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false; KeyPreview=true; StartPosition=FormStartPosition.Manual;
        BackColor=Color.FromArgb(13,34,52); ForeColor=Color.FromArgb(142,239,255);
        Font=new Font("Segoe UI",9,FontStyle.Bold);
        using(var g=CreateGraphics()) size=(int)Math.Round(32*g.DpiX/96.0);
        widthOpen=8*size;
        foreach(Button b in new[]{toggle,reset}){
            b.FlatStyle=FlatStyle.Flat;
            b.FlatAppearance.BorderColor=Color.FromArgb(44,113,136);
            b.FlatAppearance.MouseOverBackColor=Color.FromArgb(31,71,91);
            b.UseVisualStyleBackColor=false;
        }
        toggle.Font=new Font("Segoe UI Symbol",13);
        toggle.SetBounds(0,0,size,size);
        label.SetBounds(size/4,2*size/3,5*size,3*size/4);
        slider.SetBounds(0,size*3/2,widthOpen-2*size,size);
        reset.SetBounds(widthOpen-2*size,size*3/2,2*size,size);
        int value=100;
        try { int stored; if(int.TryParse(File.ReadAllText(config),out stored)) value=Math.Max(30,Math.Min(100,stored)); }
        catch(IOException){} catch(UnauthorizedAccessException){}
        slider.Value=value;
        Controls.AddRange(new Control[]{toggle,label,slider,reset});
        SetExpanded(false);
        slider.ValueChanged+=(s,e)=>UpdateOpacity();
        slider.MouseUp+=(s,e)=>Save();
        slider.KeyUp+=(s,e)=>Save();
        toggle.Click+=(s,e)=>{ SetExpanded(!expanded); Follow(); if(expanded)slider.Focus(); };
        reset.Click+=(s,e)=>{slider.Value=100;Save();};
        KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Escape)SetExpanded(false);};
        Deactivate+=(s,e)=>{if(expanded)SetExpanded(false);};
        FormClosing+=(s,e)=>{if(e.CloseReason==CloseReason.UserClosing){e.Cancel=true;SetExpanded(false);}};
        tick.Tick+=(s,e)=>Follow();
        tick.Start();
    }

    protected override bool ShowWithoutActivation {get{return true;}}
    void SetExpanded(bool show)
    {
        expanded=show;
        label.Visible=slider.Visible=reset.Visible=show;
        ClientSize=show?new Size(widthOpen,3*size):new Size(size,size);
        toggle.Left=show?widthOpen-size:0;
        toggle.Text=show?"×":"◐";
    }
    void Save()
    {
        try { Directory.CreateDirectory(Path.GetDirectoryName(config));File.WriteAllText(config,slider.Value.ToString()); }
        catch(IOException){} catch(UnauthorizedAccessException){}
    }
    void UpdateOpacity()
    {
        int n=slider.Value;
        label.Text="Opacidade   "+n+"%";
        hint.SetToolTip(toggle,"Opacidade · "+n+"%");
        IntPtr h=owner.Handle;
        uint id;
        if(h==IntPtr.Zero || GetWindowThreadProcessId(h,out id)==0 || id!=app.Id)return;
        int style=GetStyle(h,ExStyle);
        if((style&Layered)==0){
            if(n==100){applied=n;return;}
            SetStyle(h,ExStyle,style|Layered);
        }
        if(SetLayeredWindowAttributes(h,0,(byte)Math.Round(255*n/100.0),Alpha))applied=n;
        else label.Text="Opacidade indisponível";
    }
    IntPtr mini;
    int miniSize;
    void RefreshMini(bool preload=false)
    {
        IntPtr h=IntPtr.Zero;
        uint pid;
        Rect r;
        while((h=FindWindowEx(IntPtr.Zero,h,"PG15WolfButton",null))!=IntPtr.Zero){
            if(GetWindowThreadProcessId(h,out pid)==0 || pid!=app.Id || (!preload && !IsWindowVisible(h)) ||
               !GetWindowRect(h,out r))continue;
            int side=r.Right-r.Left;
            if(side<16 || side>512 || r.Bottom-r.Top!=side)continue;
            if(mini==h && miniSize==side)return;
            mini=h;miniSize=side;
            // Em caso de falha, mantenha o botão clássico até o próximo recolhimento.
            try {
                if(!IconeMini.Apply(h,side))Debug.WriteLine("Não foi possível atualizar o ícone.");
            }
            catch(ExternalException ex){Debug.WriteLine(ex.Message);}
            return;
        }
        mini=IntPtr.Zero;
    }
    void Follow()
    {
        if(app.HasExited){tick.Stop();Application.ExitThread();return;}
        IntPtr h=GuideFrame();
        Rect r;
        if(h==IntPtr.Zero || !IsWindowVisible(h) || IsIconic(h) || !GetWindowRect(h,out r)){
            if(Visible)Hide();
            RefreshMini();return;
        }
        if(h!=owner.Handle){
            if(Visible)Hide();
            owner.Handle=h;applied=-1;
            // Prepare a janela oculta para o primeiro quadro já aparecer suave.
            RefreshMini(true);
        }
        if(r.Right-r.Left<4*size || r.Bottom-r.Top<3*size){
            if(Visible)Hide();
            if(applied<100 && applied>=0){
                SetLayeredWindowAttributes(h,0,255,Alpha);applied=-1;
            }
            RefreshMini();return;
        }
        mini=IntPtr.Zero;
        if(applied!=slider.Value)UpdateOpacity();
        Rectangle work=Screen.FromHandle(h).WorkingArea;
        // A aba fica na borda livre e o painel abre sobre o próprio guia.
        int right=r.Right+size<=work.Right?r.Right+size:
            r.Left-size>=work.Left?r.Left:r.Right;
        int x=expanded?Math.Min(r.Right,work.Right)-Width:right-size;
        int y=r.Top+size+4;
        Location=new Point(Math.Max(work.Left,Math.Min(x,work.Right-Width)),
            Math.Max(work.Top,Math.Min(y,work.Bottom-Height)));
        if(!Visible)Show(owner);
    }
    protected override void Dispose(bool disposing)
    {
        if(disposing){tick.Dispose();hint.Dispose();}
        base.Dispose(disposing);
    }
}
