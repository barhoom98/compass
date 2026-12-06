import type { Question, Session, Signal } from '../types'

export interface ProviderResult {
  /** إشارات مستخرجة من آخر جواب */
  signals: Signal[]
  /** null = خلصت الأسئلة */
  next: Question | null
  /** تقدير عدد الأسئلة (غير عبارات IPIP) بالجلسة كاملة، لشريط التقدم */
  estimate?: number
}

/** مصدر الأسئلة: بنك أسئلة محلي بقواعد تكيّف بسيطة */
export interface QuestionProvider {
  next(session: Session, signal?: AbortSignal): Promise<ProviderResult>
}
