import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthPayload } from '../api/auth'

type AuthFormProps = {
  buttonText: string
  isSignup?: boolean
  message: string
  onSubmit: (payload: AuthPayload) => Promise<void>
}

export function AuthForm({ buttonText, isSignup = false, message, onSubmit }: AuthFormProps) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)

    try {
      await onSubmit({
        email,
        password,
        ...(isSignup ? { name } : {}),
      })
      setPassword('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {isSignup && (
        <label>
          Name
          <input
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Rahul"
          />
        </label>
      )}

      <label>
        Email
        <input
          autoComplete="email"
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
      </label>

      <label>
        Password
        <input
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          required
          minLength={6}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 6 characters"
        />
      </label>

      {message && <p className="message">{message}</p>}

      <button className="button primary" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Please wait...' : buttonText}
      </button>
    </form>
  )
}
