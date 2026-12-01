import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api } from '../api'
import { useSession } from '../store/session'
import { summarizeDetails } from '../lib/reservations'
import { isActiveStatus } from '../lib/status'
import { formatDate, formatDuration, formatTime } from '../lib/time'
import { StatusBadge } from '../components/StatusBadge'

function ReservationRow({ r }) {
  const s = r.summary
  return (
    <li>
      <Link to={`/reservations/${r.ReservationID}`} className="res-row">
        <div className="res-when">
          {s ? (
            <>
              <span className="res-date">{formatDate(s.date)}</span>
              <span className="res-time">{formatTime(s.start)} – {formatTime(s.end)}</span>
            </>
          ) : (
            <span className="res-date muted">No time slots</span>
          )}
        </div>
        <div className="res-room">
          {s ? <>{s.roomNumber} <span className="muted">· Floor {s.floor}</span></> : <span className="muted">Reservation #{r.ReservationID}</span>}
          {r.TotalTimeReserved > 0 && <span className="muted"> · {formatDuration(r.TotalTimeReserved)}</span>}
        </div>
        <StatusBadge status={r.ReservationStatus} />
        <span className="chevron" aria-hidden>›</span>
      </Link>
    </li>
  )
}

export default function MyReservations() {
  const user = useSession((s) => s.user)
  const [items, setItems] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const { data } = await api.getUserReservations(user.AppUserID)
        // ReservationDateTime is when it was *made*; the room and time come from the details.
        const withDetails = await Promise.all(
          data.map(async (r) => {
            if (r.ReservationStatus === 'Cancelled') return { ...r, summary: null }
            try {
              const details = await api.getReservationDetails(r.ReservationID)
              return { ...r, summary: summarizeDetails(details.data) }
            } catch {
              return { ...r, summary: null }
            }
          }),
        )
        if (!cancelled) setItems(withDetails)
      } catch (e) {
        toast.error(e.message)
        if (!cancelled) setItems([])
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user.AppUserID])

  const sortKey = (r) => (r.summary ? `${r.summary.date} ${String(r.summary.start).padStart(4, '0')}` : '')
  const active = (items ?? [])
    .filter((r) => isActiveStatus(r.ReservationStatus) && r.summary)
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  const history = (items ?? [])
    .filter((r) => !active.includes(r))
    .sort((a, b) => String(b.ReservationDateTime).localeCompare(String(a.ReservationDateTime)))

  return (
    <div className="page page-narrow">
      <header className="page-header page-header-row">
        <div>
          <h1>My reservations</h1>
          <p className="muted">Check in when you arrive and check out when you leave.</p>
        </div>
        <Link to="/rooms" className="btn btn-primary">New reservation</Link>
      </header>

      {items === null ? (
        <ul className="res-list card">
          {[0, 1, 2].map((i) => <li key={i} className="skeleton-row" />)}
        </ul>
      ) : (
        <>
          <section>
            <h2 className="section-title">Upcoming</h2>
            {active.length ? (
              <ul className="res-list card">{active.map((r) => <ReservationRow key={r.ReservationID} r={r} />)}</ul>
            ) : (
              <div className="empty card">
                <p>No upcoming reservations.</p>
                <Link to="/rooms">Find a room →</Link>
              </div>
            )}
          </section>
          {history.length > 0 && (
            <section>
              <h2 className="section-title">History</h2>
              <ul className="res-list card">{history.map((r) => <ReservationRow key={r.ReservationID} r={r} />)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
