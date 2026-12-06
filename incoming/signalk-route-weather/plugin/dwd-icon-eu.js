'use strict'

const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const { parseForecasts } = require('./grib-forecast')

const run = promisify(execFile)
const source = 'DWD ICON-EU'
const radians = Math.PI / 180
const minDot = Math.cos(15 / 6371)
const fieldNames = new Map([
  ['10u', '10u'], ['u10', '10u'], ['u', '10u'],
  ['10v', '10v'], ['v10', '10v'], ['v', '10v'],
  ['2t', '2t'], ['t2m', '2t'], ['t', '2t'],
  ['msl', 'msl'], ['prmsl', 'msl'], ['pmsl', 'msl'],
  ['10fg', '10fg'], ['fg', '10fg'], ['gust', '10fg'], ['vmax_10m', '10fg'], ['vmax10m', '10fg'],
  ['tcc', 'tcc'], ['clct', 'tcc']
])
// ecCodes 2.28 can print the indexed value directly after the short name.
const pointField = new RegExp(
  `^(\\d{8})\\s+(\\d{1,4})\\s+(${[...fieldNames.keys()].join('|')})\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)$`, 'i'
)
let cached

function gridSignature(bytes) {
  const end = bytes.length - 4
  if (end > 16 && bytes[7] === 2 && bytes.readBigUInt64BE(8) === BigInt(bytes.length)) {
    for (let offset = 16; offset + 5 <= end;) {
      const length = bytes.readUInt32BE(offset)
      if (length < 5 || offset + length > end) break
      if (bytes[offset + 4] === 3 && length >= 35 && bytes.readUInt16BE(offset + 12) === 101) {
        return bytes.subarray(offset, offset + length).toString('hex')
      }
      offset += length
    }
  }
  throw Object.assign(new Error(`${source} returned an invalid native grid`), { statusCode: 502 })
}

function unitVector(lat, lon) {
  const phi = lat * radians
  const lambda = lon * radians
  return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)]
}

function parseCoordinates(output) {
  const arrays = []
  function collect(value) {
    if (value?.key === 'values' && Array.isArray(value.value)) {
      arrays.push(value.value)
    } else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) collect(child)
    }
  }
  collect(JSON.parse(output))
  const [latitudes, longitudes] = arrays
  if (arrays.length !== 2 || !latitudes.length || latitudes.length !== longitudes.length) {
    throw new Error(`${source} has no matching latitude and longitude grids`)
  }
  const points = new Float64Array(latitudes.length * 3)
  for (let i = 0; i < latitudes.length; i++) {
    const lat = latitudes[i]
    const lon = longitudes[i]
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || lon < -180 || lon > 360) {
      throw new Error(`${source} returned invalid grid coordinates`)
    }
    points.set(unitVector(lat, lon), i * 3)
  }
  return points
}

function nearestIndex(points, lat, lon) {
  const [x, y, z] = unitVector(lat, lon)
  let bestDot = -Infinity
  let bestIndex = -1
  for (let i = 0; i < points.length; i += 3) {
    const dot = x * points[i] + y * points[i + 1] + z * points[i + 2]
    if (dot > bestDot) {
      bestDot = dot
      bestIndex = i / 3
    }
  }
  if (bestDot < minDot) throw new Error(`${source} does not cover this waypoint`)
  return bestIndex
}

async function loadCoordinates(filename) {
  try {
    const { stdout } = await run('grib_dump', ['-j', '-d', '-w', 'count=1/2', filename], {
      timeout: 60000,
      maxBuffer: 80 * 1024 * 1024
    })
    return parseCoordinates(stdout)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    throw Object.assign(new Error(`${source} requires grib_dump on the Signal K Pi (Debian package: libeccodes-tools)`), { statusCode: 503 })
  }
}

async function readPoint(filename, index) {
  const { stdout } = await run('grib_get', [
    '-p', 'validityDate:i,validityTime:i,shortName:s',
    '-i', String(index), filename
  ], { timeout: 45000, maxBuffer: 512 * 1024 })
  const fields = stdout.split(/\r?\n/).flatMap((line) => {
    const match = pointField.exec(line.trim())
    if (!match) return []
    const [, date, time, name, value] = match
    return [`${date} ${time} ${fieldNames.get(name.toLowerCase())} ${value}`]
  })
  return parseForecasts(fields.join('\n'), source)
}

async function readDwdForecast(filename, lat, lon, onFile) {
  if (cached?.filename !== filename) {
    const entry = { filename, points: new Map() }
    entry.coordinates = loadCoordinates(filename).catch((error) => {
      if (cached === entry) cached = undefined
      throw error
    })
    cached = entry
  }
  const { coordinates, points } = cached
  const index = nearestIndex(await coordinates, lat, lon)
  if (!points.has(index)) {
    if (points.size >= 128) points.delete(points.keys().next().value)
    const records = readPoint(filename, index).catch((error) => {
      if (points.get(index) === records) points.delete(index)
      throw error
    })
    points.set(index, records)
  }
  const records = await points.get(index)
  onFile?.(filename)
  return records
}

module.exports = { gridSignature, nearestIndex, parseCoordinates, readDwdForecast }
