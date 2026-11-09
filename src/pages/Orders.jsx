import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Package } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatDate, formatPrice } from '../lib/format'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  // RLS-ийн ачаар энэ асуулга зөвхөн нэвтэрсэн хэрэглэгчийн өөрийн захиалгыг буцаана
  useEffect(() => {
    supabase
      .from('orders')
      .select('id, status, total, created_at, estimated_delivery_to, order_items(count)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data ?? [])
        setLoading(false)
      })
  }, [])

  if (loading) return <Loader />

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="Захиалга алга"
        text="Та одоогоор захиалга хийгээгүй байна."
        action={<Link to="/products" className="btn btn-primary">Дэлгүүр үзэх</Link>}
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold">Миний захиалгууд</h1>
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id}>
            <Link to={`/orders/${o.id}`} className="card flex items-center justify-between gap-4 p-5 transition hover:border-ink">
              <div>
                <p className="text-sm font-semibold">#{o.id.slice(0, 8).toUpperCase()}</p>
                <p className="mt-1 text-xs text-muted">
                  {formatDate(o.created_at)} · {o.order_items[0]?.count ?? 0} төрлийн бараа
                </p>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={o.status} />
                <span className="hidden font-semibold sm:block">{formatPrice(o.total)}</span>
                <ChevronRight size={18} className="text-muted" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
