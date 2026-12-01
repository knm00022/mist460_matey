import { NavLink, useNavigate } from 'react-router-dom'
import { useSession, isAdmin } from '../store/session'
import { useReservation } from '../store/reservation'
import { HOLD_MS } from '../lib/time'
import { useNow } from '../lib/useNow'
import { Countdown } from './Countdown'

function HoldPill() {
  const { startedAt, slots } = useReservation()
  const active = Boolean(startedAt && slots.length)
  const now = useNow(1000, active)
  if (!active) return null
  const left = startedAt + HOLD_MS - now
  if (left <= 0) return null
  return (
    <NavLink to="/rooms" className="hold-pill" title="You have slots on hold">
      Hold <Countdown ms={left} />
    </NavLink>
  )
}

export function NavBar() {
  const { user, signOut } = useSession()
  const clearReservation = useReservation((s) => s.clear)
  const navigate = useNavigate()

  function handleSignOut() {
    clearReservation()
    signOut()
    navigate('/login')
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <NavLink to="/rooms" className="brand">
          <img src="/favicon.svg" alt="" width="22" height="22" />
          Study Rooms
        </NavLink>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/rooms">Find a room</NavLink>
          <NavLink to="/reservations">My reservations</NavLink>
          <NavLink to="/status">Room status</NavLink>
          {isAdmin(user) && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-user">
          <HoldPill />
          <span className="nav-name">
            {user.FirstName}
            {isAdmin(user) && <span className="role-tag">Admin</span>}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
