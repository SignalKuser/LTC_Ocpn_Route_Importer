# Source code

This repository contains the Signal K app **1.1.52** and the OpenCPN
Route Sender **0.5.7**.

- [Signal K app](incoming/signalk-route-weather/): server plugin, web app,
  translated help, screenshots and automated tests.
- [OpenCPN Route Sender](incoming/signalk-route-sender/): active C++ source,
  CMake project and plugin assets.
- [Licenses](LICENSING.md): MIT for the Signal K app; GPL-2.0-or-later for the
  OpenCPN sender.

## Get the source

```sh
git clone --recurse-submodules https://github.com/SignalKuser/LTC_Ocpn_Route_Importer.git
cd LTC_Ocpn_Route_Importer
```

For an existing clone, run `git submodule update --init --recursive`.
GitHub's automatic ZIP download does not include submodule contents.
The OpenCPN libraries are pinned to upstream commit
`8544820e9ea678877437f800ff9b5607752af276`.

## Signal K app

Requires Node.js 18 or later. Run the included tests from the repository root:

```sh
npm --prefix incoming/signalk-route-weather test
```

Create an npm package from its source directory:

```sh
cd incoming/signalk-route-weather
npm pack
```

Install the resulting package in the Signal K server's configuration directory,
then restart Signal K. See the app's README for configuration and system tools
required by individual weather providers.

## OpenCPN Route Sender

The Route Sender was tested with OpenCPN 5.14.2 and wxWidgets 3.2 on
Windows x86 and Raspberry Pi with Debian 12 ARM64.
Building requires CMake 3.16 or later, a C++17 compiler, wxWidgets (core,
base and net), libcurl development files and the pinned OpenCPN API submodule.
On Windows all dependencies must match the x86 target and compiler runtime.

Run the Windows build scripts from the repository root:

```powershell
.\Get-RouteSender-Win32Downloads.ps1
.\Install-RouteSender-Win32Tools.ps1
.\Build-RouteSender-Win32.ps1
```

On Debian 12 ARM64, inspect the installed OpenCPN target before building:

```sh
cd incoming/signalk-route-sender
bash Build-RouteSender-Raspi.sh --inspect
bash Build-RouteSender-Raspi.sh --install-deps
bash Build-RouteSender-Raspi.sh debian-arm64:12
```

Use the target shown in OpenCPN's catalogue settings if it differs from the
example. Both build scripts create an archive that can be imported in the
OpenCPN Plugin Manager.
