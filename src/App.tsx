import { useRoute } from './lib/router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'
import { Quiz } from './routes/Quiz'
import { Report } from './routes/Report'
import { Settings } from './routes/Settings'
import { mockProvider } from './mock/provider'
import { MOCK_REPORT } from './mock/report'
import { storage } from './storage/local'
import type { Session } from './types'

// المرحلة 1: مزوّد أسئلة وتقرير وهميين. بالمرحلة 2 و3 بينربطوا بـ Claude.
async function finish(session: Session) {
  storage.setReport({ sessionId: session.id, createdAt: new Date().toISOString(), model: 'mock', report: MOCK_REPORT })
}

export default function App() {
  const route = useRoute()
  return (
    <Layout route={route}>
      {route === '/' && <Home />}
      {route === '/quiz' && <Quiz provider={mockProvider} onFinish={finish} />}
      {route === '/report' && <Report />}
      {route === '/settings' && <Settings />}
    </Layout>
  )
}
