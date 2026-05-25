import type { ReactNode } from 'react'

type AuthLayoutProps = {
  children: ReactNode
  intro: string
  title: string
}

export function AuthLayout({ children, intro, title }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">App 1 Authentication</p>
        <h1>{title}</h1>
        <p className="intro">{intro}</p>
        {children}
      </section>
    </main>
  )
}
