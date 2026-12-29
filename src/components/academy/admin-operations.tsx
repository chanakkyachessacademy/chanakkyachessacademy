import { Gutter } from '@payloadcms/ui'
import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { BranchSchedules } from './branch-schedules'
import { Exhibitions } from './exhibitions'
import { ExhibitionHost } from './exhibition-host'
import { ManageTournament } from './manage-tournament'
import { StaffAiTools } from './staff-ai-tools'
import { TournamentOperations } from './tournament-operations'
import { reportStudents } from '@/lib/academy/report-students'
import { WhatsAppFeeAdmin } from './whatsapp-fee-admin'
import { StudentMemberships } from './student-memberships'

function AdminOperationsLayout({ view, children }: { view: AdminViewServerProps; children: ReactNode }) {
  const { req, locale, permissions, visibleEntities } = view.initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n} locale={locale} params={view.params} payload={req.payload}
      permissions={permissions} req={req} searchParams={view.searchParams} user={view.user}
      viewActions={view.viewActions} viewType={view.viewType} visibleEntities={{ ...visibleEntities }}
    >
      <Gutter>{children}</Gutter>
    </DefaultTemplate>
  )
}

export async function AdminBranchSchedules(view: AdminViewServerProps) {
  const { searchParams } = view
  const status = typeof searchParams?.status === 'string' ? searchParams.status : undefined
  return <AdminOperationsLayout view={view}><BranchSchedules portal="admin" status={status} /></AdminOperationsLayout>
}

export async function AdminExhibitions(view: AdminViewServerProps) {
  const { searchParams } = view
  const event = typeof searchParams?.event === 'string' ? searchParams.event : undefined
  const error = typeof searchParams?.error === 'string' ? searchParams.error : undefined
  return <AdminOperationsLayout view={view}>{event ? <ExhibitionHost portal="admin" id={event} /> : <Exhibitions portal="admin" error={error} />}</AdminOperationsLayout>
}

export async function AdminTournamentPairings(view: AdminViewServerProps) {
  const { searchParams } = view
  const event = typeof searchParams?.event === 'string' ? searchParams.event : undefined
  const notice = typeof searchParams?.notice === 'string' ? searchParams.notice : undefined
  return <AdminOperationsLayout view={view}>{event ? <ManageTournament portal="admin" slug={event} notice={notice} /> : <TournamentOperations portal="admin" />}</AdminOperationsLayout>
}

export async function AdminAiTools(view: AdminViewServerProps) {
  const user = await requirePortalUser('admin')
  return <AdminOperationsLayout view={view}><div className="academy-operations"><StaffAiTools title="Admin AI Tools" students={await reportStudents(user)} /></div></AdminOperationsLayout>
}

export async function AdminWhatsAppFeeReminders(view: AdminViewServerProps) {
  await requirePortalUser('admin', '/admin/whatsapp-fee-reminders')
  return <AdminOperationsLayout view={view}><WhatsAppFeeAdmin /></AdminOperationsLayout>
}

export async function AdminStudentMemberships(view: AdminViewServerProps) {
  await requirePortalUser('admin', '/admin/student-memberships')
  return <AdminOperationsLayout view={view}><StudentMemberships req={view.initPageResult.req} query={view.searchParams} /></AdminOperationsLayout>
}

export async function AdminPuzzleLibrary(view: AdminViewServerProps) {
  await requirePortalUser('admin', '/admin/puzzle-library')
  return <AdminOperationsLayout view={view}>
    <iframe title="Puzzle library" src="/academy-puzzle-workspace" style={{width:'100%',height:'calc(100dvh - 86px)',border:0,borderRadius:16}} />
  </AdminOperationsLayout>
}
