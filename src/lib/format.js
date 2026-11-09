// Үнийг "3,450,000₮" хэлбэрт оруулна
export function formatPrice(value) {
  return Number(value).toLocaleString('en-US') + '₮'
}

// Огноог "2026.11.08" хэлбэрт оруулна
export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

// Захиалгын төлвийн монгол нэр ба өнгө
export const ORDER_STATUS = {
  pending: { label: 'Хүлээгдэж буй', className: 'bg-amber-100 text-amber-800' },
  paid: { label: 'Төлөгдсөн', className: 'bg-emerald-100 text-emerald-800' },
  shipped: { label: 'Илгээсэн', className: 'bg-sky-100 text-sky-800' },
  delivered: { label: 'Хүргэгдсэн', className: 'bg-neutral-200 text-neutral-800' },
  cancelled: { label: 'Цуцалсан', className: 'bg-red-100 text-red-700' },
}
