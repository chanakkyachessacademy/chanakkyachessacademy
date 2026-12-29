import { legacyClassrooms } from '../legacy-classrooms'

export default async function LegacyClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  await legacyClassrooms((await params).id)
}
