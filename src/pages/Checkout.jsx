import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../lib/format'

export default function Checkout() {
  const { profile } = useAuth()
  const { items, total, clearCart } = useCart()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    phone: profile?.phone ?? '',
    address: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Формын шалгалт (validation)
  function validate() {
    const e = {}
    if (!/^[0-9]{8}$/.test(form.phone)) e.phone = 'Утасны дугаар 8 оронтой тоо байна'
    if (form.address.trim().length < 10) e.address = 'Хаягаа дэлгэрэнгүй бичнэ үү (дүүрэг, хороо, байр, тоот)'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    // Үнийг биш, зөвхөн барааны id, тоо ширхэгийг илгээнэ.
    // Үнийг create_order() функц өгөгдлийн сангаас өөрөө авна.
    const { data: orderId, error } = await supabase.rpc('create_order', {
      p_items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      p_address: form.address.trim(),
      p_phone: form.phone,
    })
    setSubmitting(false)

    if (error) {
      toast.error(error.message)
      return
    }
    clearCart()
    toast.success('Захиалга амжилттай үүслээ')
    navigate(`/orders/${orderId}`)
  }

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-muted">Сагс хоосон байна.</p>
        <Link to="/products" className="btn btn-primary mt-4">Дэлгүүр үзэх</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 md:grid-cols-[1fr_340px]">
      <form onSubmit={handleSubmit} noValidate>
        <h1 className="mb-8 text-3xl font-bold">Хүргэлтийн мэдээлэл</h1>
        <div className="space-y-5">
          <div>
            <label className="label" htmlFor="phone">Утасны дугаар</label>
            <input
              id="phone"
              className="input"
              inputMode="numeric"
              placeholder="99112233"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {errors.phone && <p className="field-error">{errors.phone}</p>}
          </div>
          <div>
            <label className="label" htmlFor="address">Хүргэлтийн хаяг</label>
            <textarea
              id="address"
              rows={4}
              className="input"
              placeholder="Баянзүрх дүүрэг, 26-р хороо, 15-р байр, 42 тоот"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
          <button className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? 'Захиалга үүсгэж байна...' : 'Захиалга үүсгэх'}
          </button>
          <p className="text-center text-xs text-muted">
            Захиалга үүссэний дараа QPay-ээр төлбөрөө төлнө.
          </p>
        </div>
      </form>

      <aside className="card h-fit p-6">
        <h2 className="font-semibold">Таны захиалга</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="text-muted">{i.name} × {i.quantity}</span>
              <span className="shrink-0">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold">
          <span>Нийт</span>
          <span>{formatPrice(total)}</span>
        </div>
        <p className="mt-3 text-xs text-muted">Хүргэлт: 7–14 хоногт</p>
      </aside>
    </div>
  )
}
