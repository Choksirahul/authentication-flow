import { useEffect, useState } from 'react'
import { createTransferCode } from '../api/auth'
import { getDummyData } from '../api/dummyData'
import { app2Url } from '../config'
import { DataCard } from '../components/DataCard'
import { useAuth } from '../context/AuthContext'
import type { DummyItem } from '../types'

export function HomePage() {
  const { logout, token, user } = useAuth()
  const [dummyData, setDummyData] = useState<DummyItem[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [isNavigating, setIsNavigating] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function loadDummyData() {
      setIsLoadingData(true)
      setMessage('')

      try {
        const response = await getDummyData(token)
        setDummyData(response.data)
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to load protected data')
      } finally {
        setIsLoadingData(false)
      }
    }

    loadDummyData()
  }, [token])

  async function handleGoToApp2() {
    setIsNavigating(true)
    setMessage('')

    try {
      const response = await createTransferCode(token)
      window.location.href = `${app2Url}/auth/callback?code=${encodeURIComponent(response.code)}`
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create transfer code')
      setIsNavigating(false)
    }
  }

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">App 1</p>
          <h1>Welcome, {user?.name || user?.email}</h1>
        </div>
        <div className="actions">
          <button className="button secondary" disabled={isNavigating} type="button" onClick={handleGoToApp2}>
            {isNavigating ? 'Opening App 2...' : 'Go to App 2'}
          </button>
          <button className="button ghost" type="button" onClick={logout}>
            Logout
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Protected Dummy Data</h2>
            <p>This data comes from the backend JSON table.</p>
          </div>
          {isLoadingData && <span className="status">Loading...</span>}
        </div>

        {message && <p className="message">{message}</p>}

        <div className="data-grid">
          {dummyData.map((item) => (
            <DataCard item={item} key={item.id} />
          ))}
        </div>
      </section>
    </main>
  )
}
