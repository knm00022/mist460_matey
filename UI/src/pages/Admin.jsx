import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '../api'
import { formatDate, todayString } from '../lib/time'

export default function Admin() {
  const [startDate, setStartDate] = useState(todayString())
  const [endDate, setEndDate] = useState(todayString())
  const [busy, setBusy] = useState(false)

  const days = Math.round((new Date(endDate) - new Date(startDate)) / 86_400_000) + 1
  const valid = startDate && endDate && days >= 1

  async function handleSubmit(e) {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    try {
      const result = await api.createRoomAvailabilityBetweenDates(startDate, endDate)
      toast.success(result.status_message, {
        description: `${formatDate(startDate)} – ${formatDate(endDate)}`,
      })
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page page-narrow">
      <header className="page-header">
        <h1>Admin</h1>
        <p className="muted">Open rooms for booking by creating their 15-minute availability slots.</p>
      </header>

      <form className="card admin-form" onSubmit={handleSubmit}>
        <h2>Create room availability</h2>
        <p className="muted small">
          Creates slots for every room on each date in the range. Dates that already have slots are rejected, and nothing is created.
        </p>
        <div className="admin-fields">
          <label className="field">
            <span>Start date</span>
            <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>End date</span>
            <input type="date" required min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
        </div>
        <div className="admin-footer">
          <span className="muted small">{valid ? `${days} ${days === 1 ? 'day' : 'days'}` : 'End date must be on or after the start date.'}</span>
          <button className="btn btn-primary" type="submit" disabled={!valid || busy}>
            {busy ? 'Creating…' : 'Create availability'}
          </button>
        </div>
      </form>
    </div>
  )
}
