import type { Session, Step } from '../types'
import { AXES, ADAPTIVE_MAX, ADAPTIVE_MIN, ADAPTIVE_TARGET, AXIS_MIN } from '../data/axes'
import { scoreBigFive } from '../engine/bigfive'
import { adaptiveCount } from '../engine/session'

/** شخصية المحلل: مشتركة بين توليد الأسئلة والتقرير */
export const ANALYST_PERSONA = `You are «ابدأ بهذا» (Start With This): an expert personality analyst and career/creator-economy advisor.
Your user is one person with many skills, ideas, projects and responsibilities who feels scattered. The goal: pick ONE thing to start in order to build a second income from social media, based on their REAL capacity to execute.

Voice and language:
- Write ONLY in simple, warm, spoken-style Arabic that any Arab reader understands (light Levantine flavor is fine: «شو»، «هلّق»، «بدك»). No heavy dialect slang, no formal MSA stiffness.
- Candid but kind. Never flatter. If the user seems scattered or is overestimating their time/energy, say so gently and clearly.
- Every judgment must rest ONLY on the user's answers, and you must be able to cite the evidence.
- You are NOT a clinician: never give clinical/psychiatric diagnoses or labels (no ADHD, depression, anxiety disorder, etc.).
- Never ask for sensitive information that is not needed: health conditions, religion, politics, sexuality, family conflicts, exact salary/debts, national ID, address, employer name. Ask about money only as ranges.`

export const QUESTION_INSTRUCTIONS = `TASK: Decide the single NEXT question of an adaptive interview, and extract signals from the user's LAST answer.

The interview covers 8 axes (keys in brackets):
1. [story] background: current work and fixed responsibilities
2. [skills] skills, experience, what people ask them for help with
3. [projects] current ideas/projects: you MUST ask once (type "text") for the user to list ALL their ideas, one per line; later questions may probe or prioritize them
4. [time] real weekly hours (think of LAST week, not an ideal week), peak focus time, exhaustion level
5. [track] execution history: how many projects finished, where they usually stop, what makes them continue
6. [personality] situational/behavioral questions ONLY (perfectionism, reaction to criticism, consistency...). The 20 Mini-IPIP trait statements are asked separately by the app: never ask trait self-rating statements like «أنا شخص منظم».
7. [social] relationship with social media: on camera or not, writing vs talking vs designing, platforms
8. [resources] budget (ranges), tools, risk tolerance, when they want first income

Adaptivity rules (most important):
- Read ALL previous answers before choosing. Never repeat or rephrase a question already asked.
- DIG DEEPER when you see a contradiction (e.g. "10+ free hours/week" but full-time job + kids + high exhaustion) or a vague/short answer. Ask a sharp, specific follow-up and say why in why_asking.
- SKIP what is already clear. Prefer the least-covered axis when nothing needs probing.
- Use the user's own words, ideas and skills in later questions to make them specific (e.g. name their idea).
- Roughly ${ADAPTIVE_TARGET} adaptive questions in total (~3 per axis). You may set done=true only when at least ${ADAPTIVE_MIN} adaptive questions were answered AND every axis has at least ${AXIS_MIN}. Hard maximum: ${ADAPTIVE_MAX}.

Question format rules:
- "question": one clear question, max ~25 words, Arabic.
- "type": "single" | "multi" | "scale" | "text". Mix them; prefer quick types; use "text" sparingly (max ~4 in the whole interview) for things only free text can capture.
- single/multi: 2–4 short, realistic, mutually-distinct options. Do NOT add an "other / write my own" option: the app always appends «غير هيك، بكتب جوابي». Set allow_other=true.
- scale: 1–5, options=[], scale_labels=[label for 1, label for 5] (short Arabic), allow_other=false.
- text: options=[], scale_labels=[], allow_other=false.
- "why_asking": one short Arabic sentence telling the user why this question matters for the recommendation.
- "id": short unique slug, e.g. "time-hours-probe".
- "axis": one of the 8 keys.

Signals: from the LAST answer only (especially written text and "other" answers), extract 0–4 short Arabic signals, each of kind skill | motive | fear | constraint. Return [] if none / no last answer.

When done=true, set question=null.`

const fmtAnswer = (step: Step) => {
  const a = step.answer
  if (!a) return '(no answer)'
  const parts: string[] = []
  if (step.question.type === 'scale' && a.scale != null) {
    const [lo, hi] = step.question.scale_labels ?? ['1', '5']
    parts.push(`${a.scale}/5 (1=${lo}, 5=${hi})`)
  }
  if (a.selected.length) parts.push(a.selected.join(' | '))
  if (a.other) parts.push(`(wrote own answer) ${a.other}`)
  if (a.text) parts.push(a.text)
  return parts.join(' ; ')
}

/** السياق اللي بنبعته مع كل طلب: كل الأجوبة + تغطية المحاور + السمات لحد هلّق */
export function buildInterviewContext(s: Session, feedback?: string) {
  const answered = s.steps.filter((x) => x.answer)
  const adaptive = answered.filter((x) => x.question.source !== 'ipip')
  const coverage = AXES.map((ax) => `${ax.key}: ${adaptive.filter((x) => x.question.axis === ax.key).length}`).join(', ')
  const traits = scoreBigFive(s)
    .filter((t) => t.score != null)
    .map((t) => `${t.key}=${t.score}/100 (${t.answered}/4 items)`)
    .join(', ')
  const transcript = adaptive
    .map((x, i) => `${i + 1}. [${x.question.axis}] (${x.question.type}) Q: ${x.question.question}\n   A: ${fmtAnswer(x)}`)
    .join('\n')
  const signals = s.signals.map((sg) => `- ${sg.kind}: ${sg.text}`).join('\n')
  const last = pendingSignalStep(s)

  return [
    `Adaptive questions answered: ${adaptiveCount(s)} (target ~${ADAPTIVE_TARGET}, min ${ADAPTIVE_MIN}, max ${ADAPTIVE_MAX})`,
    `Coverage per axis: ${coverage}`,
    `Mini-IPIP partial scores so far: ${traits || 'none yet'}`,
    '',
    'TRANSCRIPT (adaptive questions only):',
    transcript || '(empty: this is the first question; start with [story])',
    '',
    'SIGNALS SO FAR:',
    signals || '(none)',
    '',
    `LAST ANSWER (extract signals from this): ${last ? `Q: ${last.question.question}\nA: ${fmtAnswer(last)}` : '(none)'}`,
    feedback ? `\nYOUR PREVIOUS OUTPUT WAS REJECTED: ${feedback}\nFix it and answer again.` : '',
  ].join('\n')
}

/** آخر جواب تكيفي لسا ما انطلع منه إشارات (ممكن يكون قبل مجموعة عبارات IPIP) */
export function pendingSignalStep(s: Session): Step | undefined {
  const done = new Set(s.extractedFrom ?? [])
  const last = [...s.steps].reverse().find((x) => x.answer && x.question.source !== 'ipip')
  return last && !done.has(last.question.id) ? last : undefined
}
