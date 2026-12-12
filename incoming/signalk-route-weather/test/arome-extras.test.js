'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseFrance } = require('../plugin/arome-extras')
const fields = ['precipitation', 'cloud', 'humidity']
function wind(hour) {
  return ['10u 0 2 2 heightAboveGround 10 m s**-1 3','10v 0 2 3 heightAboveGround 10 m s**-1 4']
    .map(row => '20261212 ' + hour + ' ' + row).join('\n')
}

test('AROME maps SP1 units, including legitimate zero values', () => {
  const [record] = parseFrance([wind(0),
    '20261212 0000 tp 0 1 8 surface 0 kg m**-2 0',
    '20261212 0 tcc 0 6 1 entireAtmosphere 0 (0 - 1) 0.6',
    '20261212 0 2r 0 1 1 heightAboveGround 2 % 77',
    '20261212 0 2t 0 0 0 heightAboveGround 2 K 279.2',
    '20261212 0 msl 0 3 1 meanSea 0 Pa 100550'].join('\n'), fields)
  assert.deepEqual(record.extras, { precipitation: 0, cloud: 60, humidity: 77 })
  assert.equal(record.wind.speed, 5)
  assert.deepEqual(record.outside, {temperature:279.2, pressure:100550})
})

test('AROME retains later extras and skips missing or invalid values', () => {
  const records = parseFrance([wind(0),wind(300),wind(600),
    '20261212 0 tcc 0 6 1 entireAtmosphere 0 % 1',
    '20261212 300 tp 0 1 8 surface 0 m missing',
    '20261212 300 r 0 1 1 isobaricInhPa 850 % 65',
    '20261212 300 tcc 0 6 1 entireAtmosphere 0 % 9999',
    '20261212 600 unknown 0 1 1 heightAboveGround 2 % 81',
    '20261212 600 tp 0 1 8 surface 0 m 0.0015',
    '20261212 600 tcc 0 6 1 entireAtmosphere 0 % 0'].join('\n'), fields)
  assert.deepEqual(records.map(r => r.extras), [{cloud:1}, undefined, {precipitation:1.5, cloud:0, humidity:81}])
})

test('AROME honours individual field selection', () => {
  const data = [wind(900),'20261212 900 tp 0 1 52 surface 0 mm 2','20261212 900 2r 0 1 1 heightAboveGround 2 % 43'].join('\n')
  assert.deepEqual(parseFrance(data,['humidity'])[0].extras, {humidity:43})
  assert.deepEqual(parseFrance(data,['precipitation'])[0].extras, {precipitation:2})
  assert.equal(parseFrance(data,[])[0].extras, undefined)
})
