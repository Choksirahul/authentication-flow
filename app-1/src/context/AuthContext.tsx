import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getCurrentUser, logout as logoutRequest } from '../api/auth'
import type { AuthResponse, AuthUser } from '../types'

type AuthSession = {
  token: string
  user: AuthUser
}

type AuthContextValue = {
  isAuthenticated: boolean
  isLoading: boolean
  loginWithResponse: (response: AuthResponse) => void
  logout: () => Promise<void>
  token: string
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

  if (storedSession) {
    try {
      const session = JSON.parse(storedSession) as AuthSession

      if (session.token && session.user) {
        clearLegacyAuthKeys()
        return session
      }
    } catch (_error) {
      localStorage.removeItem(authSessionKey)
    }
  }

  const legacyToken = localStorage.getItem('authToken')
  const legacyUser = localStorage.getItem('authUser')

  if (legacyToken && legacyUser) {
    try {
      const session = {
        token: legacyToken,
        user: JSON.parse(legacyUser) as AuthUser,
      }

      localStorage.setItem(authSessionKey, JSON.stringify(session))
      clearLegacyAuthKeys()
      return session
    } catch (_error) {
      clearLegacyAuthKeys()
    }
  }

  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession())
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function hydrateSession() {
      if (!session?.token) {
        setIsLoading(false)
        return
      }

      try {
        const response = await getCurrentUser(session.token)
        const nextSession = {
          token: session.token,
          user: response.user,
        }
        localStorage.setItem(authSessionKey, JSON.stringify(nextSession))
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
      isAuthenticated: Boolean(session?.token && session.user),
      isLoading,
      loginWithResponse(response) {
        const nextSession = {
          token: response.token,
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
      token: session?.token || '',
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
