import { apiRequest } from './client'
import type { AuthResponse, MeResponse } from '../types'

export type AuthPayload = {
  email: string
  name?: string
  password: string
}

export function login(payload: AuthPayload) {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
  })
}

export function signup(payload: AuthPayload) {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: payload,
  })
}

export function getCurrentUser() {
  return apiRequest<MeResponse>('/auth/me')
}

export function logout() {
  return apiRequest<{ message: string }>('/auth/logout', {
    method: 'POST',
  })
}
