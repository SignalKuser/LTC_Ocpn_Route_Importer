'use strict'

const { finishRasterDownload } = require('./raster-file')

const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { requireResponse, requireGribTool, readDownload, readForecast, readGrid, parseForecasts } = require('./grib-forecast')
const { gridSignature, readDwdForecast } = require('./dwd-icon-eu')

const hour = 3600000
const megabyte = 1024 * 1024
const pending = new Map()
const listings = new Map()
const knmiRoot = 'https://api.dataplatform.knmi.nl/open-data/v1/datasets/harmonie_arome_cy43_p1/versions/1.0/files'
const kmiRoot = 'https://opendata.meteo.be/ftp/forecasts/alaro_40l/'
const dwdRoot = 'https://opendata.dwd.de/weather/nwp/v1/m/icon-eu/p/'
const franceRoot = 'https://meteofrance-pnt.s3.rbx.io.cloud.ovh.net/'
const kmiFields = { '10U': '10u', '10V': '10v', '2T': '2t', MSLP: 'msl' }

function failure(message, statusCode) {
  return Object.assign(new Error(message), { statusCode })
}

async function metadata(url, source, headers, json = false) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) })
  requireResponse(response, source)
  const body = (await readDownload(response, null, 4 * megabyte)).toString('utf8')
  return json ? JSON.parse(body) : body
}

function recentListing(key, load) {
  const saved = listings.get(key)
  if (saved && saved.expires > Date.now()) return saved.promise
  const promise = load().catch((error) => {
    listings.delete(key)
    throw error
  })
  listings.set(key, { expires: Date.now() + 5 * 60000, promise })
  return promise
}

function hrefs(html) {
  return Array.from(html.matchAll(/href=["']([^"']+)["']/gi), (match) => match[1])
}

async function download(url, source, signal, onBytes, limit = 64 * megabyte, headers) {
  const response = await fetch(url, { signal, headers })
  requireResponse(response, source)
  return readDownload(response, onBytes, limit)
}

function validateGrib(bytes, source) {
  if (bytes.length < 16 || bytes.toString('ascii', 0, 4) !== 'GRIB' || bytes.toString('ascii', bytes.length - 4) !== '7777') {
    throw failure(`${source} did not return a complete GRIB file`, 502)
  }
  return bytes
}

async function cachedGrid(directory, name, build) {
  const filename = path.join(directory, name)
  if (!pending.has(filename)) {
    const promise = (async () => {
      const existing = await fs.stat(filename).catch((error) => {
        if (error.code !== 'ENOENT') throw error
        return null
      })
      if (existing?.isFile() && existing.size > 0) return filename
      await fs.mkdir(directory, { recursive: true })
      const temporary = path.join(directory, `${randomUUID()}.part`)
      try {
        await build(temporary, AbortSignal.timeout(170000))
        await finishRasterDownload(temporary, filename)
        return filename
      } finally {
        await fs.rm(temporary, { force: true })
      }
    })().finally(() => pending.delete(filename))
    pending.set(filename, promise)
  }
  return pending.get(filename)
}

async function appendGrids(filename, files, load, source, batchSize = 3, allowMissing = true) {
  if (!files.length) throw failure(`${source} has no forecast files for the selected run`, 502)
  let written = 0
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = await Promise.allSettled(files.slice(i, i + batchSize).map(load))
    const failed = batch.find((result) => result.status === 'rejected' && (!allowMissing || ![404, 410].includes(result.reason.statusCode)))
    if (failed) throw failed.reason
    for (const result of batch) {
      if (result.status !== 'fulfilled') continue
      await fs.appendFile(filename, validateGrib(result.value, source))
      written++
    }
  }
  if (!written) throw failure(`${source} has no available forecast files for the selected run`, 502)
}

function runStamp(time) {
  return new Date(time).toISOString().slice(0, 13).replace(/[-T]/g, '')
}

function firstForecastHour(runTime) {
  return Math.max(0, Math.floor((Date.now() - runTime) / (3 * hour)) * 3)
}

