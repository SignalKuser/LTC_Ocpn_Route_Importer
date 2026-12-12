'use strict'

const { parseForecasts } = require('./grib-forecast')

const keys = 'shortName:s,discipline:i,parameterCategory:i,parameterNumber:i,typeOfLevel:s,level:i,units:s'

function parseFrance(output, requested) {
  const core = []
  const byTime = new Map()
  for (const line of output.trim().split(/\r?\n/)) {
    // ecCodes units can include spaces, e.g. kg m**-2 and (0 - 1).
    const [day, time, name, discipline, category, number, levelType, level, ...tail] = line.trim().split(/\s+/)
    const value = Number(tail.pop())
    if (!/^\d{8}$/.test(day) || !/^\d{1,4}$/.test(time) || !Number.isFinite(value) || Math.abs(value) >= 9999 && !['msl','prmsl'].includes(name)) continue
    const code = [discipline, category, number].join('/')
    const unit = tail.join('').toLowerCase()
    let field
    if (name === 'tcc' || code === '0/6/1') field = 'cloud'
    else if (name === 'tp' || code === '0/1/8' || code === '0/1/52') field = 'precipitation'
    else if (name === '2r' || ((code === '0/1/1' || ['r','rh'].includes(name)) &&
      levelType === 'heightAboveGround' && Number(level) === 2)) field = 'humidity'
    else {
      core.push([day, time, name, value].join(' '))
      continue
    }
    if (!requested.includes(field) || value < 0) continue
    let normalized
    if (field === 'precipitation') {
      if (unit === 'm') normalized = value * 1000
      else if (['mm','kgm**-2','kgm^-2','kg/m2','kgm-2'].includes(unit)) normalized = value
    } else {
      if (['%', 'percent'].includes(unit)) normalized = value
      else if (['(0-1)', '0-1', '1', 'fraction'].includes(unit)) normalized = value * 100
      if (normalized > 100) continue
    }
    if (!Number.isFinite(normalized)) continue
    const stamp = day + time.padStart(4,'0')
    const extras = byTime.get(stamp) || {}
    extras[field] = normalized
    byTime.set(stamp, extras)
  }
  return parseForecasts(core.join('\n'), 'Météo-France AROME').map(record => ({
    ...record, extras: byTime.get(record.date.slice(0,16).replace(/\D/g, ''))
  }))
}

module.exports = { keys, parseFrance }
