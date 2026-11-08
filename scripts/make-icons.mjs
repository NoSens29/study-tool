// Generates the PWA icons (a flame on the app's blue) without any image library.
// Run: node scripts/make-icons.mjs
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [59, 111, 216]
const FLAME = [255, 176, 32]
const CORE = [255, 226, 130]

function flameCoverage(x, y) {
  // Teardrop: tip at the top, round belly at the bottom. x, y in 0..1.
  const top = 0.2
  const bottom = 0.8
  if (y < top || y > bottom) return null
  const t = (y - top) / (bottom - top)
  const halfWidth = 0.27 * Math.sqrt(t) * Math.sqrt(1 - t ** 4)
  const dx = Math.abs(x - 0.5)
  if (dx > halfWidth) return null
  // Lighter core in the lower middle.
  const inCore = dx < halfWidth * 0.45 && t > 0.55
  return inCore ? CORE : FLAME
}

function pixel(px, py, size) {
  const samples = 3
  let r = 0, g = 0, b = 0
  for (let sy = 0; sy < samples; sy++) {
    for (let sx = 0; sx < samples; sx++) {
      const x = (px + (sx + 0.5) / samples) / size
      const y = (py + (sy + 0.5) / samples) / size
      const c = flameCoverage(x, y) ?? BG
      r += c[0]; g += c[1]; b += c[2]
    }
  }
  const n = samples * samples
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x++) raw.set(pixel(x, y, size), row + 1 + x * 3)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size))
  console.log('wrote public/' + name)
}
