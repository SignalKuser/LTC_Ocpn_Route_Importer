'use strict'

// SP1 contains concatenated GRIB2 messages. Skip packed payloads by section 0 length.
async function sampleWind(url, source, read) {
  const pairs = new Map()
  let offset = 0
  for (let count = 0; count < 128; count++) {
    const start = offset
    const get = (at, length) => read(url, source, { start: start + at, length })
    let head = await get(0, 192)
    if (head.toString('latin1', 0, 4) !== 'GRIB' || head[7] !== 2) throw new Error('Invalid AROME GRIB2 header')
    const length = Number(head.readBigUInt64BE(8))
    if (length < 20 || length > 0xffffffff) throw new Error('Invalid AROME message size')
    offset += length
    if (head[6] !== 0) continue
    async function ensure(end) {
      if (end > length - 4 || end > 65536) throw new Error('Invalid AROME section length')
      if (head.length < end) head = Buffer.concat([head, await get(head.length, end - head.length)])
    }
    let pos = 16
    let run
    for (let i = 0; i < 4; i++) {
      await ensure(pos + 5)
      const size = head.readUInt32BE(pos)
      const section = head[pos + 4]
      if (size < 5 || section < 1 || section > 4) throw new Error('Invalid AROME section')
      if (section === 1 && size >= 21) {
        await ensure(pos + 21)
        run = head.toString('hex', pos + 12, pos + 19)
      }
      if (section === 4) break
      pos += size
    }
    await ensure(pos + 28)
    const p = head.subarray(pos)
    // Product definition 4.0, momentum, U/V, height above ground in metres.
    if (!run || p[4] !== 4 || p.readUInt32BE(0) < 28 || p.readUInt16BE(7) !== 0 ||
        p[9] !== 2 || ![2, 3].includes(p[10]) || p[22] !== 103) continue
    const scale = p[23] & 128 ? -(p[23] & 127) : p[23]
    if (p.readUInt32BE(24) * 10 ** -scale !== 10) continue
    const key = run + p.toString('hex', 17, 22)
    const pair = pairs.get(key) || {}
    pair[p[10]] = async () => {
      if (head.length >= length) return head.subarray(0, length)
      return Buffer.concat([head, await get(head.length, length - head.length)])
    }
    pairs.set(key, pair)
    if (pair[2] && pair[3]) {
      const wind = []
      for (const component of [2, 3]) {
        const data = await pair[component]()
        if (data.toString('latin1', data.length - 4) !== '7777') throw new Error('Incomplete AROME wind field')
        wind.push(data)
      }
      return Buffer.concat(wind)
    }
  }
  throw new Error('AROME: no matching 10 m wind fields in sample')
}

module.exports = { sampleWind }