async function dwdPlan(cloud) {
  const source = 'DWD ICON-EU'
  const latest = Math.floor((Date.now() - 4 * hour) / (3 * hour)) * 3 * hour
  const parameters = ['CLAT', 'CLON', 'U_10M', 'V_10M', 'T_2M', 'PMSL', 'VMAX_10M']
  if (cloud) parameters.push('CLCT')
  for (let attempt = 0; attempt < 3; attempt++) {
    const time = latest - attempt * 3 * hour
    const stamp = runStamp(time)
    const runTime = encodeURIComponent(new Date(time).toISOString().slice(0, 16))
    const catalogues = await Promise.all(parameters.map(async (param) => {
      const folder = `${dwdRoot}${param}/r/${runTime}/s/`
      try {
        const listing = hrefs(await metadata(folder, source))
        return new Map(listing.flatMap((name) => {
          const match = name.match(/^PT(\d{3})H00M\.grib2$/)
          return match ? [[Number(match[1]), new URL(name, folder)]] : []
        }))
      } catch (error) {
        if (error.statusCode === 404) return new Map()
        throw error
      }
    }))
    const start = firstForecastHour(time)
    const [latitudes, longitudes, ...forecast] = catalogues
    const [u, v] = forecast
    const steps = [...u.keys()].filter((step) => v.has(step) && step % 3 === 0 && step >= start && step <= start + 48)
    if (!latitudes.has(0) || !longitudes.has(0) || steps.length < 3) continue
    const fields = steps.flatMap((step) => forecast.flatMap((catalogue) => catalogue.has(step) ? [catalogue.get(step)] : []))
    return { stamp, files: [latitudes.get(0), longitudes.get(0), ...fields], windFiles: [u.get(steps[0]), v.get(steps[0])] }
  }
  throw failure(`${source} has no recent complete run`, 502)
}

async function fetchDwd(directory, lat, lon, onBytes, cloud, onFile) {
  const source = 'DWD ICON-EU'
  const key = cloud ? 'dwd-icon-eu-native-cloud' : 'dwd-icon-eu-native'
  const plan = await recentListing(key, () => dwdPlan(cloud))
  const filename = await cachedGrid(directory, `${key}-${plan.stamp}.grib2`, (temporary, signal) => {
    let expectedGrid
    return appendGrids(temporary, plan.files, async (url) => {
      const bytes = await download(url, source, signal, onBytes, 8 * megabyte)
      const signature = gridSignature(validateGrib(bytes, source))
      expectedGrid ??= signature
      if (signature !== expectedGrid) throw failure(`${source} returned fields on different grids`, 502)
      return bytes
    }, source, 3, false)
  })
  return readDwdForecast(filename, lat, lon, onFile)
}

function gfsRun() {
  const cycle = Math.floor((Date.now() - 6 * hour) / (6 * hour)) * 6 * hour
  const stamp = runStamp(cycle)
  return { stamp, firstStep: firstForecastHour(cycle) }
}

function gfsFileUrl(stamp, step, cloud) {
  const day = stamp.slice(0, 8)
  const cycleHour = stamp.slice(-2)
  const url = new URL('https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl')
  url.search = new URLSearchParams({
    dir: `/gfs.${day}/${cycleHour}/atmos`,
    file: `gfs.t${cycleHour}z.pgrb2.0p25.f${String(step).padStart(3, '0')}`,
    lev_10_m_above_ground: 'on', lev_2_m_above_ground: 'on', lev_mean_sea_level: 'on', lev_surface: 'on',
    var_UGRD: 'on', var_VGRD: 'on', var_TMP: 'on', var_PRMSL: 'on', var_GUST: 'on'
  })
  if (cloud) {
    url.searchParams.set('lev_entire_atmosphere', 'on')
    url.searchParams.set('var_TCDC', 'on')
  }
  return url
}

async function fetchGfs(directory, latitude, longitude, onBytes, cloud, onFile) {
  const source = 'NOAA GFS'
  const { stamp, firstStep } = gfsRun()
  const steps = Array.from({ length: 25 }, (_, index) => firstStep + index * 3)
  const filename = await cachedGrid(directory, `noaa-gfs025-${cloud ? 'cloud-' : ''}${stamp}.grib2`, (temporary, signal) =>
    appendGrids(temporary, steps, (step) => download(gfsFileUrl(stamp, step, cloud), source, signal, onBytes, 16 * megabyte), source, 2))
  return readForecast(filename, latitude, longitude, source, onFile)
}

