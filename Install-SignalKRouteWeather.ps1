[CmdletBinding()]
param(
    [string]$TargetAddress,
    [string]$TargetUser,
    [ValidateRange(1, 65535)]
    [int]$SshPort,
    [ValidateSet('Offline', 'Online')]
    [string]$Mode,
    [string]$SignalKDirectory,
    [string]$PackagePath
)

$ErrorActionPreference = 'Stop'

$defaultPackage = ''
if (-not $PackagePath) {
    $packages = @(Get-ChildItem -LiteralPath $PSScriptRoot -Filter 'signalk-route-weather-*.tgz' -File)
    $project = Join-Path $PSScriptRoot 'incoming\signalk-route-weather'
    $manifestPath = Join-Path $project 'package.json'
    if ($packages.Count -eq 1) {
        $defaultPackage = $packages[0].FullName
    } elseif ($packages.Count -gt 1) {
        $parentManifest = Join-Path (Split-Path -Parent $PSScriptRoot) 'package.json'
        if (Test-Path -LiteralPath $parentManifest -PathType Leaf) {
            $manifest = Get-Content -Raw -LiteralPath $parentManifest | ConvertFrom-Json
            if ($manifest.name -eq 'signalk-route-weather') {
                $candidate = Join-Path $PSScriptRoot "signalk-route-weather-$($manifest.version).tgz"
                if (Test-Path -LiteralPath $candidate -PathType Leaf) { $defaultPackage = $candidate }
            }
        }
    } elseif ($packages.Count -eq 0 -and (Test-Path -LiteralPath $manifestPath -PathType Leaf)) {
        $manifest = Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json
        $candidate = Join-Path (Join-Path $project 'package') "signalk-route-weather-$($manifest.version).tgz"
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { $defaultPackage = $candidate }
    }
}
if (-not $PSBoundParameters.ContainsKey('PackagePath')) {
    $prompt = 'Pfad zur Plugin-Datei (.tgz)'
    if ($defaultPackage) { $prompt += " [$defaultPackage]" }
    $PackagePath = Read-Host $prompt
}
if (-not $PackagePath.Trim()) { $PackagePath = $defaultPackage }
$PackagePath = $PackagePath.Trim().Trim('"')
if (-not $PackagePath) {
    throw 'Gib den Paketpfad an oder lege genau ein signalk-route-weather-*.tgz neben das Skript.'
}

if (-not (Test-Path -LiteralPath $PackagePath -PathType Leaf)) {
    throw "Plugin-Paket nicht gefunden: $PackagePath. Erstelle das Paket mit Create-SignalKRouteWeatherPackage.ps1 oder gib es mit -PackagePath an."
}
$PackagePath = (Resolve-Path -LiteralPath $PackagePath).Path
$PackageName = Split-Path -Leaf $PackagePath
if ($PackageName -notmatch '^signalk-route-weather-(\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?)\.tgz$') {
    throw "Unerwarteter Paketname: $PackageName"
}
$PackageVersion = $Matches[1]

if (-not $PSBoundParameters.ContainsKey('TargetAddress')) {
    $TargetAddress = Read-Host 'IP-Adresse oder Hostname des Raspberry Pi'
}
if (-not $PSBoundParameters.ContainsKey('TargetUser')) {
    $TargetUser = Read-Host 'SSH-Benutzer [pi]'
    if (-not $TargetUser.Trim()) { $TargetUser = 'pi' }
}
if (-not $PSBoundParameters.ContainsKey('SshPort')) {
    $enteredPort = (Read-Host 'SSH-Port [22]').Trim()
    $SshPort = 22
    if ($enteredPort -and (-not [int]::TryParse($enteredPort, [ref]$SshPort) -or $SshPort -lt 1 -or $SshPort -gt 65535)) {
        throw 'Der SSH-Port muss zwischen 1 und 65535 liegen.'
    }
}
if (-not $PSBoundParameters.ContainsKey('Mode')) {
    $choice = (Read-Host 'Installationsmodus [1 = Offline, 2 = Online, Standard 1]').Trim()
    switch ($choice) {
        { $_ -in @('', '1', 'offline') } { $Mode = 'Offline' }
        { $_ -in @('2', 'online') } { $Mode = 'Online' }
        default { throw 'Waehle 1 fuer Offline oder 2 fuer Online.' }
    }
}
if (-not $PSBoundParameters.ContainsKey('SignalKDirectory')) {
    $SignalKDirectory = Read-Host 'Signal-K-Verzeichnis auf dem Pi [automatisch]'
}

