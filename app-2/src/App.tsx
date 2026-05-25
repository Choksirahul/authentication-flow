import { useEffect, useState } from 'react'
import './App.css'

type AuthUser = {
  id: string
  email: string
  name: string
}

type AuthSession = {
  token: string
  user: AuthUser
}

type AuthResponse = AuthSession & {
  message: string
}

type DummyItem = {
  id: string
  title: string
  description: string
  status: string
}

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const app1Url = import.meta.env.VITE_APP_1_URL || 'http://localhost:5173'
const authSessionKey = 'authSession'

async function apiRequest<T>(path: string, options: { body?: unknown; method?: string; token?: string } = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Request failed')
  }

  return result as T
}

function readStoredSession() {
  const storedSession = localStorage.getItem(authSessionKey)

  if (!storedSession) {
    return null
  }

  try {
    const session = JSON.parse(storedSession) as AuthSession
    return session.token && session.user ? session : null
  } catch (_error) {
    localStorage.removeItem(authSessionKey)
    return null
  }
}

function App() {
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession())
  const [dummyData, setDummyData] = useState<DummyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function loadAppData() {
      try {
        const callbackUrl = new URL(window.location.href)
        const code = callbackUrl.searchParams.get('code')
        let activeSession = session

        if (window.location.pathname === '/auth/callback' && code) {
          const response = await apiRequest<AuthResponse>('/auth/exchange-code', {
            method: 'POST',
            body: { code },
          })
          const nextSession = {
            token: response.token,
            user: response.user,
          }

          activeSession = nextSession
          localStorage.setItem(authSessionKey, JSON.stringify(nextSession))
          setSession(nextSession)
          window.history.replaceState({}, '', '/')
        }

        if (!activeSession?.token) {
          setMessage('Please login from App 1 first.')
          return
        }

        const me = await apiRequest<{ user: AuthUser }>('/auth/me', {
          token: activeSession.token,
        })
        const protectedData = await apiRequest<{ data: DummyItem[] }>('/api/dummy-data', {
          token: activeSession.token,
        })
        const verifiedSession = {
          token: activeSession.token,
          user: me.user,
        }

        localStorage.setItem(authSessionKey, JSON.stringify(verifiedSession))
        setSession(verifiedSession)
        setDummyData(protectedData.data)
      } catch (error) {
        localStorage.removeItem(authSessionKey)
        setSession(null)
        setMessage(error instanceof Error ? error.message : 'Unable to load App 2 session')
      } finally {
        setIsLoading(false)
      }
    }

    loadAppData()
  }, [])

  if (isLoading) {
    return <main className="status-page">Checking transfer session...</main>
  }

  if (!session) {
    return (
      <main className="status-page">
        <section className="panel narrow">
          <p className="eyebrow">App 2</p>
          <h1>Session required</h1>
          <p>{message}</p>
          <a className="button" href={app1Url}>
            Go to App 1
          </a>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">App 2</p>
          <h1>Transfer login active</h1>
          <p>Signed in as {session.user.name || session.user.email}</p>
        </div>
        <a className="button" href={app1Url}>
          Back to App 1
        </a>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Protected Data From Backend</h2>
            <p>This proves App 2 exchanged a one-time code for its own JWT session.</p>
          </div>
        </div>

        <div className="data-grid">
          {dummyData.map((item) => (
            <article className="data-card" key={item.id}>
              <span>{item.status}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
