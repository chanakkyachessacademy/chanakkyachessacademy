export const getMediaUrl = (url?: string | null, cacheTag?: string | null): string => {
  if (!url) return ''
  if (!cacheTag) return url

  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}v=${encodeURIComponent(cacheTag)}`
}