async function kmiPlan() {
  const source = 'KMI ALARO'
  return recentListing('kmi', async () => {
    const runs = hrefs(await metadata(kmiRoot, source)).filter((name) => /^\d{10}\/$/.test(name)).sort().reverse()
    for (const candidate of runs.slice(0, 4)) {
      const listing = hrefs(await metadata(kmiRoot + candidate, source))
      const stamp = candidate.slice(0, -1)
      if (Object.keys(kmiFields).every((field) => listing.includes(kmiFilename(stamp, field)))) return stamp
    }
    throw failure(`${source} has no complete run`, 502)
  })
}

function kmiFilename(stamp, field) {
  return `alaro40l_${stamp}_${field}.grb`
}

async function fetchKmi(directory, lat, lon, onBytes, onFile) {
  const source = 'KMI ALARO'
  const stamp = await kmiPlan()
  return readKmiForecast(async (field) => {
    const name = kmiFilename(stamp, field)
    return cachedGrid(directory, name, async (temporary, signal) => {
      const bytes = await download(`${kmiRoot}${stamp}/${name}`, source, signal, onBytes)
      await fs.writeFile(temporary, validateGrib(bytes, source))
    })
  }, lat, lon, onFile)
}

async function readKmiForecast(fileForField, lat, lon, onFile, fields = kmiFields) {
  const outputs = []
  for (const [field, code] of Object.entries(fields)) {
    const filename = await fileForField(field)
    const text = await readGrid(filename, lat, lon, 'shortName:s')
    if (text.trim()) onFile?.(filename)
    outputs.push(text.replace(/^(\s*\d{8}\s+\d{1,4}\s+)\S+/gm, (_match, dateAndTime) => dateAndTime + code))
  }
  return parseForecasts(outputs.join('\n'), 'KMI ALARO')
}

async function readRange(url, start, size, source, signal, onBytes) {
  const end = start + size - 1
  const response = await fetch(url, { headers: { Range: `bytes=${start}-${end}` }, signal })
  requireResponse(response, source)
  if (response.status !== 206 || !response.headers.get('Content-Range')?.startsWith(`bytes ${start}-${end}/`)) {
    await response.body?.cancel()
    throw failure(`${source} did not return the requested archive range`, 502)
  }
  const bytes = await readDownload(response, onBytes, size)
  if (bytes.length !== size) throw failure(`${source} returned an incomplete archive range`, 502)
  return bytes
}

