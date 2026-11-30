[CmdletBinding()]
param(
    [string]$DownloadDirectory = (Join-Path $PSScriptRoot 'win32-tools\downloads')
)

$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot 'incoming\signalk-route-sender'
$toolDirectory = Join-Path $PSScriptRoot 'win32-tools'
$build = Join-Path $project 'build-win32'
$apiRevision = '8544820e9ea678877437f800ff9b5607752af276'
$api = Join-Path $project 'opencpn-libs'
$wx = Join-Path $toolDirectory 'wxWidgets-3.2.8-win32'
$wxLibraries = Join-Path $wx 'lib\vc14x_dll'
$curlSource = Join-Path $toolDirectory 'curl-8.14.1'
$curlInstall = Join-Path $toolDirectory 'curl-install-win32'
$cmakePath = Join-Path $toolDirectory 'cmake-3.31.12-windows-x86_64\bin\cmake.exe'
$tar = (Get-Command 'tar.exe' -ErrorAction Stop).Source
$generator = 'Visual Studio 17 2022'

function Get-DownloadedFile([string]$Name) {
    $file = Join-Path $DownloadDirectory $Name
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "Datei fehlt: $file. Zuerst Get-RouteSender-Win32Downloads.ps1 ausfuehren."
    }
    return $file
}

function Expand-BuildArchive([string]$Name, [string]$Destination) {
    $archive = Get-DownloadedFile $Name
    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    & $tar -xf $archive -C $Destination
    if ($LASTEXITCODE -ne 0) { throw "Archiv konnte nicht entpackt werden: $archive" }
}

function Invoke-BuildCMake([string[]]$Arguments) {
    & $cmakePath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "CMake beendet mit Fehlercode $LASTEXITCODE." }
}

$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$installation = $null
if (Test-Path -LiteralPath $vswhere -PathType Leaf) {
    $installation = & $vswhere -latest -products '*' -version '[17.0,18.0)' -requires `
        Microsoft.VisualStudio.Component.VC.Tools.x86.x64 `
        Microsoft.VisualStudio.Component.Windows11SDK.26100 -property installationPath
}
if (-not $installation) {
    throw 'Visual Studio 2022 C++ x86 und Windows SDK 26100 fehlen. Zuerst Install-RouteSender-Win32Tools.ps1 ausfuehren.'
}

if (-not (Test-Path -LiteralPath $cmakePath -PathType Leaf)) {
    Expand-BuildArchive 'cmake-3.31.12-windows-x86_64.zip' $toolDirectory
}
if (-not (Test-Path -LiteralPath (Join-Path $api 'api-21\CMakeLists.txt') -PathType Leaf)) {
    Expand-BuildArchive "opencpn-libs-$apiRevision.zip" $toolDirectory
    $apiExtracted = Join-Path $toolDirectory "opencpn-libs-$apiRevision"
    New-Item -ItemType Directory -Path $api -Force | Out-Null
    Copy-Item -Path (Join-Path $apiExtracted '*') -Destination $api -Recurse -Force
}
$apiImport = Join-Path $api 'api-21\msvc-wx32\opencpn.lib'
if (-not (Test-Path -LiteralPath $apiImport -PathType Leaf)) {
    throw "Die Win32-Importbibliothek der OpenCPN-API fehlt: $apiImport"
}
if (-not (Test-Path -LiteralPath (Join-Path $wx 'include\wx\wx.h') -PathType Leaf)) {
    Expand-BuildArchive 'wxWidgets-3.2.8-headers.7z' $wx
}
if (-not (Test-Path -LiteralPath (Join-Path $wxLibraries 'mswu\wx\setup.h') -PathType Leaf)) {
    Expand-BuildArchive 'wxMSW-3.2.8_vc14x_Dev.7z' $wx
}
foreach ($file in @($cmakePath, (Join-Path $wx 'include\wx\wx.h'), (Join-Path $wxLibraries 'mswu\wx\setup.h'))) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Build-Datei fehlt nach dem Entpacken: $file" }
}

$curlConfig = Join-Path $curlInstall 'lib\cmake\CURL\CURLConfig.cmake'
if (-not (Test-Path -LiteralPath $curlConfig -PathType Leaf)) {
    if (-not (Test-Path -LiteralPath (Join-Path $curlSource 'CMakeLists.txt') -PathType Leaf)) {
        Expand-BuildArchive 'curl-8.14.1.zip' $toolDirectory
    }
    $curlBuild = Join-Path $toolDirectory 'curl-build-win32'
    Invoke-BuildCMake @(
        '-S', $curlSource, '-B', $curlBuild, '-G', $generator, '-A', 'Win32',
        "-DCMAKE_GENERATOR_INSTANCE=$installation", "-DCMAKE_INSTALL_PREFIX=$curlInstall",
        '-DBUILD_SHARED_LIBS=OFF', '-DBUILD_STATIC_LIBS=ON', '-DBUILD_CURL_EXE=OFF',
        '-DBUILD_TESTING=OFF', '-DBUILD_LIBCURL_DOCS=OFF', '-DBUILD_MISC_DOCS=OFF',
        '-DHTTP_ONLY=ON', '-DCURL_USE_SCHANNEL=ON', '-DCURL_USE_OPENSSL=OFF',
        '-DCURL_USE_LIBPSL=OFF', '-DCURL_ZLIB=OFF', '-DCURL_BROTLI=OFF', '-DCURL_ZSTD=OFF',
        '-DUSE_NGHTTP2=OFF', '-DUSE_LIBIDN2=OFF', '-DCURL_DISABLE_LDAP=ON'
    )
    Invoke-BuildCMake @('--build', $curlBuild, '--config', 'Release', '--parallel')
    Invoke-BuildCMake @('--install', $curlBuild, '--config', 'Release')
}
if (-not (Test-Path -LiteralPath $curlConfig -PathType Leaf)) {
    throw "CMake-Konfiguration der lokalen x86-curl-Bibliothek fehlt: $curlConfig"
}

Invoke-BuildCMake @(
    '-S', $project, '-B', $build, '-G', $generator, '-A', 'Win32',
    "-DCMAKE_GENERATOR_INSTANCE=$installation", "-DwxWidgets_ROOT_DIR=$wx",
    "-DwxWidgets_LIB_DIR=$wxLibraries", '-DwxWidgets_CONFIGURATION=mswu',
    '-DwxWidgets_USE_STATIC=OFF', "-DCURL_DIR=$(Split-Path -Parent $curlConfig)"
)
Invoke-BuildCMake @('--build', $build, '--config', 'Release', '--target', 'signalk_route_sender_pi', '--parallel')
& (Join-Path $PSScriptRoot 'Create-RouteSender-PluginTarball.ps1')
