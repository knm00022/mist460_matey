import NumberFlow, { NumberFlowGroup } from '@number-flow/react'

/** mm:ss countdown. `ms` is the time remaining. */
export function Countdown({ ms }) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return (
    <NumberFlowGroup>
      <span className="countdown" role="timer" aria-label={`${minutes} minutes ${seconds} seconds left`}>
        <NumberFlow value={minutes} trend={-1} />
        <span>:</span>
        <NumberFlow value={seconds} trend={-1} format={{ minimumIntegerDigits: 2 }} digits={{ 1: { max: 5 } }} />
      </span>
    </NumberFlowGroup>
  )
}
