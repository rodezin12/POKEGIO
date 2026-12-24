#!/bin/sh
# Instalador por usuário do POKEGIO para Linux x86_64. Não usa sudo.
#   sh POKEGIO-Linux-x86_64.run                instala ou atualiza
#   sh POKEGIO-Linux-x86_64.run --silencioso   sem mensagens (usado pelo app)
#   sh POKEGIO-Linux-x86_64.run --remover      desinstala e mantém o progresso
set -eu
dados="${XDG_DATA_HOME:-$HOME/.local/share}"
# O progresso fica em $dados/pokegio/web. Só a subpasta app pode ser apagada.
app="$dados/pokegio/app"
atalho="$dados/applications/pokegio.desktop"
icone="$dados/icons/hicolor/256x256/apps/pokegio.png"
silencioso=0
dizer() { [ "$silencioso" = 1 ] || echo "$@"; }

case "${1:-}" in
  --silencioso) silencioso=1 ;;
  --remover)
    rm -rf "$app" "$app.old"
    rm -f "$atalho" "$icone"
    dizer "POKEGIO removido. O progresso foi mantido."
    exit 0 ;;
  "") ;;
  *) echo "Opção desconhecida: $1" >&2; exit 2 ;;
esac
test "$(uname -m)" = x86_64 || { echo "Este instalador é para x86_64." >&2; exit 1; }

mkdir -p "$dados/pokegio"
tmp=$(mktemp -d "$dados/pokegio/.instala.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
linha=$(awk '/^__CONTEUDO__$/ {print NR+1; exit}' "$0")
tail -n +"$linha" "$0" | tar -xzf - -C "$tmp"
if ldd "$tmp/POKEGIO" | grep -q 'not found'; then
  echo "Faltam bibliotecas. Instale GTK 3, WebKitGTK 4.1 e libsoup 3 e tente de novo." >&2
  exit 1
fi
chmod 755 "$tmp" "$tmp/POKEGIO"

# Troca a pasta inteira, para não sobrar arquivo da versão antiga.
rm -rf "$app.old"
if [ -d "$app" ]; then mv "$app" "$app.old"; fi
if ! mv "$tmp" "$app"; then
  if [ -d "$app.old" ]; then mv "$app.old" "$app"; fi
  exit 1
fi
rm -rf "$app.old"

mkdir -p "${atalho%/*}" "${icone%/*}"
cp "$app/pokegio.png" "$icone"
awk -v exe="$app/POKEGIO" '/^Exec=/ {print "Exec=\"" exe "\""; next} {print}' "$app/pokegio.desktop" > "$atalho"
dizer "POKEGIO instalado. Procure por POKEGIO no menu de aplicativos."
exit 0
__CONTEUDO__
