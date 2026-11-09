import { Wrench } from 'lucide-react'

// Зураггүй бараанд саарал орлуулагч харуулна
export default function ProductImage({ src, alt, className = '' }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-neutral-100 ${className}`}>
        <Wrench size={32} className="text-neutral-300" />
      </div>
    )
  }
  return <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />
}
