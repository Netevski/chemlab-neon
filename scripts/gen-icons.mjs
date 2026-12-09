// Генератор PWA-иконок без внешних зависимостей: рисует неоновый атом
// и кодирует PNG вручную (zlib deflate + CRC32).
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outDir = join(root, 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  return Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a.map((value, index) => value + (b[index] - value) * t)

const ORBITS = [
  { angle: 0, color: [34, 224, 255] },
  { angle: 60, color: [255, 78, 205] },
  { angle: 120, color: [167, 139, 250] },
]

function insideRounded(u, v, radius) {
  const dx = Math.max(Math.abs(u - 0.5) - (0.5 - radius), 0)
  const dy = Math.max(Math.abs(v - 0.5) - (0.5 - radius), 0)
  return Math.hypot(dx, dy) <= radius
}

function sample(u, v, size, scale) {
  const p = { x: (u - 0.5) / scale, y: (v - 0.5) / scale }
  const radius = Math.hypot(p.x, p.y)

  // Фон: глубокий синий градиент с бирюзовым свечением.
  const t = clamp(u * 0.75 + v * 0.45, 0, 1)
  let color = mix([12, 22, 38], [4, 6, 12], t)
  const halo = Math.exp(-((u - 0.3) ** 2 * 6 + (v - 0.24) ** 2 * 8))
  color = color.map((value, index) => value + [34, 224, 255][index] * 0.13 * halo)

  const sigma = 0.018 * (512 / size)
  const glowSigma = 0.095

  for (const orbit of ORBITS) {
    const angle = (orbit.angle * Math.PI) / 180
    const x = p.x * Math.cos(angle) + p.y * Math.sin(angle)
    const y = -p.x * Math.sin(angle) + p.y * Math.cos(angle)
    const value = (x / 0.315) ** 2 + (y / 0.112) ** 2
    const delta = value - 1
    const line = Math.exp(-((delta / sigma) ** 2))
    const glow = Math.exp(-((delta / glowSigma) ** 2)) * 0.32
    const strength = line * 0.95 + glow
    color = color.map(
      (channel, index) => channel + orbit.color[index] * clamp(strength, 0, 1),
    )
  }

  // Ядро атома.
  const core = 1 - smoothstep(0.042, 0.058, radius)
  const nucleusGlow = Math.exp(-((radius / 0.1) ** 2)) * 0.55
  color = color.map((channel, index) => {
    const glowColor = [255, 120, 220][index]
    const withGlow = channel + glowColor * nucleusGlow
    return withGlow + (255 - withGlow) * core * 0.95
  })

  return color.map((channel) => clamp(channel, 0, 255))
}

function renderIcon(size, { rounded = true, scale = 1, radius = 0.22, samples = 3 }) {
  const data = Buffer.alloc(size * size * 4)
  const total = samples * samples

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (x + (sx + 0.5) / samples) / size
          const v = (y + (sy + 0.5) / samples) / size
          if (rounded && !insideRounded(u, v, radius)) continue
          const color = sample(u, v, size, scale)
          r += color[0]
          g += color[1]
          b += color[2]
          a += 1
        }
      }

      const offset = (y * size + x) * 4
      if (a === 0) {
        data[offset] = 0
        data[offset + 1] = 0
        data[offset + 2] = 0
        data[offset + 3] = 0
      } else {
        data[offset] = Math.round(r / a)
        data[offset + 1] = Math.round(g / a)
        data[offset + 2] = Math.round(b / a)
        data[offset + 3] = Math.round((a / total) * 255)
      }
    }
  }

  return encodePng(size, size, data)
}

function writeIcon(fileName, size, options) {
  const png = renderIcon(size, options)
  writeFileSync(join(outDir, fileName), png)
  console.log(`${fileName} — ${size}×${size}, ${(png.length / 1024).toFixed(1)} КБ`)
}

writeIcon('icon-512.png', 512, { rounded: true, scale: 1 })
writeIcon('icon-192.png', 192, { rounded: true, scale: 1 })
writeIcon('maskable-512.png', 512, { rounded: false, scale: 0.78 })
writeIcon('apple-touch-icon.png', 180, { rounded: false, scale: 0.88, samples: 4 })
