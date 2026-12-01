import clsx from 'clsx'
import { formatTime, SLOT_MINUTES } from '../lib/time'

/**
 * One row per room, one column per 15-minute slot.
 * getCellState(room, start) -> { state: 'unavailable'|'open'|'held'|'blocked'|'busy', slot, reason }
 */
export function SlotGrid({ rooms, columns, getCellState, onSelect }) {
  return (
    <div className="grid-scroll">
      <div className="slot-grid" style={{ '--cols': columns.length }} role="grid" aria-label="Room availability">
        <div className="grid-corner" role="columnheader">Room</div>
        {columns.map((start) => (
          <div key={start} className="grid-time" role="columnheader" aria-label={formatTime(start)}>
            {start % 60 === 0 ? formatTime(start).replace(':00', '') : ''}
          </div>
        ))}

        {rooms.map((room) => (
          <div key={room.RoomID} className="grid-row" role="row">
            <div className="room-label" role="rowheader">
              <span className="room-number">{room.RoomNumber}</span>
              <span className="room-meta">
                Floor {room.Floor} · {room.Seats} seats
                {room.Whiteboard ? ' · Whiteboard' : ''}
              </span>
            </div>
            {columns.map((start) => {
              const { state, slot, reason } = getCellState(room, start)
              const label = `Room ${room.RoomNumber}, ${formatTime(start)} to ${formatTime(start + SLOT_MINUTES)}`
              if (state === 'unavailable') {
                return <div key={start} className="cell cell-unavailable" role="gridcell" aria-label={`${label}, unavailable`} />
              }
              return (
                <button
                  key={start}
                  type="button"
                  role="gridcell"
                  className={clsx('cell', `cell-${state}`)}
                  aria-label={`${label}, ${state === 'held' ? 'selected' : reason || 'available'}`}
                  aria-disabled={state === 'blocked' || state === 'held' || state === 'busy'}
                  title={reason || (state === 'held' ? 'Selected' : formatTime(start))}
                  onClick={() => onSelect(room, slot, state, reason)}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export function GridLegend() {
  return (
    <div className="legend">
      <span><i className="cell cell-open" /> Available</span>
      <span><i className="cell cell-held" /> Your selection</span>
      <span><i className="cell cell-unavailable" /> Taken</span>
    </div>
  )
}
