import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Package, ShoppingCart } from 'lucide-react'

const links = [
  { to: '/admin', label: 'Самбар', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Бүтээгдэхүүн', icon: Package },
  { to: '/admin/orders', label: 'Захиалга', icon: ShoppingCart },
]

export default function AdminLayout() {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[200px_1fr]">
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        <p className="mb-2 hidden px-3 text-xs font-semibold uppercase tracking-wider text-muted md:block">Админ</p>
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
                isActive ? 'bg-ink text-white' : 'hover:bg-black/5'
              }`
            }
          >
            <Icon size={16} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
