# Creates an OpenCPN Plugin Manager tarball from the verified Windows x86 build.
[CmdletBinding()]
param(
    [string]$SourceDll = (Join-Path $PSScriptRoot 'incoming\signalk-route-sender\build-win32\Release\signalk_route_sender_pi.dll')
)

$ErrorActionPreference = 'Stop'
$packageDir = Join-Path $PSScriptRoot 'incoming\signalk-route-sender\package'
$version = '0.5.7'
$stageName = "SignalKRouteSender-v$version-msvc-wx32-10.0.26100-x86"
$stageDir = Join-Path $packageDir $stageName
$pluginDir = Join-Path $stageDir 'plugins'
$pluginDataDir = Join-Path $pluginDir 'signalk_route_sender_pi'
$targetDll = Join-Path $pluginDir 'signalk_route_sender_pi.dll'
$metadataPath = Join-Path $stageDir 'metadata.xml'
$helpDir = Join-Path $PSScriptRoot 'incoming\signalk-route-sender\assets'
$helpFiles = @('DE', 'NL', 'GB', 'FR') | ForEach-Object {
    Join-Path $helpDir "SignalKRouteSender_Hilfe_$_.txt"
}
$tarballPath = Join-Path $packageDir "SignalKRouteSender-v$version`_msvc-wx32-10.0.26100-x86.tar.gz"

if (-not (Test-Path -LiteralPath $SourceDll -PathType Leaf)) {
    throw "Built plugin DLL not found: $SourceDll"
}
$binary = [IO.File]::ReadAllBytes($SourceDll)
if ($binary.Length -lt 64 -or [BitConverter]::ToUInt16($binary, 0) -ne 0x5A4D) {
    throw "Invalid Windows DLL: $SourceDll"
}
$peOffset = [BitConverter]::ToInt32($binary, 0x3C)
if ($peOffset -lt 0 -or $peOffset -gt ($binary.Length - 6) -or
    [BitConverter]::ToUInt32($binary, $peOffset) -ne 0x4550 -or
    [BitConverter]::ToUInt16($binary, ($peOffset + 4)) -ne 0x014C) {
    throw "The plugin DLL is not Windows x86 (32-bit): $SourceDll"
}
foreach ($helpFile in $helpFiles) {
    if (-not (Test-Path -LiteralPath $helpFile -PathType Leaf)) {
        throw "Plugin help file not found: $helpFile"
    }
}

New-Item -ItemType Directory -Force -Path $pluginDir | Out-Null
New-Item -ItemType Directory -Force -Path $pluginDataDir | Out-Null
Copy-Item -LiteralPath $SourceDll -Destination $targetDll -Force
Copy-Item -LiteralPath $helpFiles -Destination $pluginDataDir -Force

$metadata = @"
<?xml version="1.0" encoding="UTF-8"?>
<plugin version="1">
  <name>Signal K Route Sender</name>
  <version>v$version</version>
  <release>0</release>
  <summary>Send OpenCPN routes to Signal K</summary>
  <api-version>1.21</api-version>
  <open-source>yes</open-source>
  <author>Signal K Route Sender</author>
  <source></source>
  <info-url></info-url>
  <description>Transfers OpenCPN routes to Signal K.</description>
  <target>msvc-wx32</target>
  <target-version>10.0.26100</target-version>
  <target-arch>x86</target-arch>
  <tarball-url></tarball-url>
  <tarball-checksum></tarball-checksum>
</plugin>
"@
[IO.File]::WriteAllText($metadataPath, $metadata, [Text.UTF8Encoding]::new($false))

$tar = Get-Command 'tar.exe' -ErrorAction Stop
& $tar.Source -czf $tarballPath -C $packageDir $stageName
if ($LASTEXITCODE -ne 0) {
    throw "tar.exe failed to create the plugin package (exit code $LASTEXITCODE)."
}

Write-Host "Created OpenCPN Plugin Manager package: $tarballPath"
