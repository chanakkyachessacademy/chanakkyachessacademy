import { cn } from '@/utilities/ui'
import NextImage from 'next/image'
import React from 'react'

import type { Props as MediaProps } from '../types'

import { getMediaUrl } from '@/utilities/getMediaUrl'

export const ImageMedia: React.FC<MediaProps> = ({
  alt,
  fill,
  pictureClassName,
  imgClassName,
  priority,
  resource,
  size,
  src: staticImage,
  loading,
}) => {
  const image = resource && typeof resource === 'object' ? resource : undefined
  const src = staticImage || getMediaUrl(image?.url, image?.updatedAt)
  if (!src) return null

  // Older uploads can lack dimensions. Next Image requires them on non-fill images.
  if (typeof src === 'string' && !fill && (!image?.width || !image.height)) {
    return (
      <picture className={cn(pictureClassName)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt ?? image?.alt ?? ''}
          className={cn(imgClassName)}
          loading={priority ? 'eager' : (loading ?? 'lazy')}
          decoding="async"
        />
      </picture>
    )
  }

  return (
    <picture className={cn(pictureClassName)}>
      <NextImage
        alt={alt ?? image?.alt ?? ''}
        className={cn(imgClassName)}
        fill={fill}
        height={fill || staticImage ? undefined : (image?.height ?? undefined)}
        priority={priority}
        loading={priority ? undefined : loading}
        sizes={size ?? (fill ? '100vw' : undefined)}
        src={src}
        width={fill || staticImage ? undefined : (image?.width ?? undefined)}
      />
    </picture>
  )
}
