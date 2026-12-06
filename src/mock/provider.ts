import type { QuestionProvider } from '../engine/provider'
import { MOCK_QUESTIONS } from './questions'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** مزوّد وهمي: بيرجّع الأسئلة بالترتيب، وبيطلع إشارة من الأجوبة المكتوبة */
export const mockProvider: QuestionProvider = {
  async next(session) {
    await wait(import.meta.env.MODE === 'test' ? 0 : 450)
    const asked = new Set(session.steps.map((s) => s.question.id))
    const last = session.steps.at(-1)
    const signals =
      last?.answer?.text || last?.answer?.other
        ? [{ kind: 'motive' as const, text: '(إشارة تجريبية من جوابك المكتوب)', fromQuestionId: last.question.id }]
        : []
    return { signals, next: MOCK_QUESTIONS.find((q) => !asked.has(q.id)) ?? null }
  },
}
