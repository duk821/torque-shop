import { Link } from 'react-router-dom'
import { Clock, MapPin, Phone, Truck } from 'lucide-react'

// Холбоо барих мэдээлэл — нэг газраас засна
const CONTACT = {
  phone: '+976 9913 0610',
  phoneHref: 'tel:+97699130610',
  address: 'Сонгинохайрхан дүүрэг, 13-р хороо, 2-131 тоот',
  city: 'Улаанбаатар хот',
  hours: 'Даваа–Бямба · 10:00–19:00',
}

// Сошиал хаягууд: '#'-ийн оронд өөрийн хуудасны холбоосыг бичнэ
const SOCIALS = [
  {
    name: 'Facebook',
    href: '#',
    // 24×24 энгийн дүрс (lucide-д брэндийн дүрс байхгүй тул SVG-ээр зурав)
    icon: <path d="M14 8.5V6.8c0-.8.5-1 1-1h2V2.2h-2.8C11.1 2.2 10 4.5 10 6.5v2H7.5V12H10v9.8h4V12h2.9l.4-3.5H14z" />,
  },
  {
    name: 'Instagram',
    href: '#',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.3" cy="6.7" r="1.2" />
      </>
    ),
  },
  {
    name: 'X',
    href: '#',
    icon: <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />,
  },
]

const SHOP_LINKS = [
  { to: '/products', label: 'Бүх сэлбэг' },
  { to: '/products?category=drift-street', label: 'Drift' },
  { to: '/products?category=offroad', label: 'Off-road' },
  { to: '/about', label: 'Бидний тухай' },
]

const ACCOUNT_LINKS = [
  { to: '/cart', label: 'Сагс' },
  { to: '/orders', label: 'Миний захиалгууд' },
  { to: '/login', label: 'Нэвтрэх' },
]

function LinkColumn({ title, links }) {
  return (
    <div>
      <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/50">{title}</h3>
      <nav className="space-y-2.5 text-sm">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="block text-white/80 transition hover:text-white">
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
          {/* Брэнд */}
          <div>
            <Link to="/" className="text-lg font-extrabold tracking-[0.2em]">
              TORQUE<span className="text-accent">.</span>
            </Link>
            <p className="mt-4 max-w-xs text-justify text-sm leading-relaxed text-white/60">
              Drift болон Off-road тюнингийн сэлбэгийг дэлхийн шилдэг брэндүүдээс захиалж, гэртээ хүлээн аваарай.
            </p>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.name}
                  title={s.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:border-accent hover:bg-accent hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                    {s.icon}
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <LinkColumn title="Дэлгүүр" links={SHOP_LINKS} />
          <LinkColumn title="Бүртгэл" links={ACCOUNT_LINKS} />

          {/* Холбоо барих */}
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Холбоо барих</h3>
            <address className="space-y-3 text-sm not-italic text-white/80">
              <a href={CONTACT.phoneHref} className="flex items-start gap-3 transition hover:text-white">
                <Phone size={16} className="mt-0.5 shrink-0 text-accent" />
                {CONTACT.phone}
              </a>
              <p className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
                <span>
                  {CONTACT.address}
                  <br />
                  {CONTACT.city}
                </span>
              </p>
              <p className="flex items-start gap-3">
                <Clock size={16} className="mt-0.5 shrink-0 text-accent" />
                {CONTACT.hours}
              </p>
              <p className="flex items-start gap-3">
                <Truck size={16} className="mt-0.5 shrink-0 text-accent" />
                Улаанбаатар болон орон нутагт 7–14 хоногт хүргэнэ
              </p>
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} TORQUE. Бүх эрх хуулиар хамгаалагдсан.</p>
          <p>Тюнингийн сэлбэгийн онлайн дэлгүүр</p>
        </div>
      </div>
    </footer>
  )
}