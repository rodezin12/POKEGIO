#!/usr/bin/env bash
set -euo pipefail
version="$(cat work/version)"
tag="v$version"
test -s dist/POKEGIO-Android.apk
unzip -tq dist/POKEGIO-Android.zip
unzip -tq dist/POKEGIO-Windows-x64.zip
(cd dist && sha256sum POKEGIO* > SHA256SUMS.txt)
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git config user.name 'github-actions[bot]'
if [[ "$(git ls-remote origin refs/heads/main | cut -f1)" != "$GITHUB_SHA" ]]; then
  echo "Há uma publicação mais recente na fila."; exit 0
fi
parent=()
if git rev-parse --verify origin/stable >/dev/null 2>&1; then parent=(-p origin/stable); fi
index="$RUNNER_TEMP/pokegio-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
export GIT_INDEX_FILE="$index"
git read-tree --empty
for path in dist/*; do
  blob=$(git hash-object -w "$path")
  git update-index --add --cacheinfo "100644,$blob,$(basename "$path")"
done
tree=$(git write-tree)
pub=$(git commit-tree "$tree" "${parent[@]}" -m "Distribui POKEGIO $tag de $GITHUB_SHA")
unset GIT_INDEX_FILE
git push origin "$pub:refs/heads/stable"
if ! gh release view "$tag" >/dev/null 2>&1; then
  gh release create "$tag" --target "$GITHUB_SHA" --title "POKEGIO $tag" --notes "O Ho-Oh agora aparece de asas inteiras apenas no botão do menu. O guia usa os cartões e a navegação da Elite 4 com bordas douradas.

Abra Allen Yatsura e toque em Shuckle, Rotom-Heat ou Ducklett para conferir a ficha e os golpes. Iniciar run abre as duas fases da batalha. Ao voltar ao preparo, o Pokémon selecionado continua em destaque. Os atributos e a estratégia permanecem iguais.

Quem já usa o POKEGIO pode abrir o menu e selecionar Atualizar para receber o guia $version. No Android, o APK mantém a janela assinada da versão 1.15.0. Após instalar, toque em Atualizar com acesso à internet." --latest dist/POKEGIO* dist/SHA256SUMS.txt
fi
gh release view "$tag" --json url,assets --jq '.url, (.assets[] | [.name,.size] | @tsv)'
