import { useState } from 'react'
import { useApp } from '../../App'
import { login } from '../../apiClient'
import { UtensilsCrossed, ChefHat, User, Shield } from 'lucide-react'

const ROLES = [
  { role: 'admin', label: 'Admin', pin: '1234', icon: <Shield size={28} />, color: '#E8A045' },
  { role: 'manager', label: 'Manager', pin: '5678', icon: <UtensilsCrossed size={28} />, color: '#3B8BD4' },
  { role: 'waiter', label: 'Waiter', pin: '0000', icon: <User size={28} />, color: '#2ECC71' },
  { role: 'kitchen', label: 'Kitchen', pin: '9999', icon: <ChefHat size={28} />, color: '#E74C3C' },
]

export function AuthScreen() {
  const { dispatch } = useApp()
  const [selected, setSelected] = useState(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)

  const handleRoleClick = (role) => {
    setSelected(role)
    setPin('')
    setError(false)
  }

  const handleKey = (digit) => {
    if (pin.length >= 4) return
    const next = pin + digit
    setPin(next)
    setError(false)
    if (next.length === 4) {
      setTimeout(async () => {
        try {
          const data = await login(next)
          dispatch({ type: 'SET_AUTH', payload: { role: data.user.role, userId: data.user.id } })
        } catch {
          setError(true)
          setPin('')
          dispatch({ type: 'SHOW_TOAST', payload: { message: 'Incorrect PIN', type: 'error' } })
        }
      }, 150)
    }
  }

  const handleBackspace = () => {
    setPin(p => p.slice(0, -1))
    setError(false)
  }

  const roleInfo = ROLES.find((r) => r.role === selected)

  return (
    <div style={{ minHeight: '100vh', background: '#0D0D0F', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      {/* Logo */}
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 8 }}>
          <UtensilsCrossed size={32} color="#E8A045" />
          <span style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.5px', color: '#F0F0F0' }}>TableOS</span>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: 300 }}>Restaurant Management System</p>
      </div>

      {/* Role Selection */}
      {!selected && (
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 20, fontSize: 14, fontWeight: 300 }}>Select your role to continue</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {ROLES.map(r => (
              <button
                key={r.role}
                onClick={() => handleRoleClick(r.role)}
                style={{
                  background: '#161618', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 12, padding: '24px 32px', cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
                  color: '#F0F0F0', transition: 'all 0.15s ease-out', minWidth: 140,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = r.color
                  e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
                  e.currentTarget.style.background = '#161618'
                }}
              >
                <span style={{ color: r.color }}>{r.icon}</span>
                <span style={{ fontWeight: 500, fontSize: 16 }}>{r.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PIN Entry */}
      {selected && roleInfo && (
        <div style={{ textAlign: 'center', animation: 'fadeIn 0.2s ease-out' }}>
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 6 }}>
              <span style={{ color: roleInfo.color }}>{roleInfo.icon}</span>
              <span style={{ fontSize: 20, fontWeight: 500 }}>{roleInfo.label}</span>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: 300 }}>Enter your 4-digit PIN</p>
            <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: 12, marginTop: 4 }}>Demo PIN: {roleInfo.pin}</p>
          </div>

          {/* PIN dots */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 24 }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{
                width: 16, height: 16, borderRadius: '50%',
                background: error ? '#E74C3C' : i < pin.length ? roleInfo.color : 'rgba(255,255,255,0.15)',
                transition: 'all 0.15s ease-out',
                transform: error ? 'scale(1.2)' : 'scale(1)',
              }} />
            ))}
          </div>

          {error && <p style={{ color: '#E74C3C', fontSize: 13, marginBottom: 12 }}>Incorrect PIN. Try again.</p>}

          {/* Keypad */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, maxWidth: 240, margin: '0 auto' }}>
              {['1','2','3','4','5','6','7','8','9'].map((d) => (
                <KeypadBtn key={d} label={d} onClick={() => handleKey(d)} color={roleInfo.color} />
              ))}
            <KeypadBtn label="←" onClick={handleBackspace} color="rgba(255,255,255,0.3)" />
            <KeypadBtn label="0" onClick={() => handleKey('0')} color={roleInfo.color} />
              <KeypadBtn
                label="✕"
                onClick={() => {
                  setSelected(null)
                  setPin('')
                  setError(false)
                }}
                color="rgba(255,255,255,0.3)"
              />
          </div>
        </div>
      )}

      <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  )
}

function KeypadBtn({ label, onClick, color }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: '#161618', border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 10, padding: '14px', cursor: 'pointer', color: '#F0F0F0',
        fontSize: 18, fontWeight: 500, transition: 'all 0.1s ease-out', fontFamily: "'JetBrains Mono', monospace",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = color
        e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
        e.currentTarget.style.background = '#161618'
      }}
    >
      {label}
    </button>
  )
}
