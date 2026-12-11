// backend/src/services/storage.service.js
import fs from 'fs/promises'
import path from 'path'
import { env } from '../config/env.js'
import logger from '../config/logger.js'

export async function ensureDir(dir) {
  try {
    await fs.mkdir(dir, { recursive: true })
  } catch (err) {
    logger.error(`Cannot create dir ${dir}:`, err.message)
  }
}

export async function savePDF(filename, buffer) {
  await ensureDir(env.storage.pdf)
  const filepath = path.join(env.storage.pdf, filename)
  await fs.writeFile(filepath, buffer)
  return filepath
}

export async function saveQRCode(filename, dataUrl) {
  await ensureDir(env.storage.qr)
  const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')
  const buffer = Buffer.from(base64, 'base64')
  const filepath = path.join(env.storage.qr, filename)
  await fs.writeFile(filepath, buffer)
  return filepath
}

export async function saveLogo(filename, buffer, side = 'left') {
  const dir = path.join(env.storage.logo, side)
  await ensureDir(dir)
  const filepath = path.join(dir, filename)
  await fs.writeFile(filepath, buffer)
  return filepath
}

export async function deleteFile(filepath) {
  try {
    await fs.unlink(filepath)
    return true
  } catch (err) {
    return false
  }
}