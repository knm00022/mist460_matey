import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Switch } from '@base-ui/react/switch'
import { api } from '../api'
import { useSession } from '../store/session'
import { useReservation } from '../store/reservation'
import { useNow } from '../lib/useNow'
import {
  defaultSearchWindow, formatDate, formatTime, HOLD_MS, MAX_SLOTS, SLOT_MINUTES,
  TIME_OPTIONS, toMinutes, todayString, toTimeString,
} from '../lib/time'
import { SlotGrid, GridLegend } from '../components/SlotGrid'
import { HoldTray } from '../components/HoldTray'
import { Spinner } from '../components/Spinner'

// How often the results grid re-checks availability, so slots freed by
// cancellations or early check-outs show up without searching again.
const REFRESH_MS = 15_000

function initialForm() {
  const { start, end } = defaultSearchWindow()
  return { date: todayString(), start, end, seats: '', floor: '', whiteboard: false }
}

/** Group the flat list of 15-minute rows into rooms. */
function groupByRoom(rows) {
  const rooms = new Map()
  for (const row of rows) {
    if (!rooms.has(row.RoomID)) {
      rooms.set(row.RoomID, {
        RoomID: row.RoomID, RoomNumber: row.RoomNumber, Floor: row.Floor,
        Seats: row.Seats, Whiteboard: row.Whiteboard, slots: new Map(),
      })
    }
    const start = toMinutes(row.StartTime)
    rooms.get(row.RoomID).slots.set(start, { id: row.RoomAvailabilityID, start })
  }
  return [...rooms.values()].sort(
    (a, b) => a.Floor - b.Floor || String(a.RoomNumber).localeCompare(String(b.RoomNumber), undefined, { numeric: true }),
  )
}

