import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

// Одоогийн хаягтай тухайн холбоос таарч байгаа эсэх.
// '/products' ба '/products?category=...' хоёрыг ялгахын тулд query-г мөн шалгана.
function isActive(to, location) {
  const [path, query = ''] = to.split('?')
  if (path === '/') return location.pathname === '/'
  if (location.pathname !== path) return false
  const want = new URLSearchParams(query).get('category')
  const have = new URLSearchParams(location.search).get('category')
  return (want ?? null) === (have ?? null)
}

// Хэвтээ "капсул" цэс. Идэвхтэй цэсний ард бараан капсул,
// дээр нь гэрэлтдэг улбар шар зураас гулсаж шилжинэ.
export default function PillNav({ links }) {
  const location = useLocation()
  const itemRefs = useRef([])
  const [indicator, setIndicator] = useState(null) // { left, width }

  const activeIndex = links.findIndex((l) => isActive(l.to, location))

  // Идэвхтэй цэсний байрлал, өргөнийг хэмжиж индикаторыг тэр рүү зөөнө
  useLayoutEffect(() => {
    function measure() {
      const el = itemRefs.current[activeIndex]
      if (!el) return setIndicator(null)
      setIndicator({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [activeIndex])

  return (
    <nav
      className="relative hidden items-center rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur md:flex"
    >
      {indicator && (
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 rounded-full bg-ink transition-all duration-300 ease-out"
          style={{ left: indicator.left, width: indicator.width }}
        >
          {/* Дээд талын гэрэлтдэг "дэнлүү" */}
          <span className="absolute -top-1.5 left-1/2 h-1 w-7 -translate-x-1/2 rounded-full bg-accent">
            <span className="absolute -left-2 -top-2 h-5 w-11 rounded-full bg-accent/30 blur-md" />
            <span className="absolute -top-1 left-0.5 h-4 w-6 rounded-full bg-accent/40 blur-sm" />
          </span>
        </span>
      )}

      {links.map((l, i) => (
        <Link
          key={l.to}
          ref={(el) => (itemRefs.current[i] = el)}
          to={l.to}
          aria-current={i === activeIndex ? 'page' : undefined}
          className={`relative z-10 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-300 ${
            i === activeIndex ? 'text-white' : 'text-muted hover:text-ink'
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  )
}