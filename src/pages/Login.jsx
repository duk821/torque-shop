import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import AuthCard from '../components/AuthCard'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) {
      toast.error('Имэйл болон нууц үгээ оруулна уу')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)

    if (error) {
      toast.error(error.code === 'email_not_confirmed'
        ? 'Имэйлээ баталгаажуулаагүй байна. Ирсэн линк дээр дарна уу.'
        : 'Имэйл эсвэл нууц үг буруу байна')
      return
    }
    toast.success('Амжилттай нэвтэрлээ')
    // Хамгаалалттай хуудаснаас ирсэн бол тэр рүүгээ буцна
    navigate(location.state?.from ?? '/', { replace: true })
  }

  return (
    <AuthCard
      title="Нэвтрэх"
      subtitle="Захиалга хийх, түүхээ харахын тулд нэвтэрнэ үү."
      footer={<>Бүртгэлгүй юу? <Link to="/register" className="font-semibold text-ink">Бүртгүүлэх</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Имэйл</label>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex justify-between">
            <label className="label" htmlFor="password">Нууц үг</label>
            <Link to="/forgot-password" className="text-xs text-muted hover:text-ink">Мартсан уу?</Link>
          </div>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? 'Нэвтэрч байна...' : 'Нэвтрэх'}
        </button>
      </form>
    </AuthCard>
  )
}
