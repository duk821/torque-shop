import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'
import EmptyState from '../components/EmptyState'

const PAGE_SIZE = 8

const SORT_OPTIONS = {
  newest: { label: 'Шинэ нь эхэндээ', column: 'created_at', ascending: false },
  price_asc: { label: 'Үнэ: багаас их', column: 'price', ascending: true },
  price_desc: { label: 'Үнэ: ихээс бага', column: 'price', ascending: false },
  name: { label: 'Нэрээр (А-Я)', column: 'name', ascending: true },
}

export default function Products() {
  // Шүүлтүүрийг URL-д хадгална → хуудсыг refresh хийсэн ч, линк хуваалцсан ч хэвээр үлдэнэ
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const type = params.get('type') ?? ''
  const car = params.get('car') ?? ''
  const minPrice = params.get('min') ?? ''
  const maxPrice = params.get('max') ?? ''
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 1)

  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState(q)
  const [showFilters, setShowFilters] = useState(false)

  // Шүүлтүүрт хэрэгтэй жагсаалтууд
  const [categories, setCategories] = useState([])
  const [partTypes, setPartTypes] = useState([])
  const [carModels, setCarModels] = useState([])

  useEffect(() => {
    Promise.all([
      supabase.from('categories').select('id, name, slug').order('id'),
      supabase.from('part_types').select('id, name, slug').order('name'),
      supabase.from('car_models').select('id, make, model').order('make').order('model'),
    ]).then(([c, t, m]) => {
      setCategories(c.data ?? [])
      setPartTypes(t.data ?? [])
      setCarModels(m.data ?? [])
    })
  }, [])

  // Шүүлтүүр өөрчлөгдөх бүрт барааг дахин татна
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true)
      setError(null)

      // Машинаар шүүх үед product_compatibility-г inner join хийнэ (N:M холбоо)
      let select = 'id, name, brand, price, stock, image_url, created_at, categories!inner(name, slug), part_types!inner(name, slug)'
      if (car) select += ', product_compatibility!inner(car_model_id)'

      let query = supabase.from('products').select(select, { count: 'exact' })

      // Нэр эсвэл брэндээр хайна. Таслал, хаалт нь .or() бичлэгийг эвддэг тул арилгана.
      if (q) {
        const term = q.replace(/[,()]/g, ' ')
        query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%`)
      }
      if (category) query = query.eq('categories.slug', category)
      if (type) query = query.eq('part_types.slug', type)
      if (car) query = query.eq('product_compatibility.car_model_id', car)
      if (minPrice) query = query.gte('price', minPrice)
      if (maxPrice) query = query.lte('price', maxPrice)

      const s = SORT_OPTIONS[sort] ?? SORT_OPTIONS.newest
      const from = (page - 1) * PAGE_SIZE
      query = query.order(s.column, { ascending: s.ascending }).range(from, from + PAGE_SIZE - 1)

      const { data, count, error } = await query
      if (error) setError(error.message)
      setProducts(data ?? [])
      setTotal(count ?? 0)
      setLoading(false)
    }
    fetchProducts()
  }, [q, category, type, car, minPrice, maxPrice, sort, page])

  // Нэг шүүлтүүрийг өөрчлөхөд эхний хуудас руу буцна
  function updateParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  function handleSearch(e) {
    e.preventDefault()
    updateParam('q', search.trim())
  }

  function clearFilters() {
    setSearch('')
    setParams({})
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const title = categories.find((c) => c.slug === category)?.name ?? 'Бүх сэлбэг'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-muted">{total} бараа олдлоо</p>
        </div>
        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-80">
          <input
            className="input"
            placeholder="Сэлбэгийн нэрээр хайх..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-primary">Хайх</button>
        </form>
      </div>

      <button className="btn btn-outline mb-4 md:hidden" onClick={() => setShowFilters(!showFilters)}>
        <SlidersHorizontal size={16} /> Шүүлтүүр
      </button>

      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        {/* Шүүлтүүр */}
        <aside className={`${showFilters ? 'block' : 'hidden'} space-y-5 md:block`}>
          <div>
            <label className="label">Ангилал</label>
            <select className="input" value={category} onChange={(e) => updateParam('category', e.target.value)}>
              <option value="">Бүгд</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Сэлбэгийн төрөл</label>
            <select className="input" value={type} onChange={(e) => updateParam('type', e.target.value)}>
              <option value="">Бүгд</option>
              {partTypes.map((t) => (
                <option key={t.id} value={t.slug}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Миний машин</label>
            <select className="input" value={car} onChange={(e) => updateParam('car', e.target.value)}>
              <option value="">Бүх машин</option>
              {carModels.map((m) => (
                <option key={m.id} value={m.id}>{m.make} {m.model}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Үнэ (₮)</label>
            <div className="flex gap-2">
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Доод"
                key={`min-${minPrice}`}
                defaultValue={minPrice}
                onBlur={(e) => updateParam('min', e.target.value)}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Дээд"
                key={`max-${maxPrice}`}
                defaultValue={maxPrice}
                onBlur={(e) => updateParam('max', e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Эрэмбэлэх</label>
            <select className="input" value={sort} onChange={(e) => updateParam('sort', e.target.value)}>
              {Object.entries(SORT_OPTIONS).map(([key, o]) => (
                <option key={key} value={key}>{o.label}</option>
              ))}
            </select>
          </div>
          <button className="text-sm text-muted underline hover:text-ink" onClick={clearFilters}>
            Шүүлтүүр цэвэрлэх
          </button>
        </aside>

        {/* Илэрц */}
        <section>
          {loading ? (
            <Loader />
          ) : error ? (
            <EmptyState icon={SearchX} title="Алдаа гарлаа" text={error} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Илэрц олдсонгүй"
              text="Таны хайлт, шүүлтүүрт тохирох сэлбэг алга. Шүүлтүүрээ өөрчилж үзнэ үү."
              action={<button className="btn btn-outline" onClick={clearFilters}>Шүүлтүүр цэвэрлэх</button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {/* Хуудаслалт */}
              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-4">
                  <button
                    className="btn btn-outline px-3"
                    disabled={page <= 1}
                    onClick={() => updateParam('page', page - 1)}
                    aria-label="Өмнөх"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-sm">
                    {page} / {totalPages}
                  </span>
                  <button
                    className="btn btn-outline px-3"
                    disabled={page >= totalPages}
                    onClick={() => updateParam('page', page + 1)}
                    aria-label="Дараах"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}