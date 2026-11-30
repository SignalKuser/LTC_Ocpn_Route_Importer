'use strict'

;(function (root) {
  function routeOrigin(resource) {
    const properties = (resource?.feature || resource)?.properties || {}
    if (properties.importSource === 'qtVlm') return 'qtVlm'
    if (typeof properties.opencpnRouteGuid === 'string' && properties.opencpnRouteGuid.trim()) return 'Ocpn'
    return 'Signal K'
  }

  function isGpxSource(source) {
    return source === 'gpx-win' || source === 'gpx-pi'
  }

  function canAdoptFreeboardRoute(route) {
    return Boolean(route.id) && route.origin === 'Signal K' && !/^blocked-route-\d+$/.test(route.id)
  }

  function routesForSource(routes, source, freeboardIds) {
    if (source === 'avnav') return routes
    if (source === 'signalk') return routes.filter(({ origin }) => origin === 'Ocpn' || origin === 'qtVlm')
    if (source === 'freeboard') {
      return routes.filter((route) => canAdoptFreeboardRoute(route) && freeboardIds.has(route.id))
        .map((route) => ({ ...route, origin: 'Freeboard' }))
    }
    return []
  }

  function timestamp(record) {
    const value = record.date || record.timestamp || record.validTime || record.time
    const time = Date.parse(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(value) ? `${value}Z` : value)
    return Number.isFinite(time) ? time : null
  }

  function positionForecast(records = [], marine = []) {
    const cells = new Map()
    const rows = new Map()
    const numeric = (value) => typeof value === 'number' && Number.isFinite(value)
    function put(time, key, label, unit, value) {
      if (value === null || value === undefined || value === '' || (typeof value === 'number' && !numeric(value))) return
      if (!rows.has(key)) rows.set(key, { key, label, unit })
      cells.get(time)[key] = value
    }
    for (const record of [...records, ...marine]) {
      const time = timestamp(record)
      if (time === null) continue
      if (!cells.has(time)) cells.set(time, {})
      const wind = record.wind || {}
      const outside = record.outside || {}
      const speed = wind.speedTrue ?? wind.averageSpeed ?? wind.speed
      if (numeric(speed)) put(time, 'wind.speed', 'Wind speed', 'kn', speed * 1.9438444924406)
      if (numeric(wind.directionTrue)) put(time, 'wind.directionTrue', 'Wind direction', '°', (wind.directionTrue * 180 / Math.PI + 360) % 360)
      if (numeric(wind.gust)) put(time, 'wind.gust', 'Gusts', 'kn', wind.gust * 1.9438444924406)
      if (numeric(outside.temperature)) put(time, 'outside.temperature', 'Temperature', '°C', outside.temperature - 273.15)
      if (numeric(outside.pressure)) put(time, 'outside.pressure', 'Air pressure', 'hPa', outside.pressure / 100)
      const known = new Set(['wind.speed', 'wind.speedTrue', 'wind.averageSpeed', 'wind.directionTrue', 'wind.gust', 'outside.temperature', 'outside.pressure'])
      const converted = {
        'outside.relativeHumidity': ['Humidity', '%', 100],
        'outside.cloudCover': ['Cloud cover', '%', 100],
        'outside.horizontalVisibility': ['Visibility', 'nm', 1 / 1852],
        'outside.precipitationVolume': ['Precipitation', 'mm', 1000]
      }
      function walk(value, prefix) {
        for (const [key, item] of Object.entries(value || {})) {
          const full = prefix ? `${prefix}.${key}` : key
          if (known.has(full)) continue
          if (item && typeof item === 'object' && !Array.isArray(item)) walk(item, full)
          else if (numeric(item)) {
            const spec = converted[full]
            put(time, full, spec?.[0] || full, spec?.[1] || '', spec ? item * spec[2] : item)
          }
        }
      }
      walk(wind, 'wind')
      walk(outside, 'outside')
      for (const [key, value] of Object.entries(record.extras || {})) {
        if (numeric(value)) put(time, `extras.${key}`, key, '', value)
      }
      if (record.description) put(time, 'description', 'Conditions', '', record.description)
    }
    return { rows: [...rows.values()], columns: [...cells].sort(([a], [b]) => a - b).map(([time, values]) => ({ time, values })) }
  }

  const api = { routeOrigin, isGpxSource, canAdoptFreeboardRoute, routesForSource, positionForecast }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.RouteTools = api
})(globalThis)
