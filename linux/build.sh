#!/usr/bin/env bash
set -euo pipefail
test "$(uname -m)" = x86_64
v=$(cat work/version)
dir="$PWD/work/linux"
mkdir -p "$dir" out
cat > "$dir/data.xml" <<'XML'
<gresources>
  <gresource prefix="/br/com/pokegio">
    <file>index.html</file>
    <file>style.css</file>
    <file>icon.png</file>
  </gresource>
</gresources>
XML
glib-compile-resources "$dir/data.xml" --sourcedir=work/assets --sourcedir=linux \
  --sourcedir=work/res/drawable --generate-source --target="$dir/data.c"
ccflags=(-O2 -Wall -Wextra -Wno-unused-parameter -Werror=implicit-function-declaration \
  -fstack-protector-strong -D_FORTIFY_SOURCE=2 -fPIE -pie -Wl,-z,relro,-z,now)
compile() {
  gcc "${ccflags[@]}" "$@" linux/pokegio.c "$dir/data.c" $(pkg-config --cflags --libs gtk+-3.0 webkit2gtk-4.1)
}
compile -o "$dir/pokegio"
strip "$dir/pokegio"
compile -DTEST_GUI -o "$dir/test-guide"
desktop-file-validate linux/pokegio.desktop
icon=usr/share/icons/hicolor/256x256/apps/pokegio.png
desktop=usr/share/applications/pokegio.desktop
install -Dm755 "$dir/pokegio" "$dir/root/usr/bin/pokegio"
install -Dm644 work/res/drawable/icon.png "$dir/root/$icon"
install -Dm644 linux/pokegio.desktop "$dir/root/$desktop"

mkdir -p "$dir/deb/DEBIAN"
cp -a "$dir/root/usr" "$dir/deb/"
cat > "$dir/deb/DEBIAN/control" <<EOF
Package: pokegio
Version: $v
Architecture: amd64
Section: utils
Priority: optional
Maintainer: POKEGIO <rodezin12@users.noreply.github.com>
Homepage: https://github.com/rodezin12/POKEGIO
Depends: libc6 (>= 2.34), libgtk-3-0t64 | libgtk-3-0, libglib2.0-0t64 | libglib2.0-0, libwebkit2gtk-4.1-0 (>= 2.40), ca-certificates
Description: Guia flutuante de PokeMMO para Linux
 Gym Rerun, mapas, equipes e estratégias do Red com atualização do guia.
EOF
pkg=POKEGIO-Linux-x86_64
dpkg-deb --root-owner-group -Zxz --build "$dir/deb" "out/$pkg.deb"
dpkg-deb --contents "out/$pkg.deb"

mkdir -p "$dir/rpmbuild"/{BUILD,BUILDROOT,RPMS,SOURCES,SPECS,SRPMS}
cat > "$dir/pokegio.spec" <<EOF
Name: pokegio
Version: $v
Release: 1
Summary: Guia flutuante de PokeMMO para Linux
License: Other
URL: https://github.com/rodezin12/POKEGIO
Requires: gtk3, webkit2gtk4.1 >= 2.40, ca-certificates

%description
Gym Rerun, mapas, equipes e estratégias do Red com atualização do guia.

%install
mkdir -p "%{buildroot}"
cp -a "%{payloadroot}/usr" "%{buildroot}/"

%files
/usr/bin/pokegio
/$icon
/$desktop
EOF
rpmbuild -bb --define "_topdir $dir/rpmbuild" --define "payloadroot $dir/root" "$dir/pokegio.spec"
cp "$dir"/rpmbuild/RPMS/x86_64/pokegio-"$v"-*.rpm "out/$pkg.rpm"
rpm -qpl "out/$pkg.rpm"
rpm -qpR "out/$pkg.rpm"

portable="$dir/portable/POKEGIO"
install -Dm755 "$dir/pokegio" "$portable/POKEGIO"
cp dist/POKEGIO.html "$portable/"
cat > "$portable/LEIA-ME.txt" <<EOF
POKEGIO $v para Linux x86_64

Extraia a pasta e abra POKEGIO. Se necessário, permita a execução nas propriedades do arquivo.
O programa usa GTK 3 e WebKitGTK 4.1. O instalador DEB ou RPM resolve essas dependências.
Sem esses componentes, abra POKEGIO.html no navegador. O navegador usa um progresso separado.

Arraste a barra superior para mover e as bordas para redimensionar.
Fixar pede ao sistema que mantenha a janela acima das demais.
Use − para recolher e clique no ícone para restaurar. No Wayland, a posição e a sobreposição dependem do ambiente gráfico.
Atualizar instala a nova versão do guia sem reinstalar a janela.
https://github.com/rodezin12/POKEGIO/releases
EOF
tar -czf "out/$pkg.tar.gz" --owner=0 --group=0 -C "$dir/portable" POKEGIO
tar -tvzf "out/$pkg.tar.gz"
(cd out && sha256sum "$pkg".{deb,rpm,tar.gz} > SHA256SUMS-Linux.txt && sha256sum -c SHA256SUMS-Linux.txt)
