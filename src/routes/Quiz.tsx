import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Answer, Axis, Session } from '../types'
import { storage } from '../storage/local'
import {
  adaptiveCount, answeredCount, appendSteps, applyAnswer, changeWouldTruncate,
  estimatedTotal, newSession, pendingIpipBlock, remainingIpip,
} from '../engine/session'
import type { QuestionProvider } from '../engine/provider'
import { ADAPTIVE_MAX } from '../data/axes'
import { QuestionCard } from '../components/QuestionCard'
import { ProgressBar } from '../components/ProgressBar'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { navigate } from '../lib/router'

export function Quiz({ provider, demo, onFinish }: { provider: QuestionProvider; demo: boolean; onFinish: (s: Session) => Promise<void> }) {
  const [session, setSession] = useState<Session>(() => storage.getSession() ?? newSession())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ index: number; answer: Answer } | null>(null)
  const [finishing, setFinishing] = useState(false)
  const inflight = useRef<AbortController | null>(null)

  const save = useCallback((s: Session) => { storage.setSession(s); setSession(s) }, [])
  useEffect(() => { storage.setSession(session) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** لما نوصل لآخر سؤال: جيب الجاي (IPIP أو من المزوّد) */
  const fetchNext = useCallback(async (s: Session) => {
    if (s.status === 'done' || s.cursor < s.steps.length) return
    const block = pendingIpipBlock(s)
    if (block.length) return save(appendSteps(s, block))

    if (adaptiveCount(s) >= ADAPTIVE_MAX) {
      const rest = remainingIpip(s)
      return save(rest.length ? appendSteps(s, rest) : { ...s, status: 'done' })
    }

    inflight.current?.abort()
    const ctrl = new AbortController()
    inflight.current = ctrl
    setLoading(true); setError(null)
    try {
      const { signals, extracted = [], next } = await provider.next(s, ctrl.signal)
      if (ctrl.signal.aborted) return
      const withSignals = { ...s, signals: [...s.signals, ...signals], extractedFrom: [...(s.extractedFrom ?? []), ...extracted] }
      if (next) return save(appendSteps(withSignals, [{ question: next }]))
      const rest = remainingIpip(withSignals)
      save(rest.length ? appendSteps(withSignals, rest) : { ...withSignals, status: 'done' })
    } catch (e) {
      if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : 'صار خطأ غير متوقع')
    } finally {
      if (inflight.current === ctrl) setLoading(false)
    }
  }, [provider, save])

  useEffect(() => { void fetchNext(session) }, [session, fetchNext])
  useEffect(() => () => inflight.current?.abort(), [])

  const commit = (index: number, answer: Answer) => {
    const s = applyAnswer(session, index, answer)
    save({ ...s, cursor: index + 1 })
  }
  const submit = (answer: Answer) => {
    const i = session.cursor
    if (changeWouldTruncate(session, i, answer)) return setPending({ index: i, answer })
    commit(i, answer)
  }
  const back = () => save({ ...session, cursor: Math.max(0, session.cursor - 1) })

  const step = session.steps[session.cursor]
  const total = estimatedTotal(session)
  const doneAxes = useMemo(() => new Set<Axis>(session.steps.filter((x) => x.answer).map((x) => x.question.axis)), [session.steps])
  const currentAxis: Axis = step?.question.axis ?? session.steps.at(-1)?.question.axis ?? 'story'

  if (session.status === 'done' && !step) {
    return (
      <div className="rise card mt-6 p-7 text-center sm:p-10">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ember-soft text-ember dark:bg-ember/15">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </div>
        <h1 className="mt-4 text-2xl font-bold">خلصنا الأسئلة</h1>
        <p className="muted mt-2 leading-7">جاوبت {answeredCount(session)} سؤال. هلّق بحلل كل أجوبتك مع بعض وبطلعلك توصية وحدة.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button className="btn-accent" disabled={finishing} onClick={async () => {
            setFinishing(true)
            try { await onFinish(session); navigate('/report') } finally { setFinishing(false) }
          }}>{finishing ? 'عم بحلل…' : 'اعرض تقريري'}</button>
          <button className="btn-ghost" onClick={back}>→ راجع أجوبتي</button>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-2">
      {demo && (
        <p className="no-print mb-4 rounded-2xl bg-ember-soft px-4 py-2.5 text-sm dark:bg-ember/15">
          وضع تجريبي: الأسئلة ثابتة ومش متكيّفة.{' '}
          <button className="font-medium text-ember underline underline-offset-4" onClick={() => navigate('/settings')}>حط مفتاح Claude</button>
        </p>
      )}
      <ProgressBar current={Math.min(session.cursor + 1, total)} total={total} axis={currentAxis} doneAxes={doneAxes} />
      <div className="mt-8 min-h-[22rem]">
        {step ? (
          <QuestionCard key={step.question.id + session.cursor} question={step.question} initial={step.answer}
            onSubmit={submit} onBack={session.cursor > 0 ? back : undefined} />
        ) : error ? (
          <div className="card rise p-6" role="alert">
            <h2 className="font-bold">ما قدرت أجيب السؤال الجاي</h2>
            <p className="muted mt-2 leading-7">{error}</p>
            <div className="mt-4 flex gap-2">
              <button className="btn-primary" onClick={() => void fetchNext(session)}>جرّب مرة ثانية</button>
              <button className="btn-ghost" onClick={() => navigate('/settings')}>الإعدادات</button>
              {session.cursor > 0 && <button className="btn-ghost" onClick={back}>→ رجوع</button>}
            </div>
          </div>
        ) : (
          <div className="rise" aria-live="polite" aria-busy={loading}>
            <p className="muted text-sm">عم بفكّر بالسؤال الجاي بناءً على أجوبتك…</p>
            <div className="mt-3 h-8 w-4/5 animate-pulse rounded-xl bg-line dark:bg-night-line" />
            <div className="mt-6 space-y-2.5">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-line/60 dark:bg-night-line/60" />)}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!pending}
        title="تغيير جواب قديم"
        body="لأن الأسئلة بتتبنى على أجوبتك، تغيير هالجواب رح يمسح الأسئلة اللي بعده وأسألك أسئلة جديدة. أجوبتك على عبارات الشخصية بتضل محفوظة."
        confirmLabel="غيّر وكمّل"
        onCancel={() => setPending(null)}
        onConfirm={() => { if (pending) commit(pending.index, pending.answer); setPending(null) }}
      />
    </div>
  )
}
