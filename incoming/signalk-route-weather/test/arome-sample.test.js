'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { sampleWind } = require('../plugin/arome-sample')
const { checkRasterSample, MAX_SAMPLE_BYTES } = require('../plugin/raster-sample')

function message(id, step, size = 1024) {
  const b = Buffer.alloc(size)
  b.write('GRIB')
  b[7] = 2
  b.writeBigUInt64BE(BigInt(size), 8)
  let pos = 16
  for (const [section, length] of [[1,21],[3,72],[4,34]]) {
    b.writeUInt32BE(length, pos)
    b[pos + 4] = section
    if (section === 4) {
      b[pos + 9] = 2
      b[pos + 10] = id
      b[pos + 21] = step
      b[pos + 22] = 103
      b.writeUInt32BE(10, pos + 24)
    }
    pos += length
  }
  b.write('7777', size - 4)
  return b
}

function probe(t, data) {
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    const [a,b] = opts.headers.Range.slice(6).split('-').map(Number)
    assert.ok(b < data.length)
    return new Response(data.subarray(a,b+1), { status: 206, headers: {
      'content-range': 'bytes '+a+'-'+b+'/'+data.length
    } })
  })
  return checkRasterSample(({read}) => sampleWind('https://example.test/sp1','AROME',read))
}

test('AROME skips large fields and pairs U/V by forecast time', async t => {
  const u = message(2, 6), v = message(3, 6)
  const result = await probe(t, Buffer.concat([message(8,0,MAX_SAMPLE_BYTES+1),message(2,3),v,u]))
  assert.deepEqual(result.records, Buffer.concat([u,v]))
  assert.ok(result.bytes < 3000)
})
test('AROME respects cumulative budget', async t => {
  const result = await probe(t, Buffer.concat([message(2,0),message(3,0,MAX_SAMPLE_BYTES)]))
  assert.match(result.error, /test limit/)
})
test('AROME rejects corrupt wind fields', async t => {
  const data = Buffer.concat([message(2,0),message(3,0)])
  data[data.length-1] = 0
  assert.match((await probe(t,data)).error, /Incomplete/)
})
test('AROME refuses full HTTP responses', async t => {
  t.mock.method(globalThis,'fetch',async () => new Response('body'))
  const result = await checkRasterSample(({read}) => sampleWind('https://example.test/sp1','AROME',read))
  assert.match(result.error,/byte range/)
})
