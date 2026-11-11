import { mockRequest, mockDownloadBlob } from './mockApiClient'

const MOCK = import.meta.env.VITE_API_MOCK === 'true'
const RAW_BASE = import.meta.env.VITE_API_URL || '/api'
const BASE = RAW_BASE.replace(/\/+$/, '')
const AT_KEY = '_rms_at'
const RT_KEY = '_rms_rt'
const ROLE_KEY = '_rms_role'

let _accessToken = typeof window !== 'undefined' ? sessionStorage.getItem(AT_KEY) : null
let _refreshToken = typeof window !== 'undefined' ? sessionStorage.getItem(RT_KEY) : null
let _refreshPromise = null

export function setAccessToken(token) {
  _accessToken = token
  if (token) sessionStorage.setItem(AT_KEY, token)
  else sessionStorage.removeItem(AT_KEY)
}

export function setRefreshToken(token) {
  _refreshToken = token
  if (token) sessionStorage.setItem(RT_KEY, token)
  else sessionStorage.removeItem(RT_KEY)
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

async function doRefresh() {
  if (MOCK) return mockRequest('POST', '/auth/token/refresh/', { refresh: _refreshToken })
  const res = await fetch(`${BASE}/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ refresh: _refreshToken }),
  })
  if (!res.ok) throw new Error('Refresh failed')
  const data = await res.json()
  setAccessToken(data.access)
  if (data.refresh) setRefreshToken(data.refresh)
  return data
}

async function request(method, path, body = null, _retry = false) {
  if (MOCK) return mockRequest(method, path, body)
  try {
    const url = `${BASE}${path.startsWith('/') ? path : '/' + path}`
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      credentials: 'include',
      ...(body ? { body: JSON.stringify(body) } : {}),
    })

    if (res.status === 401 && !_retry && _refreshToken) {
      // Deduplicate concurrent refresh attempts
      if (!_refreshPromise) {
        _refreshPromise = doRefresh().finally(() => { _refreshPromise = null })
      }
      try {
        await _refreshPromise
        return request(method, path, body, true)
      } catch {
        // Refresh failed — fall through to throw 401
      }
    }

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

export async function downloadBlob(path) {
  if (MOCK) return mockDownloadBlob(path)
  if (!_accessToken && _refreshToken) {
    try {
      if (!_refreshPromise) {
        _refreshPromise = doRefresh().finally(() => { _refreshPromise = null })
      }
      await _refreshPromise
    } catch { }
  }
  const url = `${BASE}${path.startsWith('/') ? path : '/' + path}`
  const res = await fetch(url, {
    method: 'GET',
    headers: { ...(_accessToken ? { Authorization: `Bearer ${_accessToken}` } : {}) },
    credentials: 'include',
  })
  if (res.status === 401 && _refreshToken) {
    try {
      if (!_refreshPromise) {
        _refreshPromise = doRefresh().finally(() => { _refreshPromise = null })
      }
      await _refreshPromise
      return downloadBlob(path)
    } catch { }
  }
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
  return res.blob()
}

export async function logout(refreshTokenStr) {
  try {
    await api.post('/auth/logout/', { refresh: refreshTokenStr })
  } catch { }
  setAccessToken(null)
  setRefreshToken(null)
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(ROLE_KEY)
  }
}

export async function login(pin) {
  const data = await api.post('/auth/login/', { pin })
  setAccessToken(data.access)
  setRefreshToken(data.refresh)
  if (data.user?.role && typeof window !== 'undefined') {
    sessionStorage.setItem(ROLE_KEY, data.user.role)
  }
  return data
}

export async function refreshToken() {
  return doRefresh()
}
