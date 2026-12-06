import type { Question, Session, Signal } from '../types'

export interface ProviderResult {
  /** إشارات مستخرجة من آخر جواب */
  signals: Signal[]
  /** أسئلة تكيفية انطلعت منها الإشارات بهالطلب */
  extracted?: string[]
  /** null = خلصت الأسئلة التكيفية */
  next: Question | null
}

/** مصدر الأسئلة التكيفية: وهمي بالمرحلة 1، وClaude Haiku بالمرحلة 2 */
export interface QuestionProvider {
  next(session: Session, signal?: AbortSignal): Promise<ProviderResult>
}
