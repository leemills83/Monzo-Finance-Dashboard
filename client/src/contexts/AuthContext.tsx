import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { AuthState, User } from '../types'
import { fetchMe } from '../services/api'

interface AuthContextValue extends AuthState {
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Allow ?demo=true to bypass auth for UI preview
    const isDemo = new URLSearchParams(location.search).get('demo') === 'true'
    if (isDemo) {
      setUser({ email: 'demo@example.com', name: 'Demo User', picture: '' })
      setIsLoading(false)
      return
    }
    fetchMe()
      .then((u) => {
        setUser(u)
        setIsLoading(false)
      })
      .catch(() => {
        setIsLoading(false)
      })
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAuthenticated: !!user, setUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
