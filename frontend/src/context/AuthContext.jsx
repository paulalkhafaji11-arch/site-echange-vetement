/**
 * src/context/AuthContext.jsx
 * Gestion centralisée de l'authentification
 * 
 * Fournit: user, token, login, logout, isAuthenticated
 */

import React, { createContext, useState, useCallback, useEffect } from 'react'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Récupérer token stocké au montage
  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token')
    if (storedToken) {
      setToken(storedToken)
      // Optionnel: valider token avec /auth/me
      validateToken(storedToken)
    }
    setLoading(false)
  }, [])

  const validateToken = useCallback(async (t) => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        headers: { 'Authorization': `Bearer ${t}` }
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.data)
      } else {
        // Token invalide
        logout()
      }
    } catch (err) {
      console.error('Token validation failed:', err)
      logout()
    }
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      setError(null)
      setLoading(true)
      
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.message || 'Login failed')
      }

      const data = await res.json()
      const newToken = data.data.token
      
      setToken(newToken)
      setUser(data.data.user)
      localStorage.setItem('auth_token', newToken)
      
      return data.data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const signup = useCallback(async (email, password, name) => {
    try {
      setError(null)
      setLoading(true)
      
      const res = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.message || 'Signup failed')
      }

      const data = await res.json()
      const newToken = data.data.token
      
      setToken(newToken)
      setUser(data.data.user)
      localStorage.setItem('auth_token', newToken)
      
      return data.data
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('auth_token')
  }, [])

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated: !!user && !!token,
    login,
    signup,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Hook custom
export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
