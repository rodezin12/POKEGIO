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
  gh release create "$tag" --target "$GITHUB_SHA" --title "POKEGIO $tag" --notes "Elite 4 · Escolha Oni Swamp ou DingXianYou. Confira os golpes, itens e atributos dos seis Pokémon antes de tocar em Iniciar run. Gary aparece como campeão de Kanto nas duas equipes.

Oni Swamp · O guia inclui 624 aberturas nas cinco regiões. Três estão em teste, uma está incompleta e seis aguardam uma rota. Confira as marcações de PP Max e o Egg Move de Quagsire no preparo.

Batalhas · Cada variação começa no passo 1. Assim que a luta mudar, escolha a reação correspondente e siga os passos dessa opção. O guia indica o Pokémon em campo nos desvios que poderiam causar confusão.

Android, Windows e Linux · Abra o menu com internet e toque em Atualizar. Confira 1.14.0 no rodapé antes de jogar offline. No Android, mantenha o app instalado para preservar seu progresso. Os links de APK padrão e Offline entregam a mesma janela. Se o instalador abrir com o guia 1.13.0, use Atualizar para receber a 1.14.0." --latest dist/POKEGIO* dist/SHA256SUMS.txt
fi
gh release view "$tag" --json url,assets --jq '.url, (.assets[] | [.name,.size] | @tsv)'
