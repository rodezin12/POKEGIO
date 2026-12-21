# Verifica a aba de opacidade e a janela filha em uma sessão de CI.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class WindowProbe {
    [DllImport("user32.dll")] public static extern bool GetLayeredWindowAttributes(IntPtr h, out uint color, out byte alpha, out uint flags);
    public static int Alpha(IntPtr h) {
        uint color, flags;
        byte alpha;
        return GetLayeredWindowAttributes(h, out color, out alpha, out flags) && (flags & 2) != 0 ? (int)alpha : -1;
    }
}
"@
function Wait-Control($root, $name) {
    $condition = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::NameProperty, $name)
    foreach ($attempt in 1..40) {
        $item = $root.FindFirst([Windows.Automation.TreeScope]::Descendants, $condition)
        if ($null -ne $item) { return $item }
        Start-Sleep -Milliseconds 400
    }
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
    $desktop = [Windows.Automation.AutomationElement]::RootElement
    $toggle = Wait-Control $desktop "Ajustar opacidade"
    $guide = Get-Process -Name POKEGIO-Janela | Where-Object { $_.Path -eq "$dir\POKEGIO-Janela.exe" } | Select-Object -First 1
    if (!$guide -or !$guide.MainWindowHandle) { throw "Janela do guia ausente" }
    $window = $guide.MainWindowHandle
    Invoke-Control $toggle
    $range = Wait-Control $desktop "Opacidade da janela em porcentagem"
    $range.GetCurrentPattern([Windows.Automation.RangeValuePattern]::Pattern).SetValue(60)
    Start-Sleep -Milliseconds 700
    $alpha = [WindowProbe]::Alpha($window)
    if ($alpha -ne 153) { throw "Esperado 60%, alpha = $alpha" }
    Invoke-Control (Wait-Control $desktop "Restaurar opacidade total")
    if ([WindowProbe]::Alpha($window) -ne 255) { throw "Falha ao restaurar 100%" }
    Write-Output "OK 60% e 100% na janela do Windows"
    $null = $guide.CloseMainWindow()
    if (!$app.WaitForExit(5000)) { throw "O controle permaneceu aberto" }
} finally {
    if ($guide -and !$guide.HasExited) { $guide.Kill() }
    if (!$app.HasExited) { $app.Kill() }
}
