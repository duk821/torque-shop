import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Clock, Receipt } from 'lucide-react'
import { formatPrice } from '../lib/format'

const DAY = 24 * 60 * 60 * 1000
const PAID = ['paid', 'shipped', 'delivered']

const PERIODS = [
  { value: 7, label: 'Сүүлийн 7 хоног' },
  { value: 30, label: 'Сүүлийн 30 хоног' },
  { value: 0, label: 'Бүх хугацаа' },
]

// Юүлүүрийн шатууд: захиалга хэдэн хувь нь дараагийн шат руу шилжсэнийг харуулна
const STAGES = [
  { label: 'Захиалга', match: () => true },
  { label: 'Төлөгдсөн', match: (o) => PAID.includes(o.status) },
  { label: 'Илгээсэн', match: (o) => ['shipped', 'delivered'].includes(o.status) },
  { label: 'Хүргэгдсэн', match: (o) => o.status === 'delivered' },
]

// Тухайн хугацааны захиалгуудаас үзүүлэлтүүдийг тооцно
function summarize(orders) {
  const paid = orders.filter((o) => PAID.includes(o.status))
  const revenue = paid.reduce((s, o) => s + Number(o.total), 0)
  return {
    count: orders.length,
    revenue,
    avg: paid.length ? revenue / paid.length : 0,
    pending: orders.filter((o) => o.status === 'pending').length,
    cancelRate: orders.length ? (orders.filter((o) => o.status === 'cancelled').length / orders.length) * 100 : 0,
  }
}

// Өмнөх хугацаатай харьцуулсан өөрчлөлт (%). Өмнө нь 0 байсан бол харьцуулахгүй.
function change(now, before) {
  if (!before) return null
  return ((now - before) / before) * 100
}

