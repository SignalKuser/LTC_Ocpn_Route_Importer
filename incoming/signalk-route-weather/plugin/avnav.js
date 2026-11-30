'use strict'

const { requireResponse, readDownload } = require('./grib-forecast')

function avnavUrl(address) {
  let url
  try { url = new URL(address) } catch { throw Object.assign(new Error('Enter the AvNav HTTP(S) address including its port'), { statusCode: 400 }) }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw Object.assign(new Error('Use an AvNav HTTP(S) address without credentials, query or fragment'), { statusCode: 400 })
  }
  if (!/\/avnav_navi\.php\/?$/.test(url.pathname)) {
    url.pathname = `${url.pathname.replace(/\/(?:viewer\/?)?$/, '').replace(/\/$/, '')}/viewer/avnav_navi.php`
  }
  return url
}

function createAvnavClient(address, fetcher = fetch) {
  async function request(command, name) {
    const url = avnavUrl(address)
    url.search = new URLSearchParams({ request: command, type: 'route', ...(name ? { name } : {}) })
    let response
    try {
      response = await fetcher(url, { signal: AbortSignal.timeout(15000), redirect: 'error' })
    } catch (error) {
      if (error instanceof TypeError || ['TimeoutError', 'AbortError'].includes(error.name)) {
        throw Object.assign(new Error(`AvNav is not reachable at ${url.origin}. Check that AvNav is running and its address and port are correct. (${error.cause?.code || error.message})`), { statusCode: 502 })
      }
      throw error
    }
    requireResponse(response, 'AvNav')
    return (await readDownload(response, undefined, 2 * 1024 * 1024)).toString('utf8')
  }
  return {
    async list() {
      const data = JSON.parse(await request('list'))
      if (data.status !== 'OK' || !Array.isArray(data.items)) throw new Error(`AvNav: ${data.status || 'invalid route list'}`)
      // Recent AvNav versions strip .gpx from name and report extension separately.
      return data.items.filter((item) => typeof item.name === 'string' && !item.isDirectory &&
        (/\.gpx$/i.test(item.name) || item.extension === '.gpx'))
        .map(({ name, time }) => ({ name, time }))
    },
    async download(name) {
      if (typeof name !== 'string' || !/^[^/\\:\x00-\x1f]+$/.test(name) || name === '.' || name === '..' || name.length > 255) {
        throw Object.assign(new Error('Invalid AvNav route filename'), { statusCode: 400 })
      }
      const text = await request('download', name)
      if (!/<(?:\w+:)?gpx(?:\s|>)/.test(text)) throw new Error('AvNav did not return a GPX route')
      return { name: /\.gpx$/i.test(name) ? name : `${name}.gpx`, text }
    }
  }
}

module.exports = { avnavUrl, createAvnavClient }
