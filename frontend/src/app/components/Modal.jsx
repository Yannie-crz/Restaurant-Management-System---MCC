import { useState } from 'react'
import { useApp } from '../../App'
import { AlertTriangle, Info } from 'lucide-react'

export function ConfirmModal() {
  const { state, dispatch } = useApp()
  const [selectValue, setSelectValue] = useState(null)
  const modal = state.ui.confirmModal
  if (!modal) return null

  const opts = modal.select?.options ?? null
  const effectiveValue = opts ? (selectValue ?? opts[0]?.value ?? null) : null

  const close = () => { setSelectValue(null); dispatch({ type: 'CLOSE_CONFIRM' }) }
  const confirm = () => { modal.onConfirm(effectiveValue); close() }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
    }} onClick={close}>
      <div
        style={{ background: '#161618', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: 28, maxWidth: 400, width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ background: 'rgba(232,160,69,0.15)', borderRadius: 8, padding: 8 }}>
            <AlertTriangle size={20} color="#E8A045" />
          </div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 500, color: '#F0F0F0' }}>{modal.title}</h3>
        </div>
        <p style={{ margin: opts ? '0 0 14px' : '0 0 24px', color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 300, lineHeight: 1.5 }}>{modal.message}</p>
        {opts && (
          <select
            value={effectiveValue ?? ''}
            onChange={e => setSelectValue(e.target.value)}
            style={{
              width: '100%', marginBottom: 20, background: '#0D0D0F',
              border: '1px solid rgba(255,255,255,0.12)', borderRadius: 7,
              padding: '9px 10px', color: '#F0F0F0', fontSize: 13,
              fontFamily: "'DM Sans',sans-serif", cursor: 'pointer',
            }}
          >
            {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn onClick={close} variant="ghost">Cancel</Btn>
          <Btn onClick={confirm} variant="primary">Confirm</Btn>
        </div>
      </div>
    </div>
  )
}

export function InfoModal() {
  const { state, dispatch } = useApp()
  const modal = state.ui.infoModal
  if (!modal) return null

  const close = () => dispatch({ type: 'CLOSE_INFO' })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={close}
    >
      <div
        style={{
          background: '#161618',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 14,
          padding: 28,
          maxWidth: 420,
          width: '90%',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ background: 'rgba(59,139,212,0.15)', borderRadius: 8, padding: 8 }}>
            <Info size={20} color="#3B8BD4" />
          </div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 500, color: '#F0F0F0' }}>{modal.title}</h3>
        </div>
        <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 300, lineHeight: 1.5 }}>
          {modal.message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Btn onClick={close} variant="primary">OK</Btn>
        </div>
      </div>
    </div>
  )
}

function Btn({ children, onClick, variant }) {
  return (
    <button onClick={onClick} style={{
      padding: '10px 18px', minHeight: 44, borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: "'DM Sans', sans-serif",
      border: variant === 'ghost' ? '1px solid rgba(255,255,255,0.1)' : 'none',
      background: variant === 'ghost' ? 'transparent' : '#E8A045',
      color: variant === 'ghost' ? 'rgba(255,255,255,0.7)' : '#0D0D0F',
      transition: 'all 0.15s ease-out',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {children}
    </button>
  )
}
