import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

// Нэвтэрсэн хэрэглэгч болон түүний профайлыг (role) бүх хуудсанд хүргэнэ
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 1. Хуудас ачаалахад одоогийн session-ийг авна
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })

    // 2. Нэвтрэх, гарах үед автоматаар шинэчлэгдэнэ
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  // Session өөрчлөгдөх бүрт profiles хүснэгтээс role-ийг уншина
  useEffect(() => {
    if (!session) {
      setProfile(null)
      return
    }
    setLoading(true)
    supabase
      .from('profiles')
      .select('id, full_name, phone, role')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        setProfile(data)
        setLoading(false)
      })
  }, [session])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isAdmin: profile?.role === 'admin',
    loading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
