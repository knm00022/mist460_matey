import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { NavBar } from './components/NavBar'
import { RequireAdmin, RequireAuth } from './components/RouteGuard'
import Login from './pages/Login'
import FindRoom from './pages/FindRoom'
import MyReservations from './pages/MyReservations'
import ReservationDetail from './pages/ReservationDetail'
import RoomStatus from './pages/RoomStatus'
import Admin from './pages/Admin'

function AppShell() {
  return (
    <RequireAuth>
      <NavBar />
      <main>
        <Outlet />
      </main>
    </RequireAuth>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AppShell />}>
        <Route path="/rooms" element={<FindRoom />} />
        <Route path="/reservations" element={<MyReservations />} />
        <Route path="/reservations/:id" element={<ReservationDetail />} />
        <Route path="/status" element={<RoomStatus />} />
        <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
      </Route>
      <Route path="*" element={<Navigate to="/rooms" replace />} />
    </Routes>
  )
}
