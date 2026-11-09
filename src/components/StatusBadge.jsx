import { ORDER_STATUS } from '../lib/format'

export default function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] ?? { label: status, className: 'bg-neutral-100' }
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.className}`}>{s.label}</span>
}
