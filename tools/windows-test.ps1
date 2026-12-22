# Verifica a aba de opacidade e a janela filha em uma sessão de CI.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class WindowProbe {
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string cls,string title);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,System.Text.StringBuilder s,int n);
    public static IntPtr Window(int process, string prefix) {
        uint id; IntPtr h=IntPtr.Zero;
        while ((h=FindWindowEx(IntPtr.Zero,h,null,null))!=IntPtr.Zero) {
            GetWindowThreadProcessId(h,out id);
            if (id!=process || !IsWindowVisible(h)) continue;
            var s=new System.Text.StringBuilder(120);
            GetClassName(h,s,120);
            if (s.ToString().StartsWith(prefix)) return h;
        }
        return IntPtr.Zero;
    }
    [DllImport("user32.dll")] public static extern bool GetLayeredWindowAttributes(IntPtr h, out uint color, out byte alpha, out uint flags);
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Rect r);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern int GetWindowRgnBox(IntPtr h, out Rect r);
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int GetStyle(IntPtr h,int index);
    public static Rect Bounds(IntPtr h) {
        Rect r; if(!GetWindowRect(h,out r))throw new Exception("Janela ausente");
        return r;
    }
    public static bool Smooth(IntPtr h) {
        Rect r;
        return (GetStyle(h,-20)&0x80000)!=0 && GetWindowRgnBox(h,out r)==0;
    }
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    public static void PointAt(IntPtr h,int x,int y) {
        var r=Bounds(h);
        SetForegroundWindow(h);
        if (!SetCursorPos(r.Left+x,r.Top+y))throw new Exception("Sem ponteiro na area de teste");
    }
    public static void Drag(IntPtr h,int x,int y) {
        var pt=new IntPtr((y<<16)|x);
        PostMessage(h,0x0201,new IntPtr(1),pt);
        System.Threading.Thread.Sleep(120);
        var r=Bounds(h);
        SetCursorPos(r.Left+x-40,r.Top+y+48);
        PostMessage(h,0x0200,new IntPtr(1),new IntPtr(((y+48)<<16)|((x-40)&0xffff)));
        System.Threading.Thread.Sleep(120);
        PostMessage(h,0x0202,IntPtr.Zero,pt);
    }
    public static void Click(IntPtr h,int x,int y) {
        var pt=new IntPtr((y<<16)|x);
        PostMessage(h,0x0200,IntPtr.Zero,pt);
        PostMessage(h,0x0201,new IntPtr(1),pt);
        PostMessage(h,0x0202,IntPtr.Zero,pt);
    }
    public static object Controller(System.Reflection.ConstructorInfo ctor, int pid) {
        return ctor.Invoke(new object[] { System.Diagnostics.Process.GetProcessById(pid) });
    }
    public static int Alpha(IntPtr h) {
        uint color, flags;
        byte alpha;
        return GetLayeredWindowAttributes(h, out color, out alpha, out flags) && (flags & 2) != 0 ? (int)alpha : -1;
    }
}
"@
# Exercita os controles reais do executável compilado no loop de eventos do teste.
# O desktop do runner nem sempre expõe nomes e tipos do WinForms para UI Automation.
function Wait-Events([int]$milliseconds) {
    $clock = [Diagnostics.Stopwatch]::StartNew()
    while ($clock.ElapsedMilliseconds -lt $milliseconds) {
        [Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 20
    }
}
Expand-Archive -Path dist/POKEGIO-Windows-x64.zip -DestinationPath work/extraido
$dir = (Resolve-Path work/extraido).Path
[Windows.Forms.Application]::EnableVisualStyles()
$assembly = [Reflection.Assembly]::LoadFrom("$dir\POKEGIO.exe")
$type = $assembly.GetType("Opacidade", $true)
$ctor = $type.GetConstructors([Reflection.BindingFlags]'NonPublic,Instance') | Select-Object -First 1
$previousCursor = [Windows.Forms.Cursor]::Position
$guide = Start-Process -FilePath "$dir\POKEGIO-Janela.exe" -WorkingDirectory $dir -PassThru
try {
    $controller = [WindowProbe]::Controller($ctor, $guide.Id)
    foreach ($attempt in 1..100) {
        Wait-Events 150
        if ($controller.Visible) { break }
    }
    $window = [WindowProbe]::Window($guide.Id, 'PG15GuideFrame')
    if ($window -eq [IntPtr]::Zero) { throw "Janela do guia ausente" }
    if (!$controller.Visible) { throw "Painel de opacidade ausente" }
    $toggle = $controller.Controls | Where-Object { $_.AccessibleName -eq 'Ajustar opacidade' }
    $reset = $controller.Controls | Where-Object { $_.AccessibleName -eq 'Restaurar opacidade total' }
    $range = $controller.Controls | Where-Object { $_ -is [Windows.Forms.TrackBar] }
    if (!$toggle.Visible -or $range.Visible) { throw "Painel inicial incorreto" }
    $toggle.PerformClick()
    Wait-Events 200
    if (!$range.Visible -or !$reset.Visible) { throw "Controle de opacidade fechado" }
    foreach ($n in 30, 60, 85) {
        $range.Value = $n
        Wait-Events 250
        $alpha = [WindowProbe]::Alpha($window)
        if ($alpha -ne [Math]::Round(255*$n/100.0)) { throw "Esperado $n%, alpha = $alpha" }
        Write-Output "OK opacidade $n%, alpha $alpha"
    }
    $reset.PerformClick()
    Wait-Events 200
    if ([WindowProbe]::Alpha($window) -ne 255) { throw "Falha ao restaurar 100%" }
    $toggle.PerformClick()
    if ($range.Visible) { throw "O painel permaneceu aberto" }
    Write-Output "OK 100% na janela do Windows"
    # Verifica o mesmo recurso e o mesmo renderizador usados pelo botão flutuante.
    $render = $assembly.GetType("IconeMini", $true).GetMethod("Render", [Reflection.BindingFlags]'NonPublic,Static')
    foreach ($side in 62, 78, 93, 124) {
        $bitmap = $render.Invoke($null, [object[]]@($side))
        try {
            $partial = 0
            $white = 0
            for ($y = 0; $y -lt $side; $y++) {
                for ($x = 0; $x -lt $side; $x++) {
                    $pixel = $bitmap.GetPixel($x, $y)
                    if ($pixel.A -gt 0 -and $pixel.A -lt 255) { $partial++ }
                    if ($pixel.R -gt 200 -and $pixel.G -gt 200 -and $pixel.B -gt 200) { $white++ }
                }
            }
            Write-Output "Mini $side px, borda suave $partial, logo $white"
            if ($bitmap.GetPixel(0,0).A -ne 0 -or $bitmap.GetPixel($side/2,$side/2).A -ne 255 -or
                $partial -lt $side/2 -or $white -lt 0.04*$side*$side) { throw "Erro no icone de $side px" }
        } finally { $bitmap.Dispose() }
    }
    foreach ($pass in 1, 2) {
        $frame = [WindowProbe]::Bounds($window)
        $width = $frame.Right - $frame.Left
        Write-Output "Recolher guia $width x $($frame.Bottom-$frame.Top)"
        [WindowProbe]::PointAt($window, $width-73, 19)
        Wait-Events 250
        [WindowProbe]::Click($window, $width-73, 19)
        Wait-Events 700
        $mini = [WindowProbe]::Window($guide.Id,'PG15WolfButton')
        if ($mini -eq [IntPtr]::Zero) { throw "Botao minimizado ausente" }
        $box = [WindowProbe]::Bounds($mini)
        $side = $box.Right-$box.Left
        Write-Output "Botao $side x $($box.Bottom-$box.Top), alfa $([WindowProbe]::Smooth($mini))"
        if ($controller.Visible -or ![WindowProbe]::Smooth($mini)) { throw "Recorte antigo no botao minimizado" }
        [WindowProbe]::PointAt($mini,$side/2,$side/2)
        Wait-Events 180
        [WindowProbe]::Drag($mini,$side/2,$side/2)
        Wait-Events 350
        $moved = [WindowProbe]::Bounds($mini)
        Write-Output "OK movimento $($moved.Left-$box.Left),$($moved.Top-$box.Top)"
        if ($moved.Left -eq $box.Left -or ![WindowProbe]::Smooth($mini)) { throw "Falha ao arrastar o botao" }
        # Compare somente a parte opaca do botão com o PNG renderizado.
        $expected = $render.Invoke($null,[object[]]@($side))
        $seen = [Drawing.Bitmap]::new($side,$side)
        $draw = [Drawing.Graphics]::FromImage($seen)
        try {
            $pos = [WindowProbe]::Bounds($mini)
            $draw.CopyFromScreen($pos.Left,$pos.Top,0,0,$seen.Size)
            $total = 0
            $same = 0
            for ($y = 0; $y -lt $side; $y++) {
                for ($x = 0; $x -lt $side; $x++) {
                    $wanted = $expected.GetPixel($x,$y)
                    if ($wanted.A -ne 255) { continue }
                    $total++
                    $pixel = $seen.GetPixel($x,$y)
                    if ($pixel.R -eq $wanted.R -and $pixel.G -eq $wanted.G -and $pixel.B -eq $wanted.B) { $same++ }
                }
            }
            Write-Output "OK pixels da janela $same de $total"
            if ($same -lt 0.95*$total) { throw "A janela nao mostra o logo esperado" }
        } finally { $draw.Dispose(); $seen.Dispose(); $expected.Dispose() }
        [WindowProbe]::PointAt($mini,$side/2,$side/2)
        Wait-Events 160
        [WindowProbe]::Click($mini, $side/2, $side/2)
        Wait-Events 650
        if (!$controller.Visible -or [WindowProbe]::Window($guide.Id,'PG15WolfButton') -ne [IntPtr]::Zero) {
            throw "Guia nao restaurado"
        }
        Write-Output "OK recolher, mover e restaurar $pass"
    }
} finally {
    [Windows.Forms.Cursor]::Position = $previousCursor
    if ($controller) { $controller.Dispose() }
    if (!$guide.HasExited) {
        $null = $guide.CloseMainWindow()
        if (!$guide.WaitForExit(5000)) { $guide.Kill() }
    }
}
