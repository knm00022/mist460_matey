import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Tabs } from '@base-ui/react/tabs'
import { toast } from 'sonner'
import { api } from '../api'
import { useSession } from '../store/session'

export default function Login() {
  const { user, signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [tab, setTab] = useState('signin')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' })

  if (user) return <Navigate to={location.state?.from ?? '/rooms'} replace />

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function authenticate() {
    const result = await api.authenticateUser(form.email.trim(), form.password)
    signIn(result.data)
    toast.success(`Welcome, ${result.data.FirstName}`)
    navigate(location.state?.from ?? '/rooms', { replace: true })
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await authenticate()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    setBusy(true)
    try {
      // New accounts are always created with the User role.
      await api.registerUser({ ...form, email: form.email.trim() })
      await authenticate()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-card card">
        <div className="auth-brand">
          <img src="/favicon.svg" alt="" width="36" height="36" />
          <h1>Study Rooms</h1>
          <p className="muted">Reserve a room to study with your group.</p>
        </div>

        <Tabs.Root value={tab} onValueChange={setTab}>
          <Tabs.List className="tabs">
            <Tabs.Tab value="signin" className="tab">Sign in</Tabs.Tab>
            <Tabs.Tab value="register" className="tab">Create account</Tabs.Tab>
            <Tabs.Indicator className="tab-indicator" />
          </Tabs.List>

          <Tabs.Panel value="signin">
            <form className="auth-form" onSubmit={handleSignIn}>
              <label className="field">
                <span>Email</span>
                <input type="email" required autoComplete="email" value={form.email} onChange={update('email')} />
              </label>
              <label className="field">
                <span>Password</span>
                <input type="password" required autoComplete="current-password" value={form.password} onChange={update('password')} />
              </label>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </Tabs.Panel>

          <Tabs.Panel value="register">
            <form className="auth-form" onSubmit={handleRegister}>
              <div className="field-row">
                <label className="field">
                  <span>First name</span>
                  <input required autoComplete="given-name" value={form.firstName} onChange={update('firstName')} />
                </label>
                <label className="field">
                  <span>Last name</span>
                  <input required autoComplete="family-name" value={form.lastName} onChange={update('lastName')} />
                </label>
              </div>
              <label className="field">
                <span>Email</span>
                <input type="email" required autoComplete="email" value={form.email} onChange={update('email')} />
              </label>
              <label className="field">
                <span>Password</span>
                <input type="password" required minLength={6} autoComplete="new-password" value={form.password} onChange={update('password')} />
              </label>
              <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                {busy ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          </Tabs.Panel>
        </Tabs.Root>
      </div>
    </div>
  )
}
