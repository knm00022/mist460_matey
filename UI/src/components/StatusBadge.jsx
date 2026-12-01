import clsx from 'clsx'
import { RESERVATION_STATUS } from '../lib/status'

export function StatusBadge({ status }) {
  const info = RESERVATION_STATUS[status] ?? { label: status, tone: 'neutral' }
  return <span className={clsx('badge', `badge-${info.tone}`)}>{info.label}</span>
}
