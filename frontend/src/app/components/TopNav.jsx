import { useApp, useIsMobile, ROLE_LABELS } from '../../App'
import { logout } from '../../apiClient'
import { UtensilsCrossed, LayoutGrid, CalendarDays, BookOpen, ChefHat, Settings, LogOut } from 'lucide-react'

const NAV_ITEMS = [
  { module: 'floor', label: 'Floor', icon: <LayoutGrid size={15} />, roles: ['manager', 'waiter'] },
  { module: 'reservations', label: 'Bookings', icon: <CalendarDays size={15} />, roles: ['manager', 'waiter'] },
  { module: 'menu', label: 'Menu', icon: <BookOpen size={15} />, roles: ['manager', 'waiter'] },
  { module: 'kitchen', label: 'Kitchen', icon: <ChefHat size={15} />, roles: ['manager', 'waiter'] },
  { module: 'settings', label: 'Settings', icon: <Settings size={15} />, roles: ['manager'] },
]

export function TopNav() {
  const { state, dispatch } = useApp()
  const readyCount = state.orders.filter(o => o.status === 'ready').length
  const isMobile = useIsMobile(900)

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: isMobile ? 56 : 56, zIndex: 100,
      background: '#161618', borderBottom: '1px solid rgba(255,255,255,0.07)',
      display: 'flex', alignItems: 'center', paddingLeft: isMobile ? 8 : 20, paddingRight: isMobile ? 8 : 20,
      overflow: 'hidden', boxSizing: 'border-box',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: isMobile ? 6 : 24, flexShrink: 0 }}>
        <UtensilsCrossed size={18} color="#E8A045" />
        <span style={{ fontWeight: 600, fontSize: 16, color: '#F0F0F0', letterSpacing: '-0.3px', display: isMobile ? 'none' : 'inline' }}>
          {state.meta.restaurantName || 'TableOS'}
        </span>
      </div>

      {/* Nav items — fits 100% without scroll function */}
      <div style={{
        display: 'flex', alignItems: 'stretch', height: '100%', flex: 1, minWidth: 0, overflow: 'hidden',
      }}>
        {NAV_ITEMS.filter((item) => item.roles.includes(state.auth.role ?? '')).map((item) => {
          const active = state.ui.activeModule === item.module
          return (
            <button
              key={item.module}
              onClick={() => dispatch({ type: 'SET_MODULE', payload: item.module })}
              style={{
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isMobile ? 2 : 6,
                padding: isMobile ? '4px 1px' : '0 16px',
                flex: isMobile ? 1 : 'none',
                minWidth: 0,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: active ? '#E8A045' : 'rgba(255,255,255,0.5)',
                borderBottom: active ? '2px solid #E8A045' : '2px solid transparent',
                fontSize: isMobile ? 10 : 14,
                fontWeight: active ? 600 : 400,
                transition: 'all 0.15s ease-out',
                position: 'relative',
                fontFamily: "'DM Sans', sans-serif",
                whiteSpace: 'nowrap',
              }}
            >
              {item.icon}
              <span style={{
                fontSize: isMobile ? 10 : 14,
                lineHeight: 1.1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {item.label}
              </span>
              {item.module === 'kitchen' && readyCount > 0 && (
                <span style={{
                  background: '#E74C3C', color: '#fff', borderRadius: '50%',
                  width: 14, height: 14, fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'absolute', top: isMobile ? 3 : 8, right: isMobile ? 'calc(50% - 13px)' : 4, fontWeight: 700,
                }}>{readyCount}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Right side — compact Log Out button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 12, flexShrink: 0, marginLeft: isMobile ? 4 : 8 }}>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: 300, display: isMobile ? 'none' : 'inline' }}>
          {ROLE_LABELS[state.auth.role] ?? ''}
        </span>
        <button
          onClick={async () => {
            const rt = sessionStorage.getItem('_rms_rt')
            await logout(rt)
            dispatch({ type: 'LOGOUT' })
          }}
          title="Log Out"
          aria-label="Log Out"
          style={{
            background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.25)',
            borderRadius: 8,
            padding: isMobile ? '7px 8px' : '6px 12px',
            cursor: 'pointer', color: '#E74C3C',
            fontSize: isMobile ? 11 : 13, fontFamily: "'DM Sans', sans-serif", transition: 'all 0.15s ease-out',
            minHeight: isMobile ? 34 : 'auto', fontWeight: 500, whiteSpace: 'nowrap',
            display: 'inline-flex', alignItems: 'center', gap: 6,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.2)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.1)' }}
        >
          <LogOut size={14} />
          <span style={{ display: isMobile ? 'none' : 'inline' }}>Log Out</span>
        </button>
      </div>
    </nav>
  )
}
