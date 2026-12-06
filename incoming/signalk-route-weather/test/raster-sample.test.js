'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const { checkRasterSample, MAX_SAMPLE_BYTES } = require('../plugin/raster-sample')

test('raster checks reject an oversized advertised response without reading its body', async (t) => {
  const response = new Response('body', { headers: { 'Content-Length': String(MAX_SAMPLE_BYTES + 1) } })
  t.mock.method(globalThis, 'fetch', async () => response)
  const result = await checkRasterSample(({ read }) => read('https://example.test/forecast.grib?signature=secret', 'Test'))
  assert.equal(result.error, 'Raster sample exceeds the test limit')
  assert.equal(result.endpoint, 'https://example.test/forecast.grib')
  assert.equal(result.reached, true)
  assert.equal(result.bytes, 0)
  assert.equal((await response.body.getReader().read()).done, true)
})

test('raster checks reject a server that ignores the requested byte range', async (t) => {
  const response = new Response('whole file')
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.headers.Range, 'bytes=100-199')
    return response
  })
  const result = await checkRasterSample(({ read }) => read('https://example.test/archive', 'Test', { start: 100, length: 100 }))
  assert.match(result.error, /did not return the requested byte range/)
  assert.equal(result.reached, false)
  assert.equal(result.bytes, 0)
  assert.equal((await response.body.getReader().read()).done, true)
})
