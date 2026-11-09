import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Car, Truck } from 'lucide-react'
import { BRANDS } from '../lib/brands'

// Яагаад TORQUE гэдгийг харуулах давуу талууд
const VALUES = [
  {
    icon: Car,
    title: 'Машинд тохирох эсэхийг харуулна',
    text: 'Машиныхаа загварыг сонгоход зөвхөн тохирох сэлбэг гарна. Тааруулж буруу авах эрсдэлгүй.',
  },
  {
    icon: BadgeCheck,
    title: 'Шилдэг брэнд',
    text: 'Brembo, HKS, Öhlins, FOX, ARB зэрэг уралдаан болон бартаат замд туршигдсан брэндүүд.',
  },
  {
    icon: Truck,
    title: '7–14 хоногт хүргэнэ',
    text: 'Захиалга бүрийн хүргэгдэх хугацааг урьдчилан харуулж, төлвийг нь алхам бүрээр хянах боломжтой.',
  },
]

export default function About() {
  const countries = new Set(BRANDS.map((b) => b.country)).size

  return (
    <div>
      {/* Танилцуулга */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-14 sm:pt-20">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Бидний тухай</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Тюнинг сонирхогчдод зориулсан Монголын онлайн дэлгүүр.
        </h1>
        <div className="mt-8 grid gap-6 text-muted md:grid-cols-2">
          <p className="text-justify leading-relaxed">
            Монголд тюнингийн сэлбэг авахад ихэнхдээ хувь хүмүүсээр дамжуулж, нийгмийн сүлжээгээр захиалдаг. Тухайн сэлбэг
            машинд тохирох эсэх, жинхэнэ үнэ, хэзээ ирэх нь тодорхойгүй байдаг.
          </p>
          <p className="text-justify leading-relaxed">
            TORQUE энэ асуудлыг шийдэхээр үүссэн. Бид Drift болон Off-road сэлбэгийг нэг дор цуглуулж, машиныхаа загвараар
            шүүж олох, онлайнаар захиалж төлөх, гэртээ хүлээн авах боломжийг бүрдүүлсэн.
          </p>
        </div>
      </section>

      {/* Тоон үзүүлэлт */}
      <section className="border-y border-line bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:grid-cols-4">
          {[
            { value: '2', label: 'чиглэл: Drift ба Off-road' },
            { value: BRANDS.length, label: 'шилдэг брэнд' },
            { value: countries, label: 'улсаас татан авна' },
            { value: '7–14', label: 'хоногт хүргэнэ' },
          ].map((s) => (
            <div key={s.label}>
              <dd className="text-3xl font-extrabold">{s.value}</dd>
              <dt className="mt-1 text-sm text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Хоёр чиглэл */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:grid-cols-2">
        {[
          {
            title: 'Drift',
            image: '/images/drift.jpg',
            text: 'Турбо, тоормос, яндан, coilover, агаар сорох систем. Хүч, удирдлагыг нэмэгдүүлэх стрийт ба дрифт машины сэлбэг.',
            to: '/products?category=drift-street',
          },
          {
            title: 'Off-road',
            image: '/images/offroad.jpg',
            text: 'Өргөлтийн иж бүрдэл, ороогч, бампер, шноркел, бартаат замын дугуй. Монголын хөдөө орон нутгийн замд бэлэн.',
            to: '/products?category=offroad',
          },
        ].map((c) => (
          <Link key={c.title} to={c.to} className="group card overflow-hidden">
            <div className="aspect-[16/9] overflow-hidden">
              <img src={c.image} alt={c.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </div>
            <div className="p-6">
              <h2 className="text-2xl font-extrabold">{c.title}</h2>
              <p className="mt-2 text-justify text-sm leading-relaxed text-muted">{c.text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                Сэлбэг үзэх <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Давуу тал */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <h2 className="text-2xl font-bold">Яагаад TORQUE гэж?</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon size={22} className="text-accent" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-justify text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  )
}