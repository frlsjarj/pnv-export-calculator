import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { ToastItem } from '../../context/AppContext'

const iconMap: Record<ToastItem['type'], typeof Info> = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info
}

export default function Toast() {
  const { toasts, dispatch } = useApp()

  if (toasts.length === 0) return null

  return (
    <div className="toast-container">
      {toasts.map((toast) => {
        const Icon = iconMap[toast.type] || Info
        return (
          <div key={toast.id} className={`toast-item toast-${toast.type}`}>
            <Icon size={18} />
            <span className="toast-message">{toast.message}</span>
            <button
              className="toast-close"
              onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: toast.id })}
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
