export type AuthUser = {
  id: string
  email: string
  name: string
}

export type AuthResponse = {
  message: string
  token: string
  user: AuthUser
}

export type MeResponse = {
  user: AuthUser
}

export type DummyItem = {
  id: string
  title: string
  description: string
  status: string
}
