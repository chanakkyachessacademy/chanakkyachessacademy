import { PDFiumLibrary } from '@hyzyla/pdfium/inline'
import sharp from 'sharp'

let library: ReturnType<typeof PDFiumLibrary.init> | undefined

export async function renderWorksheet(pdf: string, number: number, viewer: string) {
  library ??= PDFiumLibrary.init({ disableBase64Warning: true })
  const doc = await (await library).loadDocument(Buffer.from(pdf, 'base64'))
  try {
    const count = doc.getPageCount()
    if (number > count) return null
    const page = doc.getPage(number - 1)
    const { originalWidth: w, originalHeight: h } = page.getOriginalSize()
    if (!(w > 0 && h > 0 && Number.isFinite(w + h))) throw new Error('Invalid page size')
    const { width, height, data } = await page.render({
      scale: Math.min(1500 / w, 2100 / h),
      colorSpace: 'RGBA',
    })
    const tag = viewer.replace(/[^a-zA-Z0-9]/g, '').slice(-10)
    const stamp =
      Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="mark" width="460" height="300" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <text x="20" y="100" font-family="sans-serif" font-size="22" fill="#335577" opacity=".17">Chanakkya · ${tag}</text>
      </pattern></defs><rect width="100%" height="100%" fill="url(#mark)"/></svg>`)
    const image = await sharp(data, { raw: { width, height, channels: 4 } })
      .composite([{ input: stamp }])
      .webp({ quality: 90 })
      .toBuffer()
    return { image, count }
  } finally {
    doc.destroy()
  }
}
