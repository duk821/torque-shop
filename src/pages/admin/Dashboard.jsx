import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../../lib/supabase'
import { formatPrice, ORDER_STATUS } from '../../lib/format'
import Loader from '../../components/Loader'
import SalesOverview from '../../components/SalesOverview'

// Төлөгдсөн гэж тооцох төлвүүд (орлогод орно)
const PAID_STATUSES = ['paid', 'shipped', 'delivered']

export default function Dashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    async function load() {
      const [ordersRes, usersRes, productsRes] = await Promise.all([
        supabase.from('orders').select('id, status, total, created_at'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
      ])
      const orders = ordersRes.data ?? []

      const revenue = orders
        .filter((o) => PAID_STATUSES.includes(o.status))
        .reduce((sum, o) => sum + Number(o.total), 0)

      // Төлөв бүрээр захиалгын тоо
      const byStatus = Object.entries(ORDER_STATUS).map(([key, s]) => ({
        name: s.label,
        count: orders.filter((o) => o.status === key).length,
      }))

      // Сүүлийн 7 хоногийн орлого
      const days = [...Array(7)].map((_, i) => {
        const d = new Date()
        d.setDate(d.getDate() - (6 - i))
        return d.toISOString().slice(0, 10)
      })
      const daily = days.map((day) => ({
        day: day.slice(5).replace('-', '.'),
        revenue: orders
          .filter((o) => PAID_STATUSES.includes(o.status) && o.created_at.slice(0, 10) === day)
          .reduce((sum, o) => sum + Number(o.total), 0),
      }))

      setStats({
        orderCount: orders.length,
        revenue,
        userCount: usersRes.count ?? 0,
        productCount: productsRes.count ?? 0,
        byStatus,
        daily,
        orders,
      })
    }
    load()
  }, [])

  if (!stats) return <Loader />

  const tiles = [
    { label: 'Нийт орлого', value: formatPrice(stats.revenue) },
    { label: 'Захиалга', value: stats.orderCount },
    { label: 'Хэрэглэгч', value: stats.userCount },
    { label: 'Идэвхтэй бараа', value: stats.productCount },
  ]

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Самбар</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card p-5">
            <p className="text-xs text-muted">{t.label}</p>
            <p className="mt-2 text-xl font-bold">{t.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <SalesOverview orders={stats.orders} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Сүүлийн 7 хоногийн орлого</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={stats.daily}>
              <CartesianGrid stroke="#eee" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v / 1000000}сая`} width={50} />
              <Tooltip formatter={(v) => formatPrice(v)} />
              <Line type="monotone" dataKey="revenue" name="Орлого" stroke="#ff4d00" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Захиалга төлвөөр</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.byStatus}>
              <CartesianGrid stroke="#eee" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={30} />
              <Tooltip />
              <Bar dataKey="count" name="Тоо" fill="#0a0a0a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}