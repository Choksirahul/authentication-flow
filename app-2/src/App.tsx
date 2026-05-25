import { useEffect, useState } from 'react'
import './App.css'

type AuthUser = {
  id: string
  email: string
  name: string
}

type DummyItem = {
  id: string
  title: string
  description: string
  status: string
}

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const app1Url = import.meta.env.VITE_APP_1_URL || 'http://localhost:5173'

async function apiRequest<T>(path: string) {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: 'include',
  })
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Request failed')
  }

  return result as T
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [dummyData, setDummyData] = useState<DummyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function loadAppData() {
      try {
        const me = await apiRequest<{ user: AuthUser }>('/auth/me')
        const protectedData = await apiRequest<{ data: DummyItem[] }>('/api/dummy-data')
        setUser(me.user)
        setDummyData(protectedData.data)
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to load App 2 session')
      } finally {
        setIsLoading(false)
      }
    }

    loadAppData()
  }, [])

  if (isLoading) {
    return <main className="status-page">Checking shared session...</main>
  }

  if (!user) {
    return (
      <main className="status-page">
        <section className="panel narrow">
          <p className="eyebrow">App 2</p>
          <h1>Session required</h1>
          <p>{message || 'Please login from App 1 first.'}</p>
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
          <h1>Shared login active</h1>
          <p>Signed in as {user.name || user.email}</p>
        </div>
        <a className="button" href={app1Url}>
          Back to App 1
        </a>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Protected Data From Backend</h2>
            <p>This proves App 2 is using the same HTTP-only auth cookie.</p>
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
