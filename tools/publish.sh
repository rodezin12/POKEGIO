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
  gh release create "$tag" --target "$GITHUB_SHA" --title "POKEGIO $tag" --notes "O menu agora separa os guias das calculadoras. A Calculadora de dano e a nova Calculadora de IV ficam lado a lado em janelas altas e se ajustam ao espaço na janela flutuante.

Elite 4 · Abra DingXianYou, confira a equipe e selecione região, treinador e Pokémon inicial. As listas mostram os retratos dos treinadores e os ícones de 221 Pokémon e formas. Das 622 opções de abertura, três rotas estão em teste e duas ainda não têm estratégia confirmada.

Calculadora de IV · Simule um cruzamento ou planeje um breed de 2 a 6 IVs. Consulte a árvore de cruzamentos e informe os preços para estimar o custo em Pokéyens.

Para manter seu progresso, abra o menu com internet e toque em Atualizar. Os APKs Flex e Offline mantêm as assinaturas originais. O APK Offline inclui o guia 1.11.0 e precisa de uma conexão para baixar o guia 1.12.0. Depois, você pode consultar o guia sem internet." --latest dist/POKEGIO* dist/SHA256SUMS.txt
fi
gh release view "$tag" --json url,assets --jq '.url, (.assets[] | [.name,.size] | @tsv)'
