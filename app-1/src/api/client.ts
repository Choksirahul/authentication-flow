import { apiUrl } from '../config'

type RequestOptions = {
  body?: unknown
  method?: string
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: 'include',
    method: options.method || 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Request failed')
  }

  return result as T
}
