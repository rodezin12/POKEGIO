#!/usr/bin/env bash
# Gera out/POKEGIO-Setup-x64.exe. Execute antes: node tools/check.mjs (requer nsis).
set -euo pipefail
version="$(tr -d '[:space:]' < native/VERSION)"
for f in work/POKEGIO.exe work/POKEGIO-Janela.exe work/pokegio.ico dist/POKEGIO.html; do test -s "$f"; done
mkdir -p out
makensis -V2 -INPUTCHARSET UTF8 "-DROOT=$PWD" "-DVERSION=$version" windows/instalador.nsi
test -s out/POKEGIO-Setup-x64.exe
