import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import AuthCard from '../components/AuthCard'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  function update(key, value) {
    setForm({ ...form, [key]: value })
  }

  function validate() {
    const e = {}
    if (form.fullName.trim().length < 2) e.fullName = 'Нэрээ оруулна уу'
    if (!/^[0-9]{8}$/.test(form.phone)) e.phone = 'Утасны дугаар 8 оронтой тоо байна'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Имэйл хаяг буруу байна'
    if (form.password.length < 6) e.password = 'Нууц үг хамгийн багадаа 6 тэмдэгт байна'
    if (form.password !== form.confirm) e.confirm = 'Нууц үг таарахгүй байна'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    // full_name, phone-ийг metadata-д илгээнэ → handle_new_user() trigger profiles-д хадгална
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.fullName.trim(), phone: form.phone } },
    })
    setLoading(false)

    if (error) {
      toast.error(error.message)
      return
    }
    if (data.session) {
      toast.success('Бүртгэл амжилттай үүслээ')
      navigate('/')
    } else {
      toast.success('Имэйлээ шалгаж бүртгэлээ баталгаажуулна уу')
      navigate('/login')
    }
  }

  const fields = [
    { key: 'fullName', label: 'Овог нэр', type: 'text' },
    { key: 'phone', label: 'Утасны дугаар', type: 'tel' },
    { key: 'email', label: 'Имэйл', type: 'email' },
    { key: 'password', label: 'Нууц үг', type: 'password' },
    { key: 'confirm', label: 'Нууц үг давтах', type: 'password' },
  ]

  return (
    <AuthCard
      title="Бүртгүүлэх"
      subtitle="Шинэ бүртгэл үүсгэж захиалгаа хийгээрэй."
      footer={<>Бүртгэлтэй юу? <Link to="/login" className="font-semibold text-ink">Нэвтрэх</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {fields.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>{f.label}</label>
            <input
              id={f.key}
              type={f.type}
              className="input"
              value={form[f.key]}
              onChange={(e) => update(f.key, e.target.value)}
            />
            {errors[f.key] && <p className="field-error">{errors[f.key]}</p>}
          </div>
        ))}
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? 'Бүртгэж байна...' : 'Бүртгүүлэх'}
        </button>
      </form>
    </AuthCard>
  )
}
