import { useState } from 'react'
import { exportJson, storage } from '../storage/local'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { navigate } from '../lib/router'

const mask = (k: string) => (k.length > 12 ? `${k.slice(0, 7)}…${k.slice(-4)}` : '••••')

export function Settings() {
  const [saved, setSaved] = useState(storage.getApiKey())
  const [draft, setDraft] = useState('')
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'key' | 'reset' | null>(null)
  const looksValid = /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(draft.trim())

  return (
    <div className="rise mt-4 space-y-5">
      <h1 className="text-2xl font-bold">الإعدادات</h1>

      <section className="card p-6">
        <h2 className="font-bold">مفتاح Claude API</h2>
        <p className="muted mt-1 text-sm leading-6">
          المفتاح بينحفظ بـ localStorage على هالجهاز بس، وما بيطلع إلا لـ api.anthropic.com.
          أنصحك تعمل مفتاح خاص بهالتطبيق من Claude Console وتحطله حد صرف شهري.
        </p>

        {saved ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-xl bg-sand px-3 py-2 font-mono text-sm dark:bg-night" dir="ltr">{mask(saved)}</span>
            <span className="text-sm text-emerald-700 dark:text-emerald-400">محفوظ ✓</span>
            <div className="flex-1" />
            <button className="btn-ghost" onClick={() => setConfirm('key')}>امسح المفتاح</button>
          </div>
        ) : (
          <form className="mt-4 space-y-3" onSubmit={(e) => {
            e.preventDefault()
            if (!looksValid) return
            storage.setApiKey(draft); setSaved(draft.trim()); setDraft(''); setMsg('انحفظ المفتاح على هالجهاز.')
          }}>
            <label className="block text-sm font-medium" htmlFor="apikey">المفتاح</label>
            <div className="flex gap-2">
              <input id="apikey" dir="ltr" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false}
                value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="sk-ant-…" className="field font-mono" />
              <button type="button" className="btn-ghost shrink-0" onClick={() => setShow((v) => !v)}>{show ? 'إخفاء' : 'إظهار'}</button>
            </div>
            {draft && !looksValid && <p className="text-sm text-ember">شكل المفتاح مش مزبوط. لازم يبلّش بـ sk-ant-</p>}
            <button className="btn-primary" disabled={!looksValid}>احفظ المفتاح</button>
          </form>
        )}
        {msg && <p className="mt-3 text-sm" role="status">{msg}</p>}
      </section>

      <section className="card p-6">
        <h2 className="font-bold">بياناتك</h2>
        <p className="muted mt-1 text-sm leading-6">الأجوبة والتقرير محفوظين على هالجهاز بس. التصدير ما بيشمل المفتاح.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportJson}>تصدير JSON</button>
          <button className="btn-ghost text-ember" onClick={() => setConfirm('reset')}>ابدأ من جديد</button>
        </div>
      </section>

      <ConfirmDialog open={confirm === 'key'} danger title="امسح المفتاح؟" body="رح ينمسح المفتاح من هالجهاز. أجوبتك بتضل."
        confirmLabel="امسح" onCancel={() => setConfirm(null)}
        onConfirm={() => { storage.clearApiKey(); setSaved(''); setConfirm(null); setMsg('انمسح المفتاح.') }} />
      <ConfirmDialog open={confirm === 'reset'} danger title="ابدأ من جديد؟" body="رح تنمسح كل الأجوبة والتقرير من هالجهاز. المفتاح بيضل."
        confirmLabel="امسح وابدأ" onCancel={() => setConfirm(null)}
        onConfirm={() => { storage.resetProgress(); setConfirm(null); navigate('/') }} />
    </div>
  )
}
