import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Menu, ShoppingBag, User, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import Footer from './Footer'
import PillNav from './PillNav'
import { useCart } from '../context/CartContext'

const navLinks = [
  { to: '/', label: 'Нүүр' },
  { to: '/products', label: 'Бүх сэлбэг' },
  { to: '/products?category=drift-street', label: 'Drift' },
  { to: '/products?category=offroad', label: 'Off-road' },
  { to: '/about', label: 'Бидний тухай' },
]

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    toast.success('Системээс гарлаа')
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="text-lg font-extrabold tracking-[0.2em]">
            TORQUE<span className="text-accent">.</span>
          </Link>

          <PillNav links={navLinks} />

          <div className="flex items-center gap-2">
            {isAdmin && (
              <NavLink to="/admin" className="hidden rounded-full border border-line px-3 py-1.5 text-xs font-semibold md:block">
                Админ
              </NavLink>
            )}
            {user ? (
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/orders" className="rounded-full p-2 hover:bg-black/5" aria-label="Миний захиалгууд">
                  <User size={20} />
                </Link>
                <button onClick={handleSignOut} className="text-sm text-muted hover:text-ink">
                  Гарах
                </button>
              </div>
            ) : (
              <Link to="/login" className="hidden text-sm font-medium md:block">
                Нэвтрэх
              </Link>
            )}
            <Link to="/cart" className="relative rounded-full p-2 hover:bg-black/5" aria-label="Сагс">
              <ShoppingBag size={20} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
            <button className="rounded-full p-2 md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Цэс">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Гар утасны цэс */}
        {menuOpen && (
          <div className="border-t border-line px-4 py-3 md:hidden" onClick={() => setMenuOpen(false)}>
            {navLinks.map((l) => (
              <Link key={l.to} to={l.to} className="block py-2 text-sm">
                {l.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link to="/orders" className="block py-2 text-sm">Миний захиалгууд</Link>
                {isAdmin && <Link to="/admin" className="block py-2 text-sm">Админ самбар</Link>}
                <button onClick={handleSignOut} className="block py-2 text-sm text-muted">Гарах</button>
              </>
            ) : (
              <Link to="/login" className="block py-2 text-sm font-medium">Нэвтрэх</Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}