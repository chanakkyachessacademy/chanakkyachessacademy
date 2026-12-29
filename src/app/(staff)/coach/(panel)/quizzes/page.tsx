import { QuizDesk } from '@/components/academy/quiz-desk'

export default async function CoachQuizzes({searchParams}:{searchParams:Promise<{id?:string}>}) {
  return <QuizDesk portal="coach" id={(await searchParams).id} />
}
