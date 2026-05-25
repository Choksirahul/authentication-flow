import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { AuthForm } from '../components/AuthForm'
import { AuthLayout } from '../components/AuthLayout'
import { AuthNav } from '../components/AuthNav'
import { useAuth } from '../context/AuthContext'
import type { AuthPayload } from '../api/auth'

export function LoginPage() {
  const navigate = useNavigate()
  const { loginWithResponse } = useAuth()
  const [message, setMessage] = useState('')

  async function handleLogin(payload: AuthPayload) {
    setMessage('')

    try {
      const response = await login(payload)
      loginWithResponse(response)
      navigate('/')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to login')
    }
  }

  return (
    <AuthLayout
      title="Login"
      intro="Sign in with the Express backend, then load protected JSON data."
    >
      <AuthNav />
      <AuthForm buttonText="Login" message={message} onSubmit={handleLogin} />
    </AuthLayout>
  )
}
