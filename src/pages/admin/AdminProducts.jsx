import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { formatPrice } from '../../lib/format'
import Loader from '../../components/Loader'
import ConfirmDialog from '../../components/ConfirmDialog'
import ProductImage from '../../components/ProductImage'

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function load() {
    const { data } = await supabase
      .from('products')
      .select('id, name, brand, price, stock, image_url, is_active, categories(name)')
      .order('created_at', { ascending: false })
    setProducts(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Хуучин захиалгад холбогдсон байж болох тул бүр устгахгүй, идэвхгүй болгоно
  async function handleDelete() {
    setDeleting(true)
    const { error } = await supabase.from('products').update({ is_active: false }).eq('id', toDelete.id)
    setDeleting(false)
    setToDelete(null)
    if (error) return toast.error(error.message)
    toast.success('Бараа устгагдлаа')
    load()
  }

  async function restore(product) {
    const { error } = await supabase.from('products').update({ is_active: true }).eq('id', product.id)
    if (error) return toast.error(error.message)
    toast.success('Бараа сэргээгдлээ')
    load()
  }

  if (loading) return <Loader />

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Бүтээгдэхүүн</h1>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={16} /> Шинэ бараа
        </Link>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-xs text-muted">
            <tr>
              <th className="p-4 font-medium">Бараа</th>
              <th className="p-4 font-medium">Ангилал</th>
              <th className="p-4 font-medium">Үнэ</th>
              <th className="p-4 font-medium">Нөөц</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id} className={p.is_active ? '' : 'opacity-50'}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.image_url} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" />
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-muted">{p.brand}{!p.is_active && ' · Устгагдсан'}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-muted">{p.categories?.name}</td>
                <td className="p-4">{formatPrice(p.price)}</td>
                <td className="p-4">{p.stock}</td>
                <td className="p-4">
                  <div className="flex justify-end gap-1">
                    {p.is_active ? (
                      <>
                        <Link to={`/admin/products/${p.id}`} className="rounded-lg p-2 hover:bg-black/5" aria-label="Засах">
                          <Pencil size={16} />
                        </Link>
                        <button onClick={() => setToDelete(p)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Устгах">
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <button onClick={() => restore(p)} className="text-xs font-semibold underline">Сэргээх</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Барааг устгах уу?"
        text={toDelete ? `«${toDelete.name}» дэлгүүрээс хасагдана.` : ''}
        confirmLabel="Устгах"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
