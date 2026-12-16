# LTC_WeatherRoute_Importer

With Météo-France AROME selected, choose precipitation (mm), total cloud cover (%) or relative humidity at 2 m (%) before requesting a new forecast. These fields come from the same SP1 files as the wind. Precipitation is the total for the source accumulation period, not an hourly rate. A dash indicates a missing value. Existing saved runs are unchanged.

AROME test: reads GRIB2 headers and one matching 10 m U/V pair via HTTP ranges. Requires partial responses and a decodable wind forecast. The 8 MiB sample limit includes headers. Full SP1 downloads still have a 96 MiB per-file limit.

The Route dropdown shows transfer dates and times when available. For weather runs that use raster files, the Saved Weather Run dropdown shows the size of the raster data used. The details show the filenames and whether new data was transferred. Page 3 shows the download time or, for older files, the file date.

**See what weather to expect when you reach each waypoint.** This Signal K app calculates your arrival time along the route and shows the forecast for those times. It can use your boat’s instruments, polar data and tidal current predictions to refine the ETA.

[![Waypoint weather, arrival times and onboard wind weighting](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/route-forecast.png)](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/route-forecast.png)

## Import a route

| Source | How to use it |
|---|---|
| **OpenCPN** | For direct transfer, install **Signal K Route Sender 0.5.7**. It uses your configured Signal K connection and can send one or several routes. Release packages are provided for OpenCPN 5.14.2 on Windows 32-bit and Raspberry Pi with Debian 12 ARM64. [OpenCPN packages on GitHub](https://github.com/SignalKuser/LTC_Ocpn_Route_Importer/releases) |
| **qtVlm** | Enable the qtVlm receiver on page 3 and send routes or GRIB files through **Data Exchanger**. Imported routes appear under **Signal K**. |
| **Signal K** | Choose a route sent directly from OpenCPN or qtVlm. |
| **Freeboard** | Click **Add route**, find a route on the Signal K server and confirm. This browser remembers the selected route by its ID. |
| **AvNav** | Configure the AvNav address including port on **page 3 below qtVlm**, or in the **Signal K plugin configuration**. On page 1, select **AvNav** as the route source. The app reads saved routes directly from AvNav. |
| **GPX** | Use **GPX (Win)** to select files on the device running your browser, including Windows or Android or **GPX (Pi)** to open files from a folder on the Signal K Pi. The Pi also lists GPX tracks received directly from qtVlm. If a file contains several routes or tracks, choose the one you want. |

## Weather along the route

The header shows UTC and the device time with its UTC offset. Arrival times and forecasts use the browser’s local time by default. Choose UTC beside Help to display those times in UTC.

Choose a weather provider or select **Own GRIB file**. The table shows the forecast at each waypoint’s estimated arrival time, including wind, temperature and air pressure. Select **Additional forecast data** to request fields offered by the chosen provider. **Additional table columns** controls which of those fields appear in the table.

Supported sources include **Open-Meteo, MET Norway, SMHI, DWD ICON, KNMI and FMI HARMONIE, DMI HARMONIE DINI, KMI ALARO, Météo-France AROME, ECMWF IFS, Met Office UKV and NOAA GFS**. The provider menu shows coverage and grid spacing where available. With Open-Meteo selected, you can also request marine forecast data.

**Saved weather runs** can be reopened offline. You can also evaluate a GRIB file already stored on the Pi without downloading a new forecast.

## Waypoint weather over time: page 2

1. On page 1, select a route and click a waypoint name or number in the route table.
2. Click **Waypoint weather over time** below the route name. The button is disabled until a waypoint is selected.
3. On page 2, check the route name and highlighted waypoint number. Select a separate **Provider:** for this waypoint. This selection does not change page 1. For a local GRIB, also choose a saved file.
4. Click **Download waypoint weather** or **Evaluate GRIB**. Nothing is fetched or restored automatically when the page opens or a provider is selected.
5. After a successful request, dates and times run left to right and parameters and their units run down the table. Click a time column to highlight it; click again to clear it. Use **Update waypoint weather** to request the data again.

No old route or point data and no successful retrieval timestamp appear before an explicit request. Changing the waypoint, provider or GRIB clears the results. A failure shows its error without a success date. **Retrieved** means the explicit request completed at that time; it is not the model run time. The service or Pi may reuse existing model grids. Local GRIBs show their evaluation time instead. Column headings show actual forecast dates and local times. Missing values are **—**.

This is a forecast for one waypoint. It does not change route progress, ETA or active navigation and is not saved as a forecast run for the entire route. All extra fields supported by the source in the app are requested. Atmospheric and marine data are combined only at equal forecast timestamps. Offline, saved requests can be opened and local GRIBs evaluated with the required Pi tools; a new online forecast cannot be retrieved offline.

To the right of the provider, **Retrieved weather** lists requests stored on the Pi for that waypoint and provider, with their original retrieval date and time. Select a saved request explicitly to display it, including offline. Successful new requests are added to this list.

The top-right status shows download size and the current file's percentage when its total size is known. Unknown totals and processing show **— %**, without invented progress. Preparation, processing, saving, completion and error messages appear there as well. Completion shows 100 %. Existing model grids may be reused without another raw-data download.

## How the ETA is calculated

- **Onboard data** can contribute GPS position, speed over ground, speed through water and measured wind. A planned speed is available for planning.
- **Polar data** estimates boat speed from wind strength and the angle to the course. The app supports LTC JSON polars and `twa/tws` CSV polars.
- **Onboard wind reach** controls how far measured wind influences the ETA. Its weight tapers with distance and elapsed time, and the table shows the share of onboard and forecast wind at each waypoint.
- **Tidal currents** can be calculated from local `HARMONIC` and `.IDX` file pairs. With the current option enabled, the app can use a different station or dataset for each waypoint.

The route summary shows total route distance, remaining distance, estimated time to finish and average speed. It also gives the distance and bearing from your GPS position to the next waypoint.

## Requirements

Signal K ARM64

For GRIB or NetCDF evaluation, read **Additional Installations** in the app help.

## Install on Signal K

1. Open the **Signal K Appstore** and search for `signalk-route-weather`.
2. Install the package, restart Signal K and enable the plugin.
3. Open **LTC_WeatherRoute_Importer** under **Webapps**.

For an offline installation, use the `.tgz` package and the PowerShell installer from the GitHub release. GRIB decoding on the Pi requires `libeccodes-tools`. DWD raster downloads also use `bzip2`, and the Met Office UKV NetCDF option requires `python3-gdal`. Page 3 shows the provider setup and any required API keys. [GitHub releases](https://github.com/SignalKuser/LTC_Ocpn_Route_Importer/releases)

The app and its built-in help are available in English, German, Dutch and French.

## More screenshots

### Waypoint weather over time – page 2

[![Waypoint weather with provider, saved requests and time columns](https://cdn.jsdelivr.net/npm/signalk-route-weather@1.1.50/public/assets/screenshots/waypoint-weather.png)](https://cdn.jsdelivr.net/npm/signalk-route-weather@1.1.50/public/assets/screenshots/waypoint-weather.png)

### Route sources and ETA settings

[![Route sources and ETA settings](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/eta-settings.png)](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/eta-settings.png)

### Weather provider selection

[![Weather provider selection](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/weather-providers.png)](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/weather-providers.png)

### Stored raster data and qtVlm GRIB import

[![Stored raster data and qtVlm GRIB import](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/qtvlm-grib-import.png)](https://raw.githubusercontent.com/SignalKuser/LTC_Ocpn_Route_Importer/fa9be95fd9078c22742e7725a1ba0037c9d1ef52/docs/screenshots/qtvlm-grib-import.png)

