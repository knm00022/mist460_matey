import clsx from 'clsx'
import { Countdown } from './Countdown'
import { formatDate, formatDuration, formatTime, MAX_SLOTS, SLOT_MINUTES } from '../lib/time'

export function HoldTray({ room, date, slots, msLeft, busy, onConfirm, onClear }) {
  const expired = msLeft <= 0
  const start = slots[0].start
  const end = slots[slots.length - 1].start + SLOT_MINUTES
  const minutes = slots.length * SLOT_MINUTES

  return (
    <aside className={clsx('tray', expired && 'tray-expired')} aria-live="polite">
      <div className="tray-info">
        <div className="tray-title">
          {room.RoomNumber} · {formatDate(date)}
        </div>
        <div className="tray-sub">
          {formatTime(start)} – {formatTime(end)} · {formatDuration(minutes)}
          <span className="tray-count">
            {slots.length}/{MAX_SLOTS} slots
          </span>
        </div>
      </div>

      <div className="tray-timer">
        {expired ? (
          <span className="tray-expired-text">Hold expired</span>
        ) : (
          <>
            <span className="tray-timer-label">Held for</span>
            <Countdown ms={msLeft} />
          </>
        )}
      </div>

      <div className="tray-actions">
        <button className="btn btn-ghost" onClick={onClear} disabled={busy}>
          {expired ? 'Start over' : 'Clear'}
        </button>
        {!expired && (
          <button className="btn btn-primary" onClick={onConfirm} disabled={busy}>
            {busy ? 'Confirming…' : 'Confirm reservation'}
          </button>
        )}
      </div>
    </aside>
  )
}
