import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signup } from '../api/auth'
import { AuthForm } from '../components/AuthForm'
import { AuthLayout } from '../components/AuthLayout'
import { AuthNav } from '../components/AuthNav'
import { useAuth } from '../context/AuthContext'
import type { AuthPayload } from '../api/auth'

export function SignupPage() {
  const navigate = useNavigate()
  const { loginWithResponse } = useAuth()
  const [message, setMessage] = useState('')

  async function handleSignup(payload: AuthPayload) {
    setMessage('')

    try {
      const response = await signup(payload)
      loginWithResponse(response)
      navigate('/')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create account')
    }
  }

  return (
    <AuthLayout
      title="Create account"
      intro="Create an account in the JSON-backed Express auth service."
    >
      <AuthNav />
      <AuthForm buttonText="Create account" isSignup message={message} onSubmit={handleSignup} />
    </AuthLayout>
  )
}
