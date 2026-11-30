[CmdletBinding()]
param(
    [string]$Target = 'pi@openplotter'
)

$ErrorActionPreference = 'Stop'
if ($Target -notmatch '^[A-Za-z0-9_][A-Za-z0-9_-]*@[A-Za-z0-9][A-Za-z0-9.-]*$') {
    throw 'Ziel im Format benutzer@hostname oder benutzer@IPv4-Adresse angeben.'
}

$source = Join-Path $PSScriptRoot 'incoming\signalk-route-sender'
$tar = (Get-Command 'tar.exe' -ErrorAction Stop).Source
$scp = (Get-Command 'scp.exe' -ErrorAction Stop).Source
$manifest = Get-Content -LiteralPath (Join-Path $source 'CMakeLists.txt') -Raw
if ($manifest -notmatch 'project\(signalk_route_sender VERSION (\d+\.\d+\.\d+) LANGUAGES CXX\)') {
    throw 'Versionsnummer des Route Senders konnte nicht gelesen werden.'
}
$version = $Matches[1]
$files = @(
    'CMakeLists.txt', 'LICENSE', 'README.md', 'Build-RouteSender-Raspi.sh',
    'src/route_sender_pi.cpp', 'src/sender_translations.h', 'assets/route-sender-icon.png',
    'opencpn-libs/api-21/CMakeLists.txt', 'opencpn-libs/api-21/ocpn_plugin.h'
)
foreach ($language in @('DE', 'NL', 'GB', 'FR')) {
    $files += "assets/SignalKRouteSender_Hilfe_$language.txt"
}
foreach ($file in $files) {
    if (-not (Test-Path -LiteralPath (Join-Path $source $file) -PathType Leaf)) {
        throw "Quelldatei fehlt: $file"
    }
}

$output = Join-Path $source 'package'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$archive = Join-Path $output "SignalKRouteSender-$version-source.tar.gz"
& $tar -czf $archive -C $source @files
if ($LASTEXITCODE -ne 0) { throw "Quellarchiv konnte nicht erstellt werden: $archive" }

$filename = Split-Path -Leaf $archive
$remote = "${Target}:"
& $scp $archive $remote
if ($LASTEXITCODE -ne 0) {
    throw "Transfer an $Target fehlgeschlagen. Das Quellarchiv liegt hier: $archive"
}
Write-Host "Quellarchiv im Home-Verzeichnis von $Target abgelegt: $filename"
