#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
export XDG_CONFIG_HOME="$tmp/config" XDG_CACHE_HOME="$tmp/cache" XDG_DATA_HOME="$tmp/data"
export LIBGL_ALWAYS_SOFTWARE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 GDK_BACKEND=x11
openbox > "$tmp/wm.log" 2>&1 &
wm=$!
trap 'kill "$wm" || true' EXIT
sleep 1
work/linux/test-guide
TEST_OFFLINE=1 work/linux/test-guide
# Exercise the installed, stripped binary as a separate process.
pokegio &
pid=$!
id=$(timeout 20s xdotool search --sync --onlyvisible --name '^POKEGIO$' | head -1)
xdotool windowactivate --sync "$id"
xdotool windowsize --sync "$id" 400 630
sleep 2
xdotool getwindowgeometry "$id"
xdotool key alt+F4
wait "$pid"
cat "$XDG_CONFIG_HOME/pokegio/janela.ini"
