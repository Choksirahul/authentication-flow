import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getCurrentUser, logout as logoutRequest } from '../api/auth'
import type { AuthResponse, AuthUser } from '../types'

type AuthSession = {
  user: AuthUser
}

type AuthContextValue = {
  isAuthenticated: boolean
  isLoading: boolean
  loginWithResponse: (response: AuthResponse) => void
  logout: () => Promise<void>
  user: AuthUser | null
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)
const authSessionKey = 'authSession'

function clearLegacyAuthKeys() {
  localStorage.removeItem('authToken')
  localStorage.removeItem('authUser')
}

function readStoredSession() {
  const storedSession = localStorage.getItem(authSessionKey)

  if (!storedSession) {
    clearLegacyAuthKeys()
    return null
  }

  try {
    const session = JSON.parse(storedSession) as AuthSession
    return session.user ? session : null
  } catch (_error) {
    localStorage.removeItem(authSessionKey)
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession())
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function hydrateSession() {
      try {
        const response = await getCurrentUser()
        const nextSession = { user: response.user }
        localStorage.setItem(authSessionKey, JSON.stringify(nextSession))
        clearLegacyAuthKeys()
        setSession(nextSession)
      } catch (_error) {
        localStorage.removeItem(authSessionKey)
        clearLegacyAuthKeys()
        setSession(null)
      } finally {
        setIsLoading(false)
      }
    }

    hydrateSession()
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    return {
      isAuthenticated: Boolean(session?.user),
      isLoading,
      loginWithResponse(response) {
        const nextSession = {
          user: response.user,
        }

        localStorage.setItem(authSessionKey, JSON.stringify(nextSession))
        clearLegacyAuthKeys()
        setSession(nextSession)
      },
      async logout() {
        try {
          await logoutRequest()
        } finally {
          localStorage.removeItem(authSessionKey)
          clearLegacyAuthKeys()
          setSession(null)
        }
      },
      user: session?.user || null,
    }
  }, [isLoading, session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
