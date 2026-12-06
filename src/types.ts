export type Axis =
  | 'story'
  | 'skills'
  | 'projects'
  | 'time'
  | 'track'
  | 'personality'
  | 'social'
  | 'resources'

export type QuestionType = 'single' | 'multi' | 'scale' | 'text' | 'rating'

export type Trait = 'E' | 'A' | 'C' | 'N' | 'O'

export interface Question {
  id: string
  axis: Axis
  question: string
  type: QuestionType
  options: string[]
  allow_other: boolean
  why_asking: string
  /** نصوص طرفي المقياس (للنوع scale) */
  scale_labels?: [string, string]
  source: 'bank' | 'ipip'
  ipip?: { trait: Trait; reverse: boolean }
  /** لأسئلة تقييم الفكرة (type = rating) */
  rating?: RatingSpec
}

export interface RatingField {
  key: string
  label: string
  kind: 'chips' | 'scale'
  options?: string[]
  scale_labels?: [string, string]
}
export interface RatingSpec {
  idea: string
  fields: RatingField[]
}

export interface Answer {
  /** لأسئلة rating: المفتاح → رقم (فهرس الخيار أو قيمة 1–5) */
  rating?: Record<string, number>
  selected: string[]
  scale?: number
  other?: string
  text?: string
  answeredAt: string
}

export interface Step {
  question: Question
  answer?: Answer
}

export type SignalKind = 'skill' | 'motive' | 'fear' | 'constraint'

export interface Signal {
  kind: SignalKind
  text: string
  fromQuestionId: string
}

export interface Session {
  version: 1
  id: string
  startedAt: string
  updatedAt: string
  steps: Step[]
  /** موقع الشاشة الحالية داخل steps */
  cursor: number
  signals: Signal[]
  /** أجوبة IPIP محفوظة حتى لو انمسحت خطوات بعد الرجوع، عشان ما تنعاد */
  ipipMemory: Record<string, Answer>
  status: 'in_progress' | 'done'
  /** تقدير عدد الأسئلة غير IPIP */
  estimate?: number
}
