import {
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  login as loginRequest,
  register as registerRequest,
  type AuthResponse,
} from '../api/authApi'
import { setAccessToken } from '../api/axiosClient'
import { AuthContext } from './auth-context'
import type { LoginCredentials, RegistrationInput, User } from '../types'

const TOKEN_KEY = 'stockeasy.access-token'
const USER_KEY = 'stockeasy.user'
const EXPIRY_KEY = 'stockeasy.expires-at'

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.email === 'string' &&
    typeof candidate.full_name === 'string' &&
    (candidate.role === 'admin' || candidate.role === 'vendedor') &&
    typeof candidate.is_active === 'boolean'
  )
}

function loadStoredSession(): { user: User; expiresAt: number } | null {
  const token = window.sessionStorage.getItem(TOKEN_KEY)
  const rawUser = window.sessionStorage.getItem(USER_KEY)
  const expiresAt = Number(window.sessionStorage.getItem(EXPIRY_KEY))

  if (!token || !rawUser || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    clearStoredSession()
    return null
  }

  try {
    const user: unknown = JSON.parse(rawUser)
    if (!isUser(user) || !user.is_active) {
      clearStoredSession()
      return null
    }
    setAccessToken(token)
    return { user, expiresAt }
  } catch {
    clearStoredSession()
    return null
  }
}

function clearStoredSession(): void {
  window.sessionStorage.removeItem(TOKEN_KEY)
  window.sessionStorage.removeItem(USER_KEY)
  window.sessionStorage.removeItem(EXPIRY_KEY)
  setAccessToken(null)
}

function storeSession(session: AuthResponse): number {
  setAccessToken(session.access_token)
  const expiry = Date.now() + session.expires_in * 1000
  window.sessionStorage.setItem(TOKEN_KEY, session.access_token)
  window.sessionStorage.setItem(USER_KEY, JSON.stringify(session.user))
  window.sessionStorage.setItem(EXPIRY_KEY, String(expiry))
  return expiry
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [storedSession, setStoredSession] = useState(loadStoredSession)
  const user = storedSession?.user ?? null
  const expiresAt = storedSession?.expiresAt ?? null

  async function login(credentials: LoginCredentials): Promise<void> {
    const session = await loginRequest(credentials)
    const expiry = storeSession(session)
    setStoredSession({
      user: session.user,
      expiresAt: expiry,
    })
  }

  async function register(input: RegistrationInput): Promise<void> {
    const session = await registerRequest(input)
    const expiry = storeSession(session)
    setStoredSession({ user: session.user, expiresAt: expiry })
  }

  function logout(): void {
    clearStoredSession()
    setStoredSession(null)
  }

  useEffect(() => {
    if (expiresAt === null) return
    const timeout = window.setTimeout(
      () => {
        clearStoredSession()
        setStoredSession(null)
      },
      Math.max(expiresAt - Date.now(), 0),
    )
    return () => window.clearTimeout(timeout)
  }, [expiresAt])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null && expiresAt !== null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
