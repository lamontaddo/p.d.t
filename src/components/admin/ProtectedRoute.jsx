
import { Navigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="admin-loading">
        <LoaderCircle
          size={32}
          className="admin-spinner"
        />
        <p>Verifying secure access...</p>
      </div>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />
  }

  return children
}
