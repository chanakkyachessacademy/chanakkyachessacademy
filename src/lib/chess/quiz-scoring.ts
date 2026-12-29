type Question = { id?: string | null; answer: 'A' | 'B' | 'C' | 'D' }

export function scoreQuiz(questions: Question[], form: FormData) {
  let correct = 0
  for (const question of questions) {
    if (!question.id) return null
    const values = form.getAll(`answer-${question.id}`)
    if (values.length !== 1 || typeof values[0] !== 'string' || !/^[ABCD]$/.test(values[0])) return null
    if (values[0] === question.answer) correct++
  }
  return { correct, total: questions.length }
}
