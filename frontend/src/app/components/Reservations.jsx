import { useState, useMemo, useEffect } from 'react'
import { useApp, useIsMobile, TODAY, toMinutes, handleApiError, apiMappers } from '../../App'
import { api } from '../../apiClient'
import { CalendarDays, Filter, UserCheck, XCircle, Edit2, ShoppingBag, AlertTriangle, CreditCard, ShieldCheck, Clock, CheckCircle2, X } from 'lucide-react'

const STATUS_BADGE = {
  upcoming: { bg: 'rgba(59,139,212,0.15)', color: '#3B8BD4' },
  seated: { bg: 'rgba(46,204,113,0.15)', color: '#2ECC71' },
  completed: { bg: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.4)' },
  cancelled: { bg: 'rgba(231,76,60,0.1)', color: '#E74C3C' },
  'no-show': { bg: 'rgba(127,140,141,0.15)', color: '#7F8C8D' },
}

function StatusBadge({ status }) {
  const s = STATUS_BADGE[status] ?? { bg: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.4)' }
  return <span style={{ background: s.bg, color: s.color, padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>{(status ?? '').replace('-', ' ')}</span>
}

function AllergyPills({ allergies }) {
  if (!allergies?.length) return null
  return <span style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
    {allergies.map(a => <span key={a} style={{ background: 'rgba(231,76,60,0.15)', color: '#E74C3C', fontSize: 10, padding: '1px 5px', borderRadius: 3 }}>{a}</span>)}
  </span>
}

function PaymentBadge({ res, onPay }) {
  const isPaid = res.paymentStatus === 'paid'
  const amount = res.depositAmount || 250
  if (isPaid) {
    return (
      <span
        title={`Paid via ${res.paymentMethod || 'Online'} (Ref: ${res.paymentReference || 'N/A'})`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          background: 'rgba(46,204,113,0.15)',
          color: '#2ECC71',
          padding: '2px 8px',
          borderRadius: 20,
          fontSize: 11,
          fontWeight: 500,
        }}
      >
        <ShieldCheck size={11} />
        ₱{amount} {(res.paymentMethod || 'PAID').toUpperCase()}
      </span>
    )
  }
  return (
    <span
      onClick={onPay}
      title="Click to process online deposit payment"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        background: 'rgba(232,160,69,0.15)',
        color: '#E8A045',
        padding: '2px 8px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 500,
        cursor: onPay ? 'pointer' : 'default',
        border: '1px solid rgba(232,160,69,0.3)',
      }}
    >
      <Clock size={11} />
      Deposit: ₱{amount}
    </span>
  )
}

