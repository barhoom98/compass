import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { QuestionProvider } from '../engine/provider'
import type { Question, Session, Signal } from '../types'
import { NextStepSchema, QuestionSchema } from './schemas'
import { ANALYST_PERSONA, QUESTION_INSTRUCTIONS, buildInterviewContext, pendingSignalStep } from './prompts'
import { FriendlyError, MODELS, makeClient, toFriendly } from './client'
import { ADAPTIVE_MIN, AXES, AXIS_MIN } from '../data/axes'
import { adaptiveCount } from '../engine/session'

const VALIDATION_RETRIES = 2

/** شو الغلط بالمخرج؟ (null = تمام) */
function problemWith(s: Session, out: ReturnType<typeof NextStepSchema.parse>): string | null {
  if (out.done) {
    const n = adaptiveCount(s)
    const thin = AXES.filter((ax) => s.steps.filter((x) => x.answer && x.question.source !== 'ipip' && x.question.axis === ax.key).length < AXIS_MIN)
    if (n < ADAPTIVE_MIN) return `done=true is not allowed yet: only ${n} adaptive questions answered (min ${ADAPTIVE_MIN}). Ask another question.`
    if (thin.length) return `done=true is not allowed yet: axes below ${AXIS_MIN} questions: ${thin.map((a) => a.key).join(', ')}. Ask about one of them.`
    return null
  }
  if (!out.question) return 'done=false but question is null. Provide the next question.'
  const r = QuestionSchema.safeParse(out.question)
  if (!r.success) return r.error.issues.map((i) => `${i.path.join('.') || 'question'}: ${i.message}`).join('; ')
  const asked = new Set(s.steps.map((x) => x.question.question.trim()))
  if (asked.has(out.question.question.trim())) return 'This exact question was already asked. Ask a different one.'
  return null
}

export function claudeProvider(apiKey: string): QuestionProvider {
  const client = makeClient(apiKey)
  return {
    async next(session, signal) {
      const lastStep = pendingSignalStep(session)
      let feedback: string | undefined
      for (let attempt = 0; attempt <= VALIDATION_RETRIES; attempt++) {
        let res
        try {
          res = await client.messages.parse(
            {
              model: MODELS.questions,
              max_tokens: 4000,
              system: [{ type: 'text', text: `${ANALYST_PERSONA}\n\n${QUESTION_INSTRUCTIONS}`, cache_control: { type: 'ephemeral' } }],
              messages: [{ role: 'user', content: buildInterviewContext(session, feedback) }],
              output_config: { effort: 'low', format: zodOutputFormat(NextStepSchema) },
            },
            { signal },
          )
        } catch (e) {
          throw toFriendly(e)
        }
        if (res.stop_reason === 'refusal') throw new FriendlyError('Claude رفض يكمّل بهالطلب. جرّب تعدّل آخر جواب.', 'refusal')
        const out = res.parsed_output
        if (!out) { feedback = res.stop_reason === 'max_tokens' ? 'Output was cut off. Be shorter.' : 'Output did not match the JSON schema.'; continue }
        const problem = problemWith(session, out)
        if (problem) { feedback = problem; continue }

        const signals: Signal[] = lastStep
          ? out.signals.filter((x) => x.text.trim()).map((x) => ({ ...x, fromQuestionId: lastStep.question.id }))
          : []
        const extracted = lastStep ? [lastStep.question.id] : []
        if (out.done || !out.question) return { signals, extracted, next: null }

        const q = out.question
        const choice = q.type === 'single' || q.type === 'multi'
        const next: Question = {
          id: `ai-${session.steps.length + 1}-${q.id}`.slice(0, 60),
          axis: q.axis,
          question: q.question.trim(),
          type: q.type,
          options: choice ? q.options.map((o) => o.trim()) : [],
          allow_other: choice, // دائماً «غير هيك» آخر خيار بأسئلة الاختيار
          why_asking: q.why_asking.trim(),
          scale_labels: q.type === 'scale' ? [q.scale_labels[0], q.scale_labels[1]] : undefined,
          source: 'ai',
        }
        return { signals, extracted, next }
      }
      throw new FriendlyError('Claude رجّع سؤال بشكل مش مزبوط أكثر من مرة. جرّب كمان مرة.', 'invalid')
    },
  }
}
