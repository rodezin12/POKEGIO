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
  gh release create "$tag" --target "$GITHUB_SHA" --title "POKEGIO $tag" --notes "Opacidade · Instale a nova janela e toque em ◐ para ajustar entre 30% e 100%. No Android, POKEGIO Opacidade funciona em paralelo com a edição anterior, com progresso próprio. Mantenha a instalação antiga para conservar seus dados. No Windows, extraia todos os arquivos juntos.

Elite 4 · Abra Equipe rival para conferir os seis Pokémon, itens e golpes de cada formação. Filtre pelo que apareceu na luta e confira se o item Choice já prende o inicial ao golpe. O Poliwrath de DingXianYou precisa de 5×31, com Ataque Especial livre.

A atualização pelo menu traz as mudanças do guia. O controle de opacidade requer a nova janela de Android, Windows ou Linux." --latest dist/POKEGIO* dist/SHA256SUMS.txt
fi
gh release view "$tag" --json url,assets --jq '.url, (.assets[] | [.name,.size] | @tsv)'
