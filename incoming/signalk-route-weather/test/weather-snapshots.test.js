'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')
const createPlugin = require('../plugin')
const { downloadMetadataSuffix, finishRasterDownload } = require('../plugin/raster-file')

function captureRoutes(plugin) {
  const handlers = new Map()
  const router = { access: () => router }
  for (const method of ['get', 'put', 'post', 'delete']) {
    router[method] = (url, handler) => handlers.set(`${method} ${url}`, handler)
  }
  plugin.registerWithRouter(router)
  return async (route, request) => {
    const response = {
      status(code) { this.statusCode = code; return this },
      json(body) { this.body = body; return this }
    }
    await handlers.get(route)(request, response)
    return response
  }
}

async function startPlugin(context) {
  const temp = await fs.realpath(os.tmpdir())
  const directory = await fs.mkdtemp(path.join(temp, 'route-weather-test-'))
  context.after(async () => {
    assert.equal(path.dirname(await fs.realpath(directory)), temp)
    await fs.rm(directory, { recursive: true })
  })

  const unexpectedError = (message) => assert.fail(message)
  const plugin = createPlugin({
    getDataDirPath: () => directory,
    debug() {},
    error: unexpectedError,
    setPluginStatus() {}
  })
  plugin.start({ qtVlmEnabled: false })
  context.after(() => plugin.stop())
  const request = captureRoutes(plugin)
  return { directory, request }
}

test('saved weather runs report the file size in bytes and stay grouped by route', async (context) => {
  const { directory, request } = await startPlugin(context)
  const older = {
    id: 'older',
    routeId: 'gpx-coast',
    routeName: 'Küstenroute',
    fetchedAt: '2025-01-01T10:00:00Z',
    provider: 'test',
    points: [{ name: 'Écluse' }]
  }
  const olderText = `${JSON.stringify(older, null, 2)}\n`
  const storage = path.join(directory, 'weather-snapshots')
  await fs.writeFile(path.join(storage, 'older.json'), olderText)
  const saved = await request('post /snapshots', {
    body: { routeId: older.routeId, routeName: older.routeName, provider: 'test', points: older.points }
  })
  assert.equal(saved.statusCode, 201)

  const list = await request('get /snapshots', { query: { routeId: older.routeId } })
  assert.equal(list.statusCode, 200)
  assert.deepEqual(list.body.map(({ id }) => id), [saved.body.id, older.id])
  assert.equal(list.body[0].sizeBytes, (await fs.stat(path.join(storage, `${saved.body.id}.json`))).size)
  assert.equal(list.body[1].sizeBytes, Buffer.byteLength(olderText, 'utf8'))
  assert.equal(list.body[1].rasterFiles, undefined)
  assert.equal('points' in list.body[1], false)

  const otherRoute = await request('get /snapshots', { query: { routeId: 'gpx-other' } })
  assert.equal(otherRoute.statusCode, 200)
  assert.deepEqual(otherRoute.body, [])
})

test('raster downloads and older cache files have distinct dates and stay linked to the saved run', async (context) => {
  const { directory, request } = await startPlugin(context)
  const cache = path.join(directory, 'raster-cache')
  await fs.mkdir(cache)
  const previousName = 'knmi-HARM43_V1_P1_2026113010.tar.grb'
  const currentName = 'knmi-HARM43_V1_P1_2026113012.tar.grb'
  const previous = path.join(cache, previousName)
  const current = path.join(cache, currentName)
  const temporary = current + '.part'
  await fs.writeFile(previous, Buffer.alloc(76))
  const recordedDate = new Date('2026-11-30T13:15:00Z')
  await fs.utimes(previous, recordedDate, recordedDate)
  await fs.writeFile(temporary, Buffer.alloc(1536))
  await finishRasterDownload(temporary, current)

  const list = await request('get /raster-cache', { query: {} })
  assert.equal(list.statusCode, 200)
  assert.deepEqual(list.body.files.map(({ name }) => name), [previousName, currentName])
  assert.equal(list.body.totalBytes, 1612)
  const [legacyFile, trackedFile] = list.body.files
  assert.equal(legacyFile.downloadedAt, null)
  assert.equal(legacyFile.fileDate, recordedDate.toISOString())
  assert.ok(Number.isFinite(Date.parse(trackedFile.downloadedAt)))
  assert.equal(trackedFile.bytes, 1536)

  const save = await request('post /snapshots', { body: {
    routeId: 'gpx-demo', routeName: 'Demo', provider: 'knmi-grib', downloadBytes: 0,
    rasterFiles: [trackedFile, trackedFile, { name: 'invalid', bytes: -1 }],
    points: [{ name: 'A' }]
  } })
  assert.equal(save.statusCode, 201)
  const runs = await request('get /snapshots', { query: { routeId: 'gpx-demo' } })
  const [run] = runs.body
  assert.equal(run.downloadBytes, 0)
  assert.equal(run.rasterFiles.length, 1)
  assert.equal(run.rasterFiles[0].name, currentName)
  assert.equal(run.rasterFiles[0].bytes, 1536)

  await fs.utimes(current, recordedDate, recordedDate)
  const updated = await request('get /raster-cache', { query: {} })
  assert.equal(updated.body.files.find(({ name }) => name === currentName).downloadedAt, null)
  assert.equal((await request('delete /raster-cache', { query: { file: currentName } })).statusCode, 200)
  await assert.rejects(fs.access(current + downloadMetadataSuffix), { code: 'ENOENT' })
  const restored = await request('get /snapshots/:id', { params: { id: run.id } })
  assert.deepEqual(restored.body.rasterFiles, run.rasterFiles)
})
