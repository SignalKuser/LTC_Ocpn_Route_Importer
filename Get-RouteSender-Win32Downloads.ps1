[CmdletBinding()]
param(
    [string]$DownloadDirectory = (Join-Path $PSScriptRoot 'win32-tools\downloads')
)

$ErrorActionPreference = 'Stop'
$downloads = @(
    @{ Name = 'vs_buildtools.exe'; Url = 'https://aka.ms/vs/17/release/vs_buildtools.exe' }
    @{ Name = 'cmake-3.31.12-windows-x86_64.zip'; Url = 'https://github.com/Kitware/CMake/releases/download/v3.31.12/cmake-3.31.12-windows-x86_64.zip' }
    @{ Name = 'opencpn-libs-8544820e9ea678877437f800ff9b5607752af276.zip'; Url = 'https://github.com/OpenCPN/opencpn-libs/archive/8544820e9ea678877437f800ff9b5607752af276.zip' }
    @{ Name = 'wxWidgets-3.2.8-headers.7z'; Url = 'https://github.com/wxWidgets/wxWidgets/releases/download/v3.2.8/wxWidgets-3.2.8-headers.7z'; Sha1 = '86a2c99b4e9608b7cfc0b59e0f5a6d200a9d2541' }
    @{ Name = 'wxMSW-3.2.8_vc14x_Dev.7z'; Url = 'https://github.com/wxWidgets/wxWidgets/releases/download/v3.2.8/wxMSW-3.2.8_vc14x_Dev.7z'; Sha1 = '65112a99d3e253796081d1ec80df294290403398' }
    @{ Name = 'curl-8.14.1.zip'; Url = 'https://curl.se/download/curl-8.14.1.zip' }
)

function Assert-DownloadFile([string]$Path, [string]$Sha1) {
    if ((Get-Item -LiteralPath $Path).Length -eq 0) {
        throw "Die Datei ist leer: $Path"
    }
    if ($Sha1 -and (Get-FileHash -LiteralPath $Path -Algorithm SHA1).Hash -ne $Sha1) {
        throw "Die Datei stimmt nicht mit der wxWidgets-Pruefsumme ueberein: $Path"
    }
}

New-Item -ItemType Directory -Path $DownloadDirectory -Force | Out-Null
foreach ($item in $downloads) {
    $destination = Join-Path $DownloadDirectory $item.Name
    if (Test-Path -LiteralPath $destination -PathType Leaf) {
        Assert-DownloadFile $destination $item.Sha1
        Write-Host "Bereits vorhanden: $($item.Name)"
        continue
    }

    Write-Host "Lade $($item.Name) herunter ..."
    $partial = "$destination.download"
    try {
        Invoke-WebRequest -Uri $item.Url -OutFile $partial -ErrorAction Stop
    } catch {
        throw "Download fehlgeschlagen: $($item.Name). $($_.Exception.Message)"
    }
    Assert-DownloadFile $partial $item.Sha1
    Move-Item -LiteralPath $partial -Destination $destination
}

Write-Host "Downloads liegen in: $DownloadDirectory"
