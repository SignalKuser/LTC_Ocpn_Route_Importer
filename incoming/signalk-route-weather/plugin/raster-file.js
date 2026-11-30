'use strict'

const fs = require('node:fs')
const fsp = require('node:fs/promises')
const { randomUUID } = require('node:crypto')

const downloadMetadataSuffix = '.download.json'

async function finishRasterDownload(temporary, filename) {
  await fsp.rename(temporary, filename)
  const metadataFile = filename + downloadMetadataSuffix
  const pending = `${metadataFile}.${randomUUID()}.part`
  try {
    const stat = await fsp.stat(filename)
    const metadata = { downloadedAt: new Date().toISOString(), bytes: stat.size, mtimeMs: stat.mtimeMs }
    await fsp.writeFile(pending, JSON.stringify(metadata), { flag: 'wx' })
    await fsp.rename(pending, metadataFile)
  } catch {
    // The raster is complete. Its file date remains usable if the download time cannot be saved.
  } finally {
    await fsp.rm(pending, { force: true }).catch(() => {})
  }
}

function describeRasterFile(filename, name, stat = fs.statSync(filename)) {
  let downloadedAt = null
  try {
    const metadata = JSON.parse(fs.readFileSync(filename + downloadMetadataSuffix, 'utf8'))
    if (metadata.bytes === stat.size && metadata.mtimeMs === stat.mtimeMs &&
        typeof metadata.downloadedAt === 'string' && Number.isFinite(Date.parse(metadata.downloadedAt))) {
      downloadedAt = metadata.downloadedAt
    }
  } catch {
    // Existing files and unreadable metadata fall back to the file date.
  }
  return { name, bytes: stat.size, fileDate: stat.mtime.toISOString(), downloadedAt }
}

function uniqueRasterFiles(files) {
  if (!Array.isArray(files)) return []
  const seen = new Map()
  for (const file of files) {
    if (typeof file?.name !== 'string' || !file.name.trim() || file.name.length > 1024 ||
        !Number.isSafeInteger(file.bytes) || file.bytes <= 0) continue
    const { name, bytes } = file
    const fileDate = typeof file.fileDate === 'string' && Number.isFinite(Date.parse(file.fileDate)) ? file.fileDate : null
    const downloadedAt = typeof file.downloadedAt === 'string' && Number.isFinite(Date.parse(file.downloadedAt)) ? file.downloadedAt : null
    seen.set(JSON.stringify([name, bytes, fileDate]), { name, bytes, fileDate, downloadedAt })
  }
  return [...seen.values()]
}

module.exports = { describeRasterFile, downloadMetadataSuffix, finishRasterDownload, uniqueRasterFiles }