async function knmiTarEntries(read, select) {
  const entries = []
  let offset = 0
  for (let i = 0; i < 256; i++) {
    const header = await read(offset, 512)
    if (header.every((byte) => byte === 0)) return entries
    const name = header.toString('utf8', 0, 100).split('\0', 1)[0].split('/').at(-1)
    const sizeText = header.toString('ascii', 124, 136).replace(/\0/g, '').trim()
    const size = /^[0-7]+$/.test(sizeText) ? Number.parseInt(sizeText, 8) : NaN
    if (!Number.isSafeInteger(size) || size > 128 * megabyte) throw failure('KNMI HARMONIE returned an invalid archive entry', 502)
    const match = name.match(/^HA43_N20_(\d{12})_(\d{3})([0-5]\d)_GB$/)
    if (match && size > 0) {
      const entry = { stamp: match[1], leadMinutes: Number(match[2]) * 60 + Number(match[3]), start: offset + 512, size }
      if (select?.(entry)) return [entry]
      entries.push(entry)
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  throw failure('KNMI HARMONIE archive contains too many entries', 502)
}

async function knmiArchive(apiKey) {
  const source = 'KNMI HARMONIE'
  if (!apiKey) throw failure('KNMI requires an Open Data API key. Save it on page 3.', 409)
  const headers = { Authorization: apiKey }
  return recentListing('knmi', async () => {
    const data = await metadata(`${knmiRoot}?maxKeys=10&orderBy=filename&sorting=desc`, source, headers, true)
    const filename = data.files?.find((file) => /^HARM43_V1_P1_\d{10}\.tar$/i.test(file.filename))?.filename
    if (!filename) throw failure(`${source} did not list a forecast archive`, 502)
    return filename
  })
}

async function knmiDownloadUrl(name, apiKey) {
  const source = 'KNMI HARMONIE'
  const { temporaryDownloadUrl } = await metadata(`${knmiRoot}/${encodeURIComponent(name)}/url`, source, { Authorization: apiKey }, true)
  if (!temporaryDownloadUrl || new URL(temporaryDownloadUrl).protocol !== 'https:') throw failure(`${source} did not return a secure download URL`, 502)
  return temporaryDownloadUrl
}

async function fetchKnmi(directory, lat, lon, apiKey, onBytes, onFile) {
  const source = 'KNMI HARMONIE'
  const name = await knmiArchive(apiKey)
  const filename = await cachedGrid(directory, `knmi-${name}.grb`, async (temporary, signal) => {
    const temporaryDownloadUrl = await knmiDownloadUrl(name, apiKey)
    const entries = await knmiTarEntries((offset, size) => readRange(temporaryDownloadUrl, offset, size, source, signal, onBytes))
    if (!entries.length) throw failure(`${source} archive contains no HARMONIE forecast files`, 502)
    const stamp = entries[0].stamp
    const start = knmiStart(stamp)
    const selected = entries.filter((entry) => entry.stamp === stamp && entry.leadMinutes % 180 === 0 && entry.leadMinutes >= start && entry.leadMinutes <= start + 48 * 60)
    await appendGrids(temporary, selected, (entry) => readRange(temporaryDownloadUrl, entry.start, entry.size, source, signal, onBytes), source, 2)
  })
  return readKnmiForecast(filename, lat, lon, onFile)
}

function knmiStart(stamp) {
  const time = Date.parse(`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(8, 10)}:${stamp.slice(10, 12)}:00Z`)
  return firstForecastHour(time) * 60
}

async function readKnmiForecast(filename, lat, lon, onFile) {
  const output = await readGrid(filename, lat, lon, 'indicatorOfParameter:i,indicatorOfTypeOfLevel:i,level:i,timeRangeIndicator:i', 'indicatorOfParameter=1/11/33/34')
  const fields = { '1:103:0': 'msl', '11:105:2': '2t', '33:105:10': '10u', '34:105:10': '10v' }
  const lines = output.trim().split(/\r?\n/).flatMap((line) => {
    const [date, time, param, type, level, range, value] = line.trim().split(/\s+/)
    const field = fields[`${param}:${type}:${level}`]
    return field && range === '0' ? [`${date} ${time} ${field} ${value}`] : []
  })
  const records = parseForecasts(lines.join('\n'), 'KNMI HARMONIE')
  onFile?.(filename)
  return records
}

async function francePlan() {
  const source = 'Météo-France AROME'
  const latest = Math.floor((Date.now() - 4 * hour) / (3 * hour)) * 3 * hour
  for (let attempt = 0; attempt < 4; attempt++) {
    const time = latest - attempt * 3 * hour
    const stamp = runStamp(time)
    const iso = new Date(time).toISOString().replace('.000', '')
    const prefix = `pnt/${iso}/arome/0025/SP1/`
    const url = new URL(franceRoot)
    url.search = new URLSearchParams({ 'list-type': '2', prefix, 'max-keys': '100' })
    const listing = await metadata(url, source)
    const start = firstForecastHour(time)
    const entries = Array.from(listing.matchAll(/<Key>([^<]+)<\/Key>/g), (match) => match[1])
      .filter((key) => key.startsWith(prefix) && /^[A-Za-z0-9_:/.-]+$/.test(key) && key.endsWith('.grib2'))
      .map((key) => ({ key, step: key.match(/__(\d{2})H__/), range: key.match(/__(\d{2})H(\d{2})H__/) }))
    const hourly = entries.filter(({ step }) => step && Number(step[1]) % 3 === 0 && Number(step[1]) >= start)
    const selected = hourly.length >= 3 ? hourly : entries.filter(({ range }) => range && Number(range[2]) >= start)
    if (selected.length >= 3) return { stamp, files: selected.map(({ key }) => new URL(key, franceRoot)) }
  }
  throw failure(`${source} has no recent surface forecast run`, 502)
}

async function fetchFrance(directory, lat, lon, onBytes, onFile, extras) {
  const source = 'Météo-France AROME'
  if (lat < 37.5 || lat > 55.4 || lon < -12 || lon > 16) throw failure(`Waypoint is outside the ${source} grid`, 422)
  const plan = await recentListing('arome', francePlan)
  const filename = await cachedGrid(directory, `meteo-france-arome-${plan.stamp}.grib2`, (temporary, signal) => appendGrids(temporary, plan.files,
    (url) => download(url, source, signal, onBytes, 96 * megabyte), source, 2))
  if (!extras.length) return readForecast(filename, lat, lon, source, onFile)
  const { parseFrance, keys } = require('./arome-extras')
  const records = parseFrance(await readGrid(filename, lat, lon, keys), extras)
  onFile?.(filename)
  return records
}

async function fetchRegionalForecast(provider, directory, latitude, longitude, apiKey, onBytes, extras = [], onFile) {
  if (provider === 'knmi-grib' && !apiKey) throw failure('KNMI requires an Open Data API key. Save it on page 3.', 409)
  await requireGribTool()
  if (provider === 'dwd-grib') return fetchDwd(directory, latitude, longitude, onBytes, extras.includes('cloud'), onFile)
  if (provider === 'noaa-gfs025') return fetchGfs(directory, latitude, longitude, onBytes, extras.includes('cloud'), onFile)
  if (provider === 'kmi-grib') return fetchKmi(directory, latitude, longitude, onBytes, onFile)
  if (provider === 'knmi-grib') return fetchKnmi(directory, latitude, longitude, apiKey, onBytes, onFile)
  return fetchFrance(directory, latitude, longitude, onBytes, onFile, extras)
}

async function sampleRegionalRaster(provider, lat, lon, apiKey, { read, save }) {
  if (provider === 'dwd-grib') {
    const source = 'DWD ICON-EU'
    const plan = await dwdPlan(false)
    const parts = []
    let expectedGrid
    for (const url of [...plan.files.slice(0, 2), ...plan.windFiles]) {
      const bytes = validateGrib(await read(url, source), source)
      const signature = gridSignature(bytes)
      expectedGrid ??= signature
      if (signature !== expectedGrid) throw failure(`${source} returned fields on different grids`, 502)
      parts.push(bytes)
    }
    return readDwdForecast(await save('icon-eu.grib2', Buffer.concat(parts)), lat, lon)
  }
  if (provider === 'knmi-grib') {
    const source = 'KNMI HARMONIE'
    const name = await knmiArchive(apiKey)
    const url = await knmiDownloadUrl(name, apiKey)
    const [entry] = await knmiTarEntries((start, length) => read(url, source, { start, length }),
      (field) => field.leadMinutes >= knmiStart(field.stamp))
    if (!entry || entry.leadMinutes < knmiStart(entry.stamp)) throw failure(`${source} has no recent archive entry`, 502)
    const bytes = await read(url, source, { start: entry.start, length: entry.size })
    return readKnmiForecast(await save('knmi.grb', validateGrib(bytes, source)), lat, lon)
  }
  if (provider === 'kmi-grib') {
    const source = 'KMI ALARO'
    const stamp = await kmiPlan()
    return readKmiForecast(async (field) => {
      const name = kmiFilename(stamp, field)
      const url = `${kmiRoot}${stamp}/${name}`
      const header = await read(url, source, { start: 0, length: 16 })
      const length = header[7] === 2 ? Number(header.readBigUInt64BE(8)) : header.readUIntBE(4, 3)
      if (header.toString('ascii', 0, 4) !== 'GRIB' || ![1, 2].includes(header[7]) || !Number.isSafeInteger(length) || length < 20) {
        throw failure(`${source} returned an invalid GRIB header`, 502)
      }
      return save(name, validateGrib(await read(url, source, { start: 0, length }), source))
    }, lat, lon, undefined, { '10U': kmiFields['10U'], '10V': kmiFields['10V'] })
  }
  if (provider === 'noaa-gfs025') {
    const source = 'NOAA GFS'
    const { stamp, firstStep } = gfsRun()
    const bytes = await read(gfsFileUrl(stamp, firstStep, false), source)
    return readForecast(await save('gfs.grib2', validateGrib(bytes, source)), lat, lon, source)
  }
  const source = 'Météo-France AROME'
  const plan = await francePlan()
  const bytes = await require('./arome-sample').sampleWind(plan.files[0], source, read)
  return readForecast(await save('arome.grib2', validateGrib(bytes, source)), lat, lon, source)
}

module.exports = { fetchRegionalForecast, sampleRegionalRaster }
