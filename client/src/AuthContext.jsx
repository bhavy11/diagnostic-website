import { useEffect, useState } from 'react'
import { api } from './api'
import { AuthContext } from './auth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // true while we check "am I already logged in?"
  const [loggedOut, setLoggedOut] = useState(false) // true after the person chose to log out
  const [sessionExpired, setSessionExpired] = useState(false) // true when the server ended the session

  // Runs once when the app opens: does the browser still hold a valid login cookie?
  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null)) // 401 simply means "not logged in"
      .finally(() => setLoading(false))
  }, [])

  // api.js announces it when the server says "not logged in" on a page that needs a login.
  // Sign the person out here; ProtectedRoute then sends them to the login page.
  useEffect(() => {
    function onSessionEnded() {
      setUser(null)
      setSessionExpired(true)
    }
    window.addEventListener('auth:expired', onSessionEnded)
    return () => window.removeEventListener('auth:expired', onSessionEnded)
  }, [])

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } })
    setUser(data.user)
    setLoggedOut(false)
    setSessionExpired(false)
    return data.user
  }

  async function register(details) {
    await api('/auth/register', { method: 'POST', body: details })
    return login(details.email, details.password) // log the new user in straight away
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } finally {
      // Even if the request failed (for example no internet), leave the logged-in screens now
      setUser(null)
      setLoggedOut(true)
      setSessionExpired(false)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, loggedOut, sessionExpired, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