$TargetAddress = $TargetAddress.Trim() -replace '^\[(.+)\]$', '$1'
$TargetUser = $TargetUser.Trim()
$ScpHost = $TargetAddress
if ($TargetAddress.Contains(':')) {
    $addressParts = $TargetAddress -split '%', 2
    $parsedAddress = $null
    if (-not [System.Net.IPAddress]::TryParse($addressParts[0], [ref]$parsedAddress) -or
        $parsedAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetworkV6 -or
        ($addressParts.Count -eq 2 -and $addressParts[1] -notmatch '^[A-Za-z0-9_.-]+$')) {
        throw 'Ungueltige IPv6-Adresse.'
    }
    $ScpHost = "[$TargetAddress]"
} elseif ($TargetAddress -notmatch '^[A-Za-z0-9][A-Za-z0-9.-]*$') {
    throw 'Gib eine IP-Adresse oder einen Hostnamen ohne Protokoll und ohne Port ein.'
}
if ($TargetUser -notmatch '^[A-Za-z0-9_][A-Za-z0-9_.-]*$') {
    throw 'Ungueltiger SSH-Benutzername.'
}

function Quote-ShellArgument([string]$Value) {
    return "'" + $Value.Replace("'", ('{0}"{0}"{0}' -f [char]39)) + "'"
}

$SignalKDirectory = $SignalKDirectory.Trim()
if (-not $SignalKDirectory) {
    $detectDirectory = @'
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const configKeys = ['SIGNALK_NODE_CONDFIG_DIR', 'SIGNALK_NODE_CONFIG_DIR']

function readProcess(pid, file) {
  try { return fs.readFileSync('/proc/' + pid + '/' + file, 'utf8').split('\0') }
  catch (error) {
    if (['ENOENT', 'EACCES', 'EPERM'].includes(error.code)) return []
    throw error
  }
}

function configDirectory(candidate) {
  if (!candidate || !path.isAbsolute(candidate)) return null
  const manifest = path.join(candidate, 'package.json')
  try {
    const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'))
    if (pkg.name === 'signalk-server-config' || fs.existsSync(path.join(candidate, 'settings.json'))) return fs.realpathSync(candidate)
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code)) throw error
  }
  return null
}

const services = new Set()
const unresolved = new Set()
for (const scope of [[], ['--user']]) {
  for (const unit of ['signalk.service', 'signalk-server.service']) {
    const result = spawnSync('systemctl', [...scope, 'show', unit, '-p', 'LoadState', '-p', 'MainPID', '-p', 'WorkingDirectory', '-p', 'User'], { encoding: 'utf8', timeout: 3000 })
    if (result.status !== 0) continue
    const fields = Object.fromEntries(result.stdout.trim().split('\n').map(line => [line.split('=', 1)[0], line.slice(line.indexOf('=') + 1)]))
    if (fields.LoadState !== 'loaded') continue
    const pid = Number(fields.MainPID)
    const env = pid > 0 ? readProcess(pid, 'environ') : []
    const args = pid > 0 ? readProcess(pid, 'cmdline') : []
    const envValue = key => env.find(value => value.startsWith(key + '='))?.slice(key.length + 1)
    const envPath = configKeys.map(envValue).find(Boolean)
    const option = args.findIndex(value => value === '-c' || value.startsWith('-c='))
    const cliPath = option < 0 ? '' : args[option] === '-c' ? args[option + 1] : args[option].slice(3)
    const configured = envPath || cliPath
    const workingDirectory = fields.WorkingDirectory || '/'
    const serviceHome = envValue('HOME') || (scope.length || fields.User === process.env.USER ? process.env.HOME : null)
    const directory = configured ? configDirectory(path.resolve(workingDirectory, configured))
      : configDirectory(workingDirectory) || (serviceHome && configDirectory(path.join(serviceHome, '.signalk')))
    if (directory) services.add(directory)
    else if (pid > 0 || configured) unresolved.add(unit)
  }
}

