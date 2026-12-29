type PayloadImageSize = {
  url?: string | null
  width?: number | null
}

type PayloadImageResource = PayloadImageSize & {
  alt?: string | null
  height?: number | null
  sizes?: Record<string, PayloadImageSize | null> | null
}

type Props = {
  img?: PayloadImageResource | string | null
  alt?: string
  className?: string
  sizes?: string
}

export function PayloadImage({ img, alt, className, sizes }: Props) {
  let image: PayloadImageResource | null | undefined
  try {
    image = typeof img === 'string' ? JSON.parse(img) : img
  } catch {
    return null
  }
  if (!image?.url) return null

  const variants = new Map<number, string>()
  for (const size of [
    image,
    image.sizes?.thumbnail,
    image.sizes?.small,
    image.sizes?.medium,
    image.sizes?.large,
  ]) {
    if (size?.url && size.width && size.width > 0) variants.set(size.width, size.url)
  }
  const srcSet = [...variants].map(([width, url]) => `${url} ${width}w`).join(', ')

  return (
    // Payload already generates these variants during upload.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.sizes?.medium?.url || image.sizes?.small?.url || image.url}
      srcSet={srcSet || undefined}
      sizes={srcSet ? sizes || '100vw' : undefined}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      alt={alt ?? image.alt ?? ''}
      className={className}
      loading="lazy"
      decoding="async"
    />
  )
}
