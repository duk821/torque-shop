import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import AuthCard from '../components/AuthCard'

// Имэйлийн холбоосоор орж ирэхэд Supabase түр session үүсгэнэ,
// тэр session-оор шинэ нууц үгээ хадгална.
export default function ResetPassword() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (password.length < 6) return toast.error('Нууц үг хамгийн багадаа 6 тэмдэгт байна')
    if (password !== confirm) return toast.error('Нууц үг таарахгүй байна')

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (error) return toast.error(error.message)

    toast.success('Нууц үг шинэчлэгдлээ')
    navigate('/')
  }

  return (
    <AuthCard title="Шинэ нууц үг" subtitle="Шинэ нууц үгээ оруулна уу.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="password">Шинэ нууц үг</label>
          <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Нууц үг давтах</label>
          <input id="confirm" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? 'Хадгалж байна...' : 'Хадгалах'}
        </button>
      </form>
    </AuthCard>
  )
}
