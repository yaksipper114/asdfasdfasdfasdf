import { useState } from 'react'
import { api } from '../lib/api'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })
      localStorage.setItem('token', data.token)
      window.location.href = '/'; // or /dashboard later
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <h1 className="h2 text-center">Welcome back</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4">
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="w-full border rounded-lg px-3 py-2" />
        <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" className="w-full border rounded-lg px-3 py-2" />
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="btn btn-primary w-full">Sign In</button>
      </form>
      <p className="text-sm text-center mt-3">
        New here? <a href="/signup" className="text-gradient font-medium">Create an account</a>
      </p>
    </main>
  )
}
