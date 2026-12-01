import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { api } from '../api'
import { useSession } from '../store/session'
import { summarizeDetails } from '../lib/reservations'
import { canCancel, canCheckIn, canCheckOut } from '../lib/status'
import { formatDate, formatDuration, formatTime } from '../lib/time'
import { StatusBadge } from '../components/StatusBadge'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Spinner } from '../components/Spinner'

export default function ReservationDetail() {
  const { id } = useParams()
  const reservationId = Number(id)
  const user = useSession((s) => s.user)
  const [reservation, setReservation] = useState(null) // row from get_user_reservations
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null) // 'cancel' | 'checkin' | 'checkout'

  const load = useCallback(async () => {
    try {
      // The details endpoint has no status, so read it from the user's list.
      const [list, details] = await Promise.all([
        api.getUserReservations(user.AppUserID),
        api.getReservationDetails(reservationId),
      ])
      setReservation(list.data.find((r) => r.ReservationID === reservationId) ?? null)
      setSummary(summarizeDetails(details.data))
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }, [reservationId, user.AppUserID])

  useEffect(() => {
    load()
  }, [load])

  async function run(action, call) {
    setBusy(action)
    try {
      const result = await call(reservationId)
      toast.success(result.status_message)
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(null)
    }
  }

  if (loading) {
    return (
      <div className="page page-narrow">
        <div className="card detail"><Spinner /></div>
      </div>
    )
  }

  if (!reservation) {
    return (
      <div className="page page-narrow">
        <div className="empty card">
          <p>Reservation not found.</p>
          <Link to="/reservations">Back to my reservations</Link>
        </div>
      </div>
    )
  }

  const status = reservation.ReservationStatus

  return (
    <div className="page page-narrow">
      <Link to="/reservations" className="back-link">‹ My reservations</Link>

      <article className="card detail">
        <header className="detail-header">
          <div>
            <p className="muted">Reservation #{reservationId}</p>
            <h1>{summary ? summary.roomNumber : 'No room'}</h1>
          </div>
          <StatusBadge status={status} />
        </header>

        {summary ? (
          <dl className="detail-grid">
            <div><dt>Date</dt><dd>{formatDate(summary.date, { weekday: 'long', month: 'long', day: 'numeric' })}</dd></div>
            <div><dt>Time</dt><dd>{formatTime(summary.start)} – {formatTime(summary.end)}</dd></div>
            <div><dt>Length</dt><dd>{formatDuration(summary.end - summary.start)}</dd></div>
            <div><dt>Floor</dt><dd>{summary.floor}</dd></div>
            <div><dt>Seats</dt><dd>{summary.seats}</dd></div>
            <div><dt>Whiteboard</dt><dd>{summary.whiteboard ? 'Yes' : 'No'}</dd></div>
          </dl>
        ) : (
          <p className="muted">
            {status === 'Cancelled' ? 'This reservation was cancelled and its time slots were released.' : 'No time slots are attached to this reservation.'}
          </p>
        )}

        <footer className="detail-actions">
          {canCheckIn(status) && (
            <button className="btn btn-primary" disabled={busy !== null} onClick={() => run('checkin', api.checkIn)}>
              {busy === 'checkin' ? 'Checking in…' : 'Check in'}
            </button>
          )}
          {canCheckOut(status) && (
            <button className="btn btn-primary" disabled={busy !== null} onClick={() => run('checkout', api.checkOut)}>
              {busy === 'checkout' ? 'Checking out…' : 'Check out'}
            </button>
          )}
          {canCancel(status) && (
            <ConfirmDialog
              trigger={<button className="btn btn-danger-ghost" disabled={busy !== null} />}
              triggerLabel="Cancel reservation"
              title="Cancel this reservation?"
              description="The room will be released for other students. This can't be undone."
              confirmLabel={busy === 'cancel' ? 'Cancelling…' : 'Cancel reservation'}
              busy={busy !== null}
              onConfirm={() => run('cancel', api.cancelReservation)}
            />
          )}
        </footer>
      </article>
    </div>
  )
}
