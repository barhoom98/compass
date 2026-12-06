import type { Session } from '../types'
import type { StoredReport } from '../ai/schemas'

/** كل البيانات بتنحفظ على هالجهاز بس. ما في أي سيرفر. */
const K = {
  apiKey: 'ibda.v1.apiKey',
  session: 'ibda.v1.session',
  report: 'ibda.v1.report',
} as const

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))

export const storage = {
  getApiKey: () => localStorage.getItem(K.apiKey) ?? '',
  setApiKey: (k: string) => localStorage.setItem(K.apiKey, k.trim()),
  clearApiKey: () => localStorage.removeItem(K.apiKey),

  getSession: () => {
    const s = read<Session>(K.session)
    return s && s.version === 1 ? s : null
  },
  setSession: (s: Session) => write(K.session, s),

  getReport: () => read<StoredReport>(K.report),
  setReport: (r: StoredReport) => write(K.report, r),

  /** «ابدأ من جديد»: بيمسح الجلسة والتقرير، والمفتاح بيضل */
  resetProgress: () => {
    localStorage.removeItem(K.session)
    localStorage.removeItem(K.report)
  },
}

/** تصدير الأجوبة والتقرير كملف JSON (بدون المفتاح أبداً) */
export function exportJson() {
  const data = {
    app: 'ابدأ بهذا',
    exportedAt: new Date().toISOString(),
    session: storage.getSession(),
    report: storage.getReport(),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ibda-bihatha-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
