export type Axis =
  | 'story'
  | 'skills'
  | 'projects'
  | 'time'
  | 'track'
  | 'personality'
  | 'social'
  | 'resources'

export type QuestionType = 'single' | 'multi' | 'scale' | 'text'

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
  source: 'ai' | 'ipip' | 'mock'
  ipip?: { trait: Trait; reverse: boolean }
}

export interface Answer {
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
  /** أسئلة تكيفية انطلعت منها إشارات (عشان ما نعيد الاستخراج) */
  extractedFrom?: string[]
  status: 'in_progress' | 'done'
}
