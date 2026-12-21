# Verifica a aba de opacidade e a janela filha em uma sessão de CI.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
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
            if(prefix=="") Console.WriteLine("PID "+id+" classe "+s);
            else if (s.ToString().StartsWith(prefix)) return h;
        }
        return IntPtr.Zero;
    }
    [DllImport("user32.dll")] public static extern bool GetLayeredWindowAttributes(IntPtr h, out uint color, out byte alpha, out uint flags);
    public static int Alpha(IntPtr h) {
        uint color, flags;
        byte alpha;
        return GetLayeredWindowAttributes(h, out color, out alpha, out flags) && (flags & 2) != 0 ? (int)alpha : -1;
    }
}
"@
function Wait-Control($root, $name) {
    # Em runners sem desktop interativo o provedor Win32 expõe o texto visível.
    $property = [Windows.Automation.AutomationElement]::NameProperty
    if ($name -is [Windows.Automation.ControlType]) {
        $property = [Windows.Automation.AutomationElement]::ControlTypeProperty
    }
    $condition = New-Object Windows.Automation.PropertyCondition($property, $name)
    foreach ($attempt in 1..40) {
        $item = $root.FindFirst([Windows.Automation.TreeScope]::Descendants, $condition)
        if ($null -ne $item) { return $item }
        Start-Sleep -Milliseconds 400
    }
    $root.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition) | ForEach-Object { Write-Output $_.Current.Name | Out-Host }
    throw "Controle ausente $name"
}
function Invoke-Control($item) {
    $item.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
    Start-Sleep -Milliseconds 400
}
Expand-Archive -Path dist/POKEGIO-Windows-x64.zip -DestinationPath work/extraido
$dir = (Resolve-Path work/extraido).Path
$app = Start-Process -FilePath "$dir\POKEGIO.exe" -WorkingDirectory $dir -PassThru
try {
    foreach ($attempt in 1..50) {
        $form = [WindowProbe]::Window($app.Id, 'WindowsForms10.Window')
        if ($form -ne [IntPtr]::Zero) { break }
        Start-Sleep -Milliseconds 400
    }
    Get-Process -Name 'POKEGIO*' | ForEach-Object {
        Write-Output "Processo $($_.Name) $($_.Id) $($_.MainWindowTitle)"
        $null = [WindowProbe]::Window($_.Id, '')
    }
    $guide = Get-Process -Name POKEGIO-Janela | Where-Object { $_.Path -eq "$dir\POKEGIO-Janela.exe" } | Select-Object -First 1
    $window = [WindowProbe]::Window($guide.Id, 'PG15GuideFrame')
    if ($window -eq [IntPtr]::Zero) { throw "Janela do guia ausente" }
    if ($form -eq [IntPtr]::Zero) { throw "Painel de opacidade ausente" }
    $desktop = [Windows.Automation.AutomationElement]::FromHandle($form)
    $toggle = Wait-Control $desktop ([Windows.Automation.ControlType]::Button)
    Invoke-Control $toggle
    $range = Wait-Control $desktop ([Windows.Automation.ControlType]::Slider)
    $range.GetCurrentPattern([Windows.Automation.RangeValuePattern]::Pattern).SetValue(60)
    Start-Sleep -Milliseconds 700
    $alpha = [WindowProbe]::Alpha($window)
    if ($alpha -ne 153) { throw "Esperado 60%, alpha = $alpha" }
    $buttons = $desktop.FindAll([Windows.Automation.TreeScope]::Descendants,
        (New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::Button)))
    $full = $buttons | Where-Object { $_.Current.Name -eq "100%" -or $_.Current.Name -eq "Restaurar opacidade total" } | Select-Object -First 1
    if (!$full) { throw "Botao 100% ausente" }
    Invoke-Control $full
    if ([WindowProbe]::Alpha($window) -ne 255) { throw "Falha ao restaurar 100%" }
    Write-Output "OK 60% e 100% na janela do Windows"
    $null = $guide.CloseMainWindow()
    if (!$app.WaitForExit(5000)) { throw "O controle permaneceu aberto" }
} finally {
    if ($guide -and !$guide.HasExited) { $guide.Kill() }
    if (!$app.HasExited) { $app.Kill() }
}
