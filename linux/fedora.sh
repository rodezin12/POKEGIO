#!/usr/bin/env bash
set -euo pipefail
# Install the actual release RPM into a clean Fedora container.
dnf -y -q --setopt=install_weak_deps=False install ./out/POKEGIO-Linux-x86_64.rpm
rpm -q pokegio gtk3 webkit2gtk4.1
rpm -V pokegio
test -x /usr/bin/pokegio
test -f /usr/share/applications/pokegio.desktop
ldd /usr/bin/pokegio > /tmp/libs
if grep 'not found' /tmp/libs; then exit 1; fi
pokegio --help | head -20
