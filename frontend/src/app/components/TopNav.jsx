import { useApp } from '../../App'
import { setAccessToken } from '../../apiClient'
import { UtensilsCrossed, LayoutGrid, CalendarDays, BookOpen, ChefHat, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { module: 'floor', label: 'Floor Plan', icon: <LayoutGrid size={16} />, roles: ['admin', 'manager', 'waiter', 'kitchen'] },
  { module: 'reservations', label: 'Reservations', icon: <CalendarDays size={16} />, roles: ['admin', 'manager', 'waiter', 'kitchen'] },
  { module: 'menu', label: 'Menu', icon: <BookOpen size={16} />, roles: ['admin', 'manager', 'waiter', 'kitchen'] },
  { module: 'kitchen', label: 'Kitchen', icon: <ChefHat size={16} />, roles: ['admin', 'manager', 'waiter', 'kitchen'] },
  { module: 'settings', label: 'Settings', icon: <Settings size={16} />, roles: ['admin'] },
]

export function TopNav() {
  const { state, dispatch } = useApp()
  const readyCount = state.orders.filter(o => o.status === 'ready').length

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: 56, zIndex: 100,
      background: '#161618', borderBottom: '1px solid rgba(255,255,255,0.07)',
      display: 'flex', alignItems: 'center', paddingLeft: 20, paddingRight: 20, gap: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 32, flexShrink: 0 }}>
        <UtensilsCrossed size={20} color="#E8A045" />
        <span style={{ fontWeight: 500, fontSize: 18, color: '#F0F0F0', letterSpacing: '-0.3px' }}>TableOS</span>
      </div>

      {/* Nav items */}
      <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', flex: 1 }}>
        {NAV_ITEMS.filter((item) => item.roles.includes(state.auth.role ?? '')).map((item) => {
          const active = state.ui.activeModule === item.module
          return (
            <button
              key={item.module}
              onClick={() => dispatch({ type: 'SET_MODULE', payload: item.module })}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '0 16px',
                background: 'none', border: 'none', cursor: 'pointer',
                color: active ? '#E8A045' : 'rgba(255,255,255,0.5)',
                borderBottom: active ? '2px solid #E8A045' : '2px solid transparent',
                fontSize: 14, fontWeight: active ? 500 : 300,
                transition: 'all 0.15s ease-out', position: 'relative', fontFamily: "'DM Sans', sans-serif",
              }}
            >
              {item.icon}
              {item.label}
              {item.module === 'kitchen' && readyCount > 0 && (
                <span style={{
                  background: '#E74C3C', color: '#fff', borderRadius: '50%',
                  width: 16, height: 16, fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'absolute', top: 8, right: 8, fontWeight: 500,
                }}>{readyCount}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: 300 }}>
          {state.auth.role?.charAt(0).toUpperCase()}{state.auth.role?.slice(1)}
        </span>
        <button
          onClick={() => {
            setAccessToken(null)
            dispatch({ type: 'LOGOUT' })
          }}
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: '6px 12px', cursor: 'pointer', color: 'rgba(255,255,255,0.6)',
            fontSize: 13, fontFamily: "'DM Sans', sans-serif", transition: 'all 0.15s ease-out',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)' }}
        >
          Change Role
        </button>
      </div>
    </nav>
  )
}
