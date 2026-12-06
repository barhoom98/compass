import type { Report } from '../engine/reportSchema'
import type { TraitScore } from '../engine/bigfive'
import { TRAITS } from '../engine/bigfive'

export function TraitChart({ scores, notes }: { scores: TraitScore[]; notes: Report['personality']['traits'] }) {
  return (
    <ul className="space-y-5">
      {scores.map((t) => {
        const meta = TRAITS.find((x) => x.key === t.key)!
        const note = notes.find((n) => n.key === t.key)?.practical
        return (
          <li key={t.key}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{t.label}</span>
              <span className="tabular-nums">
                {t.score == null ? <span className="muted text-sm">ما في بيانات</span> : <><b className="text-lg">{t.score}</b><span className="muted text-sm"> / 100 · {t.level}</span></>}
              </span>
            </div>
            <div className="relative mt-2 h-3 rounded-full bg-line dark:bg-night-line" aria-hidden>
              <div className="absolute inset-y-0 start-0 rounded-full bg-ember" style={{ width: `${t.score ?? 0}%` }} />
              <div className="absolute inset-y-[-3px] start-[35%] w-px bg-ink/20 dark:bg-night-ink/20" />
              <div className="absolute inset-y-[-3px] start-[65%] w-px bg-ink/20 dark:bg-night-ink/20" />
            </div>
            <div className="muted mt-1 flex justify-between text-xs"><span>{meta.low}</span><span>{meta.high}</span></div>
            {note && <p className="mt-2 text-sm leading-7">{note}</p>}
          </li>
        )
      })}
    </ul>
  )
}

const CAP_LABELS: Record<string, string> = { time: 'الوقت', energy: 'الطاقة', track: 'سجل الإنجاز', focus: 'التركيز', support: 'الدعم' }

export function CapacityGauge({ capacity }: { capacity: Report['capacity'] }) {
  const total = capacity.components.reduce((a, c) => a + c.score, 0)
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
      <div className="relative mx-auto h-36 w-36">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="12" className="stroke-line dark:stroke-night-line" />
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-ember"
            strokeDasharray={c} strokeDashoffset={c * (1 - total / 100)} />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-4xl font-bold tabular-nums">{total}</span>
          <span className="muted text-xs">من 100</span>
        </div>
      </div>
      <div>
        <p className="font-medium leading-7">{capacity.verdict}</p>
        <ul className="mt-4 space-y-3">
          {capacity.components.map((k) => (
            <li key={k.key} className="text-sm">
              <div className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-medium">{CAP_LABELS[k.key]}</span>
                <div className="h-2 flex-1 rounded-full bg-line dark:bg-night-line"><div className="h-2 rounded-full bg-ink dark:bg-night-ink" style={{ width: `${(k.score / 20) * 100}%` }} /></div>
                <span className="w-12 text-end tabular-nums">{k.score}/20</span>
              </div>
              <p className="mt-1 leading-6">{k.reason} <span className="muted">· الدليل: {k.evidence}</span></p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export const ideaTotal = (i: Report['ideas'][number]) => i.fit + i.skill + i.time_to_income + i.cost + i.enjoyment

export function IdeasTable({ ideas }: { ideas: Report['ideas'] }) {
  // الترتيب جاي من محرك التقرير: الأولى هي الموصى فيها
  const sorted = ideas
  const cols: [keyof Report['ideas'][number], string][] = [
    ['fit', 'الملاءمة لشخصيتك'], ['skill', 'المهارة'], ['time_to_income', 'سرعة أول دخل'], ['cost', 'قلة التكلفة'], ['enjoyment', 'المتعة'],
  ]
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full min-w-[38rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="muted text-xs">
            <th className="pb-2 text-start font-medium">الفكرة</th>
            {cols.map(([, l]) => <th key={l} className="px-1 pb-2 font-medium">{l}</th>)}
            <th className="pb-2 font-medium">المجموع</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((i, idx) => (
            <tr key={i.name} className={idx === 0 ? 'bg-ember-soft dark:bg-ember/15' : ''}>
              <td className="rounded-s-xl border-t border-line py-3 ps-3 align-top dark:border-night-line">
                <div className="font-medium">{i.name}{idx === 0 && <span className="ms-2 rounded-full bg-ember px-2 py-0.5 text-[11px] text-white">الموصى فيها</span>}</div>
                <div className="muted mt-0.5 text-xs leading-5">{i.note}</div>
              </td>
              {cols.map(([k]) => (
                <td key={k} className="border-t border-line text-center tabular-nums dark:border-night-line">
                  <Dots n={i[k] as number} />
                </td>
              ))}
              <td className="rounded-e-xl border-t border-line pe-3 text-center text-base font-bold tabular-nums dark:border-night-line">{ideaTotal(i)}<span className="muted text-xs font-normal">/25</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted mt-2 text-xs leading-5">كل معيار من 5، والأعلى دائماً أحسن (5 بالتكلفة = أرخص). «الملاءمة لشخصيتك» محسوبة من سماتك وطريقة تعبيرك، والباقي من تقييمك. الترتيب بياخد كمان بعين الاعتبار استعجالك على الدخل والفكرة اللي اخترتها لما طلبت منك تختار وحدة.</p>
    </div>
  )
}

function Dots({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} من 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i <= n ? 'bg-ember' : 'bg-line dark:bg-night-line'}`} />)}
    </span>
  )
}
