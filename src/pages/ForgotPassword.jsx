import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import AuthCard from '../components/AuthCard'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('Имэйл хаяг буруу байна')
      return
    }
    setLoading(true)
    // Имэйлд ирсэн холбоос /reset-password хуудас руу авчирна
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)
    if (error) {
      toast.error(error.message)
      return
    }
    setSent(true)
  }

  return (
    <AuthCard
      title="Нууц үг сэргээх"
      subtitle="Бүртгэлтэй имэйлээ оруулбал сэргээх холбоос илгээнэ."
      footer={<Link to="/login" className="font-semibold text-ink">Нэвтрэх хуудас руу буцах</Link>}
    >
      {sent ? (
        <div className="card p-5 text-sm">
          <b>{email}</b> хаяг руу холбоос илгээлээ. Имэйлээ шалгана уу.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Имэйл</label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Илгээж байна...' : 'Холбоос илгээх'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
