import { useState, useEffect, useRef } from 'react'
import { useApp, handleApiError, apiMappers } from '../../App'
import { api } from '../../apiClient'
import { ChefHat, AlertTriangle, Clock } from 'lucide-react'

const COLUMNS = [
  { status: 'sent', label: 'Pending', color: '#3B8BD4' },
  { status: 'preparing', label: 'Preparing', color: '#E8A045' },
  { status: 'ready', label: 'Ready', color: '#2ECC71' },
  { status: 'served', label: 'Served', color: '#7F8C8D' },
]

const NEXT_STATUS = {
  sent: { label: 'Start Preparing', status: 'preparing' },
  preparing: { label: 'Mark Ready', status: 'ready' },
  ready: { label: 'Mark Served', status: 'served' },
}

function ElapsedTime({ sentAt }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!sentAt) return
    const update = () => setElapsed(Math.floor((Date.now() - new Date(sentAt).getTime()) / 60000))
    update()
    const id = setInterval(update, 30000)
    return () => clearInterval(id)
  }, [sentAt])

  if (!sentAt) return null
  const color = elapsed >= 20 ? '#E74C3C' : elapsed >= 10 ? '#E8A045' : 'rgba(255,255,255,0.35)'
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color, fontFamily: "'JetBrains Mono',monospace" }}>
      <Clock size={10} />{elapsed}m
    </span>
  )
}

function OrderCard({ order, onAdvance }) {
  const { state, dispatch } = useApp()
  const table = state.layout.tables.find(t => t.id === order.tableId)
  const next = NEXT_STATUS[order.status]
  const shortId = String(order.id).slice(-6).toUpperCase()

  const sentTime = order.sentAt ? new Date(order.sentAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : ''

  const advance = () => onAdvance(order, table)

  return (
    <div style={{
      background: '#161618', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: 12,
      marginBottom: 8, animation: 'slideIn 0.2s ease-out', minWidth: 0
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, minWidth: 0 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 14, fontWeight: 500, color: '#F0F0F0', display: 'block', wordBreak: 'break-word' }}>{table?.label ?? '?'}</span>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginLeft: 0, display: 'block' }}>#{shortId}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
          {sentTime && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: "'JetBrains Mono',monospace", whiteSpace: 'nowrap' }}>{sentTime}</span>}
          <ElapsedTime sentAt={order.sentAt} />
        </div>
      </div>

      <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', borderBottom: '1px solid rgba(255,255,255,0.07)', padding: '8px 0', marginBottom: 8, minWidth: 0 }}>
        {order.items.map((item, i) => {
          const menuItem = state.menu.items.find(m => m.id === item.menuItemId)
          return (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, minWidth: 0, gap: 4 }}>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: 300, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {menuItem?.name ?? 'Unknown item'}
                {item.notes && <span style={{ color: '#E8A045', fontSize: 10 }}> — {item.notes}</span>}
              </span>
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: 'rgba(255,255,255,0.4)', flexShrink: 0 }}>×{item.quantity}</span>
            </div>
          )
        })}
      </div>

      {order.allergyAlert && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(231,76,60,0.12)', borderRadius: 5, padding: '4px 8px', marginBottom: 8 }}>
          <AlertTriangle size={12} color="#E74C3C" />
          <span style={{ fontSize: 11, color: '#E74C3C' }}>Allergy alert on this order</span>
        </div>
      )}

      {next && (
        <button onClick={advance} style={{
          width: '100%', padding: '7px', border: 'none', borderRadius: 7, cursor: 'pointer',
          background: order.status === 'preparing' ? 'rgba(46,204,113,0.15)' : 'rgba(232,160,69,0.15)',
          color: order.status === 'preparing' ? '#2ECC71' : '#E8A045',
          fontSize: 12, fontWeight: 500, fontFamily: "'DM Sans',sans-serif", transition: 'all 0.1s',
        }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8' }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
        >{next.label} ▶</button>
      )}
    </div>
  )
}

export function Kitchen() {
  const { state, dispatch } = useApp()
  const { mapOrderFromApi } = apiMappers
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 900)
  const ordersRef = useRef(state.orders)
  const tablesRef = useRef(state.layout.tables)

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    ordersRef.current = state.orders
  }, [state.orders])

  useEffect(() => {
    tablesRef.current = state.layout.tables
  }, [state.layout.tables])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const orders = await api.get('/orders/?status=sent,preparing,ready')
        if (!active) return
        const mapped = orders.map(mapOrderFromApi)
        const prevStatus = new Map(ordersRef.current.map((o) => [o.id, o.status]))
        mapped.forEach((o) => {
          if (o.status === 'ready' && prevStatus.get(o.id) !== 'ready') {
            const table = tablesRef.current.find((t) => t.id === o.tableId)
            dispatch({ type: 'SHOW_TOAST', payload: { message: `🔔 ${table?.label ?? 'Table'} order is ready`, type: 'success' } })
          }
        })
        const preserved = ordersRef.current.filter((o) => !['sent', 'preparing', 'ready'].includes(o.status))
        dispatch({ type: 'SET_ORDERS', payload: [...preserved, ...mapped] })
      } catch (err) {
        handleApiError(dispatch, err, { silent: true })
      }
    }
    load()
    const id = setInterval(load, 15000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [])

  const advance = async (order, table) => {
    try {
      const updated = await api.post(`/orders/${order.id}/advance_status/`, {})
      dispatch({ type: 'UPDATE_ORDER', payload: mapOrderFromApi(updated) })
      if (order.status === 'preparing') {
        dispatch({ type: 'SHOW_TOAST', payload: { message: `🔔 ${table?.label ?? 'Table'} order is ready`, type: 'success' } })
      }
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const activeOrders = state.orders.filter(o => o.status !== 'closed')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0D0D0F', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <ChefHat size={18} color="#E8A045" />
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>Kitchen Display</h2>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginLeft: 4 }}>{activeOrders.length} active orders</span>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(250px, 1fr))' : 'repeat(4,1fr)', gap: 0, overflow: 'hidden' }}>
        {COLUMNS.map(col => {
            const orders = activeOrders.filter(o => o.status === col.status).sort((a, b) => (a.sentAt ?? '').localeCompare(b.sentAt ?? ''))
            return (
            <div key={col.status} style={{ borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: `2px solid ${col.color}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: col.color }}>{col.label}</span>
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: col.color, background: `${col.color}18`, padding: '1px 7px', borderRadius: 10 }}>{orders.length}</span>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: 10 }}>
                {orders.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.12)', paddingTop: 32, fontSize: 12 }}>Empty</div>
                ) : (
                  orders.map(o => <OrderCard key={o.id} order={o} onAdvance={advance} />)
                )}
              </div>
            </div>
          )
        })}
      </div>
      <style>{`@keyframes slideIn{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:translateX(0)}}`}</style>
    </div>
  )
}
