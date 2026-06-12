import { useState, useEffect } from 'react'
import { useApp, ROLE_LABELS } from '../../App'
import { logout } from '../../apiClient'
import { UtensilsCrossed, LayoutGrid, CalendarDays, BookOpen, ChefHat, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { module: 'floor', label: 'Floor Plan', icon: <LayoutGrid size={16} />, roles: ['manager', 'waiter'] },
  { module: 'reservations', label: 'Reservations', icon: <CalendarDays size={16} />, roles: ['manager', 'waiter'] },
  { module: 'menu', label: 'Menu', icon: <BookOpen size={16} />, roles: ['manager', 'waiter'] },
  { module: 'kitchen', label: 'Kitchen', icon: <ChefHat size={16} />, roles: ['manager', 'waiter'] },
  { module: 'settings', label: 'Settings', icon: <Settings size={16} />, roles: ['manager'] },
]

export function TopNav() {
  const { state, dispatch } = useApp()
  const readyCount = state.orders.filter(o => o.status === 'ready').length
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 900)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: isMobile ? 64 : 56, zIndex: 100,
      background: '#161618', borderBottom: '1px solid rgba(255,255,255,0.07)',
      display: 'flex', alignItems: 'center', paddingLeft: isMobile ? 12 : 20, paddingRight: isMobile ? 12 : 20, gap: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 8, marginRight: isMobile ? 16 : 32, flexShrink: 0 }}>
        <UtensilsCrossed size={isMobile ? 18 : 20} color="#E8A045" />
        <span style={{ fontWeight: 500, fontSize: isMobile ? 16 : 18, color: '#F0F0F0', letterSpacing: '-0.3px', display: isMobile ? 'none' : 'inline' }}>TableOS</span>
      </div>

      {/* Nav items */}
      <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', flex: 1, overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {NAV_ITEMS.filter((item) => item.roles.includes(state.auth.role ?? '')).map((item) => {
          const active = state.ui.activeModule === item.module
          return (
            <button
              key={item.module}
              onClick={() => dispatch({ type: 'SET_MODULE', payload: item.module })}
              style={{
                display: 'flex', alignItems: 'center', gap: isMobile ? 2 : 6, padding: isMobile ? '0 12px' : '0 16px',
                background: 'none', border: 'none', cursor: 'pointer', minHeight: isMobile ? 44 : 'auto',
                color: active ? '#E8A045' : 'rgba(255,255,255,0.5)',
                borderBottom: active ? '2px solid #E8A045' : '2px solid transparent',
                fontSize: isMobile ? 12 : 14, fontWeight: active ? 500 : 300,
                transition: 'all 0.15s ease-out', position: 'relative', fontFamily: "'DM Sans', sans-serif", flexShrink: 0,
              }}
            >
              {item.icon}
              <span style={{ display: isMobile ? 'none' : 'inline' }}>{item.label}</span>
              {item.module === 'kitchen' && readyCount > 0 && (
                <span style={{
                  background: '#E74C3C', color: '#fff', borderRadius: '50%',
                  width: isMobile ? 18 : 16, height: isMobile ? 18 : 16, fontSize: isMobile ? 11 : 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'absolute', top: isMobile ? 6 : 8, right: isMobile ? 4 : 8, fontWeight: 500,
                }}>{readyCount}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12, flexShrink: 0 }}>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: isMobile ? 11 : 13, fontWeight: 300, display: isMobile ? 'none' : 'inline' }}>
          {ROLE_LABELS[state.auth.role] ?? ''}
        </span>
        <button
          onClick={async () => {
            const rt = sessionStorage.getItem('_rms_rt')
            await logout(rt)
            dispatch({ type: 'LOGOUT' })
          }}
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: isMobile ? '8px 10px' : '6px 12px', cursor: 'pointer', color: 'rgba(255,255,255,0.6)',
            fontSize: isMobile ? 12 : 13, fontFamily: "'DM Sans', sans-serif", transition: 'all 0.15s ease-out',
            minHeight: isMobile ? 44 : 'auto', fontWeight: 500,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)' }}
        >
          {isMobile ? 'Logout' : 'Change Role'}
        </button>
      </div>
    </nav>
  )
}
