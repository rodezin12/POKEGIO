# Instala, atualiza por cima e desinstala o Setup sem janelas. Roda no Windows do CI.
$ErrorActionPreference = "Stop"
$setup = (Resolve-Path pacotes/POKEGIO-Setup-x64.exe).Path
$dir = "$env:LOCALAPPDATA\Programs\POKEGIO"
$dados = "$env:LOCALAPPDATA\POKEGIO"
function Executar($arquivo, $argumentos) {
    (Start-Process -FilePath $arquivo -ArgumentList $argumentos -Wait -PassThru).ExitCode
}
if ((Executar $setup "/S") -ne 0) { throw "Falha ao instalar" }
foreach ($nome in "POKEGIO.exe", "POKEGIO-Janela.exe", "POKEGIO.html", "instalado.txt") {
    if (!(Test-Path "$dir\app\$nome")) { throw "Ausente: $nome" }
}
New-Item -ItemType Directory -Force $dados | Out-Null
Set-Content "$dados\marca.txt" "progresso"
Set-Content "$dir\app\antigo.txt" "versao antiga"

# Com o app em uso, o instalador desiste sem alterar nada.
$trava = [IO.File]::Open("$dir\app\POKEGIO.exe", "Open", "Read", "Read")
try {
    if ((Executar $setup "/S") -eq 0) { throw "Trocou arquivos com o app aberto" }
    if (!(Test-Path "$dir\app\antigo.txt")) { throw "Instalacao alterada com o app aberto" }
} finally { $trava.Close() }

if ((Executar $setup "/S") -ne 0) { throw "Falha ao atualizar" }
if (Test-Path "$dir\app\antigo.txt") { throw "Arquivo antigo permaneceu" }
if ((Test-Path "$dir\app.old") -or (Test-Path "$dir\app.new")) { throw "Sobraram pastas temporarias" }
if (!(Test-Path "$dados\marca.txt")) { throw "Dados do jogador apagados" }

# _?= faz o desinstalador NSIS terminar antes de o comando retornar.
if ((Executar "$dir\desinstalar.exe" "/S _?=$dir") -ne 0) { throw "Falha ao desinstalar" }
if (Test-Path "$dir\app") { throw "Programa nao foi removido" }
if (!(Test-Path "$dados\marca.txt")) { throw "Desinstalacao apagou os dados" }
Write-Output "OK instalar, proteger app aberto, atualizar e desinstalar"
