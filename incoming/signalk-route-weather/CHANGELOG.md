# Changelog

## 1.1.62

- Show a UTC clock and the device time with its UTC offset beside Help. Choose device time or UTC for arrival times and forecasts. Move the connection indicator next to the version.

## 1.1.61

Météo-France AROME adds optional precipitation, total cloud cover and 2 m relative humidity. Missing values leave a gap at the affected time. The 8 MiB range-based provider check is retained.

## 1.1.60

AROME provider check uses HTTP byte ranges for matching 10 m wind fields within the existing 8 MiB budget. Full forecasts are unchanged.

## 1.1.59

- List the plugin under Weather in the Signal K App Store.


## 1.1.52

- Saved weather runs show the actual size and names of the raster files used and whether the run required a new download.
- The raster storage list shows the download date and time separately from the model run. Older files display their file date when the original download time is unknown.

## 1.1.51

- The Route dropdown shows the transfer date and time for routes with a Signal K timestamp.
- The Saved Weather Run dropdown now shows the stored file size for each run, including runs saved in earlier versions.
- The help in German, Dutch, British English and French now explains how to request weather after switching routes and what “No new download” means.
- The help covers Route Sender 0.5.7 for Windows (32-bit) and Raspberry Pi (Debian 12, ARM64).
