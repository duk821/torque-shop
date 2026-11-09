import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Minus, PackageX, Plus, Truck } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../lib/format'
import { useCart } from '../context/CartContext'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'
import ProductImage from '../components/ProductImage'

export default function ProductDetail() {
  const { id } = useParams()
  const { addItem } = useCart()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    // Бараа + ангилал + төрөл + тохирох машинуудыг (N:M) нэг асуулгаар татна
    supabase
      .from('products')
      .select('*, categories(name, slug), part_types(name), product_compatibility(car_models(id, make, model, year_from, year_to))')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setProduct(data)
        setLoading(false)
      })
  }, [id])

  if (loading) return <Loader />
  if (!product) {
    return (
      <EmptyState
        icon={PackageX}
        title="Бараа олдсонгүй"
        text="Энэ бараа устсан эсвэл буруу холбоос байна."
        action={<Link to="/products" className="btn btn-primary">Дэлгүүр рүү буцах</Link>}
      />
    )
  }

  const cars = product.product_compatibility.map((pc) => pc.car_models)
  const outOfStock = product.stock === 0

  function handleAdd() {
    addItem(product, quantity)
    toast.success('Сагсанд нэмэгдлээ')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link to="/products" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Буцах
      </Link>

      <div className="grid gap-10 md:grid-cols-2">
        <ProductImage src={product.image_url} alt={product.name} className="aspect-square w-full rounded-3xl" />

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {product.brand} · {product.part_types?.name}
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight">{product.name}</h1>
          <p className="mt-4 text-2xl font-semibold">{formatPrice(product.price)}</p>

          <p className="mt-6 text-justify leading-relaxed text-muted">{product.description}</p>

          <p className={`mt-6 text-sm font-medium ${outOfStock ? 'text-red-600' : 'text-emerald-700'}`}>
            {outOfStock ? 'Нөөцөд дууссан' : `Нөөцөд ${product.stock} ширхэг байна`}
          </p>

          {!outOfStock && (
            <div className="mt-4 flex gap-3">
              <div className="flex items-center rounded-full border border-line bg-white">
                <button
                  className="p-3 disabled:opacity-30"
                  onClick={() => setQuantity((q) => q - 1)}
                  disabled={quantity <= 1}
                  aria-label="Хасах"
                >
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
                <button
                  className="p-3 disabled:opacity-30"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={quantity >= product.stock}
                  aria-label="Нэмэх"
                >
                  <Plus size={16} />
                </button>
              </div>
              <button className="btn btn-primary flex-1" onClick={handleAdd}>
                Сагсанд нэмэх
              </button>
            </div>
          )}

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-black/[0.03] p-4 text-sm">
            <Truck size={18} className="mt-0.5 shrink-0" />
            <p>Захиалснаас хойш <b>7–14 хоногт</b> хүргэгдэнэ.</p>
          </div>

          {cars.length > 0 && (
            <div className="mt-8">
              <h2 className="font-semibold">Тохирох машинууд</h2>
              <ul className="mt-3 space-y-2">
                {cars.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 text-sm">
                    <Check size={16} className="text-accent" />
                    {c.make} {c.model}
                    <span className="text-muted">({c.year_from}–{c.year_to})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}