import { useRoute } from './lib/router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'
import { Quiz } from './routes/Quiz'
import { Report } from './routes/Report'
import { Settings } from './routes/Settings'
import { useMemo } from 'react'
import { mockProvider } from './mock/provider'
import type { QuestionProvider } from './engine/provider'
import { MOCK_REPORT } from './mock/report'
import { storage } from './storage/local'
import type { Session } from './types'

// التقرير لسا تجريبي لحد المرحلة 3.
async function finish(session: Session) {
  storage.setReport({ sessionId: session.id, createdAt: new Date().toISOString(), model: 'mock', report: MOCK_REPORT })
}

/** تحميل كود Claude (المكتبة + Zod) بس لما نحتاجه، عشان الصفحة الأولى تكون خفيفة */
function lazyClaude(apiKey: string): QuestionProvider {
  let real: Promise<QuestionProvider> | null = null
  return {
    next(session, signal) {
      real ??= import('./ai/claudeProvider').then((m) => m.claudeProvider(apiKey))
      return real.then((p) => p.next(session, signal))
    },
  }
}

export default function App() {
  const route = useRoute()
  const apiKey = storage.getApiKey()
  // مع مفتاح: Claude Haiku. بدون مفتاح: وضع تجريبي.
  const provider = useMemo(() => (apiKey ? lazyClaude(apiKey) : mockProvider), [apiKey])
  return (
    <Layout route={route}>
      {route === '/' && <Home />}
      {route === '/quiz' && <Quiz key={apiKey ? 'live' : 'demo'} provider={provider} demo={!apiKey} onFinish={finish} />}
      {route === '/report' && <Report />}
      {route === '/settings' && <Settings />}
    </Layout>
  )
}
