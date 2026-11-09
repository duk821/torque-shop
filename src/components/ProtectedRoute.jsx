import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loader from './Loader'

// Нэвтрээгүй хэрэглэгчийг /login руу, админ биш хэрэглэгчийг нүүр рүү буцаана.
// Энэ нь зөвхөн UI-н хамгаалалт. Өгөгдлийн жинхэнэ хамгаалалтыг RLS хийнэ.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, isAdmin, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />

  return children
}
