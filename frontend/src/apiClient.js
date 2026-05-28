const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

let _accessToken = null

export function setAccessToken(token) {
  _accessToken = token
}

export function getAccessToken() {
  return _accessToken
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    ...(_accessToken ? { Authorization: `Bearer ${_accessToken}` } : {}),
  }
}

async function request(method, path, body = null) {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: authHeaders(),
      credentials: 'include',
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw Object.assign(new Error(err.detail ?? `HTTP ${res.status}`), {
        status: res.status,
        data: err,
      })
    }
    if (res.status === 204) return null
    return res.json()
  } catch (err) {
    if (err?.status) throw err
    const wrapped = Object.assign(new Error('Network error'), { isNetwork: true })
    throw wrapped
  }
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
}

export async function login(username, password) {
  const data = await api.post('/auth/token/', { username, password })
  setAccessToken(data.access)
  return data
}

export async function refreshToken() {
  const data = await api.post('/auth/token/refresh/', {})
  setAccessToken(data.access)
  return data
}
