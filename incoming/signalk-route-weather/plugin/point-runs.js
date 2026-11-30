'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const ID = /^[a-f0-9-]{36}$/

function contextFor(value) {
  const latitude = Number(value.latitude)
  const longitude = Number(value.longitude)
  if (typeof value.routeId !== 'string' || !value.routeId || value.routeId.length > 2000 ||
      typeof value.provider !== 'string' || !value.provider || value.provider.length > 200 ||
      value.latitude === '' || value.longitude === '' || value.latitude == null || value.longitude == null ||
      !Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw Object.assign(new Error('Provide route, provider and valid waypoint coordinates'), { statusCode: 400 })
  }
  return { routeId: value.routeId, provider: value.provider, latitude, longitude, gribId: String(value.gribId || '') }
}

function sameContext(a, b) {
  return a.routeId === b.routeId && a.provider === b.provider && a.latitude === b.latitude && a.longitude === b.longitude && a.gribId === b.gribId
}

function createPointRuns(directory) {
  fs.mkdirSync(directory, { recursive: true })
  function read(id) {
    if (!ID.test(id)) throw Object.assign(new Error('Invalid waypoint weather run ID'), { statusCode: 400 })
    const file = path.join(directory, `${id}.json`)
    if (!fs.existsSync(file)) throw Object.assign(new Error('Waypoint weather run not found'), { statusCode: 404 })
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  }
  function list(query) {
    const context = contextFor(query)
    return fs.readdirSync(directory).filter((name) => name.endsWith('.json') && ID.test(name.slice(0, -5)))
      .map((name) => read(name.slice(0, -5))).filter((entry) => sameContext(entry.context, context))
      .map(({ id, retrievedAt, gribName }) => ({ id, retrievedAt, gribName }))
      .sort((a, b) => b.retrievedAt - a.retrievedAt)
  }
  function save(value) {
    const context = contextFor(value.context || {})
    if (!Array.isArray(value.records) || value.records.length > 5000 ||
        (value.marine !== undefined && (!Array.isArray(value.marine) || value.marine.length > 5000)) ||
        (!value.records.length && !value.marine?.length) || !Number.isFinite(value.retrievedAt)) {
      throw Object.assign(new Error('A completed waypoint forecast with a retrieval time is required'), { statusCode: 400 })
    }
    const id = randomUUID()
    const run = { id, context, provider: context.provider, retrievedAt: value.retrievedAt,
      savedAt: new Date().toISOString(), records: value.records, marine: value.marine,
      marineError: value.marineError, gribName: value.gribName }
    const text = JSON.stringify(run)
    if (Buffer.byteLength(text) > 4 * 1024 * 1024) throw Object.assign(new Error('Waypoint weather run exceeds 4 MiB'), { statusCode: 413 })
    const temporary = path.join(directory, `${id}.part`)
    fs.writeFileSync(temporary, text, { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    fs.renameSync(temporary, path.join(directory, `${id}.json`))
    return run
  }
  return { read, list, save }
}

module.exports = { createPointRuns, contextFor, sameContext }
