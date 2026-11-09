import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import createGlobe from 'cobe'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { BRANDS, ULAANBAATAR } from '../lib/brands'

const THETA = 0.3 // бөмбөрцгийг хэрэглэгч рүү хазайлгах өнцөг (радиан)
const MAX_SIZE = 440 // бөмбөрцгийн хамгийн том диаметр (px)
const INTERVAL = 4000 // брэнд солигдох хугацаа (мс)
const TURN_MS = 1200 // дараагийн брэнд рүү эргэх хугацаа (мс)
const DRIFT = 0.0015 // эргэлт дуусны дараах удаан хөдөлгөөн

// Өргөрөг, уртрагийг 3D цэг болгоно (cobe санг ашигладаг томьёо)
function toCartesian(lat, lng) {
  const la = (lat * Math.PI) / 180
  const lo = (lng * Math.PI) / 180 - Math.PI
  const c = Math.cos(la)
  return [-c * Math.cos(lo), Math.sin(la), c * Math.sin(lo)]
}

// 3D цэгийг эргүүлээд дэлгэц дээрх байрлал (0–1) болон гүнийг гаргана.
// depth > 0 бол цэг бөмбөрцгийн урд талд, < 0 бол ард талд байна.
function project([x, y, z], phi) {
  const cp = Math.cos(phi)
  const sp = Math.sin(phi)
  const ct = Math.cos(THETA)
  const st = Math.sin(THETA)
  const r = 0.8 * 1.05 // cobe бөмбөрцгийг 0.8 радиустай зурдаг, тэмдэг бага зэрэг дээгүүр
  const sx = (cp * x + sp * z) * r
  const sy = (sp * st * x + ct * y - cp * st * z) * r
  const depth = -sp * ct * x + st * y + cp * ct * z
  return { x: (sx + 1) / 2, y: (1 - sy) / 2, depth }
}

// Тухайн уртрагийг урд талд авчрах эргэлтийн өнцөг
function facingPhi(lng) {
  return (3 * Math.PI) / 2 - (lng * Math.PI) / 180
}

// Хамгийн богино замаар эргэхийн тулд 2π-ийн ойрын хувилбарыг сонгоно
function nearestTurn(from, angle) {
  const tau = Math.PI * 2
  return angle + tau * Math.round((from - angle) / tau)
}

const easeOut = (t) => 1 - Math.pow(1 - t, 3)

