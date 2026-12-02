import { useEffect, useState } from 'react'
import { api } from './api'
import { AuthContext } from './auth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // true while we check "am I already logged in?"
  const [loggedOut, setLoggedOut] = useState(false) // true after the person chose to log out

  // Runs once when the app opens: does the browser still hold a valid login cookie?
  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null)) // 401 simply means "not logged in"
      .finally(() => setLoading(false))
  }, [])

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } })
    setUser(data.user)
    setLoggedOut(false)
    return data.user
  }

  async function register(details) {
    await api('/auth/register', { method: 'POST', body: details })
    return login(details.email, details.password) // log the new user in straight away
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    setLoggedOut(true)
  }

  return (
    <AuthContext.Provider value={{ user, loading, loggedOut, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
