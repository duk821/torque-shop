import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, PackageX, Truck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatDate, formatPrice } from '../lib/format'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'
import ProductImage from '../components/ProductImage'

const STEPS = ['pending', 'paid', 'shipped', 'delivered']
const STEP_LABELS = ['Захиалсан', 'Төлөгдсөн', 'Илгээсэн', 'Хүргэгдсэн']

export default function OrderDetail() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('orders')
      .select('*, order_items(id, quantity, unit_price, products(id, name, brand, image_url))')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data)
        setLoading(false)
      })
  }, [id])

  if (loading) return <Loader />
  if (!order) {
    return (
      <EmptyState
        icon={PackageX}
        title="Захиалга олдсонгүй"
        text="Энэ захиалга байхгүй эсвэл танд харах эрх алга."
        action={<Link to="/orders" className="btn btn-primary">Миний захиалгууд</Link>}
      />
    )
  }

  const currentStep = STEPS.indexOf(order.status)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/orders" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Миний захиалгууд
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Захиалга #{order.id.slice(0, 8).toUpperCase()}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-muted">Захиалсан огноо: {formatDate(order.created_at)}</p>

      {/* Төлвийн явц */}
      {order.status !== 'cancelled' && (
        <ol className="mt-8 grid grid-cols-4 gap-2">
          {STEP_LABELS.map((label, i) => (
            <li key={label}>
              <div className={`h-1.5 rounded-full ${i <= currentStep ? 'bg-accent' : 'bg-line'}`} />
              <p className={`mt-2 text-xs ${i <= currentStep ? 'font-semibold' : 'text-muted'}`}>{label}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 flex items-start gap-3 rounded-2xl bg-black/[0.03] p-4 text-sm">
        <Truck size={18} className="mt-0.5 shrink-0" />
        <p>
          Хүргэгдэх хугацаа: <b>{formatDate(order.estimated_delivery_from)} – {formatDate(order.estimated_delivery_to)}</b>
          <br />
          <span className="text-muted">{order.shipping_address} · {order.phone}</span>
        </p>
      </div>

      {order.status === 'pending' && (
        <div className="card mt-6 p-5 text-sm">
          <p className="font-semibold">Төлбөр хүлээгдэж байна</p>
          <p className="mt-1 text-muted">QPay-ээр төлөх боломжийг удахгүй нэмнэ (Хамгаалалт-2).</p>
        </div>
      )}

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <ProductImage src={item.products?.image_url} alt={item.products?.name} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="flex-1">
              <p className="font-medium">{item.products?.name}</p>
              <p className="text-sm text-muted">{formatPrice(item.unit_price)} × {item.quantity}</p>
            </div>
            <p className="font-semibold">{formatPrice(item.unit_price * item.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex justify-end gap-6 text-lg">
        <span className="text-muted">Нийт</span>
        <span className="font-bold">{formatPrice(order.total)}</span>
      </div>
    </div>
  )
}
