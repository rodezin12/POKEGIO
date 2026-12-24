; Instalador por usuário (sem administrador). Com /S, instala ou atualiza sem janelas.
; O progresso fica em %LOCALAPPDATA%\POKEGIO e nunca é apagado.
; Compilar: bash tools/instalador-windows.sh
Unicode true
SetCompressor /SOLID lzma
!include LogicLib.nsh

Name "POKEGIO"
OutFile "${ROOT}/out/POKEGIO-Setup-x64.exe"
Icon "${ROOT}/work/pokegio.ico"
UninstallIcon "${ROOT}/work/pokegio.ico"
RequestExecutionLevel user
ShowInstDetails nevershow
AutoCloseWindow true
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "POKEGIO"
VIAddVersionKey "FileDescription" "Instalador do POKEGIO"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "POKEGIO"

!define CHAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\POKEGIO"

Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Function .onInit
  ; Pasta fixa: a limpeza abaixo nunca pode apontar para uma pasta do jogador.
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\POKEGIO"
FunctionEnd

; Espera até 30 s o programa soltar o executável. $1 = "1" se continuar em uso.
!macro AGUARDAR ARQUIVO
  StrCpy $0 0
  StrCpy $1 ""
  ${Do}
    ${IfNot} ${FileExists} "${ARQUIVO}"
      ${Break}
    ${EndIf}
    ClearErrors
    FileOpen $2 "${ARQUIVO}" a
    ${IfNot} ${Errors}
      FileClose $2
      ${Break}
    ${EndIf}
    Sleep 500
    IntOp $0 $0 + 1
    ${If} $0 >= 60
      StrCpy $1 "1"
      ${Break}
    ${EndIf}
  ${Loop}
!macroend

Section
  ; 1. Extrai a versão nova ao lado da antiga.
  RMDir /r "$INSTDIR\app.new"
  SetOutPath "$INSTDIR\app.new"
  File "${ROOT}/work/POKEGIO.exe"
  File "${ROOT}/work/POKEGIO-Janela.exe"
  File "${ROOT}/dist/POKEGIO.html"
  File "/oname=instalado.txt" "${ROOT}/native/VERSION"
  SetOutPath "$INSTDIR"

  ; 2. Só troca quando o app estiver fechado. Se não fechar, mantém a versão atual.
  !insertmacro AGUARDAR "$INSTDIR\app\POKEGIO.exe"
  ${If} $1 != "1"
    !insertmacro AGUARDAR "$INSTDIR\app\POKEGIO-Janela.exe"
  ${EndIf}
  ${If} $1 == "1"
    Goto falhou
  ${EndIf}
  RMDir /r "$INSTDIR\app.old"
  ${If} ${FileExists} "$INSTDIR\app\*.*"
    ClearErrors
    Rename "$INSTDIR\app" "$INSTDIR\app.old"
    IfErrors falhou
  ${EndIf}
  ClearErrors
  Rename "$INSTDIR\app.new" "$INSTDIR\app"
  ${If} ${Errors}
    Rename "$INSTDIR\app.old" "$INSTDIR\app"
    Goto falhou
  ${EndIf}
  ; 3. Apaga a versão antiga.
  RMDir /r "$INSTDIR\app.old"

  WriteUninstaller "$INSTDIR\desinstalar.exe"
  ; O atalho usa a pasta de saída como diretório de trabalho.
  SetOutPath "$INSTDIR\app"
  CreateShortCut "$SMPROGRAMS\POKEGIO.lnk" "$INSTDIR\app\POKEGIO.exe"
  ; Uma atualização silenciosa não recria um atalho que o jogador apagou.
  ${IfNot} ${Silent}
    CreateShortCut "$DESKTOP\POKEGIO.lnk" "$INSTDIR\app\POKEGIO.exe"
  ${EndIf}
  SetOutPath "$INSTDIR"
  WriteRegStr HKCU "${CHAVE}" "DisplayName" "POKEGIO"
  WriteRegStr HKCU "${CHAVE}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CHAVE}" "Publisher" "POKEGIO"
  WriteRegStr HKCU "${CHAVE}" "DisplayIcon" "$INSTDIR\app\POKEGIO.exe"
  WriteRegStr HKCU "${CHAVE}" "UninstallString" '"$INSTDIR\desinstalar.exe"'
  WriteRegStr HKCU "${CHAVE}" "QuietUninstallString" '"$INSTDIR\desinstalar.exe" /S'
  WriteRegDWORD HKCU "${CHAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE}" "NoRepair" 1
  Return

  falhou:
    RMDir /r "$INSTDIR\app.new"
    IfSilent +2
      MessageBox MB_ICONEXCLAMATION "Feche o POKEGIO e execute o instalador novamente."
    SetErrorLevel 2
    Abort
SectionEnd

Function .onInstSuccess
  ${IfNot} ${Silent}
    SetOutPath "$INSTDIR\app"
    Exec '"$INSTDIR\app\POKEGIO.exe"'
  ${EndIf}
FunctionEnd

Section "Uninstall"
  RMDir /r "$INSTDIR\app"
  Delete "$INSTDIR\desinstalar.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\POKEGIO.lnk"
  Delete "$DESKTOP\POKEGIO.lnk"
  DeleteRegKey HKCU "${CHAVE}"
SectionEnd
