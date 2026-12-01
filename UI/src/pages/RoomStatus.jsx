import { useCallback, useEffect, useState } from 'react'
import clsx from 'clsx'
import { toast } from 'sonner'
import { api } from '../api'
import { isOccupied } from '../lib/status'
import { Spinner } from '../components/Spinner'

const REFRESH_MS = 30_000

export default function RoomStatus() {
  const [rooms, setRooms] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async ({ quiet = false } = {}) => {
    setRefreshing(true)
    try {
      const { data } = await api.getOccupancyStatusForAllRooms()
      setRooms(
        [...data].sort((a, b) =>
          (a.Floor ?? 0) - (b.Floor ?? 0) ||
          String(a.RoomNumber ?? a.RoomID).localeCompare(String(b.RoomNumber ?? b.RoomID), undefined, { numeric: true }),
        ),
      )
      setUpdatedAt(new Date())
    } catch (e) {
      if (!quiet) toast.error(e.message)
      setRooms((r) => r ?? [])
    } finally {
      setRefreshing(false)
    }
  }, [])

  // Poll every 30 seconds, but only while the tab is visible.
  useEffect(() => {
    load()
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load({ quiet: true })
    }, REFRESH_MS)
    return () => clearInterval(id)
  }, [load])

  const occupied = rooms?.filter((r) => isOccupied(r.RoomOccupancyStatus)).length ?? 0
  const available = (rooms?.length ?? 0) - occupied

  return (
    <div className="page">
      <header className="page-header page-header-row">
        <div>
          <h1>Room status</h1>
          <p className="muted">Updated by check-ins, check-outs and the room sensors. Refreshes every 30 seconds.</p>
        </div>
        <div className="status-toolbar">
          {updatedAt && <span className="muted small">Updated {updatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>}
          <button className="btn btn-ghost btn-sm" onClick={() => load()} disabled={refreshing}>
            {refreshing ? <Spinner label="Refreshing" /> : 'Refresh'}
          </button>
        </div>
      </header>

      {rooms && rooms.length > 0 && (
        <div className="status-summary">
          <span className="status-chip status-chip-available"><i /> {available} available</span>
          <span className="status-chip status-chip-occupied"><i /> {occupied} occupied</span>
        </div>
      )}

      {rooms === null ? (
        <div className="status-grid">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="status-tile skeleton" />)}
        </div>
      ) : rooms.length ? (
        <ul className="status-grid">
          {rooms.map((room) => {
            const busy = isOccupied(room.RoomOccupancyStatus)
            return (
              <li key={room.RoomID} className={clsx('status-tile', busy ? 'status-occupied' : 'status-available')}>
                <div className="status-tile-top">
                  <span className="status-room">{room.RoomNumber ?? `Room ${room.RoomID}`}</span>
                  <span className="status-label">{busy ? 'Occupied' : 'Available'}</span>
                </div>
                <div className="status-meta">
                  {room.Floor != null && <>Floor {room.Floor}</>}
                  {room.Seats != null && <> · {room.Seats} seats</>}
                  {room.Whiteboard ? <> · Whiteboard</> : null}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="empty card"><p>No rooms found.</p></div>
      )}
    </div>
  )
}
