import { useRoute } from './lib/router'
import { Layout } from './components/Layout'
import { Home } from './routes/Home'
import { Quiz } from './routes/Quiz'
import { Report } from './routes/Report'
import { Settings } from './routes/Settings'
import { localProvider } from './local/provider'
import { buildLocalReport } from './local/report'
import { storage } from './storage/local'
import type { Session } from './types'

// كلشي بيتحسب على جهازك: ما في أي اتصال خارجي ولا مفتاح API.
async function finish(session: Session) {
  const { report, notes } = buildLocalReport(session)
  storage.setReport({ sessionId: session.id, createdAt: new Date().toISOString(), model: 'local', report, notes })
}

export default function App() {
  const route = useRoute()
  return (
    <Layout route={route}>
      {route === '/' && <Home />}
      {route === '/quiz' && <Quiz provider={localProvider} onFinish={finish} />}
      {route === '/report' && <Report />}
      {route === '/settings' && <Settings />}
    </Layout>
  )
}
