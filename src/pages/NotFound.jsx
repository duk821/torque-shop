import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-28 text-center">
      <p className="text-7xl font-extrabold">404</p>
      <p className="mt-3 text-muted">Таны хайсан хуудас олдсонгүй.</p>
      <Link to="/" className="btn btn-primary mt-8">Нүүр хуудас</Link>
    </div>
  )
}
