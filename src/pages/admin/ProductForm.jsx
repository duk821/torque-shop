import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import Loader from '../../components/Loader'

const MAX_SIZE = 2 * 1024 * 1024 // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const emptyForm = {
  name: '',
  brand: '',
  description: '',
  price: '',
  stock: '',
  category_id: '',
  part_type_id: '',
  image_url: '',
}

// Нэг компонент шинэ бараа нэмэх, засах хоёуланд ажиллана
export default function ProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [carIds, setCarIds] = useState([]) // сонгосон тохирох машинууд
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const [categories, setCategories] = useState([])
  const [partTypes, setPartTypes] = useState([])
  const [carModels, setCarModels] = useState([])

  useEffect(() => {
    async function load() {
      const [c, t, m] = await Promise.all([
        supabase.from('categories').select('id, name').order('id'),
        supabase.from('part_types').select('id, name').order('name'),
        supabase.from('car_models').select('id, make, model').order('make').order('model'),
      ])
      setCategories(c.data ?? [])
      setPartTypes(t.data ?? [])
      setCarModels(m.data ?? [])

      if (isEdit) {
        const { data } = await supabase
          .from('products')
          .select('*, product_compatibility(car_model_id)')
          .eq('id', id)
          .single()
        if (data) {
          setForm({
            name: data.name,
            brand: data.brand ?? '',
            description: data.description ?? '',
            price: data.price,
            stock: data.stock,
            category_id: data.category_id,
            part_type_id: data.part_type_id,
            image_url: data.image_url ?? '',
          })
          setCarIds(data.product_compatibility.map((pc) => pc.car_model_id))
          setPreview(data.image_url ?? '')
        }
      }
      setLoading(false)
    }
    load()
  }, [id, isEdit])

  function update(key, value) {
    setForm({ ...form, [key]: value })
  }

  // Зураг сонгоход төрөл, хэмжээг шалгаад урьдчилан харуулна
  function handleFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!ALLOWED_TYPES.includes(f.type)) {
      toast.error('Зөвхөн JPG, PNG, WEBP зураг оруулна')
      return
    }
    if (f.size > MAX_SIZE) {
      toast.error('Зургийн хэмжээ 2MB-аас ихгүй байна')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  function toggleCar(carId) {
    setCarIds((prev) => (prev.includes(carId) ? prev.filter((c) => c !== carId) : [...prev, carId]))
  }

  function validate() {
    const e = {}
    if (form.name.trim().length < 3) e.name = 'Нэр хамгийн багадаа 3 тэмдэгт'
    if (form.price === '' || Number(form.price) < 0) e.price = 'Үнэ 0-ээс их байна'
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0)
      e.stock = 'Нөөц 0 эсвэл түүнээс их бүхэл тоо'
    if (!form.category_id) e.category_id = 'Ангилал сонгоно уу'
    if (!form.part_type_id) e.part_type_id = 'Төрөл сонгоно уу'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)

    try {
      // 1. Шинэ зураг сонгосон бол Storage руу хуулна
      let imageUrl = form.image_url
      if (file) {
        const ext = file.name.split('.').pop()
        const path = `${crypto.randomUUID()}.${ext}`
        const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file)
        if (uploadError) throw uploadError
        imageUrl = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
      }

      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim() || null,
        description: form.description.trim() || null,
        price: Number(form.price),
        stock: Number(form.stock),
        category_id: Number(form.category_id),
        part_type_id: Number(form.part_type_id),
        image_url: imageUrl || null,
      }

      // 2. Барааг нэмэх эсвэл засах
      let productId = id
      if (isEdit) {
        const { error } = await supabase.from('products').update(payload).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('products').insert(payload).select('id').single()
        if (error) throw error
        productId = data.id
      }

      // 3. Тохирох машинуудыг (N:M) шинэчилнэ: хуучныг устгаад шинээр оруулна
      await supabase.from('product_compatibility').delete().eq('product_id', productId)
      if (carIds.length > 0) {
        const { error } = await supabase
          .from('product_compatibility')
          .insert(carIds.map((car_model_id) => ({ product_id: productId, car_model_id })))
        if (error) throw error
      }

      toast.success(isEdit ? 'Бараа шинэчлэгдлээ' : 'Бараа нэмэгдлээ')
      navigate('/admin/products')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader />

  return (
    <div className="max-w-2xl">
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> Бүтээгдэхүүн
      </Link>
      <h1 className="mb-6 text-2xl font-bold">{isEdit ? 'Бараа засах' : 'Шинэ бараа'}</h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Зураг */}
        <div>
          <span className="label">Зураг (JPG, PNG, WEBP · 2MB хүртэл)</span>
          <label className="flex h-48 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-white hover:border-ink">
            {preview ? (
              <img src={preview} alt="Урьдчилан харах" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-sm text-muted">
                <ImagePlus size={24} /> Зураг сонгох
              </span>
            )}
            <input type="file" accept={ALLOWED_TYPES.join(',')} className="hidden" onChange={handleFile} />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Нэр</label>
            <input id="name" className="input" value={form.name} onChange={(e) => update('name', e.target.value)} />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="brand">Брэнд</label>
            <input id="brand" className="input" value={form.brand} onChange={(e) => update('brand', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="price">Үнэ (₮)</label>
            <input id="price" type="number" min="0" className="input" value={form.price} onChange={(e) => update('price', e.target.value)} />
            {errors.price && <p className="field-error">{errors.price}</p>}
          </div>
          <div>
            <label className="label" htmlFor="category">Ангилал</label>
            <select id="category" className="input" value={form.category_id} onChange={(e) => update('category_id', e.target.value)}>
              <option value="">Сонгох</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.category_id && <p className="field-error">{errors.category_id}</p>}
          </div>
          <div>
            <label className="label" htmlFor="type">Сэлбэгийн төрөл</label>
            <select id="type" className="input" value={form.part_type_id} onChange={(e) => update('part_type_id', e.target.value)}>
              <option value="">Сонгох</option>
              {partTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.part_type_id && <p className="field-error">{errors.part_type_id}</p>}
          </div>
          <div>
            <label className="label" htmlFor="stock">Нөөц (ширхэг)</label>
            <input id="stock" type="number" min="0" className="input" value={form.stock} onChange={(e) => update('stock', e.target.value)} />
            {errors.stock && <p className="field-error">{errors.stock}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="description">Тайлбар</label>
            <textarea id="description" rows={4} className="input" value={form.description} onChange={(e) => update('description', e.target.value)} />
          </div>
        </div>

        <div>
          <span className="label">Тохирох машинууд</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {carModels.map((m) => (
              <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={carIds.includes(m.id)} onChange={() => toggleCar(m.id)} className="accent-ink" />
                {m.make} {m.model}
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Хадгалж байна...' : 'Хадгалах'}
          </button>
          <Link to="/admin/products" className="btn btn-outline">Болих</Link>
        </div>
      </form>
    </div>
  )
}
