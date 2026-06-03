import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return <main className="route-status">Checking session...</main>
  }

  if (!isAuthenticated) {
    return <Navigate replace to="/login" />
  }

  return children
}