export default function FindRoom() {
  const navigate = useNavigate()
  const user = useSession((s) => s.user)
  const hold = useReservation()

  const [form, setForm] = useState(() => hold.search ?? initialForm())
  const [results, setResults] = useState(null) // { date, columns, rooms }
  const [searching, setSearching] = useState(false)
  const [busySlotId, setBusySlotId] = useState(null)
  const [working, setWorking] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(null)
  const latestRequest = useRef(0)

  const now = useNow(1000, Boolean(hold.startedAt))
  const msLeft = hold.startedAt ? hold.startedAt + HOLD_MS - now : HOLD_MS
  const expired = Boolean(hold.startedAt) && msLeft <= 0

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // quiet = background refresh: no spinner and no error toasts.
  async function runSearch(params = form, { quiet = false } = {}) {
    if (params.end <= params.start) {
      if (!quiet) toast.error('End time must be after start time.')
      return
    }
    const requestId = ++latestRequest.current
    if (!quiet) setSearching(true)
    try {
      const { data } = await api.checkRoomAvailability({
        date: params.date,
        startTime: toTimeString(params.start),
        endTime: toTimeString(params.end),
        floor: params.floor,
        seats: params.seats,
        whiteboard: params.whiteboard,
      })
      if (requestId !== latestRequest.current) return // a newer search already started
      const columns = []
      for (let t = params.start; t < params.end; t += SLOT_MINUTES) columns.push(t)
      setResults({ date: params.date, columns, rooms: groupByRoom(data) })
      setUpdatedAt(new Date())
      hold.setSearch(params)
    } catch (e) {
      if (!quiet) toast.error(e.message)
    } finally {
      if (!quiet) setSearching(false)
    }
  }

  // Keep the grid current: refresh the last search every 15 seconds while the
  // tab is visible, and right away when the student comes back to the tab.
  const runSearchRef = useRef(runSearch)
  runSearchRef.current = runSearch
  useEffect(() => {
    function refresh() {
      const last = useReservation.getState().search
      if (last && document.visibilityState === 'visible') runSearchRef.current(last, { quiet: true })
    }
    const id = setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  // Re-run the last search after a refresh or when coming back to this page.
  useEffect(() => {
    if (hold.search) runSearch(hold.search)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const heldIds = useMemo(() => new Set(hold.slots.map((s) => s.id)), [hold.slots])

  function getCellState(room, start) {
    const slot = room.slots.get(start)
    const heldSlot = hold.room?.RoomID === room.RoomID && hold.date === results.date
      ? hold.slots.find((s) => s.start === start)
      : null
    if (heldSlot) return { state: 'held', slot: heldSlot }
    if (!slot) return { state: 'unavailable' }
    if (heldIds.has(slot.id)) return { state: 'held', slot }
    if (busySlotId === slot.id) return { state: 'busy', slot }
    if (!hold.slots.length) return { state: 'open', slot }
    if (expired) return { state: 'blocked', slot, reason: 'Your hold expired. Start over to pick new slots.' }

    if (hold.room.RoomID !== room.RoomID || hold.date !== results.date) {
      return { state: 'blocked', slot, reason: 'One room per reservation. Confirm or clear your current selection first.' }
    }
    if (hold.slots.length >= MAX_SLOTS) {
      return { state: 'blocked', slot, reason: '2-hour limit reached.' }
    }
    const first = hold.slots[0].start
    const last = hold.slots[hold.slots.length - 1].start
    if (start !== last + SLOT_MINUTES && start !== first - SLOT_MINUTES) {
      return { state: 'blocked', slot, reason: 'Pick a slot right next to your current selection.' }
    }
    return { state: 'open', slot }
  }

  async function handleSelect(room, slot, state, reason) {
    if (state === 'held') {
      toast('To change your selection, clear it and start again.')
      return
    }
    if (state === 'blocked') {
      toast(reason)
      return
    }
    if (state !== 'open' || busySlotId) return

    setBusySlotId(slot.id)
    try {
      // Reuse the pending reservation unless its 10 minutes ran out with nothing held.
      let reservationId = expired && !hold.slots.length ? null : hold.reservationId
      if (!reservationId) {
        const started = await api.startReservation(user.AppUserID)
        reservationId = started.reservation_id
        hold.begin(reservationId) // 10-minute clock starts now (matches the server)
      }
      await api.holdSlot(reservationId, slot.id)
      const { slots, ...roomInfo } = room
      hold.addSlot(roomInfo, results.date, slot)
    } catch (e) {
      toast.error(e.message)
      // The slot was taken by someone else; refresh so the grid is accurate.
      if (e.status === 400 && /no longer available/i.test(e.message)) runSearch(hold.search ?? form)
    } finally {
      setBusySlotId(null)
    }
  }

  async function handleConfirm() {
    setWorking(true)
    try {
      const result = await api.confirmReservation(hold.reservationId)
      if (result.confirmed) {
        toast.success(result.status_message)
        const id = hold.reservationId
        hold.clear()
        navigate(`/reservations/${id}`)
      } else {
        toast.error(result.status_message)
        hold.clear()
        runSearch(hold.search ?? form)
      }
    } catch (e) {
      toast.error(e.message)
    } finally {
      setWorking(false)
    }
  }

  async function handleClear() {
    setWorking(true)
    try {
      // There is no "release one slot" API, so clearing cancels the pending reservation.
      if (hold.reservationId) await api.cancelReservation(hold.reservationId)
    } catch {
      // An expired hold may already have been cancelled by the server; that's fine.
    } finally {
      hold.clear()
      setWorking(false)
      if (results) runSearch(hold.search ?? form)
    }
  }

  const showTray = hold.slots.length > 0 && hold.room

  return (
    <div className="page">
      <header className="page-header">
        <h1>Find a room</h1>
        <p className="muted">
          Pick a date and time, then click 15-minute slots to hold them. You can book up to 2 hours in one room.
        </p>
      </header>

      <form
        className="card search"
        onSubmit={(e) => {
          e.preventDefault()
          runSearch()
        }}
      >
        <label className="field">
          <span>Date</span>
          <input type="date" required min={todayString()} value={form.date} onChange={update('date')} />
        </label>
        <label className="field">
          <span>From</span>
          <select value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: Number(e.target.value) }))}>
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>{formatTime(t)}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>To</span>
          <select value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: Number(e.target.value) }))}>
            {TIME_OPTIONS.filter((t) => t > form.start).map((t) => (
              <option key={t} value={t}>{formatTime(t)}</option>
            ))}
          </select>
        </label>
        <label className="field field-narrow">
          <span>Students</span>
          <input type="number" min="1" inputMode="numeric" placeholder="Any" value={form.seats} onChange={update('seats')} />
        </label>
        <label className="field field-narrow">
          <span>Floor</span>
          <input type="number" min="0" inputMode="numeric" placeholder="Any" value={form.floor} onChange={update('floor')} />
        </label>
        <label className="field field-switch">
          <span>Whiteboard</span>
          <Switch.Root
            className="switch"
            checked={form.whiteboard}
            onCheckedChange={(checked) => setForm((f) => ({ ...f, whiteboard: checked }))}
          >
            <Switch.Thumb className="switch-thumb" />
          </Switch.Root>
        </label>
        <button className="btn btn-primary search-btn" type="submit" disabled={searching}>
          {searching ? <Spinner label="Searching" /> : 'Search'}
        </button>
      </form>

      {results && (
        <section className="card results" aria-busy={searching}>
          <div className="results-header">
            <div>
              <h2>
                {formatDate(results.date, { weekday: 'long', month: 'long', day: 'numeric' })}
                <span className="muted">
                  {' '}· {results.rooms.length} {results.rooms.length === 1 ? 'room' : 'rooms'}
                </span>
              </h2>
              {updatedAt && (
                <p className="muted small results-updated">
                  Updated {updatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })} · refreshes automatically
                </p>
              )}
            </div>
            <GridLegend />
          </div>
          {results.rooms.length ? (
            <SlotGrid rooms={results.rooms} columns={results.columns} getCellState={getCellState} onSelect={handleSelect} />
          ) : (
            <div className="empty">
              <p>No rooms match.</p>
              <p className="muted">Try fewer students, turn off whiteboard, or pick a different time.</p>
            </div>
          )}
        </section>
      )}

      {!results && !searching && (
        <div className="empty card">
          <p>Search to see open rooms.</p>
          <p className="muted">Available slots show up in 15-minute blocks.</p>
        </div>
      )}

      {showTray && (
        <HoldTray
          room={hold.room}
          date={hold.date}
          slots={hold.slots}
          msLeft={msLeft}
          busy={working}
          onConfirm={handleConfirm}
          onClear={handleClear}
        />
      )}
    </div>
  )
}
