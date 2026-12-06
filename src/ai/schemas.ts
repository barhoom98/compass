import { z } from 'zod'

const axis = z.enum(['story', 'skills', 'projects', 'time', 'track', 'personality', 'social', 'resources'])

/** الشكل اللي لازم يرجّعه Haiku لكل سؤال */
export const QuestionSchema = z.object({
  id: z.string().min(1),
  axis,
  question: z.string().min(5),
  type: z.enum(['single', 'multi', 'scale', 'text']),
  options: z.array(z.string().min(1).max(90)).max(4),
  allow_other: z.boolean(),
  why_asking: z.string().min(1),
  scale_labels: z.array(z.string()).max(2),
}).superRefine((q, ctx) => {
  const choice = q.type === 'single' || q.type === 'multi'
  if (choice && (q.options.length < 2 || q.options.length > 4)) {
    ctx.addIssue({ code: 'custom', message: 'choice questions need 2–4 options (the app appends the "other" option itself, total 3–5)' })
  }
  if (choice && new Set(q.options).size !== q.options.length) {
    ctx.addIssue({ code: 'custom', message: 'options must be unique' })
  }
  if (choice && q.options.some((o) => /غير هيك|غير ذلك|أخرى|other/i.test(o))) {
    ctx.addIssue({ code: 'custom', message: 'do not include an "other" option; the app adds it' })
  }
  if (!choice && q.options.length > 0) {
    ctx.addIssue({ code: 'custom', message: 'scale/text questions must have an empty options array' })
  }
  if (q.type === 'scale' && q.scale_labels.length !== 2) {
    ctx.addIssue({ code: 'custom', message: 'scale questions need exactly 2 scale_labels [low, high]' })
  }
})

/**
 * الشكل اللي بنطلبه من Haiku عن طريق structured outputs.
 * بدون قيود معقدة هون (عشان يتحول لـ JSON Schema)، والتحقق الدقيق بـ QuestionSchema فوق.
 */
export const NextStepSchema = z.object({
  signals: z.array(z.object({
    kind: z.enum(['skill', 'motive', 'fear', 'constraint']),
    text: z.string(),
  })),
  done: z.boolean(),
  question: z.object({
    id: z.string(),
    axis,
    question: z.string(),
    type: z.enum(['single', 'multi', 'scale', 'text']),
    options: z.array(z.string()),
    allow_other: z.boolean(),
    why_asking: z.string(),
    scale_labels: z.array(z.string()),
  }).nullable(),
})
export type NextStep = z.infer<typeof NextStepSchema>

const score5 = z.number().int().min(1).max(5)
const evidence = z.string().min(1)

/** شكل التقرير النهائي (من Sonnet بالمرحلة 3) */
export const ReportSchema = z.object({
  personality: z.object({
    summary: z.string(),
    traits: z.array(z.object({ key: z.enum(['O', 'C', 'E', 'A', 'N']), practical: z.string() })).length(5),
  }),
  strengths: z.array(z.object({ title: z.string(), evidence })).min(1),
  limits: z.array(z.object({ title: z.string(), evidence })).min(1),
  capacity: z.object({
    components: z.array(z.object({
      key: z.enum(['time', 'energy', 'track', 'focus', 'support']),
      score: z.number().int().min(0).max(20),
      reason: z.string(),
      evidence,
    })).length(5),
    verdict: z.string(),
  }),
  ideas: z.array(z.object({
    name: z.string(),
    fit: score5,
    skill: score5,
    time_to_income: score5,
    cost: score5,
    enjoyment: score5,
    note: z.string(),
  })).min(1),
  recommendation: z.object({
    start: z.string(),
    why: z.array(z.string()).min(1),
    postpone: z.array(z.object({ item: z.string(), why: z.string() })),
    stop: z.array(z.object({ item: z.string(), why: z.string() })),
  }),
  plan30: z.array(z.object({ week: z.number().int().min(1).max(4), focus: z.string(), tasks: z.array(z.string()).min(1) })).length(4),
  first48h: z.array(z.string()).length(3),
  metrics: z.array(z.object({ metric: z.string(), target: z.string(), when: z.string() })).min(1),
  retest: z.string(),
})

export type Report = z.infer<typeof ReportSchema>

export interface StoredReport {
  sessionId: string
  createdAt: string
  model: string
  report: Report
}
