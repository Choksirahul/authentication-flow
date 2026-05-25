import { apiUrl } from '../config'

type RequestOptions = {
  body?: unknown
  method?: string
  token?: string
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Request failed')
  }

  return result as T
}
