/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { render } from '@testing-library/react'
import manifest from '../manifest.json'
import { PopupHeader } from '../src/popup/components/layout/PopupHeader.js'

const PUBLIC = resolve(__dirname, '../public')

/** Compte les couleurs d'un PNG 8 bits, RGB ou RGBA, sans entrelacement (ce que produisent nos outils). */
function decodePng(file: Buffer): { width: number; height: number; colors: number } {
  let width = 0
  let height = 0
  let channels = 0
  const data: Buffer[] = []
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at)
    const type = file.toString('ascii', at + 4, at + 8)
    const body = file.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      const [depth, colorType, , , interlace] = [body[8], body[9], body[10], body[11], body[12]]
      if (depth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
        throw new Error(`PNG non géré : profondeur ${depth}, type ${colorType}, entrelacement ${interlace}`)
      }
      channels = colorType === 2 ? 3 : 4
    }
    if (type === 'IDAT') data.push(body)
    at += 12 + length
  }

  const raw = inflateSync(Buffer.concat(data))
  const stride = width * channels
  const pixels = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const current = raw[y * (stride + 1) + 1 + x] ?? 0
      const left = x >= channels ? (pixels[y * stride + x - channels] ?? 0) : 0
      const up = y > 0 ? (pixels[(y - 1) * stride + x] ?? 0) : 0
      const upLeft = x >= channels && y > 0 ? (pixels[(y - 1) * stride + x - channels] ?? 0) : 0
      let predicted = 0
      if (filter === 1) predicted = left
      else if (filter === 2) predicted = up
      else if (filter === 3) predicted = (left + up) >> 1
      else if (filter === 4) {
        const p = left + up - upLeft
        const [dLeft, dUp, dUpLeft] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - upLeft)]
        predicted = dLeft <= dUp && dLeft <= dUpLeft ? left : dUp <= dUpLeft ? up : upLeft
      }
      pixels[y * stride + x] = (current + predicted) & 255
    }
  }

  const colors = new Set<string>()
  for (let at = 0; at < pixels.length; at += channels) colors.add(pixels.subarray(at, at + channels).join(','))
  return { width, height, colors: colors.size }
}

// Chrome affiche ces fichiers dans sa barre d'extensions, dans la page des extensions et dans les notifications
const declared = new Map<string, string>()
for (const [size, path] of [...Object.entries(manifest.icons), ...Object.entries(manifest.action.default_icon)]) {
  declared.set(path, size)
}

describe('Icônes de l’extension', () => {
  it.each([...declared])('%s est un dessin à la taille annoncée, pas un aplat de couleur', (path, size) => {
    const { width, height, colors } = decodePng(readFileSync(resolve(PUBLIC, path)))

    expect([width, height]).toEqual([Number(size), Number(size)])
    // Un aplat provisoire n'a qu'une couleur ; un logo dégradé, avec ses bords lissés, en a des dizaines
    expect(colors).toBeGreaterThan(8)
  })

  it('le popup affiche le logo dont les icônes sont tirées', () => {
    const { container } = render(<PopupHeader url="exemple.fr" />)

    const source = container.querySelector('img')?.getAttribute('src')

    expect(source).toBe('/icons/logo.svg')
    expect(existsSync(resolve(PUBLIC, 'icons/logo.svg'))).toBe(true)
  })
})
