'use server'

import {isMeetLink,jitsiReady,meetingReady} from '@/lib/classroom-video'
import config from '@payload-config'
import { DEFAULT_POSITION } from 'chess.js'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { weeklyClasses } from '@/lib/weekly-classes'
import { APIError, getPayload, createLocalReq, initTransaction, commitTransaction, killTransaction } from 'payload'
import { requireCoachUser } from '../require-coach-user'

const objectId = /^[a-f0-9]{24}$/i
type Result = { error?: string }

export async function attachMeeting(id:string, _:Result, form:FormData):Promise<Result>{
  const user = await requireCoachUser()
  const payload = await getPayload({config})
  const access = {collection:'classrooms',id,user,overrideAccess:false,depth:0} as const
  const room = await payload.findByID({...access,disableErrors:true})
  if(!room || room.coach!==user.id || meetingReady(room)) return {error:'Refresh the classroom to continue.'}
  const videoUrl = String(form.get('videoUrl')||'').trim()
  const data = form.get('jitsi')==='yes'
    ? {videoProvider:'jitsi' as const,videoUrl:null}
    : {videoProvider:isMeetLink(videoUrl)?'meet' as const:'link' as const,videoUrl}
  if(!meetingReady(data))return {error:'Enter a valid HTTPS meeting link or choose configured Jitsi.'}
  await payload.update({...access,data,context:{attachMeeting:true}})
  revalidatePath('/coach/classrooms','layout')
  redirect('/coach/classrooms/'+id)
}

export async function createClassroom(_state: Result, form: FormData): Promise<Result> {
  const user = await requireCoachUser()
  const title = String(form.get('title') ?? '').trim()
  const batch = String(form.get('batch') ?? '')
  const students = [...new Set(form.getAll('students').map(String))]
  const audience = form.get('audience')
  const link = String(form.get('videoUrl') ?? '').trim()
  const videoProvider = form.get('videoProvider')
  if(videoProvider!=='meet'&&videoProvider!=='jitsi'&&videoProvider!=='link')return {error:'Choose a video and audio meeting.'}
  if(videoProvider==='jitsi'&&!jitsiReady())return {error:'Ask the administrator to configure Jitsi.'}
  if(videoProvider==='meet'&&!isMeetLink(link))return {error:'Paste a Google Meet link such as https://meet.google.com/abc-defg-hij.'}
  if(videoProvider==='link'&&!meetingReady({videoProvider,videoUrl:link}))return {error:'Enter a valid HTTPS meeting link.'}
  const videoUrl=videoProvider==='link'||videoProvider==='meet'?link:''
  const active = form.get('intent') === 'start'
  const scheduled = String(form.get('startsAt') ?? '')
  const startsAt = active ? new Date() : new Date(scheduled + ':00+05:30')

  if (!title || title.length > 120) return { error: 'Enter a classroom title of up to 120 characters.' }
  if (audience !== 'batch' && audience !== 'private') return { error: 'Choose who can join the classroom.' }
  if (audience === 'batch' && !objectId.test(batch)) return { error: 'Choose a batch.' }
  if (audience === 'private' && (!students.length || students.some((id) => !objectId.test(id)))) {
    return { error: 'Choose at least one student from your assigned batches.' }
  }
  const recurring = form.get('intent') === 'weekly'
  const series = weeklyClasses(String(form.get('from')), String(form.get('until')), String(form.get('time')), form.getAll('days').map(String))
  if (recurring && series.error) return { error: series.error }
  if (recurring && series.dates[0].getTime() <= Date.now()) return { error: 'Choose a future first class in IST.' }
  if (!active && !recurring && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduled) ||
      !Number.isFinite(startsAt.getTime()) || startsAt.getTime() <= Date.now() ||
      new Date(startsAt.getTime() + 330 * 60_000).toISOString().slice(0, 16) !== scheduled)) {
    return { error: 'Choose a future date and time in IST, or select Start now.' }
  }
  if (videoUrl) {
    try {
      const link = new URL(videoUrl)
      if (videoUrl.length > 1600 || link.protocol !== 'https:' || link.username || link.password) {
        return { error: 'Enter a valid HTTPS meeting link.' }
      }
    } catch {
      return { error: 'Enter a valid HTTPS meeting link.' }
    }
  }

  const payload = await getPayload({ config })
  const req = await createLocalReq({ user }, payload)
  const transactional = recurring && await initTransaction(req)
  const ids: string[] = []
  try {
    for (const date of recurring ? series.dates : [startsAt]) {
      const room = await payload.create({
        collection: 'classrooms', overrideAccess: false, user, req, depth: 0,
        data: {
          title, videoProvider, coach: user.id, startsAt: date.toISOString(), active, fen: DEFAULT_POSITION,
          ...(audience === 'private' ? { students } : { batch }),
          ...(videoUrl ? { videoUrl } : {}),
        },
      })
      ids.push(room.id)
    }
    if (transactional) await commitTransaction(req)
  } catch (error) {
    if (transactional) await killTransaction(req)
    else if (ids.length) {
      // Standalone MongoDB has no transactions. Undo only this request's new rooms.
      await payload.delete({ collection: 'classrooms', overrideAccess: true,
        where: { id: { in: ids }, coach: { equals: user.id } } })
    }
    if (error instanceof APIError && error.status === 403) {
      return { error: 'Choose an assigned active batch or students from your assigned active batches.' }
    }
    throw error
  }
  revalidatePath('/coach/classrooms')
  redirect(recurring ? '/coach/classrooms' : '/coach/classrooms/' + ids[0])
}

export async function setClassroomActive(id: string, active: boolean, _state: Result): Promise<Result> {
  const user = await requireCoachUser()
  if (!objectId.test(id) || typeof active !== 'boolean') return { error: 'Classroom unavailable.' }
  const payload = await getPayload({ config })
  try {
    await payload.update({
      collection: 'classrooms', id, data: { active }, user, overrideAccess: false, depth: 0,
    })
  } catch (error) {
    if (error instanceof APIError && (error.status === 403 || error.status === 404)) {
      return { error: 'You can only open your own classrooms for your assigned roster.' }
    }
    throw error
  }
  revalidatePath('/coach/classrooms')
  revalidatePath('/coach/classrooms/' + id)
  redirect('/coach/classrooms/' + id)
}
