import { useEffect, useRef, useState } from 'react'
import type { Answer, Question } from '../types'
import { axisLabel } from '../data/axes'

export const OTHER_LABEL = 'غير هيك، بكتب جوابي'

interface Props {
  question: Question
  initial?: Answer
  onSubmit: (a: Answer) => void
  onBack?: () => void
}

export function QuestionCard({ question: q, initial, onSubmit, onBack }: Props) {
  const [selected, setSelected] = useState<string[]>(initial?.selected ?? [])
  const [scale, setScale] = useState<number | undefined>(initial?.scale)
  const [otherOn, setOtherOn] = useState(!!initial?.other)
  const [other, setOther] = useState(initial?.other ?? '')
  const [text, setText] = useState(initial?.text ?? '')
  const [rating, setRating] = useState<Record<string, number>>(initial?.rating ?? {})
  const [showWhy, setShowWhy] = useState(false)
  const otherRef = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { if (otherOn) otherRef.current?.focus() }, [otherOn])

  const build = (patch: Partial<Answer> = {}): Answer => ({
    selected,
    scale,
    other: otherOn && other.trim() ? other.trim() : undefined,
    text: q.type === 'text' ? text.trim() : undefined,
    rating: q.type === 'rating' ? rating : undefined,
    answeredAt: new Date().toISOString(),
    ...patch,
  })

  const valid =
    q.type === 'scale' ? scale != null
    : q.type === 'text' ? text.trim().length >= 2
    : q.type === 'rating' ? (q.rating?.fields ?? []).every((f) => rating[f.key] != null)
    : selected.length > 0 || (otherOn && other.trim().length > 0)

  /** تقدّم تلقائي للاختيار الواحد والمقياس: أسرع على الموبايل */
  const autoAdvance = (a: Answer) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onSubmit(a), 260)
  }

  const pickSingle = (opt: string) => {
    setSelected([opt]); setOtherOn(false); setOther('')
    autoAdvance(build({ selected: [opt], other: undefined }))
  }
  const toggleMulti = (opt: string) =>
    setSelected((s) => (s.includes(opt) ? s.filter((x) => x !== opt) : [...s, opt]))
  const pickScale = (v: number) => { setScale(v); autoAdvance(build({ scale: v })) }
  const toggleOther = () => {
    if (q.type === 'single') setSelected([])
    setOtherOn((v) => !v)
  }

  // أرقام الكيبورد 1–5 لاختيار سريع
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return
      const n = Number(e.key)
      if (q.type === 'scale' && n >= 1 && n <= 5) pickScale(n)
      if (q.type === 'single' && n >= 1 && n <= q.options.length) pickSingle(q.options[n - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const optionCls = (on: boolean) =>
    `group flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-start text-base transition ${
      on ? 'border-ember bg-ember-soft dark:bg-ember/15' : 'border-line bg-paper hover:border-ink/30 dark:border-night-line dark:bg-night-card dark:hover:border-night-ink/30'
    }`
  const mark = (on: boolean, round: boolean) => (
    <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center border-2 ${round ? 'rounded-full' : 'rounded-md'} ${on ? 'border-ember bg-ember text-white' : 'border-line dark:border-night-line'}`}>
      {on && <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 8.5l3 3 7-7" /></svg>}
    </span>
  )

  const isChoice = q.type === 'single' || q.type === 'multi'

  return (
    <div key={q.id} className="rise">
      <p className="muted text-sm">{q.source === 'ipip' ? 'عبارة عنك' : axisLabel(q.axis)}{q.type === 'multi' && ' · اختار كل اللي بينطبق'}{q.type === 'rating' && ' · خمس تقييمات سريعة'}</p>
      <h1 className="mt-2 text-2xl leading-[1.6] font-bold sm:text-[1.7rem]">{q.question}</h1>

      <button onClick={() => setShowWhy((v) => !v)} className="mt-2 text-sm text-ember underline-offset-4 hover:underline" aria-expanded={showWhy}>
        {showWhy ? 'إخفاء' : 'ليش بسألك هالسؤال؟'}
      </button>
      {showWhy && <p className="muted mt-1 text-sm leading-6">{q.why_asking}</p>}

      <div className="mt-6 space-y-2.5" role={q.type === 'single' ? 'radiogroup' : undefined}>
        {isChoice && q.options.map((opt) => {
          const on = selected.includes(opt)
          return (
            <button key={opt} role={q.type === 'single' ? 'radio' : 'checkbox'} aria-checked={on}
              onClick={() => (q.type === 'single' ? pickSingle(opt) : toggleMulti(opt))} className={optionCls(on)}>
              {mark(on, q.type === 'single')}
              <span className="leading-7">{opt}</span>
            </button>
          )
        })}

        {isChoice && q.allow_other && (
          <>
            <button role={q.type === 'single' ? 'radio' : 'checkbox'} aria-checked={otherOn} onClick={toggleOther} className={optionCls(otherOn)}>
              {mark(otherOn, q.type === 'single')}
              <span className="leading-7">{OTHER_LABEL}</span>
            </button>
            {otherOn && (
              <textarea ref={otherRef} value={other} onChange={(e) => setOther(e.target.value)} rows={3}
                className="field" placeholder="اكتب جوابك بكلماتك…" aria-label="جوابك" />
            )}
          </>
        )}

        {q.type === 'scale' && (
          <div>
            <div className="grid grid-cols-5 gap-2" role="radiogroup">
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} role="radio" aria-checked={scale === v} aria-label={`${v} من 5`} onClick={() => pickScale(v)}
                  className={`aspect-square max-h-20 rounded-2xl border text-xl font-bold tabular-nums transition ${
                    scale === v ? 'border-ember bg-ember text-white' : 'border-line bg-paper hover:border-ink/30 dark:border-night-line dark:bg-night-card'
                  }`}>
                  {v}
                </button>
              ))}
            </div>
            <div className="muted mt-2 flex justify-between text-sm">
              <span>{q.scale_labels?.[0] ?? 'أبداً'}</span>
              <span>{q.scale_labels?.[1] ?? 'تماماً'}</span>
            </div>
          </div>
        )}

        {q.type === 'rating' && q.rating && (
          <div className="space-y-6">
            {q.rating.fields.map((f) => (
              <fieldset key={f.key}>
                <legend className="mb-2 font-medium">{f.label}</legend>
                {f.kind === 'chips' ? (
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={f.label}>
                    {f.options!.map((o, i) => (
                      <button key={o} role="radio" aria-checked={rating[f.key] === i} onClick={() => setRating((r) => ({ ...r, [f.key]: i }))}
                        className={`rounded-full border px-3.5 py-2 text-sm transition ${rating[f.key] === i ? 'border-ember bg-ember text-white' : 'border-line bg-paper hover:border-ink/30 dark:border-night-line dark:bg-night-card'}`}>
                        {o}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={f.label}>
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button key={v} role="radio" aria-checked={rating[f.key] === v} aria-label={`${f.label} ${v}`} onClick={() => setRating((r) => ({ ...r, [f.key]: v }))}
                          className={`h-12 rounded-xl border font-bold tabular-nums transition ${rating[f.key] === v ? 'border-ember bg-ember text-white' : 'border-line bg-paper hover:border-ink/30 dark:border-night-line dark:bg-night-card'}`}>
                          {v}
                        </button>
                      ))}
                    </div>
                    <div className="muted mt-1 flex justify-between text-xs"><span>{f.scale_labels?.[0]}</span><span>{f.scale_labels?.[1]}</span></div>
                  </div>
                )}
              </fieldset>
            ))}
          </div>
        )}

        {q.type === 'text' && (
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="field leading-7"
            placeholder="خذ راحتك بالكتابة…" aria-label="جوابك" autoFocus />
        )}
      </div>

      <div className="no-print mt-8 flex items-center gap-2">
        {onBack && <button className="btn-ghost" onClick={onBack}>→ رجوع</button>}
        <div className="flex-1" />
        {(q.type === 'multi' || q.type === 'text' || q.type === 'rating' || otherOn || (initial && q.type !== 'scale')) && (
          <button className="btn-primary min-w-32" disabled={!valid} onClick={() => onSubmit(build())}>التالي ←</button>
        )}
        {q.type === 'scale' && initial && (
          <button className="btn-primary min-w-32" disabled={!valid} onClick={() => onSubmit(build())}>التالي ←</button>
        )}
      </div>
    </div>
  )
}
