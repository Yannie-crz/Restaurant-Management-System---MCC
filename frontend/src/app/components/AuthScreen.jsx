import { useState, useEffect, useRef } from 'react'
import { useApp } from '../../App'
import { login } from '../../apiClient'
import { UtensilsCrossed } from 'lucide-react'

const ACCENT = '#E8A045'

export function AuthScreen() {
  const { dispatch } = useApp()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const pinInputRef = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (loading) return
      const key = e.key
      
      if (key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
      } else if (key === 'Enter' && pin.length >= 4 && pin.length <= 6) {
        e.preventDefault()
        void submitPin(pin)
      } else if (key === 'Escape') {
        e.preventDefault()
        handleClear()
      } else if (/^\d$/.test(key)) {
        e.preventDefault()
        handleKey(key)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pin, loading])

  const submitPin = async (value) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setLoading(true)
    try {
      const data = await login(value)
      dispatch({ type: 'SET_AUTH', payload: { role: data.user.role, userId: data.user.id } })
    } catch {
      setError(true)
      setPin('')
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Incorrect PIN', type: 'error' } })
    } finally {
      setLoading(false)
      submittingRef.current = false
    }
  }

  const handleKey = (digit) => {
    if (loading || pin.length >= 6) return
    const next = pin + digit
    setPin(next)
    setError(false)
    // Auto-submit at 4 digits (most common) or 6 (allow time for longer PINs)
    if (next.length === 4) {
      setTimeout(() => {
        // Only auto-submit if user hasn't started entering more digits
        setPin(p => { if (p === next) { void submitPin(next) } return p })
      }, 600)
    }
  }

  const handleBackspace = () => {
    if (loading) return
    setPin((p) => p.slice(0, -1))
    setError(false)
  }

  const handleClear = () => {
    if (loading) return
    setPin('')
    setError(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0D0D0F', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 32 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 8 }}>
          <UtensilsCrossed size={32} color={ACCENT} />
          <span style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.5px', color: '#F0F0F0' }}>MCC</span>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: 300 }}>Menu & Table Management</p>
      </div>

      <div style={{ textAlign: 'center', animation: 'fadeIn 0.2s ease-out' }}>
        <div style={{ marginBottom: 22 }}>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: 300 }}>
            Enter your PIN (4–6 digits)
          </p>
          {!isMobile && <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, marginTop: 4 }}>Use keyboard or keypad</p>}
        </div>

        {!isMobile && (
          <input
            ref={pinInputRef}
            type="password"
            inputMode="numeric"
            maxLength="6"
            value={pin}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 6)
              setPin(val)
              setError(false)
              if (val.length === 4) {
                setTimeout(() => {
                  setPin(p => { if (p === val) { void submitPin(val) } return p })
                }, 600)
              }
            }}
            placeholder="••••"
            autoFocus
            disabled={loading}
            style={{
              width: '100%',
              maxWidth: 200,
              padding: '12px 16px',
              marginBottom: 20,
              background: '#161618',
              border: `1px solid ${error ? '#E74C3C' : 'rgba(255,255,255,0.07)'}`,
              borderRadius: 10,
              fontSize: 24,
              letterSpacing: 8,
              color: '#F0F0F0',
              textAlign: 'center',
              fontFamily: "'JetBrains Mono', monospace",
              transition: 'all 0.2s ease-out',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && pin.length >= 4 && pin.length <= 6) {
                void submitPin(pin)
              }
            }}
          />
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 20 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                width: i < 4 ? 16 : 12,
                height: i < 4 ? 16 : 12,
                borderRadius: '50%',
                background: error ? '#E74C3C' : i < pin.length ? ACCENT : 'rgba(255,255,255,0.15)',
                transition: 'all 0.15s ease-out',
                transform: error ? 'scale(1.2)' : 'scale(1)',
                opacity: i < 4 ? 1 : 0.6,
              }}
            />
          ))}
        </div>

        {error && <p style={{ color: '#E74C3C', fontSize: 13, marginBottom: 12 }}>Incorrect PIN. Try again.</p>}

        {isMobile && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, maxWidth: 240, margin: '0 auto' }}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <KeypadBtn key={d} label={d} onClick={() => handleKey(d)} color={ACCENT} disabled={loading} />
            ))}
            <KeypadBtn label="←" onClick={handleBackspace} color="rgba(255,255,255,0.3)" disabled={loading} />
            <KeypadBtn label="0" onClick={() => handleKey('0')} color={ACCENT} disabled={loading} />
            <KeypadBtn label="C" onClick={handleClear} color="rgba(255,255,255,0.3)" disabled={loading} />
          </div>
        )}
        {loading && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 12 }}>Signing in…</p>}
      </div>

      <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  )
}

function KeypadBtn({ label, onClick, color, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: '#161618',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 10,
        padding: '14px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        color: '#F0F0F0',
        fontSize: 18,
        fontWeight: 500,
        transition: 'all 0.1s ease-out',
        fontFamily: "'JetBrains Mono', monospace",
        opacity: disabled ? 0.6 : 1,
      }}
      onMouseEnter={(e) => {
        if (disabled) return
        e.currentTarget.style.borderColor = color
        e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
      }}
      onMouseLeave={(e) => {
        if (disabled) return
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
        e.currentTarget.style.background = '#161618'
      }}
    >
      {label}
    </button>
  )
}