// ↑12% / ↓4% тэмдэг. goodWhenUp=false бол өсөлт муу (улаан) гэж тооцно.
function Delta({ value, goodWhenUp = true }) {
  if (value === null || !Number.isFinite(value)) return null
  const up = value >= 0
  const good = up === goodWhenUp
  const Icon = up ? ArrowUp : ArrowDown
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${
        good ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
      }`}
    >
      <Icon size={12} />
      {Math.abs(value).toFixed(0)}%
    </span>
  )
}

// Утгуудаас гөлгөр юүлүүрийн SVG зам үүсгэнэ. scale < 1 бол дотор талын нимгэн давхарга.
function funnelPath(values, width, height, scale) {
  const max = Math.max(...values, 1)
  const step = width / values.length
  const mid = height / 2
  // Шат бүрийн эхлэл дээр цэг, төгсгөлд нь сүүлийн утгаар тэгш үргэлжилнэ
  const pts = [...values, values[values.length - 1]].map((v, i) => ({
    x: i * step,
    h: Math.max(1.5, (v / max) * mid * 0.92 * scale),
  }))
  const curve = (sign) =>
    pts
      .slice(1)
      .map((p, i) => {
        const a = pts[i]
        const cx = (a.x + p.x) / 2
        return `C ${cx} ${mid + sign * a.h}, ${cx} ${mid + sign * p.h}, ${p.x} ${mid + sign * p.h}`
      })
      .join(' ')
  const reversed = [...pts].reverse()
  const bottom = reversed
    .slice(1)
    .map((p, i) => {
      const a = reversed[i]
      const cx = (a.x + p.x) / 2
      return `C ${cx} ${mid + a.h}, ${cx} ${mid + p.h}, ${p.x} ${mid + p.h}`
    })
    .join(' ')
  return `M 0 ${mid - pts[0].h} ${curve(-1)} L ${width} ${mid + pts[pts.length - 1].h} ${bottom} Z`
}

export default function SalesOverview({ orders }) {
  const [days, setDays] = useState(7)

  const { current, previous, funnel } = useMemo(() => {
    const now = Date.now()
    const time = (o) => new Date(o.created_at).getTime()
    const cur = days ? orders.filter((o) => now - time(o) < days * DAY) : orders
    const prev = days ? orders.filter((o) => now - time(o) >= days * DAY && now - time(o) < 2 * days * DAY) : []
    return {
      current: summarize(cur),
      previous: days ? summarize(prev) : null,
      funnel: STAGES.map((s) => cur.filter(s.match).length),
    }
  }, [orders, days])

  const W = 600
  const H = 200
  const rows = [
    { icon: Receipt, label: 'Дундаж захиалгын дүн', value: formatPrice(Math.round(current.avg)), delta: previous && change(current.avg, previous.avg), goodWhenUp: true, tone: 'text-emerald-400' },
    { icon: Clock, label: 'Төлбөр хүлээгдэж буй', value: current.pending, delta: previous && change(current.pending, previous.pending), goodWhenUp: false, tone: 'text-amber-400' },
    { icon: AlertTriangle, label: 'Цуцлалтын хувь', value: `${current.cancelRate.toFixed(0)}%`, delta: previous && change(current.cancelRate, previous.cancelRate), goodWhenUp: false, tone: 'text-red-400' },
  ]

  return (
    <div className="overflow-hidden rounded-3xl bg-ink text-white shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
        <h2 className="text-xl font-bold">Борлуулалтын тойм</h2>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-lg border border-white/10 bg-white/10 px-3 py-1.5 text-sm outline-none"
          aria-label="Хугацаа сонгох"
        >
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value} className="text-ink">
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Юүлүүр: захиалга → төлөгдсөн → илгээсэн → хүргэгдсэн */}
      <div className="relative mt-5 h-[200px]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="funnelFade" x1="0" x2="1">
              <stop offset="0" stopColor="#ff4d00" />
              <stop offset="1" stopColor="#ff8a4c" />
            </linearGradient>
          </defs>
          <path d={funnelPath(funnel, W, H, 1)} fill="url(#funnelFade)" opacity="0.25" />
          <path d={funnelPath(funnel, W, H, 0.72)} fill="url(#funnelFade)" opacity="0.45" />
          <path d={funnelPath(funnel, W, H, 0.42)} fill="url(#funnelFade)" opacity="0.9" />
        </svg>
        <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${STAGES.length}, 1fr)` }}>
          {STAGES.map((s, i) => (
            <div key={s.label} className={`px-3 pt-2 ${i > 0 ? 'border-l border-white/20' : ''}`}>
              <p className="font-mono text-sm font-bold tabular-nums">{funnel[i].toLocaleString('en-US')}</p>
              <p className="text-[11px] text-white/70">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Гол хоёр үзүүлэлт */}
      <div className="grid grid-cols-2 gap-4 px-6 pt-6">
        <div>
          <p className="text-sm text-white/70">Орлого</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums sm:text-3xl">{formatPrice(current.revenue)}</span>
            <Delta value={previous && change(current.revenue, previous.revenue)} />
          </div>
          {previous && <p className="mt-1 text-xs text-white/50">Өмнөх хугацаанд {formatPrice(previous.revenue)}</p>}
        </div>
        <div>
          <p className="text-sm text-white/70">Нийт захиалга</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums sm:text-3xl">{current.count}</span>
            <Delta value={previous && change(current.count, previous.count)} />
          </div>
          {previous && <p className="mt-1 text-xs text-white/50">Өмнөх хугацаанд {previous.count}</p>}
        </div>
      </div>

      {/* Нэмэлт үзүүлэлтүүд */}
      <ul className="mt-5 divide-y divide-white/10 px-6 pb-3">
        {rows.map(({ icon: Icon, label, value, delta, goodWhenUp, tone }) => (
          <li key={label} className="flex items-center justify-between gap-3 py-3.5">
            <span className="flex items-center gap-2.5 font-mono text-sm text-white/70">
              <Icon size={16} className={tone} /> {label}
            </span>
            <span className="flex items-center gap-2">
              <span className="font-mono font-bold tabular-nums">{value}</span>
              <Delta value={delta} goodWhenUp={goodWhenUp} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}