function OnlinePaymentModal({ reservation, onClose, onSuccess }) {
  const [method, setMethod] = useState('gcash')
  const [accountNumber, setAccountNumber] = useState('0917-829-4102')
  const [isProcessing, setIsProcessing] = useState(false)
  const deposit = reservation?.depositAmount || 250

  const handlePay = async () => {
    setIsProcessing(true)
    try {
      const ref = `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`
      const updated = await api.post(`/reservations/${reservation.id}/pay/`, {
        deposit_amount: deposit,
        payment_method: method,
        payment_reference: ref,
      })
      onSuccess(updated)
    } catch (err) {
      alert(err?.message || 'Payment processing failed')
    } finally {
      setIsProcessing(false)
    }
  }

  if (!reservation) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(5px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#161618',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 14,
          padding: 24,
          maxWidth: 440,
          width: '92%',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: 'rgba(232,160,69,0.15)', borderRadius: 8, padding: 8 }}>
              <CreditCard size={18} color="#E8A045" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500, color: '#F0F0F0' }}>Online Reservation Payment</h3>
              <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Pay holding deposit to confirm waiting reservation</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Reservation summary */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '12px 14px', marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Guest Name</span>
            <span style={{ fontSize: 13, fontWeight: 500, color: '#F0F0F0' }}>{reservation.guestName}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Date & Slot</span>
            <span style={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace", color: '#F0F0F0' }}>{reservation.date} • {reservation.startTime}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, marginTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: '#E8A045' }}>Required Deposit</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#E8A045', fontFamily: "'JetBrains Mono',monospace" }}>₱{deposit}.00</span>
          </div>
        </div>

        {/* Payment Gateway Options */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 6 }}>Select Payment Channel</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
            {[
              { id: 'gcash', label: 'GCash' },
              { id: 'maya', label: 'Maya' },
              { id: 'card', label: 'Credit Card' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setMethod(p.id)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  background: method === p.id ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${method === p.id ? '#E8A045' : 'rgba(255,255,255,0.08)'}`,
                  color: method === p.id ? '#E8A045' : 'rgba(255,255,255,0.6)',
                  textAlign: 'center',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Channel Details Input */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 6 }}>
            {method === 'card' ? 'Card Number (Simulated Checkout)' : `${method.toUpperCase()} Mobile Number`}
          </label>
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder={method === 'card' ? '4111 2222 3333 4444' : '0917-XXX-XXXX'}
            style={{
              width: '100%',
              background: '#0D0D0F',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              padding: '9px 12px',
              color: '#F0F0F0',
              fontSize: 13,
              fontFamily: "'JetBrains Mono',monospace",
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            disabled={isProcessing}
            style={{
              padding: '8px 16px',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              cursor: 'pointer',
              background: 'none',
              color: 'rgba(255,255,255,0.5)',
              fontSize: 13,
              fontFamily: "'DM Sans',sans-serif",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handlePay}
            disabled={isProcessing}
            style={{
              padding: '8px 20px',
              border: 'none',
              borderRadius: 8,
              cursor: isProcessing ? 'wait' : 'pointer',
              background: '#E8A045',
              color: '#0D0D0F',
              fontSize: 13,
              fontWeight: 500,
              fontFamily: "'DM Sans',sans-serif",
            }}
          >
            {isProcessing ? 'Processing...' : `Authorize & Pay ₱${deposit}`}
          </button>
        </div>
      </div>
    </div>
  )
}

function GanttChart({ reservations, tables, openTime, closeTime }) {
  const parseHHMM = (s, dh, dm) => {
    const [h, m] = (s || '').split(':').map(Number)
    return (Number.isFinite(h) ? h : dh) * 60 + (Number.isFinite(m) ? m : dm)
  }
  const OPEN = parseHHMM(openTime, 10, 0)
  let rawClose = parseHHMM(closeTime, 23, 0)
  if (rawClose <= OPEN) rawClose += 24 * 60
  const CLOSE = rawClose
  const TOTAL = Math.max(60, CLOSE - OPEN)

  const pct = (t) => Math.max(0, Math.min(100, (toMinutes(t) - OPEN) / TOTAL * 100))
  const width = (s, e) => Math.max(1, pct(e) - pct(s))

  const startHr = Math.floor(OPEN / 60)
  const endHr = Math.ceil(CLOSE / 60)
  const hours = Array.from({ length: endHr - startHr }, (_, i) => i + startHr)

  const today = new Date().toISOString().split('T')[0]
  const todayRes = reservations.filter(r => r.date === today && r.status !== 'cancelled' && r.status !== 'no-show')

  if (tables.length === 0) return null

  return (
    <div style={{ padding: '16px 20px 4px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <p style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.3)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>Today's Timeline</p>
      <div style={{ position: 'relative' }}>
        {/* Hour markers */}
        <div style={{ display: 'flex', marginBottom: 4, marginLeft: 52 }}>
          {hours.filter((_, i) => i % 2 === 0).map(h => (
            <div key={h} style={{ flex: 1, fontSize: 10, color: 'rgba(255,255,255,0.2)', fontFamily: "'JetBrains Mono',monospace" }}>{h}:00</div>
          ))}
        </div>
        {/* Grid lines */}
        <div style={{ position: 'relative' }}>
          {tables.slice(0, 8).map(table => {
            const res = todayRes.filter(r => r.tableIds.includes(table.id))
            return (
              <div key={table.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 3, height: 22 }}>
                <span style={{ width: 48, fontSize: 11, color: 'rgba(255,255,255,0.35)', fontFamily: "'JetBrains Mono',monospace", flexShrink: 0 }}>{table.label}</span>
                <div style={{ flex: 1, height: 22, background: 'rgba(255,255,255,0.03)', borderRadius: 4, position: 'relative', overflow: 'hidden' }}>
                  {hours.map(h => (
                    <div key={h} style={{ position: 'absolute', left: `${(h * 60 - OPEN) / TOTAL * 100}%`, top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.05)' }} />
                  ))}
                  {res.map(r => (
                    <div key={r.id} title={`${r.guestName} — ${r.startTime}-${r.endTime}`} style={{
                      position: 'absolute', left: `${pct(r.startTime)}%`, width: `${width(r.startTime, r.endTime)}%`,
                      top: 2, bottom: 2, background: STATUS_BADGE[r.status]?.color ?? '#E8A045',
                      borderRadius: 3, overflow: 'hidden', cursor: 'pointer', opacity: 0.8,
                      display: 'flex', alignItems: 'center', paddingLeft: 4,
                    }}>
                      <span style={{ fontSize: 9, color: '#0D0D0F', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{(r.guestName ?? '').split(',')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ResRow({ res, onSeat, onNoShow, onCancel, onEdit, onOrder, onPay, canCancel, isMobile }) {
  const { state } = useApp()
  const tableLabels = res.tableIds.map(id => state.layout.tables.find(t => t.id === id)?.label ?? id).join(', ')
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const resMin = res.startTime ? toMinutes(res.startTime) : 0
  const isPast = res.date < TODAY || (res.date === TODAY && resMin < nowMin)

  return (
    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', gap: isMobile ? 8 : 10, padding: isMobile ? '12px 12px' : '10px 20px', borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.1s' }}
      onMouseEnter={!isMobile ? e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)') : undefined}
      onMouseLeave={!isMobile ? e => (e.currentTarget.style.background = 'transparent') : undefined}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
          <span style={{ fontSize: isMobile ? 13 : 14, fontWeight: 500, color: '#F0F0F0' }}>{res.guestName}</span>
          <StatusBadge status={res.status} />
          <PaymentBadge res={res} onPay={res.status === 'upcoming' && res.paymentStatus !== 'paid' ? onPay : undefined} />
          {res.allergies?.length > 0 && <AlertTriangle size={13} color="#E74C3C" />}
          {res.addOns.length > 0 && <span style={{ fontSize: 10, color: '#E8A045', background: 'rgba(232,160,69,0.15)', padding: '1px 5px', borderRadius: 4, fontWeight: 500 }}>+Extra</span>}
        </div>
        <div style={{ display: 'flex', gap: isMobile ? 6 : 12, fontSize: isMobile ? 11 : 12, color: 'rgba(255,255,255,0.4)', fontWeight: 300, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{tableLabels}</span>
          <span>{res.startTime} – {res.endTime}</span>
          <span>{res.partySize} guests</span>
          {res.allergies?.length > 0 && <AllergyPills allergies={res.allergies} />}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 4, flexShrink: 0, flexWrap: isMobile ? 'wrap' : 'nowrap', width: isMobile ? '100%' : 'auto' }}>
        {res.status === 'upcoming' && res.paymentStatus !== 'paid' && (
          <ActionBtn icon={<CreditCard size={13} />} label="Pay Deposit" onClick={onPay} color="#E8A045" />
        )}
        {res.status === 'upcoming' && (
          <ActionBtn icon={<UserCheck size={13} />} label="Seat Now" onClick={onSeat} color="#2ECC71" />
        )}
        {res.status === 'upcoming' && isPast && (
          <ActionBtn icon={<XCircle size={13} />} label="No-show" onClick={onNoShow} color="#7F8C8D" />
        )}
        {(res.status === 'upcoming' || res.status === 'seated') && canCancel && (
          <ActionBtn icon={<XCircle size={13} />} label="Cancel" onClick={onCancel} color="#E74C3C" />
        )}
        {(res.status === 'upcoming' || res.status === 'seated') && (
          <ActionBtn icon={<Edit2 size={13} />} label="Edit" onClick={onEdit} />
        )}
        {(res.status === 'seated') && (
          <ActionBtn icon={<ShoppingBag size={13} />} label="Order" onClick={onOrder} color="#E8A045" />
        )}
      </div>
    </div>
  )
}

function ActionBtn({ icon, label, onClick, color }) {
  return (
    <button title={label} onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', background: color ? `${color}18` : 'rgba(255,255,255,0.06)', border: `1px solid ${color ?? 'rgba(255,255,255,0.1)'}40`, borderRadius: 6, cursor: 'pointer', color: color ?? 'rgba(255,255,255,0.6)', fontSize: 12, fontFamily: "'DM Sans',sans-serif", transition: 'all 0.1s', whiteSpace: 'nowrap' }}>
      {icon}{label}
    </button>
  )
}

export function Reservations() {
  const { state, dispatch } = useApp()
  const [filterDate, setFilterDate] = useState(TODAY)
  const [filterStatus, setFilterStatus] = useState('all')
  const [sortBy, setSortBy] = useState('time')
  const [payingRes, setPayingRes] = useState(null)
  const isMobile = useIsMobile(900)
  const canCancel = state.auth.role === 'manager'
  const canCreate = state.auth.role === 'manager' || state.auth.role === 'waiter'
  const { mapReservationFromApi } = apiMappers

  useEffect(() => {
    let active = true
    const refresh = async () => {
      try {
        const data = await api.get('/reservations/')
        if (!active) return
        dispatch({ type: 'SET_RESERVATIONS', payload: data.map(mapReservationFromApi) })
      } catch (err) {
        handleApiError(dispatch, err, { silent: true })
      }
    }
    refresh()
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    let list = state.reservations.filter(r => r.date === filterDate)
    if (filterStatus !== 'all') list = list.filter(r => r.status === filterStatus)
    if (sortBy === 'time') list = [...list].sort((a, b) => a.startTime.localeCompare(b.startTime))
    else list = [...list].sort((a, b) => a.guestName.localeCompare(b.guestName))
    return list
  }, [state.reservations, filterDate, filterStatus, sortBy])

  const noShow = (res) =>
    dispatch({
      type: 'SHOW_CONFIRM',
      payload: {
        title: 'Mark No-Show',
        message: `Mark ${res.guestName} as no-show? Table will be freed.`,
        onConfirm: async () => {
          try {
            const updated = await api.post(`/reservations/${res.id}/no_show/`, {})
            const mapped = mapReservationFromApi(updated)
            dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
            res.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'available' } }))
            dispatch({ type: 'SHOW_TOAST', payload: { message: `${res.guestName} marked as no-show`, type: 'warning' } })
          } catch (err) {
            handleApiError(dispatch, err)
          }
        },
      },
    })
  const cancel = (res) =>
    dispatch({
      type: 'SHOW_CONFIRM',
      payload: {
        title: 'Cancel Reservation',
        message: `Cancel reservation for ${res.guestName}?`,
        select: {
          options: [
            { value: 'guest_called', label: 'Guest called to cancel' },
            { value: 'staff_error', label: 'Staff error' },
            { value: 'other', label: 'Other' },
          ],
        },
        onConfirm: async (reason) => {
          try {
            const updated = await api.post(`/reservations/${res.id}/cancel/`, { cancel_reason: reason ?? 'other' })
            const mapped = mapReservationFromApi(updated)
            dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
            res.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'available' } }))
            dispatch({ type: 'SHOW_TOAST', payload: { message: 'Reservation cancelled', type: 'warning' } })
          } catch (err) {
            handleApiError(dispatch, err)
          }
        },
      },
    })
  const seat = async (res) => {
    try {
      const updated = await api.post(`/reservations/${res.id}/seat/`, {})
      const mapped = mapReservationFromApi(updated)
      dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
      mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'occupied' } }))
      dispatch({ type: 'SHOW_TOAST', payload: { message: `${res.guestName} seated`, type: 'success' } })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: '#0D0D0F' }}>
      {/* Header */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', gap: 12 }}>
          <CalendarDays size={18} color="#E8A045" />
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>Reservations</h2>
          <div style={{ flex: 1 }} />
          {canCreate && (
            <button onClick={() => dispatch({ type: 'OPEN_DRAWER', payload: { type: 'reservation', data: {} } })} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#E8A045', border: 'none', borderRadius: 8, padding: '7px 14px', cursor: 'pointer', color: '#0D0D0F', fontSize: 13, fontWeight: 500, fontFamily: "'DM Sans',sans-serif" }}>
              + New Reservation
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div style={{ padding: isMobile ? '10px 12px' : '10px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {!isMobile && <Filter size={14} color="rgba(255,255,255,0.3)" />}
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} style={{ background: '#161618', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '5px 8px', color: '#F0F0F0', fontSize: isMobile ? 12 : 13, fontFamily: "'DM Sans',sans-serif", cursor: 'pointer', minWidth: isMobile ? 120 : 'auto', flex: isMobile ? 1 : 'none' }} />
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ background: '#161618', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '5px 8px', color: 'rgba(255,255,255,0.7)', fontSize: isMobile ? 12 : 13, fontFamily: "'DM Sans',sans-serif", cursor: 'pointer', minWidth: isMobile ? 100 : 'auto', flex: isMobile ? 1 : 'none' }}>
            <option value="all">All Status</option>
            <option value="upcoming">Upcoming</option>
            <option value="seated">Seated</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No-show</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ background: '#161618', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '5px 8px', color: 'rgba(255,255,255,0.7)', fontSize: isMobile ? 12 : 13, fontFamily: "'DM Sans',sans-serif", cursor: 'pointer', minWidth: isMobile ? 100 : 'auto', flex: isMobile ? 1 : 'none' }}>
            <option value="time">Sort: Time</option>
            <option value="name">Sort: Name</option>
          </select>
          <span style={{ marginLeft: isMobile ? 0 : 'auto', fontSize: 11, color: 'rgba(255,255,255,0.3)', width: isMobile ? '100%' : 'auto', textAlign: isMobile ? 'center' : 'right' }}>{filtered.length} reservations</span>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', padding: '0 12px' }}>
          {/* Gantt */}
          {filterDate === TODAY && !isMobile && <GanttChart reservations={state.reservations} tables={state.layout.tables} openTime={state.meta.openTime} closeTime={state.meta.closeTime} />}

          {/* List */}
          {filtered.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, gap: 8, color: 'rgba(255,255,255,0.25)' }}>
              <CalendarDays size={36} />
              <p style={{ fontWeight: 300 }}>No reservations for this date</p>
            </div>
          ) : (
            filtered.map(res => (
              <ResRow key={res.id} res={res}
                onSeat={() => seat(res)}
                onNoShow={() => noShow(res)}
                onCancel={() => cancel(res)}
                onEdit={() => dispatch({ type: 'OPEN_DRAWER', payload: { type: 'reservation', data: { reservationId: res.id } } })}
                onOrder={res.tableIds.length > 0 ? () => dispatch({ type: 'OPEN_DRAWER', payload: { type: 'order', data: { tableId: res.tableIds[0] } } }) : undefined}
                onPay={() => setPayingRes(res)}
                canCancel={canCancel}
                isMobile={isMobile}
              />
            ))
          )}
        </div>
      </div>

      {payingRes && (
        <OnlinePaymentModal
          reservation={payingRes}
          onClose={() => setPayingRes(null)}
          onSuccess={(updated) => {
            const mapped = mapReservationFromApi(updated)
            dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
            dispatch({
              type: 'SHOW_TOAST',
              payload: {
                message: `Deposit of ₱${mapped.depositAmount} confirmed via ${(mapped.paymentMethod || 'online').toUpperCase()} (Ref: ${mapped.paymentReference})`,
                type: 'success',
              },
            })
            setPayingRes(null)
          }}
        />
      )}
    </div>
  )
}
