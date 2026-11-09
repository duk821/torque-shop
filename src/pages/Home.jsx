import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Truck, Wrench } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'
import BrandGlobe from '../components/BrandGlobe'
import { BRANDS } from '../lib/brands'

const categoryTiles = [
  {
    slug: 'drift-street',
    title: 'Drift',
    text: 'Турбо, тоормос, яндан, coilover — хүч, удирдлагыг дээд түвшинд.',
    image: '/images/drift.jpg',
  },
  {
    slug: 'offroad',
    title: 'Off-road',
    text: 'Өргөлт, ороогч, бампер, шноркел — Монголын ямар ч замд бэлэн.',
    image: '/images/offroad.jpg',
  },
]

export default function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  // Хамгийн сүүлд нэмэгдсэн 4 барааг татна
  useEffect(() => {
    supabase
      .from('products')
      .select('id, name, brand, price, stock, image_url, categories(name)')
      .order('created_at', { ascending: false })
      .limit(4)
      .then(({ data }) => {
        setProducts(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <>
      {/* Hero: зүүн талд текст, баруун талд брэндүүдийн бөмбөрцөг */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:pt-16 lg:grid-cols-[1fr_440px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Тюнингийн сэлбэг</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Машинаа дараагийн түвшинд гарга.
          </h1>
          <p className="mt-5 max-w-xl text-justify text-muted">
            Дэлхийн шилдэг брэндийн сэлбэгийг онлайнаар захиалж, 7–14 хоногт гэртээ хүлээн аваарай.
            Өөрийн машинд тохирохыг нь шүүж олно.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="btn btn-primary">
              Сэлбэг үзэх <ArrowRight size={16} />
            </Link>
            <Link to="/products?category=offroad" className="btn btn-outline">
              Off-road
            </Link>
          </div>
          <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
            {[
              { value: BRANDS.length, label: 'шилдэг брэнд' },
              { value: new Set(BRANDS.map((b) => b.country)).size, label: 'улсаас' },
              { value: '7–14', label: 'хоногт хүргэнэ' },
            ].map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-bold">{s.value}</dd>
                <p className="text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </dl>
        </div>

        <BrandGlobe />
      </section>

      {/* Хоёр ангилал */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2">
        {categoryTiles.map((c) => (
          <Link
            key={c.slug}
            to={`/products?category=${c.slug}`}
            className="group relative isolate flex min-h-72 flex-col justify-between overflow-hidden rounded-3xl bg-ink p-8 text-white"
          >
            {/* Арын зураг: хулгана дээр очиход бага зэрэг томорно */}
            <img
              src={c.image}
              alt=""
              className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            {/* Текст тод харагдах бараан бүрхэвч */}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/50" />

            <h2 className="text-3xl font-extrabold tracking-tight">{c.title}</h2>
            <div>
              <p className="max-w-xs text-justify text-sm text-white/80">{c.text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                Үзэх <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Давуу талууд */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-3">
        {[
          { icon: Wrench, title: 'Машинд тохирох эсэх', text: 'Загвараа сонгоод зөвхөн тохирох сэлбэгээ харна.' },
          { icon: Truck, title: '7–14 хоногт хүргэнэ', text: 'Захиалга бүрт хүргэлтийн хугацааг тодорхой харуулна.' },
          { icon: ShieldCheck, title: 'Аюулгүй төлбөр', text: 'QPay-ээр төлж, захиалгын төлвөө хянана.' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <Icon size={22} className="text-accent" />
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1 text-justify text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>

      {/* Шинэ бараа */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Шинээр нэмэгдсэн</h2>
          <Link to="/products" className="text-sm font-medium text-muted hover:text-ink">
            Бүгдийг үзэх
          </Link>
        </div>
        {loading ? (
          <Loader />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}