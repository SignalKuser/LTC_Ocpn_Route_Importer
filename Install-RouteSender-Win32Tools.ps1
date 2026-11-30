[CmdletBinding()]
param(
    [string]$DownloadDirectory = (Join-Path $PSScriptRoot 'win32-tools\downloads')
)

$ErrorActionPreference = 'Stop'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$components = @(
    'Microsoft.VisualStudio.Component.VC.Tools.x86.x64'
    'Microsoft.VisualStudio.Component.Windows11SDK.26100'
)

if (Test-Path -LiteralPath $vswhere -PathType Leaf) {
    $installation = & $vswhere -latest -products '*' -version '[17.0,18.0)' -requires $components -property installationPath
    if ($installation) {
        Write-Host "Visual Studio 2022 mit den benoetigten C++-Komponenten ist vorhanden: $installation"
        return
    }
}

$setup = Join-Path $DownloadDirectory 'vs_buildtools.exe'
if (-not (Test-Path -LiteralPath $setup -PathType Leaf)) {
    throw 'vs_buildtools.exe fehlt. Zuerst Get-RouteSender-Win32Downloads.ps1 ausfuehren.'
}
$signature = Get-AuthenticodeSignature -LiteralPath $setup
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation') {
    throw "Die Microsoft-Signatur der Installationsdatei konnte nicht bestaetigt werden: $setup"
}

$arguments = @('--passive', '--norestart', '--wait', '--add', 'Microsoft.VisualStudio.Workload.VCTools')
foreach ($component in $components) {
    $arguments += @('--add', $component)
}
if (Test-Path -LiteralPath $vswhere -PathType Leaf) {
    $existing = & $vswhere -latest -products '*' -version '[17.0,18.0)' -property installationPath
    if ($existing) {
        $arguments = @('modify', '--installPath', ('"' + $existing + '"')) + $arguments
    }
}
# This is the interactive installer explicitly started by the user.
$process = Start-Process -FilePath $setup -ArgumentList $arguments -Verb RunAs -PassThru -Wait
if ($process.ExitCode -eq 3010 -or $process.ExitCode -eq 1641) {
    Write-Host 'Installation abgeschlossen. Bitte Windows neu starten, bevor du den Build startest.'
} elseif ($process.ExitCode -ne 0) {
    throw "Visual Studio Setup beendet mit Code $($process.ExitCode)."
} else {
    Write-Host 'Visual Studio Build Tools installiert. Jetzt Build-RouteSender-Win32.ps1 ausfuehren.'
}
