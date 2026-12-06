import type { Answer, Question, Session, Step } from '../types'
import { IPIP_BLOCK_AFTER, IPIP_BLOCK_SIZE, IPIP_QUESTIONS } from '../data/miniIpip.ar'
import { ADAPTIVE_TARGET } from '../data/axes'

export function newSession(): Session {
  const now = new Date().toISOString()
  return {
    version: 1,
    id: crypto.randomUUID(),
    startedAt: now,
    updatedAt: now,
    steps: [],
    cursor: 0,
    signals: [],
    ipipMemory: {},
    status: 'in_progress',
  }
}

export const adaptiveCount = (s: Session) => s.steps.filter((x) => x.question.source !== 'ipip').length
export const answeredCount = (s: Session) => s.steps.filter((x) => x.answer).length
export const estimatedTotal = (s: Session) =>
  Math.max(IPIP_QUESTIONS.length + (s.estimate ?? ADAPTIVE_TARGET), s.steps.length + (s.status === 'done' ? 0 : 1))

/** إذا وصلنا نقطة إدراج مجموعة IPIP، رجّع العبارات الجاية (مع جواب سابق إن وجد) */
export function pendingIpipBlock(s: Session): Step[] {
  const asked = new Set(s.steps.filter((x) => x.question.source === 'ipip').map((x) => x.question.id))
  const remaining = IPIP_QUESTIONS.filter((q) => !asked.has(q.id))
  if (remaining.length === 0) return []
  const blocksDue = IPIP_BLOCK_AFTER.filter((n) => adaptiveCount(s) >= n).length
  const shouldHaveAsked = Math.min(IPIP_QUESTIONS.length, blocksDue * IPIP_BLOCK_SIZE)
  const missing = shouldHaveAsked - asked.size
  if (missing <= 0) return []
  return remaining.slice(0, missing).map((q) => ({ question: q, answer: s.ipipMemory[q.id] }))
}

/** كل عبارات IPIP اللي لسا ما انسألت (بتنعرض قبل النهاية لو الأسئلة التكيفية خلصت بكير) */
export function remainingIpip(s: Session): Step[] {
  const asked = new Set(s.steps.filter((x) => x.question.source === 'ipip').map((x) => x.question.id))
  return IPIP_QUESTIONS.filter((q) => !asked.has(q.id)).map((q) => ({ question: q, answer: s.ipipMemory[q.id] }))
}

export function sameAnswer(a?: Answer, b?: Answer) {
  if (!a || !b) return false
  return (
    a.scale === b.scale &&
    (a.other ?? '') === (b.other ?? '') &&
    (a.text ?? '') === (b.text ?? '') &&
    a.selected.length === b.selected.length &&
    a.selected.every((x, i) => x === b.selected[i])
  )
}

/** هل تغيير جواب بهالموقع رح يمسح أسئلة تكيفية بعده؟ */
export function changeWouldTruncate(s: Session, index: number, answer: Answer) {
  const step = s.steps[index]
  if (!step?.answer || sameAnswer(step.answer, answer)) return false
  return s.steps.slice(index + 1).some((x) => x.question.source !== 'ipip')
}

/** حفظ جواب. إذا تغيّر جواب قديم، الخطوات اللي بعده بتنمسح (عبارات IPIP بتنحفظ بالذاكرة). */
export function applyAnswer(s: Session, index: number, answer: Answer): Session {
  const step = s.steps[index]
  const changed = !!step.answer && !sameAnswer(step.answer, answer)
  const ipipMemory = { ...s.ipipMemory }
  let steps = s.steps.map((x, i) => (i === index ? { ...x, answer } : x))
  let signals = s.signals
  if (step.question.source === 'ipip') ipipMemory[step.question.id] = answer
  if (changed && steps.slice(index + 1).some((x) => x.question.source !== 'ipip')) {
    for (const later of steps.slice(index + 1)) {
      if (later.question.source === 'ipip' && later.answer) ipipMemory[later.question.id] = later.answer
    }
    const kept = new Set(steps.slice(0, index + 1).map((x) => x.question.id))
    steps = steps.slice(0, index + 1)
    signals = signals.filter((sg) => kept.has(sg.fromQuestionId) && sg.fromQuestionId !== step.question.id)
  }
  return {
    ...s,
    steps,
    signals,
    ipipMemory,
    status: 'in_progress',
    updatedAt: new Date().toISOString(),
  }
}

export function appendSteps(s: Session, newSteps: Step[]): Session {
  return { ...s, steps: [...s.steps, ...newSteps], updatedAt: new Date().toISOString() }
}

export const questionOf = (s: Session, i: number): Question | undefined => s.steps[i]?.question
