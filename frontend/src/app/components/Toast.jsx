import { useEffect, useState } from 'react'
import { useApp, useIsMobile } from '../../App'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const TOAST_STYLES = {
  success: { bg: 'rgba(46,204,113,0.15)', border: '#2ECC71', icon: <CheckCircle size={16} color="#2ECC71" /> },
  error: { bg: 'rgba(231,76,60,0.15)', border: '#E74C3C', icon: <AlertCircle size={16} color="#E74C3C" /> },
  warning: { bg: 'rgba(232,160,69,0.15)', border: '#E8A045', icon: <AlertTriangle size={16} color="#E8A045" /> },
  info: { bg: 'rgba(59,139,212,0.15)', border: '#3B8BD4', icon: <Info size={16} color="#3B8BD4" /> },
}

function ToastItem({ toast }) {
  const { dispatch } = useApp()
  const [progress, setProgress] = useState(100)
  const style = TOAST_STYLES[toast.type]

  useEffect(() => {
    const start = Date.now()
    const interval = setInterval(() => {
      const elapsed = Date.now() - start
      const pct = Math.max(0, 100 - (elapsed / toast.duration) * 100)
      setProgress(pct)
      if (pct <= 0) {
        clearInterval(interval)
        dispatch({ type: 'DISMISS_TOAST', payload: toast.id })
      }
    }, 50)
    return () => clearInterval(interval)
  }, [toast.id, toast.duration])

  return (
    <div style={{
      background: '#1A1A1C', border: `1px solid ${style.border}`, borderRadius: 10,
      padding: '12px 14px', minWidth: 260, maxWidth: 420, width: '100%', position: 'relative', overflow: 'hidden',
      animation: 'slideInRight 0.2s ease-out', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      backdropFilter: 'blur(8px)', boxSizing: 'border-box',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flexShrink: 0, marginTop: 1 }}>{style.icon}</div>
        <p style={{ flex: 1, fontSize: 13, fontWeight: 300, color: '#F0F0F0', lineHeight: 1.4, margin: 0 }}>{toast.message}</p>
        {toast.action && (
          <button
            onClick={() => {
              toast.action.onClick?.()
              dispatch({ type: 'DISMISS_TOAST', payload: toast.id })
            }}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 6,
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.8)',
              padding: '4px 8px',
              fontSize: 12,
              fontFamily: "'DM Sans',sans-serif",
              flexShrink: 0,
            }}
          >
            {toast.action.label}
          </button>
        )}
        <button
          onClick={() => dispatch({ type: 'DISMISS_TOAST', payload: toast.id })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 0, flexShrink: 0 }}
        >
          <X size={14} />
        </button>
      </div>
      <div style={{ position: 'absolute', bottom: 0, left: 0, height: 2, width: `${progress}%`, background: style.border, transition: 'width 0.05s linear' }} />
    </div>
  )
}

export function ToastStack() {
  const { state } = useApp()
  const isMobile = useIsMobile(600)
  return (
    <div style={{
      position: 'fixed',
      bottom: isMobile ? 'max(16px, env(safe-area-inset-bottom))' : 20,
      right: isMobile ? 12 : 20,
      left: isMobile ? 12 : 'auto',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      pointerEvents: 'none',
      alignItems: isMobile ? 'center' : 'flex-end',
    }}>
      {state.ui.toasts.map(t => (
        <div key={t.id} style={{ pointerEvents: 'auto', width: isMobile ? '100%' : 'auto' }}>
          <ToastItem toast={t} />
        </div>
      ))}
      <style>{`
        @keyframes slideInRight { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  )
}
