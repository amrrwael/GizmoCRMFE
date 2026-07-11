// src/api/client.ts
import axios, { type AxiosError } from 'axios'
import { useAuthStore } from '../store/authStore'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach access token to every request - WITHOUT "Bearer " prefix
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    // ✅ Remove "Bearer " prefix - just the raw token
    config.headers.Authorization = token
  }
  return config
})

let isRefreshing = false
let failedQueue: Array<{ resolve: (v: unknown) => void; reject: (e: unknown) => void }> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)))
  failedQueue = []
}

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status === 401 && !original?._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          // ✅ Remove "Bearer " prefix
          original!.headers!.Authorization = token as string
          return api(original!)
        })
      }

      original!._retry = true
      isRefreshing = true

      const { accessToken, refreshToken, setTokens, logout } = useAuthStore.getState()

      try {
        const { data } = await axios.post('/api/auth/refresh', {
          accessToken,
          refreshToken,
        })
        setTokens(data.accessToken, data.refreshToken)
        processQueue(null, data.accessToken)
        // ✅ Remove "Bearer " prefix
        original!.headers!.Authorization = data.accessToken
        return api(original!)
      } catch (refreshError) {
        processQueue(refreshError, null)
        logout()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api