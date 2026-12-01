import { Navigate, useLocation } from 'react-router-dom'
import { useSession, isAdmin } from '../store/session'

export function RequireAuth({ children }) {
  const user = useSession((s) => s.user)
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

// Note: this only hides the page. The API itself has no auth tokens, so it
// cannot stop someone from calling the admin endpoint directly.
export function RequireAdmin({ children }) {
  const user = useSession((s) => s.user)
  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin(user)) return <Navigate to="/rooms" replace />
  return children
}
