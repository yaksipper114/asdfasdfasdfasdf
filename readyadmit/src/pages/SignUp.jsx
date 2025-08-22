import { useState } from 'react'
import { api } from '../lib/api'

export default function SignUp() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')

    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()
    const cleanPassword = password

    if (!cleanName || !cleanEmail || cleanPassword.length < 6) {
      setError('Please enter name, valid email, and a password (6+ chars).')
      return
    }

    try {
      setLoading(true)
      const data = await api('/auth/register', {
        method: 'POST',
        auth: false, // <- IMPORTANT: no Bearer token on register
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password: cleanPassword })
      })

      if (!data?.token) throw new Error('Registration failed.')
      localStorage.setItem('token', data.token)
      window.location.href = '/'
    } catch (e) {
      setError(e.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <h1 className="h2 text-center">Create your account</h1>

      <form onSubmit={submit} className="card mt-6 space-y-4">
        <input
          value={name}
          onChange={e=>setName(e.target.value)}
          placeholder="Full name"
          className="w-full border rounded-lg px-3 py-2"
          autoComplete="name"
          required
        />
        <input
          type="email"
          value={email}
          onChange={e=>setEmail(e.target.value)}
          placeholder="Email"
          className="w-full border rounded-lg px-3 py-2"
          autoComplete="email"
          required
        />
        <input
          type="password"
          value={password}
          onChange={e=>setPassword(e.target.value)}
          placeholder="Password (6+ characters)"
          className="w-full border rounded-lg px-3 py-2"
          autoComplete="new-password"
          minLength={6}
          required
        />

        {error && <div className="text-red-600 text-sm">{error}</div>}

        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? 'Creating account…' : 'Sign Up'}
        </button>
      </form>

      <p className="text-sm text-center mt-3">
        Already have an account? <a href="/signin" className="text-gradient font-medium">Sign in</a>
      </p>
    </main>
  )
}
