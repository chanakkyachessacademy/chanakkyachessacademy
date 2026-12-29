import { createHmac } from 'node:crypto'

export function meetingReady(room: {videoProvider?: string|null; videoUrl?: string|null}) {
  const provider = room.videoProvider
  if (provider === 'jitsi') return jitsiReady()
  if (provider && provider !== 'link' && provider !== 'meet') return false
  const link = room.videoUrl?.trim()
  if (!link) return !provider && jitsiReady()
  if (link.length > 1600) return false
  try {
    const url = new URL(link)
    if (provider === 'meet' || url.hostname === 'meet.google.com') return isMeetLink(link)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch { return false }
}

export function jitsiReady(){
  return Boolean(process.env.CLASSROOM_VIDEO_APP_ID?.trim() && process.env.CLASSROOM_VIDEO_SECRET?.trim() &&
    /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(process.env.CLASSROOM_VIDEO_ORIGIN||''))
}

export function isMeetLink(link:string){
  try{
    const url=new URL(link)
    return url.origin==='https://meet.google.com'&&!url.username&&!url.password&&/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i.test(url.pathname)
  }catch{return false}
}

export function classroomVideoUrl(id: string, user: { id: string; name?: string | null }, moderator: boolean, now = Date.now()) {
  const origin = process.env.CLASSROOM_VIDEO_ORIGIN
  const appId = process.env.CLASSROOM_VIDEO_APP_ID
  const secret = process.env.CLASSROOM_VIDEO_SECRET
  if (!origin || !appId || !secret || !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)) return null
  const url = new URL(origin)
  const room = 'academy-' + id
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'HS256', typ: 'JWT' })
  const claims = encode({
    aud: 'jitsi', iss: appId, sub: url.hostname, room, nbf: Math.floor(now / 1000) - 10,
    exp: Math.floor(now / 1000) + 600,
    context: { user: { id: user.id, name: user.name || 'Academy participant', moderator } },
  })
  const signature = createHmac('sha256', secret).update(header + '.' + claims).digest('base64url')
  url.pathname = room
  url.searchParams.set('jwt', [header, claims, signature].join('.'))
  url.hash = 'config.startWithAudioMuted=true&config.startWithVideoMuted=true'
  return url.href
}

export function dailyRoom(link?: string | null) {
  const origin = process.env.CLASSROOM_DAILY_ORIGIN
  if (!link || !origin || !/^https:\/\/[a-z0-9-]+\.daily\.co$/.test(origin)) return
  try {
    const url = new URL(link)
    if (url.origin === origin && !url.username && !url.password && !url.search && !url.hash &&
        /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url.href
  } catch {
    return undefined
  }
}