export default function BrandGlobe() {
  const wrapRef = useRef(null)
  const hostRef = useRef(null)
  const globeRef = useRef(null)
  const pinRefs = useRef([])
  // Анимацийн давталт уншдаг утгууд (React дахин зурахгүйгээр өөрчлөгдөнө)
  const live = useRef({ phi: facingPhi(BRANDS[0].lng), turn: null, reduced: false })

  const [size, setSize] = useState(0)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  // Багтах өргөнөөс бөмбөрцгийн хэмжээг тооцно (гар утсанд жижгэрнэ)
  useEffect(() => {
    const el = wrapRef.current
    const observer = new ResizeObserver(() => setSize(Math.min(MAX_SIZE, el.clientWidth)))
    observer.observe(el)
    live.current.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return () => observer.disconnect()
  }, [])

  // Бөмбөрцөг үүсгэж, кадр бүрт эргүүлж, брэндийн тэмдгүүдийг байрлуулна
  useEffect(() => {
    if (!size) return
    const s = live.current
    // cobe нь canvas-ийг өөрийн div-д ороодог тул canvas-ийг React биш, гараар үүсгэнэ
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:100%;height:100%;display:block'
    hostRef.current.appendChild(canvas)

    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      width: size,
      height: size,
      phi: s.phi,
      theta: THETA,
      dark: 0,
      diffuse: 1.2,
      mapSamples: 16000,
      mapBrightness: 2,
      baseColor: [1, 1, 1],
      markerColor: [1, 0.3, 0],
      glowColor: [0.95, 0.95, 0.94],
      markers: [{ location: [ULAANBAATAR.lat, ULAANBAATAR.lng], size: 0.05 }],
      arcColor: [1, 0.3, 0],
      arcWidth: 0.6,
      arcHeight: 0.3,
      arcs: [],
    })
    globeRef.current = globe

    const vectors = BRANDS.map((b) => toCartesian(b.lat, b.lng))
    let raf = 0

    const frame = (now) => {
      // 1. Эргэлтийн өнцгийг шинэчилнэ
      if (s.turn) {
        const t = s.reduced ? 1 : Math.min(1, (now - s.turn.start) / TURN_MS)
        s.phi = s.turn.from + (s.turn.to - s.turn.from) * easeOut(t)
        if (t >= 1) s.turn = null
      } else if (!s.reduced) {
        s.phi += DRIFT
      }
      globe.update({ phi: s.phi })

      // 2. Брэнд бүрийн тэмдгийг бөмбөрцөг дээрх байрлалд нь шилжүүлнэ
      vectors.forEach((v, i) => {
        const el = pinRefs.current[i]
        if (!el) return
        const p = project(v, s.phi)
        const opacity = p.depth > 0 ? Math.min(1, 0.35 + p.depth * 1.6) : 0
        const scale = 0.7 + 0.3 * Math.max(0, p.depth)
        el.style.opacity = opacity
        el.style.pointerEvents = opacity > 0.4 ? 'auto' : 'none'
        el.style.zIndex = String(Math.round((p.depth + 1) * 50))
        el.style.transform = `translate(${p.x * size}px, ${p.y * size}px) translate(-50%, -50%) scale(${scale})`
      })

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      globe.destroy()
      globeRef.current = null
      hostRef.current?.replaceChildren()
    }
  }, [size])

  // Идэвхтэй брэнд солигдоход бөмбөрцгийг тэр рүү эргүүлж, Улаанбаатар хүртэл нум татна
  useEffect(() => {
    const s = live.current
    const brand = BRANDS[active]
    s.turn = { from: s.phi, to: nearestTurn(s.phi, facingPhi(brand.lng)), start: performance.now() }
    globeRef.current?.update({
      arcs: [{ from: [brand.lat, brand.lng], to: [ULAANBAATAR.lat, ULAANBAATAR.lng] }],
    })
  }, [active, size])

  // Автоматаар дараагийн брэнд рүү шилжинэ (хулгана дээр байхад зогсоно)
  useEffect(() => {
    if (paused || live.current.reduced) return
    const id = setTimeout(() => setActive((a) => (a + 1) % BRANDS.length), INTERVAL)
    return () => clearTimeout(id)
  }, [active, paused])

  const step = (delta) => setActive((a) => (a + delta + BRANDS.length) % BRANDS.length)
  const brand = BRANDS[active]
  const pinSize = size >= 380 ? 52 : 42

  return (
    <div
      ref={wrapRef}
      className="flex w-full flex-col items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Бөмбөрцөг ба брэндийн тэмдгүүд */}
      <div className="relative select-none" style={{ width: size, height: size }}>
        <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
        {BRANDS.map((b, i) => (
          <button
            key={b.id}
            ref={(el) => (pinRefs.current[i] = el)}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`${b.name}, ${b.countryName}`}
            className={`absolute left-0 top-0 flex items-center justify-center overflow-hidden rounded-full border-2 text-[10px] font-extrabold tracking-wide text-ink opacity-0 shadow-md transition-colors ${
              i === active ? 'border-accent ring-4 ring-accent/30' : 'border-white hover:border-ink'
            }`}
            style={{ width: pinSize, height: pinSize, background: b.logoBg ?? '#fff' }}
          >
            {/* Логоны файл байвал зураг, үгүй бол товчилсон нэр */}
            {b.logo ? (
              <img src={b.logo} alt="" draggable="false" className="h-full w-full object-contain p-1.5" />
            ) : (
              b.short
            )}
          </button>
        ))}
      </div>

      {/* Сонгогдсон брэндийн карт */}
      <div className="card -mt-4 w-full max-w-md p-5" aria-live="polite">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-semibold">{brand.category}</span>
          <div className="flex items-center gap-1 text-xs text-muted">
            <button onClick={() => step(-1)} className="rounded-full p-1.5 hover:bg-black/5" aria-label="Өмнөх брэнд">
              <ChevronLeft size={16} />
            </button>
            <span className="tabular-nums">
              {active + 1} / {BRANDS.length}
            </span>
            <button onClick={() => step(1)} className="rounded-full p-1.5 hover:bg-black/5" aria-label="Дараах брэнд">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {brand.logo && (
              <span
                className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line"
                style={{ background: brand.logoBg ?? '#fff' }}
              >
                <img src={brand.logo} alt={`${brand.name} лого`} className="h-full w-full object-contain p-1" />
              </span>
            )}
            <h3 className="text-2xl font-bold">{brand.name}</h3>
          </div>
          <span className="shrink-0 font-mono text-xs uppercase tracking-wider text-muted">{brand.country}</span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {brand.countryName}
          {brand.city !== brand.countryName && `, ${brand.city}`}
          {brand.founded && ` · ${brand.founded} оноос`}
        </p>
        <p className="mt-3 text-justify text-sm leading-relaxed">{brand.text}</p>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
          <span className="text-muted">{brand.specialty}</span>
          <Link to={`/products?q=${encodeURIComponent(brand.name)}`} className="inline-flex items-center gap-1 font-semibold hover:underline">
            Сэлбэг үзэх <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}