import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { formatDate, formatPrice, ORDER_STATUS } from '../../lib/format'
import Loader from '../../components/Loader'
import EmptyState from '../../components/EmptyState'
import { Package } from 'lucide-react'

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  async function load() {
    // Админ RLS-ээр бүх захиалгыг харна. profiles-оос захиалагчийн нэрийг авна (1:N)
    let query = supabase
      .from('orders')
      .select('id, status, total, created_at, phone, profiles(full_name)')
      .order('created_at', { ascending: false })
    if (statusFilter) query = query.eq('status', statusFilter)
    const { data } = await query
    setOrders(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  // Захиалгын төлвийг (Илгээсэн, Хүргэгдсэн гэх мэт) гараар өөрчилнө
  async function changeStatus(orderId, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId)
    if (error) return toast.error(error.message)
    toast.success('Төлөв шинэчлэгдлээ')
    load()
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Захиалга</h1>
        <select className="input w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Бүх төлөв</option>
          {Object.entries(ORDER_STATUS).map(([key, s]) => (
            <option key={key} value={key}>{s.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Loader />
      ) : orders.length === 0 ? (
        <EmptyState icon={Package} title="Захиалга алга" text="Энэ төлөвтэй захиалга байхгүй байна." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs text-muted">
              <tr>
                <th className="p-4 font-medium">Дугаар</th>
                <th className="p-4 font-medium">Захиалагч</th>
                <th className="p-4 font-medium">Огноо</th>
                <th className="p-4 font-medium">Дүн</th>
                <th className="p-4 font-medium">Төлөв</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-4 font-medium">
                    <Link to={`/orders/${o.id}`} className="hover:underline">#{o.id.slice(0, 8).toUpperCase()}</Link>
                  </td>
                  <td className="p-4">
                    {o.profiles?.full_name ?? '—'}
                    <p className="text-xs text-muted">{o.phone}</p>
                  </td>
                  <td className="p-4 text-muted">{formatDate(o.created_at)}</td>
                  <td className="p-4">{formatPrice(o.total)}</td>
                  <td className="p-4">
                    <select
                      className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs"
                      value={o.status}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                    >
                      {Object.entries(ORDER_STATUS).map(([key, s]) => (
                        <option key={key} value={key}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
