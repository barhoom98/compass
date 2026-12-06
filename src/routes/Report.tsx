import { useState, type ReactNode } from 'react'
import { storage, exportJson } from '../storage/local'
import { scoreBigFive } from '../engine/bigfive'
import { CapacityGauge, IdeasTable, TraitChart } from '../components/ReportParts'
import { Disclaimer } from '../components/Disclaimer'
import { navigate } from '../lib/router'
import type { Report as R } from '../engine/reportSchema'
import type { TraitScore } from '../engine/bigfive'

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="flex items-center gap-3 text-xl font-bold">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-sm tabular-nums dark:bg-night">{n}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function toText(r: R, traits: TraitScore[], notes: string[]) {
  const cap = r.capacity.components.reduce((a, c) => a + c.score, 0)
  return [
    'ابدأ بهذا: تقريري',
    ...(notes.length ? ['', 'بصراحة:', ...notes.map((n) => `- ${n}`)] : []),
    '',
    `التوصية: ${r.recommendation.start}`,
    ...r.recommendation.why.map((w) => `- ${w}`),
    '',
    `مؤشر القدرة على الإنجاز: ${cap}/100 (${r.capacity.verdict})`,
    `السمات: ${traits.map((t) => `${t.label} ${t.score ?? '؟'}`).join(' · ')}`,
    '',
    'أول 48 ساعة:',
    ...r.first48h.map((s, i) => `${i + 1}. ${s}`),
    '',
    'خطة 30 يوم:',
    ...r.plan30.map((w) => `الأسبوع ${w.week} (${w.focus}): ${w.tasks.join('، ')}`),
    '',
    'تنبيه: تحليل إرشادي مش تشخيص نفسي.',
  ].join('\n')
}

export function Report() {
  const stored = storage.getReport()
  const session = storage.getSession()
  const [copied, setCopied] = useState(false)

  if (!stored || !session) {
    return (
      <div className="card rise mt-6 p-8 text-center">
        <h1 className="text-xl font-bold">لسا ما في تقرير</h1>
        <p className="muted mt-2">جاوب على الأسئلة أول.</p>
        <button className="btn-accent mt-5" onClick={() => navigate('/quiz')}>ابدأ</button>
      </div>
    )
  }
  const r = stored.report
  const traits = scoreBigFive(session)

  return (
    <div className="rise mt-2 space-y-5">
      <header className="pt-2">
        <p className="muted text-sm">تقريرك · {new Date(stored.createdAt).toLocaleDateString('ar', { dateStyle: 'long' })}</p>
        <p className="muted mt-1 text-xs">محسوب على جهازك بقواعد ثابتة وشفافة، بدون ذكاء اصطناعي.</p>
      </header>

      {/* البطاقة الأهم: التوصية أول إشي بيشوفه */}
      <section className="rounded-3xl bg-ink p-7 text-sand sm:p-10 dark:bg-night-ink dark:text-night">
        <p className="text-sm font-medium opacity-70">ابدأ بهذا</p>
        <h1 className="mt-3 text-2xl leading-[1.6] font-bold sm:text-3xl">{r.recommendation.start}</h1>
        <ul className="mt-5 space-y-2 leading-7 opacity-90">
          {r.recommendation.why.map((w) => <li key={w} className="flex gap-2"><span className="text-ember">●</span>{w}</li>)}
        </ul>
      </section>

      <div className="no-print flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => window.print()}>تصدير PDF</button>
        <button className="btn-ghost" onClick={async () => {
          await navigator.clipboard.writeText(toText(r, traits, stored.notes ?? [])); setCopied(true); setTimeout(() => setCopied(false), 1800)
        }}>{copied ? 'انسخ ✓' : 'نسخ النتيجة'}</button>
        <button className="btn-ghost" onClick={exportJson}>تصدير JSON</button>
      </div>

      {!!stored.notes?.length && (
        <section className="rounded-3xl border-2 border-ember/40 p-6">
          <h2 className="font-bold text-ember">بصراحة</h2>
          <ul className="mt-3 space-y-2 leading-7">{stored.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </section>
      )}

      <Disclaimer />

      <Section n={1} title="ملخص الشخصية">
        <p className="mb-6 leading-8">{r.personality.summary}</p>
        <TraitChart scores={traits} notes={r.personality.traits} />
        <p className="muted mt-5 text-xs leading-5">الأرقام محسوبة بالكود من 20 عبارة Mini-IPIP (ملكية عامة)، مش من الذكاء الاصطناعي. الخطوط عند 35 و65 بتفصل بين منخفض ومتوسط ومرتفع.</p>
      </Section>

      <Section n={2} title="نقاط القوة والقيود">
        <div className="grid gap-6 sm:grid-cols-2">
          {([['نقاط القوة الحقيقية', r.strengths], ['القيود', r.limits]] as const).map(([t, list]) => (
            <div key={t}>
              <h3 className="font-medium">{t}</h3>
              <ul className="mt-3 space-y-3">
                {list.map((x) => <li key={x.title} className="text-sm leading-6"><b>{x.title}</b><br /><span className="muted">الدليل: {x.evidence}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section n={3} title="مؤشر القدرة على الإنجاز"><CapacityGauge capacity={r.capacity} /></Section>

      <Section n={4} title="تقييم أفكارك"><IdeasTable ideas={r.ideas} /></Section>

      <Section n={5} title="التوصية: شو تأجّل وشو توقّف">
        <div className="grid gap-6 sm:grid-cols-2">
          {([['أجّل', r.recommendation.postpone], ['وقّف', r.recommendation.stop]] as const).map(([t, list]) => (
            <div key={t}>
              <h3 className="font-medium">{t}</h3>
              {list.length === 0 ? <p className="muted mt-2 text-sm">ولا إشي</p> : (
                <ul className="mt-3 space-y-3">{list.map((x) => <li key={x.item} className="text-sm leading-6"><b>{x.item}</b><br /><span className="muted">{x.why}</span></li>)}</ul>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section n={6} title="خطة 30 يوم">
        <div className="rounded-2xl bg-ember-soft p-5 dark:bg-ember/15">
          <h3 className="font-bold">أول 3 خطوات خلال 48 ساعة</h3>
          <ol className="mt-3 space-y-2">
            {r.first48h.map((s, i) => <li key={s} className="flex gap-3 leading-7"><span className="font-bold text-ember tabular-nums">{i + 1}</span>{s}</li>)}
          </ol>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {r.plan30.map((w) => (
            <div key={w.week} className="rounded-2xl border border-line p-4 dark:border-night-line">
              <p className="muted text-xs">الأسبوع {w.week}</p>
              <h3 className="font-bold">{w.focus}</h3>
              <ul className="mt-2 space-y-1 text-sm leading-6">{w.tasks.map((t) => <li key={t}>· {t}</li>)}</ul>
            </div>
          ))}
        </div>
      </Section>

      <Section n={7} title="مؤشرات النجاح">
        <ul className="space-y-2 text-sm">
          {r.metrics.map((m) => (
            <li key={m.metric} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2 dark:border-night-line">
              <span className="font-medium">{m.metric}</span><span>{m.target} <span className="muted">· {m.when}</span></span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-6"><b>إمتى تعيد الاختبار:</b> {r.retest}</p>
      </Section>
    </div>
  )
}
