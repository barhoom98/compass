import type { QuestionProvider } from '../engine/provider'
import type { Question, Session } from '../types'
import { answerOf, definitions } from './bank'

/** المزوّد المحلي: أول سؤال بالترتيب لسا ما انسأل وشروطه متحققة */
export const localProvider: QuestionProvider = {
  async next(session: Session) {
    const asked = new Set(session.steps.map((x) => x.question.id))
    const defs = definitions(session)
    let next: Question | null = null
    let remaining = 0
    for (const d of defs) {
      if (asked.has(d.id)) continue
      const built = d.build(session)
      if (!built) continue
      remaining++
      if (!next) next = { ...built, id: d.id, axis: d.axis, source: 'bank' }
    }
    const askedNonIpip = session.steps.filter((x) => x.question.source !== 'ipip').length
    // قبل ما نعرف الأفكار، منفترض 3 أفكار + سؤال الاختيار
    const guessIdeas = answerOf(session, 'p_list') ? 0 : 4
    return { signals: [], next, estimate: askedNonIpip + remaining + guessIdeas }
  },
}
