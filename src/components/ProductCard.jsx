import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'
import ProductImage from './ProductImage'

// Нэг барааны карт. product-ийг props-оор авна.
export default function ProductCard({ product }) {
  const outOfStock = product.stock === 0

  // Хулганы байрлалаар картыг 3D хазайлгана (touch, reduced-motion үед хийхгүй)
  const tilt = (e) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.transform = `perspective(800px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) translateZ(0)`
  }
  const reset = (e) => { e.currentTarget.style.transform = '' }

  return (
    <Link to={`/products/${product.id}`} className="group block">
      <div
        onPointerMove={tilt}
        onPointerLeave={reset}
        className="relative overflow-hidden rounded-2xl shadow-sm transition-[transform,box-shadow] duration-200 ease-out will-change-transform group-hover:shadow-xl"
      >
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className="aspect-square w-full transition duration-300 group-hover:scale-105"
        />
        {product.categories && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold">
            {product.categories.name}
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1.5 text-center text-xs font-semibold text-white">
            Дууссан
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-xs uppercase tracking-wider text-muted">{product.brand}</p>
        <h3 className="mt-0.5 line-clamp-2 font-medium leading-snug">{product.name}</h3>
        <p className="mt-1.5 font-semibold">{formatPrice(product.price)}</p>
      </div>
    </Link>
  )
}
