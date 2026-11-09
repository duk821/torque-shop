import { Link } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../lib/format'
import EmptyState from '../components/EmptyState'
import ProductImage from '../components/ProductImage'

export default function Cart() {
  const { items, total, updateQuantity, removeItem } = useCart()

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Сагс хоосон байна"
        text="Таалагдсан сэлбэгээ сагсандаа нэмээрэй."
        action={<Link to="/products" className="btn btn-primary">Дэлгүүр үзэх</Link>}
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold">Сагс</h1>

      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={item.id} className="flex gap-4 py-5">
            <ProductImage src={item.image_url} alt={item.name} className="h-20 w-20 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted">{item.brand}</p>
                <Link to={`/products/${item.id}`} className="font-medium hover:underline">{item.name}</Link>
                <p className="mt-1 text-sm text-muted">{formatPrice(item.price)}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-full border border-line bg-white">
                  <button className="p-2 disabled:opacity-30" onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Хасах">
                    <Minus size={14} />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                  <button className="p-2 disabled:opacity-30" onClick={() => updateQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="Нэмэх">
                    <Plus size={14} />
                  </button>
                </div>
                <p className="w-28 text-right font-semibold">{formatPrice(item.price * item.quantity)}</p>
                <button onClick={() => removeItem(item.id)} className="p-2 text-muted hover:text-red-600" aria-label="Устгах">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col items-end gap-4">
        <div className="flex items-baseline gap-6">
          <span className="text-muted">Нийт дүн</span>
          <span className="text-2xl font-bold">{formatPrice(total)}</span>
        </div>
        <Link to="/checkout" className="btn btn-primary w-full sm:w-auto">
          Захиалга баталгаажуулах
        </Link>
      </div>
    </div>
  )
}
