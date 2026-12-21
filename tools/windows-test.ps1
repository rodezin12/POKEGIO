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
} finally {
    if ($controller) { $controller.Dispose() }
    if (!$guide.HasExited) {
        $null = $guide.CloseMainWindow()
        if (!$guide.WaitForExit(5000)) { $guide.Kill() }
    }
}
