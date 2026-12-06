'use strict'

const assert = require('node:assert/strict')
const childProcess = require('node:child_process')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')
const { promisify } = require('node:util')

function message(gridId, fieldId) {
  const grib = Buffer.alloc(55)
  grib.write('GRIB')
  grib[7] = 2
  grib.writeBigUInt64BE(BigInt(grib.length), 8)
  grib.writeUInt32BE(35, 16)
  grib[20] = 3
  grib.writeUInt32BE(2, 22)
  grib.writeUInt16BE(101, 28)
  grib[35] = gridId
  grib[4] = fieldId
  grib.write('7777', 51)
  return grib
}

test('ICON-EU pairs the native grid with the forecast and reuses the saved file', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'dwd-icon-eu-'))
  t.after(() => fs.rm(directory, { recursive: true, force: true }))
  const calls = []
  const execFile = childProcess.execFile
  childProcess.execFile = async () => {}
  t.after(() => { childProcess.execFile = execFile })
  childProcess.execFile[promisify.custom] = async (command, args) => {
    calls.push({ command, args })
    let stdout = 'ecCodes'
    if (command === 'grib_dump') {
      assert.equal(args[3], 'count=1/2')
      stdout = JSON.stringify({ messages: [[{ key: 'values', value: [52, 53] }], [{ key: 'values', value: [5, 6] }]] })
    }
    if (command === 'grib_get' && args.includes('-i')) {
      assert.equal(args[3], '1')
      stdout = [
        '20261206 900 tlat40.2971',
        '20261206 900 tlon63.838',
        '20261206 1200 10u-3.07705',
        '20261206 1200 10v-1.72942',
        '20261206 1200 2t278.855',
        '20261206 1200 prmsl102660',
        '20261206 1200 VMAX_10M5.52496',
        '20261206 1200 CLCT88.2871',
        '20261206 1500 10u -3.08519',
        '20261206 1500 10v -1.51558'
      ].join('\n')
    }
    return { stdout, stderr: '' }
  }

  const { gridSignature, nearestIndex, parseCoordinates } = require('../plugin/dwd-icon-eu')
  const { fetchRegionalForecast, sampleRegionalRaster } = require('../plugin/regional-grib')
  const { checkRasterSample } = require('../plugin/raster-sample')
  assert.notEqual(gridSignature(message(1, 0)), gridSignature(message(2, 0)))
  assert.throws(() => gridSignature(message(1, 0).subarray(0, 40)), /invalid native grid/)
  const points = parseCoordinates(JSON.stringify([
    { key: 'values', value: [53] }, { key: 'values', value: [359.99] }
  ]))
  assert.equal(nearestIndex(points, 53, -0.01), 0)
  assert.throws(() => nearestIndex(points, 50, 0), /does not cover/)

  const files = []
  const supportedFields = ['CLAT', 'CLON', 'U_10M', 'V_10M']
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = new URL(input)
    const [, field, step] = url.pathname.match(/^\/weather\/nwp\/v1\/m\/icon-eu\/p\/([A-Z0-9_]+)\/r\/\d{4}-\d{2}-\d{2}T\d{2}%3A00\/s\/(.*)$/)
    const fieldId = supportedFields.indexOf(field)
    if (fieldId < 0) return new Response(null, { status: 404 })
    if (!step) {
      const hours = fieldId < 2 ? [0] : Array.from({ length: 20 }, (_, i) => i * 3)
      return new Response(hours.map((hour) => `<a href="PT${String(hour).padStart(3, '0')}H00M.grib2">GRIB2</a>`).join('\n'))
    }
    files.push(field)
    return new Response(message(1, fieldId))
  })

  let downloaded = 0
  const saved = []
  const forecast = () => fetchRegionalForecast('dwd-grib', directory, 53, 6, '', (bytes) => { downloaded += bytes }, [], (file) => saved.push(file))
  const records = await forecast()
  assert.equal(records.length, 2)
  assert.equal(records[0].date, '2026-12-06T12:00:00Z')
  assert.equal(records[0].wind.speed, Math.hypot(-3.07705, -1.72942))
  assert.equal(records[0].wind.gust, 5.52496)
  assert.equal(records[0].outside.temperature, 278.855)
  assert.equal(records[0].outside.pressure, 102660)
  assert.equal(records[0].extras.cloud, 88.2871)
  assert.ok(downloaded > 0)
  assert.deepEqual(files.slice(0, 2), ['CLAT', 'CLON'])
  const file = await fs.readFile(saved[0])
  assert.deepEqual([file[4], file[59]], [0, 1])
  const initialBytes = downloaded
  assert.deepEqual(await forecast(), records)
  assert.equal(saved[1], saved[0])
  assert.equal(downloaded, initialBytes)
  assert.equal(calls.filter(({ command }) => command === 'grib_dump').length, 1)
  assert.equal(calls.filter(({ args }) => args.includes('-i')).length, 1)

  files.length = 0
  const check = await checkRasterSample((sample) => sampleRegionalRaster('dwd-grib', 53, 6, '', sample))
  assert.equal(check.reached, true)
  assert.equal(check.bytes, 4 * 55)
  assert.deepEqual(files, ['CLAT', 'CLON', 'U_10M', 'V_10M'])
  assert.equal(check.records[0].wind.speed, records[0].wind.speed)
  const sampleFile = calls.findLast(({ command }) => command === 'grib_dump').args.at(-1)
  await assert.rejects(fs.stat(sampleFile), { code: 'ENOENT' })
})