if (services.size > 1 || unresolved.size) {
  console.error('Signal-K-Verzeichnis nicht eindeutig ermittelbar. Gib den Pfad im Installer an.')
  process.exit(5)
}
const configured = configKeys.map(key => process.env[key]).find(Boolean)
const directory = [...services][0] || (configured ? configDirectory(path.resolve(configured)) : configDirectory(path.join(process.env.HOME || '/', '.signalk')))
if (!directory) {
  console.error('Kein Signal-K-Verzeichnis gefunden. Gib den Pfad im Installer an.')
  process.exit(5)
}
console.log(directory)
'@
    $DirectoryAssignment = 'directory=$(node -e ' + (Quote-ShellArgument $detectDirectory) + ')'
    $DirectoryMessage = 'echo "Signal-K-Verzeichnis automatisch erkannt: $PWD"'
} elseif ($SignalKDirectory -eq '~') {
    $DirectoryAssignment = 'directory="$HOME"'
} elseif ($SignalKDirectory.StartsWith('~/')) {
    $DirectoryAssignment = 'directory="$HOME"/' + (Quote-ShellArgument $SignalKDirectory.Substring(2))
} elseif ($SignalKDirectory.StartsWith('/')) {
    $DirectoryAssignment = 'directory=' + (Quote-ShellArgument $SignalKDirectory)
} else {
    throw 'Gib das Signal-K-Verzeichnis als absoluten Pfad oder als Pfad ab ~/ an.'
}
if ($SignalKDirectory) { $DirectoryMessage = 'echo "Signal-K-Verzeichnis aus Eingabe: $PWD"' }

$scp = Get-Command scp -CommandType Application -ErrorAction Stop
$ssh = Get-Command ssh -CommandType Application -ErrorAction Stop
$SshOptions = @('-o', 'ConnectTimeout=10', '-o', 'ServerAliveInterval=10', '-o', 'ServerAliveCountMax=3')
$Remote = "$TargetUser@$TargetAddress"
$ScpRemote = "$TargetUser@$ScpHost"
$StagedName = ".signalk-route-weather-$([guid]::NewGuid().ToString('N')).tgz"
$NpmOptions = '--no-audit --no-fund'
$Timeout = '300s'
if ($Mode -eq 'Offline') {
    $NpmOptions = "--offline --ignore-scripts $NpmOptions"
    $Timeout = '120s'
}

Write-Host "Kopiere $PackageName nach $Remote (SSH-Port $SshPort) ..."
& $scp.Source @SshOptions -P $SshPort $PackagePath "${ScpRemote}:$StagedName"
if ($LASTEXITCODE -ne 0) {
    throw "Kopieren nach $Remote fehlgeschlagen (Exitcode $LASTEXITCODE)."
}

$Staged = '"$HOME/' + $StagedName + '"'
$Archive = '"$HOME/' + $PackageName + '"'
$VersionCheck = 'require("./node_modules/signalk-route-weather/package.json").version'
$command = @(
    ('mv -f -- {0} {1}' -f $Staged, $Archive)
    '{ command -v node >/dev/null && command -v npm >/dev/null && command -v timeout >/dev/null || { echo "Missing node, npm or timeout on the Pi" >&2; exit 3; }; }'
    $DirectoryAssignment
    '{ cd -- "$directory" || { echo "Signal K directory not accessible: $directory" >&2; exit 2; }; }'
    $DirectoryMessage
    '{ test -w . || { echo "Signal K directory not writable for this SSH user: $PWD" >&2; exit 2; }; }'
    'echo "Plugin-Ziel: $PWD/node_modules/signalk-route-weather"'
    ("timeout --kill-after=5s $Timeout npm install $NpmOptions $Archive")
    ('installed=$(node -p {0})' -f (Quote-ShellArgument $VersionCheck))
    ('{{ test "$installed" = {0} || {{ echo "Unexpected installed plugin version: $installed" >&2; exit 4; }}; }}' -f (Quote-ShellArgument $PackageVersion))
    'echo "Installierte Plugin-Paketversion: $installed"'
) -join ' && '

# Send one ASCII argument so Windows PowerShell and PowerShell 7 preserve the remote shell quoting.
$encodedCommand = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($command))
Write-Host "Installiere auf $Remote im Modus $Mode ..."
& $ssh.Source @SshOptions -p $SshPort $Remote "printf %s $encodedCommand | base64 -d | sh"
$InstallExitCode = $LASTEXITCODE
if ($InstallExitCode -in @(124, 137)) {
    throw "Die Installation hat das Zeitlimit erreicht. Das Paket wurde bereits auf $Remote kopiert."
}
if ($InstallExitCode -ne 0) {
    throw "Installation auf $Remote fehlgeschlagen (Exitcode $InstallExitCode). Siehe SSH- oder npm-Ausgabe oben."
}

Write-Output 'Installation abgeschlossen. Signal K neu starten und die Webapp neu laden.'
