#!/usr/bin/env bash
set -euo pipefail

project=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
version=$(sed -nE 's/^project\(signalk_route_sender VERSION ([0-9]+\.[0-9]+\.[0-9]+) LANGUAGES CXX\)$/\1/p' "$project/CMakeLists.txt")
build="$project/build-raspi-arm64"

fail() {
    printf '%s\n' "$*" >&2
    exit 1
}

installed() {
    local status
    status=$(dpkg-query -W -f='${db:Status-Status}' "$1" 2>/dev/null) && [[ $status == installed ]]
}

check_platform() {
    [[ $(dpkg --print-architecture) == arm64 ]] || fail 'Dieses Skript ist fuer Debian ARM64 vorgesehen.'
    . /etc/os-release
    [[ $ID == debian && $VERSION_ID == 12 ]] || fail 'Dieses Skript ist fuer Debian 12 vorgesehen.'
    installed opencpn || fail 'Das native OpenCPN-Paket fehlt.'
}

missing_dependencies() {
    local package
    for package in build-essential cmake pkg-config libwxgtk3.2-dev; do
        if ! installed "$package"; then printf '%s\n' "$package"; fi
    done
    if ! installed libcurl4-openssl-dev && ! installed libcurl4-gnutls-dev && ! installed libcurl4-nss-dev; then
        printf '%s\n' libcurl4-openssl-dev
    fi
}

inspect() {
    dpkg-query -W -f='OpenCPN: ${Version} (${Architecture})\n' opencpn
    if [[ ${OPENCPN_COMPAT_TARGET:-} ]]; then
        printf 'OPENCPN_COMPAT_TARGET: %s\n' "$OPENCPN_COMPAT_TARGET"
    fi
    local directory
    for directory in "$HOME/.opencpn" "${XDG_CONFIG_HOME:-$HOME/.config}/opencpn"; do
        if [[ -f "$directory/opencpn.conf" ]]; then
            grep -E '^CompatOS=|^CompatOsVersion=' "$directory/opencpn.conf" || true
        fi
        if [[ -f "$directory/opencpn.log" ]]; then
            grep -E 'Host: init: abi:' "$directory/opencpn.log" | tail -n 1 || true
        fi
    done
    printf 'wxWidgets-Laufzeit von OpenCPN:\n'
    ldd /usr/bin/opencpn | grep -E 'libwx.*core' || true
    printf 'Fehlende Build-Pakete:\n'
    missing_dependencies
}

check_platform
if [[ ${1:-} == --inspect ]]; then
    inspect
    exit 0
fi
if [[ ${1:-} == --install-deps ]]; then
    mapfile -t packages < <(missing_dependencies)
    if (( ${#packages[@]} )); then
        sudo apt-get update
        sudo apt-get install --no-install-recommends "${packages[@]}"
    else
        printf 'Alle benoetigten Build-Pakete sind vorhanden.\n'
    fi
    exit 0
fi

[[ $# -eq 1 && $1 =~ ^(debian|ubuntu)(-wx32)?-arm64:[0-9]+(\.[0-9]+)*$ ]] ||
    fail 'Aufruf: bash Build-RouteSender-Raspi.sh <OpenCPN-Ziel>:<Zielversion>. Ziel unter OpenCPN > Optionen > Plugins in den Katalog-Einstellungen ablesen.'
target=${1%:*}
target_version=${1#*:}

missing=$(missing_dependencies)
[[ -z $missing ]] || fail "Build-Pakete fehlen: $missing. Zuerst dieses Skript mit --install-deps ausfuehren."
[[ $version ]] || fail 'Version konnte nicht aus CMakeLists.txt gelesen werden.'
[[ -f "$project/opencpn-libs/api-21/ocpn_plugin.h" ]] || fail 'OpenCPN-API-Header fehlt im Quellarchiv.'

wx_core_soname() {
    LC_ALL=C readelf -d "$1" | sed -nE 's/.*Shared library: \[(libwx_[^]]*core-[^]]+)\].*/\1/p'
}

host_wx=$(wx_core_soname /usr/bin/opencpn)
[[ $host_wx == libwx_gtk3u_core-3.2.so.* ]] ||
    fail "OpenCPN verwendet eine abweichende wxWidgets-Laufzeit: ${host_wx:-unbekannt}"

cmake -S "$project" -B "$build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$build" --parallel 2

library="$build/libsignalk_route_sender_pi.so"
[[ -f $library ]] || fail "Gebautes Plugin fehlt: $library"
LC_ALL=C readelf -h "$library" | grep -qE 'Machine:[[:space:]]+AArch64' ||
    fail 'Das gebaute Plugin hat nicht die Architektur AArch64.'
plugin_wx=$(wx_core_soname "$library")
[[ $plugin_wx == "$host_wx" ]] ||
    fail "wxWidgets-Bibliothek passt nicht: Plugin $plugin_wx, OpenCPN $host_wx"
dependencies=$(ldd "$library")
if [[ $dependencies == *'not found'* ]]; then fail "$dependencies"; fi

stage=$(mktemp -d "$build/package.XXXXXXXX")
trap 'rm -r -- "$stage"' EXIT
name="SignalKRouteSender-v$version-$target-$target_version"
destination="$stage/$name"
libdir="$destination/usr/lib/opencpn"
datadir="$destination/usr/share/opencpn/plugins/signalk_route_sender_pi"
mkdir -p -- "$libdir" "$datadir"
install -m 755 -- "$library" "$libdir/"
for language in DE NL GB FR; do
    install -m 644 -- "$project/assets/SignalKRouteSender_Hilfe_$language.txt" "$datadir/"
done

cat > "$destination/metadata.xml" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plugin version="1">
  <name>Signal K Route Sender</name>
  <version>v$version</version>
  <release>0</release>
  <summary>Send OpenCPN routes to Signal K</summary>
  <api-version>1.21</api-version>
  <open-source>yes</open-source>
  <author>Signal K Route Sender</author>
  <source>https://github.com/SignalKuser/LTC_Ocpn_Route_Importer</source>
  <target>$target</target>
  <target-version>$target_version</target-version>
  <target-arch>arm64</target-arch>
</plugin>
EOF

archive="$project/SignalKRouteSender-v${version}_$target-$target_version.tar.gz"
tar -czf "$archive.tmp" -C "$stage" "$name"
mv -- "$archive.tmp" "$archive"
printf 'OpenCPN-Paket: %s\n' "$archive"
