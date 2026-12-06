'use strict'

const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { requireResponse, readDownload } = require('./grib-forecast')

const MAX_SAMPLE_BYTES = 8 * 1024 * 1024

async function checkRasterSample(sample) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ltc-weather-check-'))
  const signal = AbortSignal.timeout(60000)
  let bytes = 0
  let reached = false
  let endpoint
  function sizeError() {
    return new Error('Raster sample exceeds the test limit')
  }
  async function read(url, source, range) {
    const target = new URL(url)
    endpoint = target.origin + target.pathname
    if (range && range.length > MAX_SAMPLE_BYTES - bytes) throw sizeError()
    const end = range && range.start + range.length - 1
    const response = await fetch(url, { signal, headers: range ? { Range: `bytes=${range.start}-${end}` } : {} })
    try {
      requireResponse(response, source)
      if (range && (response.status !== 206 || !response.headers.get('content-range')?.startsWith(`bytes ${range.start}-${end}/`))) {
        throw new Error(`${source} did not return the requested byte range`)
      }
      if (response.headers.get('content-type')?.startsWith('text/html')) throw new Error(`${source} returned HTML instead of raster data`)
      reached = true
      const limit = Math.min(range?.length ?? MAX_SAMPLE_BYTES, MAX_SAMPLE_BYTES - bytes)
      if (Number(response.headers.get('content-length')) > limit) throw sizeError()
      let data
      try {
        data = await readDownload(response, (count) => { bytes += count }, limit)
      } catch (error) {
        if (bytes > MAX_SAMPLE_BYTES) throw sizeError()
        throw error
      }
      if (range && data.length !== range.length) throw new Error(`${source} returned an incomplete byte range`)
      return data
    } finally {
      if (!response.body?.locked) await response.body?.cancel().catch(() => {})
    }
  }
  async function save(name, data) {
    const filename = path.join(directory, name)
    await fs.writeFile(filename, data)
    return filename
  }
  try {
    const records = await sample({ directory, read, save })
    return { reached, endpoint, bytes, records }
  } catch (error) {
    return { reached, endpoint, bytes, records: [], error: error.message, statusCode: error.statusCode }
  } finally {
    await fs.rm(directory, { recursive: true, force: true })
  }
}

module.exports = { checkRasterSample, MAX_SAMPLE_BYTES }
