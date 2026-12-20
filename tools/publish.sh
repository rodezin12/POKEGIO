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
  gh release create "$tag" --target "$GITHUB_SHA" --title "POKEGIO $tag" --notes "Elite 4 · Escolha o treinador na lista e depois toque no Pokémon inicial. Os ícones e os nomes aparecem em quadrados arredondados, três por linha, sem os contadores.

Android · Instale o POKEGIO Janela para usar os novos controles. Arraste os cantos inferiores para mudar a largura e a altura ou puxe o centro da borda para ajustar só a altura. O quadrado entre − e × maximiza a janela sobre o jogo. Toque de novo para restaurar o tamanho e a posição.

Os links de APK normal e Offline entregam o mesmo aplicativo com o guia 1.13.0 incluído. Basta instalar um. A nova edição tem progresso próprio. Mantenha o Flex ou Offline antigo para preservar seus dados. Neles, o botão Atualizar traz a grade da Elite 4 e mantém os controles antigos.

Windows e Linux · Use Atualizar no menu para receber o novo guia." --latest dist/POKEGIO* dist/SHA256SUMS.txt
fi
gh release view "$tag" --json url,assets --jq '.url, (.assets[] | [.name,.size] | @tsv)'
