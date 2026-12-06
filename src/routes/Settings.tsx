import { useState } from 'react'
import { exportJson, storage } from '../storage/local'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { navigate } from '../lib/router'

export function Settings() {
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="rise mt-4 space-y-5">
      <h1 className="text-2xl font-bold">الإعدادات</h1>

      <section className="card p-6">
        <h2 className="font-bold">الخصوصية</h2>
        <p className="muted mt-1 text-sm leading-6">
          التطبيق بيشتغل بالكامل على جهازك: الأسئلة والتحليل والتقرير كلها محسوبة محلياً.
          ما في أي اتصال بخدمة خارجية، ولا ذكاء اصطناعي، ولا مفتاح API، ولا تكلفة.
        </p>
      </section>

      <section className="card p-6">
        <h2 className="font-bold">بياناتك</h2>
        <p className="muted mt-1 text-sm leading-6">الأجوبة والتقرير محفوظين على هالجهاز بس (localStorage).</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportJson}>تصدير JSON</button>
          <button className="btn-ghost text-ember" onClick={() => setConfirm(true)}>ابدأ من جديد</button>
        </div>
      </section>

      <ConfirmDialog open={confirm} danger title="ابدأ من جديد؟" body="رح تنمسح كل الأجوبة والتقرير من هالجهاز. إذا بدك نسخة، صدّرها أول."
        confirmLabel="امسح وابدأ" onCancel={() => setConfirm(false)}
        onConfirm={() => { storage.resetProgress(); setConfirm(false); navigate('/') }} />
    </div>
  )
}
