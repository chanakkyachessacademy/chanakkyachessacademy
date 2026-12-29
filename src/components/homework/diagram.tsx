'use client'
import { useRef, useState } from 'react'
import { defaultPieces } from 'react-chessboard'
const symbols = 'KQRBNPkqrbnp'
const glyphs = Array.from({ length: 12 }, (_, i) => String.fromCodePoint(9812 + i))
const size = 48
// Estimate the tile colour from the corners. Match contrast against pieces
// rendered over that same colour to avoid relying on a particular board theme.
function sample(canvas: CanvasRenderingContext2D, x = 0, y = 0) {
  const pixels = canvas.getImageData(x, y, size, size).data
  const gray = Array.from(
    { length: size * size },
    (_, i) => (pixels[i * 4] + pixels[i * 4 + 1] * 2 + pixels[i * 4 + 2]) / 4,
  )
  const corner = gray
    .filter(
      (_, i) => (i % size < 5 || i % size >= size - 5) && (i < size * 5 || i >= size * (size - 5)),
    )
    .sort((a, b) => a - b)
  const bg = corner[50]
  const vector = gray.map((v, i) =>
    i % size < 2 || i % size >= size - 2 || i < size * 2 || i >= size * (size - 2)
      ? 0
      : Math.abs(v - bg) < 24
        ? 0
        : v - bg,
  )
  return { bg, vector }
}
async function recognize(canvas: HTMLCanvasElement, icons: HTMLElement) {
  const templates = await Promise.all(
    Array.from(icons.querySelectorAll('svg')).map(async (svg) => {
      const image = new Image()
      image.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(svg))
      await image.decode()
      return image
    }),
  )
  const scratch = document.createElement('canvas')
  scratch.width = scratch.height = size
  const ctx = scratch.getContext('2d', { willReadFrequently: true })!
  const source = canvas.getContext('2d', { willReadFrequently: true })!
  const cache = new Map<number, { piece: string; vector: number[] }[]>()
  return Array.from({ length: 64 }, (_, index) => {
    const { bg, vector } = sample(source, (index % 8) * size, Math.floor(index / 8) * size)
    if (vector.filter((v) => Math.abs(v) > 40).length < 65) return '.'
    const shade = Math.min(255, Math.round(bg / 16) * 16)
    if (!cache.has(shade)) {
      const refs: { piece: string; vector: number[] }[] = []
      templates.forEach((image, i) => {
        for (const scale of [1, 0.86, 1.09]) {
          ctx.fillStyle = 'rgb(' + [shade, shade, shade].join(',') + ')'
          ctx.fillRect(0, 0, size, size)
          const offset = ((1 - scale) * size) / 2
          ctx.drawImage(image, offset, offset, size * scale, size * scale)
          refs.push({ piece: symbols[i], vector: sample(ctx).vector })
        }
        ctx.fillStyle = 'rgb(' + [shade, shade, shade].join(',') + ')'
        ctx.fillRect(0, 0, size, size)
        ctx.fillStyle = 'black'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '44px "Segoe UI Symbol",serif'
        ctx.fillText(glyphs[i], 24, 25)
        refs.push({ piece: symbols[i], vector: sample(ctx).vector })
      })
      cache.set(shade, refs)
    }
    let best = Infinity,
      choice = '.'
    for (const ref of cache.get(shade)!) {
      let diff = 0
      for (let i = 0; i < vector.length; i++) diff += Math.abs(vector[i] - ref.vector[i])
      if (diff < best) {
        best = diff
        choice = ref.piece
      }
    }
    return choice
  })
}
export function diagramFen(cells: string[], turn: string, rights: string) {
  return (
    Array.from({ length: 8 }, (_, i) =>
      cells
        .slice(i * 8, i * 8 + 8)
        .join('')
        .replace(/\.+/g, (s) => String(s.length)),
    ).join('/') +
    ' ' +
    turn +
    ' ' +
    (rights || '-') +
    ' - 0 1'
  )
}
export function Diagram({ change }: { change: (fen: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    icons = useRef<HTMLDivElement>(null)
  const [cells, update] = useState<string[]>([])
  const [turn, setTurn] = useState('w'),
    [rights, setRights] = useState(''),
    [brush, setBrush] = useState('.')
  const [status, setStatus] = useState('')
  const [preview, setPreview] = useState(false)
  function apply(next: string[], side = turn, castle = rights) {
    update(next)
    setTurn(side)
    setRights(castle)
    change(diagramFen(next, side, castle))
  }
  async function load(file: File) {
    setStatus('Reading board locally...')
    try {
      if (file.size > 15000000) throw Error()
      const bitmap = await createImageBitmap(file)
      const ctx = canvas.current!.getContext('2d', { willReadFrequently: true })!
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 384, 384)
      ctx.drawImage(bitmap, 0, 0, 384, 384)
      bitmap.close()
      setPreview(true)
      apply(await recognize(canvas.current!, icons.current!), 'w', '')
      setStatus('Check all 64 squares before analysis. Choose a piece or Erase, then tap a square.')
    } catch {
      setStatus('Could not read this image. Try a cropped PNG or JPEG.')
    }
  }
  return (
    <details className="rounded-xl border p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Import a board image</summary>
      <p className="my-2">
        Crop the screenshot or book diagram to the eight rows and columns. The image stays on this
        device.
      </p>
      <input
        type="file"
        className="max-w-full"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void load(f)
        }}
      />
      <div hidden ref={icons}>
        {[...symbols].map((p) => (
          <span key={p}>
            {defaultPieces[(p === p.toUpperCase() ? 'w' : 'b') + p.toUpperCase()]()}
          </span>
        ))}
      </div>
      <p role="status" className="my-2">
        {status}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <canvas ref={canvas} width={384} height={384} hidden={!preview} className="w-full" />
        {cells.length > 0 && (
          <div className="grid aspect-square grid-cols-8">
            {cells.map((piece, i) => (
              <button
                type="button"
                key={i}
                aria-label={'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)) + ' ' + piece}
                style={{
                  background: (i + Math.floor(i / 8)) % 2 ? '#97ad9e' : '#f3eedc',
                  color: 'black',
                  fontSize: 'clamp(12px,2vw,28px)',
                }}
                onClick={() => apply(cells.map((p, j) => (j === i ? brush : p)))}
              >
                {glyphs[symbols.indexOf(piece)] || ' '}
              </button>
            ))}
          </div>
        )}
      </div>
      {!!cells.length && (
        <>
          <div className="my-2 flex flex-wrap gap-1">
            {[...symbols, '.'].map((p, i) => (
              <button
                type="button"
                key={p}
                aria-pressed={brush === p}
                className="rounded border px-2 text-xl aria-pressed:ring-2"
                onClick={() => setBrush(p)}
              >
                {glyphs[i] || 'Erase'}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={() => apply([...cells].reverse())}>
              Rotate 180 degrees
            </button>
            <select
              aria-label="Side to move"
              className="bg-background"
              value={turn}
              onChange={(e) => apply(cells, e.target.value)}
            >
              <option value="w">White to move</option>
              <option value="b">Black to move</option>
            </select>
            Castling{' '}
            {Array.from('KQkq').map((r) => (
              <label key={r}>
                <input
                  type="checkbox"
                  checked={rights.includes(r)}
                  onChange={() =>
                    apply(
                      cells,
                      turn,
                      Array.from('KQkq')
                        .filter((c) => (c === r ? !rights.includes(c) : rights.includes(c)))
                        .join(''),
                    )
                  }
                />
                {r}
              </label>
            ))}
          </div>
        </>
      )}
    </details>
  )
}
