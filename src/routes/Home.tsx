import { useState } from 'react'
import { storage } from '../storage/local'
import { answeredCount, estimatedTotal } from '../engine/session'
import { navigate } from '../lib/router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Disclaimer } from '../components/Disclaimer'
import { AXES } from '../data/axes'

export function Home() {
  const [, force] = useState(0)
  const [confirmReset, setConfirmReset] = useState(false)
  const session = storage.getSession()
  const report = storage.getReport()
  const hasKey = !!storage.getApiKey()
  const inProgress = session && session.status === 'in_progress' && answeredCount(session) > 0

  return (
    <div className="rise">
      <section className="pt-6 pb-8 sm:pt-12">
        <p className="text-sm font-medium text-ember">لما يكون عندك أفكار كثيرة ووقت قليل</p>
        <h1 className="mt-3 text-[2.1rem] leading-[1.35] font-bold sm:text-5xl sm:leading-[1.3]">
          جاوب على أسئلة صريحة،<br />
          <span className="text-ember">وطلّع بخطوة وحدة</span> تبدأ فيها.
        </h1>
        <p className="muted mt-5 max-w-xl text-lg leading-8">
          محلل بيسألك سؤال ورا سؤال عن مهاراتك ووقتك وطاقتك وسجلّك بالإنجاز، وبيقيس قدرتك الحقيقية،
          وبيعطيك توصية وحدة لتبني دخل ثاني من السوشال ميديا، مع خطة 30 يوم.
        </p>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          {inProgress ? (
            <>
              <button className="btn-accent text-lg" onClick={() => navigate('/quiz')}>
                كمّل من وين ما وقفت ({answeredCount(session)} من ~{estimatedTotal(session)})
              </button>
              <button className="btn-ghost" onClick={() => setConfirmReset(true)}>ابدأ من جديد</button>
            </>
          ) : (
            <button className="btn-accent text-lg" onClick={() => navigate('/quiz')}>ابدأ · حوالي 13 دقيقة</button>
          )}
          {report && <button className="btn-primary" onClick={() => navigate('/report')}>شوف تقريري</button>}
        </div>

        {!hasKey && (
          <p className="muted mt-4 text-sm">
            بدون مفتاح، التطبيق بيشتغل بوضع تجريبي.{' '}
            <button className="text-ember underline underline-offset-4" onClick={() => navigate('/settings')}>حط مفتاح Claude</button>{' '}
            عشان تصير الأسئلة والتقرير حقيقية.
          </p>
        )}
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="font-bold">شو رح نغطي</h2>
        <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {AXES.map((a, i) => (
            <li key={a.key} className="flex items-center gap-2 text-sm">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sand text-xs font-bold tabular-nums dark:bg-night">{i + 1}</span>
              {a.label}
            </li>
          ))}
        </ol>
        <div className="muted mt-6 grid gap-3 border-t border-line pt-5 text-sm leading-6 sm:grid-cols-3 dark:border-night-line">
          <p><strong className="text-ink dark:text-night-ink">بيانات على جهازك بس.</strong> الأجوبة والمفتاح ما بيطلعوا لأي مكان غير Claude.</p>
          <p><strong className="text-ink dark:text-night-ink">صراحة مع دفء.</strong> إذا بتبالغ بتقدير وقتك، رح تسمعها بلطف.</p>
          <p><strong className="text-ink dark:text-night-ink">كل حكم مع دليله.</strong> من أجوبتك أنت، مش تخمين.</p>
        </div>
      </section>

      <Disclaimer className="mt-6" />

      <ConfirmDialog open={confirmReset} danger title="ابدأ من جديد؟"
        body="رح تنمسح كل الأجوبة والتقرير من هالجهاز. المفتاح بيضل. إذا بدك نسخة، صدّرها من الإعدادات أول."
        confirmLabel="امسح وابدأ" onCancel={() => setConfirmReset(false)}
        onConfirm={() => { storage.resetProgress(); setConfirmReset(false); force((n) => n + 1); navigate('/quiz') }} />
    </div>
  )
}
