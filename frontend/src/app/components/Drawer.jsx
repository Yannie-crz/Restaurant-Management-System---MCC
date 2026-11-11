import { useState, useMemo, useEffect } from 'react'
import { useApp, useIsMobile, TODAY, toMinutes, computeEndTime, hasConflict, handleApiError, apiMappers } from '../../App'
import { api } from '../../apiClient'
import { X, AlertTriangle, Send, Save, Plus, Minus, Trash2, CreditCard, ShieldCheck } from 'lucide-react'

const ALLERGIES = ['Nuts', 'Dairy', 'Shellfish', 'Gluten', 'Vegan-only', 'Other']
const ADDONS = ['Birthday setup', 'Decoration', 'Cake', 'Streamers']
const TAG_ALLERGY_MAP = {
  'Contains Nuts': ['Nuts'],
  'Contains Dairy': ['Dairy'],
  'Contains Shellfish': ['Shellfish'],
  GF: ['Gluten'],
}

function AllergyChip({ tag, selected, onClick }) {
  return (
    <span
      onClick={onClick}
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: 20,
        fontSize: 12,
        cursor: 'pointer',
        userSelect: 'none',
        background: selected ? 'rgba(231,76,60,0.2)' : 'rgba(255,255,255,0.05)',
        border: `1px solid ${selected ? '#E74C3C' : 'transparent'}`,
        color: selected ? '#E74C3C' : 'rgba(255,255,255,0.4)',
        transition: 'all 0.1s',
        margin: '2px',
      }}
    >
      {tag}
    </span>
  )
}

function ReservationDrawer() {
  const { state, dispatch } = useApp()
  const payload = state.ui.drawerPayload ?? {}
  const editingRes = payload.reservationId ? state.reservations.find((r) => r.id === payload.reservationId) : null
  const preTableId = payload.tableId
  const { mapReservationFromApi } = apiMappers

  const [guestName, setGuestName] = useState(editingRes?.guestName ?? '')
  const [guestPhone, setGuestPhone] = useState(editingRes?.guestPhone ?? '')
  const [partySize, setPartySize] = useState(editingRes?.partySize ?? 2)
  const [date, setDate] = useState(editingRes?.date ?? TODAY)
  const [startTime, setStartTime] = useState(editingRes?.startTime ?? '19:00')
  const [duration, setDuration] = useState(() => {
    if (editingRes && editingRes.startTime && editingRes.endTime) {
      const diff = toMinutes(editingRes.endTime) - toMinutes(editingRes.startTime)
      if (diff > 0) return diff
    }
    return state.meta.slotDuration ?? 90
  })
  const [specialRequests, setSpecialRequests] = useState(editingRes?.specialRequests ?? '')
  const [allergies, setAllergies] = useState(editingRes?.allergies ?? [])
  const [addOns, setAddOns] = useState(editingRes?.addOns ?? [])
  const [selectedTables, setSelectedTables] = useState(editingRes?.tableIds ?? (preTableId ? [preTableId] : []))
  const [depositAmount, setDepositAmount] = useState(editingRes?.depositAmount ? editingRes.depositAmount : 250)
  const [paymentStatus, setPaymentStatus] = useState(editingRes?.paymentStatus ?? 'unpaid')
  const [paymentMethod, setPaymentMethod] = useState(editingRes?.paymentMethod || 'gcash')
  const [paymentReference, setPaymentReference] = useState(editingRes?.paymentReference || '')
  const [errors, setErrors] = useState({})

  const endTime = computeEndTime(startTime, duration)

  const tableList = state.layout.tables
  const selectedTableObjs = tableList.filter((t) => selectedTables.includes(t.id))
  const maxCapacity = selectedTableObjs.reduce((sum, t) => sum + t.capacity, 0)
  const hasCottage = selectedTableObjs.some((t) => t.type === 'cottage')

  const conflict = useMemo(() => {
    if (!selectedTables.length || !date || !startTime) return null
    return hasConflict(selectedTables, date, startTime, endTime, state.reservations, editingRes?.id) ?? null
  }, [selectedTables, date, startTime, endTime, state.reservations, editingRes?.id])

  const validate = () => {
    const e = {}
    if (!guestName.trim()) e.name = 'Guest name is required'
    if (partySize < 1) e.party = 'Party size must be at least 1'
    if (maxCapacity > 0 && partySize > maxCapacity) e.party = `Exceeds table capacity (${maxCapacity})`
    if (!selectedTables.length) e.tables = 'Select at least one table'
    if (!date || date < TODAY) e.date = 'Date cannot be in the past'
    if (conflict) e.conflict = `Conflicts with reservation for ${conflict.guestName} (${conflict.startTime}–${conflict.endTime})`
    return e
  }

  const patchTableStatus = async (tableIds, status) => {
    await Promise.all(
      tableIds.map((id) =>
        api.patch(`/tables/${id}/`, { status }).catch((err) => handleApiError(dispatch, err)),
      ),
    )
  }

  const submit = async () => {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return

    const payload = {
      guest_name: guestName.trim(),
      guest_phone: guestPhone,
      party_size: partySize,
      table_ids: selectedTables,
      date,
      start_time: startTime,
      end_time: endTime,
      status: editingRes?.status ?? 'upcoming',
      special_requests: specialRequests.trim(),
      allergies,
      add_ons: addOns,
      cancel_reason: editingRes?.cancelReason ?? '',
      deposit_amount: depositAmount,
      payment_status: paymentStatus,
      payment_method: paymentStatus === 'paid' ? paymentMethod : '',
      payment_reference: paymentStatus === 'paid' ? (paymentReference || `PAY-${Date.now().toString().slice(-6)}`) : '',
    }

    try {
      if (editingRes) {
        const updated = await api.patch(`/reservations/${editingRes.id}/`, payload)
        const mapped = mapReservationFromApi(updated)
        dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
        if (mapped.status === 'seated') {
          mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'occupied' } }))
          await patchTableStatus(mapped.tableIds, 'occupied')
        } else if (mapped.status === 'upcoming') {
          mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'reserved' } }))
          await patchTableStatus(mapped.tableIds, 'reserved')
        }
        dispatch({ type: 'SHOW_TOAST', payload: { message: `Reservation updated for ${mapped.guestName}`, type: 'success' } })
      } else {
        const created = await api.post('/reservations/', payload)
        const mapped = mapReservationFromApi(created)
        dispatch({ type: 'ADD_RESERVATION', payload: mapped })
        mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'reserved' } }))
        await patchTableStatus(mapped.tableIds, 'reserved')
        dispatch({ type: 'SHOW_TOAST', payload: { message: `Reservation confirmed — ${mapped.startTime} for ${mapped.guestName}`, type: 'success' } })
      }
      dispatch({ type: 'CLOSE_DRAWER' })
    } catch (err) {
      if (err?.status === 400) {
        setErrors((prev) => ({ ...prev, conflict: err.data?.non_field_errors?.[0] ?? err.data?.detail ?? 'Reservation conflict' }))
        return
      }
      handleApiError(dispatch, err)
    }
  }

  const label = (text) => (
    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', fontWeight: 300, display: 'block', marginBottom: 5 }}>
      {text}
    </label>
  )
  const errMsg = (key) => (errors[key] ? <p style={{ color: '#E74C3C', fontSize: 11, margin: '3px 0 0' }}>{errors[key]}</p> : null)

  const selectableStatuses = ['available', 'reserved']
  const bookableTables = tableList.filter((t) => selectableStatuses.includes(t.status) || selectedTables.includes(t.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>{editingRes ? 'Edit Reservation' : 'New Reservation'}</h3>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          {label('Guest Name *')}
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Full name"
            maxLength={80}
            style={{ width: '100%', background: '#0D0D0F', border: `1px solid ${errors.name ? '#E74C3C' : 'rgba(255,255,255,0.1)'}`, borderRadius: 7, padding: '8px 10px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", outline: 'none', boxSizing: 'border-box' }}
          />
          {errMsg('name')}
        </div>

        <div>
          {label('Phone (optional)')}
          <input value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+63 917 123 4567" style={{ width: '100%', background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '8px 10px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", outline: 'none', boxSizing: 'border-box' }} />
        </div>

        <div>
          {label('Tables *')}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {bookableTables.map((t) => (
              <span
                key={t.id}
                onClick={() => setSelectedTables((ts) => (ts.includes(t.id) ? ts.filter((x) => x !== t.id) : [...ts, t.id]))}
                style={{
                  padding: '5px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  cursor: 'pointer',
                  userSelect: 'none',
                  background: selectedTables.includes(t.id) ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${selectedTables.includes(t.id) ? '#E8A045' : 'rgba(255,255,255,0.1)'}`,
                  color: selectedTables.includes(t.id) ? '#E8A045' : 'rgba(255,255,255,0.5)',
                  fontFamily: "'JetBrains Mono',monospace",
                  transition: 'all 0.1s',
                }}
              >
                {t.label} <span style={{ fontSize: 10, opacity: 0.6 }}>cap {t.capacity}</span>
              </span>
            ))}
          </div>
          {selectedTables.length > 0 && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', margin: '4px 0 0' }}>Combined capacity: {maxCapacity}</p>}
          {errMsg('tables')}
        </div>

        <div>
          {label('Party Size *')}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={() => setPartySize((p) => Math.max(1, p - 1))} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 6, width: 32, height: 32, cursor: 'pointer', color: '#F0F0F0', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={14} /></button>
            <span style={{ fontSize: 18, fontWeight: 500, fontFamily: "'JetBrains Mono',monospace", minWidth: 24, textAlign: 'center' }}>{partySize}</span>
            <button onClick={() => setPartySize((p) => p + 1)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 6, width: 32, height: 32, cursor: 'pointer', color: '#F0F0F0', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={14} /></button>
            {maxCapacity > 0 && partySize > maxCapacity && <span style={{ fontSize: 11, color: '#E74C3C' }}>Exceeds capacity</span>}
          </div>
          {errMsg('party')}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            {label('Date *')}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min={TODAY} max={(() => { const d = new Date(); d.setDate(d.getDate() + 90); return d.toISOString().split('T')[0] })()} style={{ width: '100%', background: '#0D0D0F', border: `1px solid ${errors.date ? '#E74C3C' : 'rgba(255,255,255,0.1)'}`, borderRadius: 7, padding: '8px 8px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", boxSizing: 'border-box' }} />
            {errMsg('date')}
          </div>
          <div>
            {label('Start Time *')}
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} style={{ width: '100%', background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '8px 8px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", boxSizing: 'border-box' }} />
          </div>
        </div>

        <div>
          {label('Duration')}
          <div style={{ display: 'flex', gap: 6 }}>
            {[60, 90, 120, 180].map((d) => (
              <button key={d} onClick={() => setDuration(d)} style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', background: duration === d ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.04)', border: `1px solid ${duration === d ? '#E8A045' : 'rgba(255,255,255,0.1)'}`, color: duration === d ? '#E8A045' : 'rgba(255,255,255,0.5)', fontFamily: "'DM Sans',sans-serif" }}>
                {d === 60 ? '1hr' : d === 90 ? '1.5hr' : d === 120 ? '2hr' : '3hr'}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', margin: '4px 0 0' }}>Ends at {endTime}</p>
        </div>

        {errors.conflict && (
          <div style={{ background: 'rgba(231,76,60,0.1)', border: '1px solid #E74C3C40', borderRadius: 8, padding: '10px 12px', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <AlertTriangle size={15} color="#E74C3C" style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ margin: 0, fontSize: 12, color: '#E74C3C' }}>{errors.conflict}</p>
          </div>
        )}

        <div>
          {label('Allergies / Dietary')}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {ALLERGIES.map((a) => <AllergyChip key={a} tag={a} selected={allergies.includes(a)} onClick={() => setAllergies((al) => (al.includes(a) ? al.filter((x) => x !== a) : [...al, a]))} />)}
          </div>
        </div>

        {hasCottage && (
          <div>
            {label('Cottage Add-ons')}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ADDONS.map((a) => (
                <span key={a} onClick={() => setAddOns((ao) => (ao.includes(a) ? ao.filter((x) => x !== a) : [...ao, a]))} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, cursor: 'pointer', userSelect: 'none', background: addOns.includes(a) ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.04)', border: `1px solid ${addOns.includes(a) ? '#E8A045' : 'rgba(255,255,255,0.1)'}`, color: addOns.includes(a) ? '#E8A045' : 'rgba(255,255,255,0.4)' }}>{a}</span>
              ))}
            </div>
          </div>
        )}

        <div>
          {label('Special Requests')}
          <textarea value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} placeholder="Any special requirements..." maxLength={300} rows={3} style={{ width: '100%', background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '8px 10px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", resize: 'vertical', outline: 'none', boxSizing: 'border-box' }} />
        </div>

        {/* Online Reservation Deposit Payment */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CreditCard size={15} color="#E8A045" />
              <span style={{ fontSize: 13, fontWeight: 500, color: '#F0F0F0' }}>Online Reservation Deposit</span>
            </div>
            {paymentStatus === 'paid' && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(46,204,113,0.15)', color: '#2ECC71', fontSize: 11, padding: '2px 8px', borderRadius: 12, fontWeight: 500 }}>
                <ShieldCheck size={12} /> Paid
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            {[150, 250, 500].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setDepositAmount(amt)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 6,
                  fontSize: 12,
                  cursor: 'pointer',
                  background: depositAmount === amt ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${depositAmount === amt ? '#E8A045' : 'rgba(255,255,255,0.1)'}`,
                  color: depositAmount === amt ? '#E8A045' : 'rgba(255,255,255,0.6)',
                  fontFamily: "'JetBrains Mono',monospace",
                }}
              >
                ₱{amt}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <button
              type="button"
              onClick={() => setPaymentStatus('paid')}
              style={{
                padding: '8px 10px',
                borderRadius: 7,
                fontSize: 12,
                cursor: 'pointer',
                background: paymentStatus === 'paid' ? 'rgba(46,204,113,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${paymentStatus === 'paid' ? '#2ECC71' : 'rgba(255,255,255,0.1)'}`,
                color: paymentStatus === 'paid' ? '#2ECC71' : 'rgba(255,255,255,0.5)',
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              Pay Now Online
            </button>
            <button
              type="button"
              onClick={() => setPaymentStatus('unpaid')}
              style={{
                padding: '8px 10px',
                borderRadius: 7,
                fontSize: 12,
                cursor: 'pointer',
                background: paymentStatus === 'unpaid' ? 'rgba(232,160,69,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${paymentStatus === 'unpaid' ? '#E8A045' : 'rgba(255,255,255,0.1)'}`,
                color: paymentStatus === 'unpaid' ? '#E8A045' : 'rgba(255,255,255,0.5)',
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              Hold Slot (Pay on Wait)
            </button>
          </div>

          {paymentStatus === 'paid' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                {label('Payment Gateway / Method')}
                <div style={{ display: 'flex', gap: 6 }}>
                  {['gcash', 'maya', 'card'].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        borderRadius: 6,
                        fontSize: 11,
                        cursor: 'pointer',
                        textTransform: 'uppercase',
                        fontWeight: 500,
                        background: paymentMethod === method ? 'rgba(232,160,69,0.2)' : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${paymentMethod === method ? '#E8A045' : 'rgba(255,255,255,0.1)'}`,
                        color: paymentMethod === method ? '#E8A045' : 'rgba(255,255,255,0.6)',
                      }}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                {label('Reference / Account No.')}
                <input
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder={paymentMethod === 'card' ? 'Last 4 digits or ref #' : 'Mobile # (e.g. 0917-XXX-XXXX)'}
                  style={{ width: '100%', background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '7px 10px', color: '#F0F0F0', fontSize: 12, fontFamily: "'JetBrains Mono',monospace", outline: 'none', boxSizing: 'border-box' }}
                />
              </div>
            </div>
          )}

          {paymentStatus === 'unpaid' && (
            <p style={{ margin: '4px 0 0', fontSize: 11, color: 'rgba(255,255,255,0.35)', lineHeight: 1.4 }}>
              Reservation slot will start in waiting/pending hold until the ₱{depositAmount} deposit is confirmed online.
            </p>
          )}
        </div>
      </div>

      <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: 10, justifyContent: 'flex-end', flexShrink: 0 }}>
        <button onClick={() => dispatch({ type: 'CLOSE_DRAWER' })} style={{ padding: '8px 16px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, cursor: 'pointer', background: 'none', color: 'rgba(255,255,255,0.5)', fontSize: 13, fontFamily: "'DM Sans',sans-serif" }}>Cancel</button>
        <button onClick={submit} disabled={!!conflict} style={{ padding: '8px 20px', border: 'none', borderRadius: 8, cursor: conflict ? 'not-allowed' : 'pointer', background: conflict ? 'rgba(255,255,255,0.1)' : '#E8A045', color: conflict ? 'rgba(255,255,255,0.3)' : '#0D0D0F', fontSize: 13, fontWeight: 500, fontFamily: "'DM Sans',sans-serif" }}>
          {editingRes ? 'Update Reservation' : 'Confirm Reservation'}
        </button>
      </div>
    </div>
  )
}

function OrderPanel() {
  const { state, dispatch } = useApp()
  const payload = state.ui.drawerPayload ?? {}
  const tableId = payload.tableId
  const table = state.layout.tables.find((t) => t.id === tableId)
  const reservation = state.reservations.find((r) => r.tableIds.includes(tableId) && (r.status === 'seated' || r.status === 'upcoming'))
  const existingOrder = state.orders.find((o) => o.tableId === tableId && o.status !== 'served' && o.status !== 'closed')
  const { mapOrderFromApi } = apiMappers

  const [activeCat, setActiveCat] = useState(state.menu.categories.find((c) => c.visible)?.id ?? '')
  const [draftItems, setDraftItems] = useState(existingOrder?.items ?? [])
  const [overrideAllergen, setOverrideAllergen] = useState(false)

  const visibleCats = state.menu.categories.filter((c) => c.visible)
  // Fall back to first visible category if activeCat is empty or no longer valid (categories may load after mount)
  const effectiveCat = (activeCat && visibleCats.some((c) => c.id === activeCat)) ? activeCat : (visibleCats[0]?.id ?? '')
  const catItems = state.menu.items.filter((i) => i.categoryId === effectiveCat && i.available)
  const currency = state.meta.currency

  const allergenConflict = useMemo(() => {
    if (!reservation?.allergies?.length) return []
    const conflicts = []
    draftItems.forEach((di) => {
      const item = state.menu.items.find((m) => m.id === di.menuItemId)
      item?.tags.forEach((tag) => {
        const mappedAllergies = TAG_ALLERGY_MAP[tag] ?? []
        if (mappedAllergies.some((a) => reservation.allergies.includes(a))) {
          if (!conflicts.includes(tag)) conflicts.push(tag)
        }
      })
    })
    return conflicts
  }, [draftItems, state.menu.items, reservation?.allergies])

  const subtotal = draftItems.reduce((sum, di) => {
    const item = state.menu.items.find((m) => m.id === di.menuItemId)
    return sum + (item?.price ?? di.priceAtOrder) * di.quantity
  }, 0)

  const addItem = (item) => {
    setDraftItems((items) => {
      const existing = items.find((di) => di.menuItemId === item.id)
      if (existing) return items.map((di) => (di.menuItemId === item.id ? { ...di, quantity: di.quantity + 1 } : di))
      return [...items, { menuItemId: item.id, quantity: 1, notes: '', priceAtOrder: item.price }]
    })
  }

  const removeItem = (menuItemId) => setDraftItems((items) => items.filter((i) => i.menuItemId !== menuItemId))
  const setQty = (menuItemId, q) => {
    if (q <= 0) removeItem(menuItemId)
    else setDraftItems((items) => items.map((di) => (di.menuItemId === menuItemId ? { ...di, quantity: q } : di)))
  }
  const setNote = (menuItemId, note) => setDraftItems((items) => items.map((di) => (di.menuItemId === menuItemId ? { ...di, notes: note } : di)))

  const saveDraft = async () => {
    const total = subtotal
    const allergyAlert = allergenConflict.length > 0
    try {
      if (existingOrder) {
        const updated = await api.patch(`/orders/${existingOrder.id}/`, { items: draftItems, total, allergy_alert: allergyAlert })
        dispatch({ type: 'UPDATE_ORDER', payload: mapOrderFromApi(updated) })
      } else {
        const created = await api.post('/orders/', {
          table: tableId,
          reservation: reservation?.id ?? null,
          items: draftItems,
          status: 'open',
          total,
          allergy_alert: allergyAlert,
        })
        dispatch({ type: 'ADD_ORDER', payload: mapOrderFromApi(created) })
      }
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Order draft saved', type: 'info' } })
      dispatch({ type: 'CLOSE_DRAWER' })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const sendToKitchen = () => {
    if (allergenConflict.length > 0 && !overrideAllergen) {
      setOverrideAllergen(true)
      return
    }

    const doSend = async () => {
      try {
        let order = existingOrder
        if (order) {
          await api.patch(`/orders/${order.id}/`, { items: draftItems, total: subtotal, allergy_alert: allergenConflict.length > 0 })
        } else {
          const created = await api.post('/orders/', {
            table: tableId,
            reservation: reservation?.id ?? null,
            items: draftItems,
            status: 'open',
            total: subtotal,
            allergy_alert: allergenConflict.length > 0,
          })
          order = mapOrderFromApi(created)
          dispatch({ type: 'ADD_ORDER', payload: order })
        }
        const sent = await api.post(`/orders/${order.id}/send_to_kitchen/`, {})
        const mapped = mapOrderFromApi(sent)
        dispatch({ type: 'UPDATE_ORDER', payload: mapped })
        const shortId = String(mapped.id).slice(-6).toUpperCase()
        dispatch({ type: 'SHOW_TOAST', payload: { message: `Order sent — ${table?.label} · #${shortId}`, type: 'success' } })
        dispatch({ type: 'CLOSE_DRAWER' })
      } catch (err) {
        handleApiError(dispatch, err)
      }
    }

    dispatch({
      type: 'SHOW_CONFIRM',
      payload: {
        title: 'Send to Kitchen',
        message: `Send ${draftItems.reduce((s, i) => s + i.quantity, 0)} items to kitchen for ${table?.label}?`,
        onConfirm: doSend,
      },
    })
  }

  const shortId = existingOrder ? String(existingOrder.id).slice(-6).toUpperCase() : 'NEW'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ margin: 0, fontFamily: "'JetBrains Mono',monospace", fontSize: 13, color: '#E8A045' }}>{table?.label ?? '?'}</p>
            <p style={{ margin: 0, fontSize: 11, color: 'rgba(255,255,255,0.3)', fontFamily: "'JetBrains Mono',monospace" }}>#{shortId} · {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
          </div>
        </div>
      </div>

      {allergenConflict.length > 0 && (
        <div style={{ background: 'rgba(231,76,60,0.12)', borderBottom: '1px solid #E74C3C30', padding: '8px 14px', display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
          <AlertTriangle size={14} color="#E74C3C" />
          <p style={{ margin: 0, fontSize: 12, color: '#E74C3C' }}>Allergen conflict: Guest has {reservation?.allergies.join(', ')} — review items: {allergenConflict.join(', ')}</p>
        </div>
      )}

      <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.07)', overflowX: 'auto', flexShrink: 0 }}>
        {visibleCats.map((cat) => (
          <button key={cat.id} onClick={() => setActiveCat(cat.id)} style={{ padding: '8px 14px', border: 'none', borderBottom: `2px solid ${effectiveCat === cat.id ? '#E8A045' : 'transparent'}`, background: 'none', cursor: 'pointer', color: effectiveCat === cat.id ? '#E8A045' : 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: effectiveCat === cat.id ? 500 : 300, fontFamily: "'DM Sans',sans-serif", whiteSpace: 'nowrap' }}>
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          {catItems.map((item) => {
            const inOrder = draftItems.find((di) => di.menuItemId === item.id)
            const hasAllergen = item.tags.some((tag) => (TAG_ALLERGY_MAP[tag] ?? []).some((a) => reservation?.allergies.includes(a)))
            return (
              <div key={item.id} onClick={() => addItem(item)} style={{ background: inOrder ? 'rgba(232,160,69,0.08)' : 'rgba(255,255,255,0.03)', border: `1px solid ${inOrder ? '#E8A04540' : 'rgba(255,255,255,0.07)'}`, borderRadius: 8, padding: '8px 10px', cursor: 'pointer', transition: 'all 0.1s', position: 'relative' }}>
                <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 500, color: '#F0F0F0' }}>{item.name}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#E8A045', fontFamily: "'JetBrains Mono',monospace" }}>{currency}{(item.price / 100).toFixed(0)}</p>
                {hasAllergen && <AlertTriangle size={10} color="#E74C3C" style={{ position: 'absolute', top: 6, right: 6 }} />}
                {inOrder && <span style={{ position: 'absolute', bottom: 6, right: 8, fontSize: 11, color: '#E8A045', fontFamily: "'JetBrains Mono',monospace" }}>×{inOrder.quantity}</span>}
              </div>
            )
          })}
        </div>

        {draftItems.length > 0 && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 10 }}>
            <p style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.3)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>Order</p>
            {draftItems.map((di) => {
              const item = state.menu.items.find((m) => m.id === di.menuItemId)
              if (!item) return null
              return (
                <div key={di.menuItemId} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 13, color: '#F0F0F0' }}>{item.name}</p>
                    <input value={di.notes} onChange={(e) => setNote(di.menuItemId, e.target.value)} placeholder="Add note..." style={{ background: 'none', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#E8A045', fontSize: 11, fontFamily: "'DM Sans',sans-serif", outline: 'none', width: '100%', padding: '2px 0', marginTop: 2 }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button onClick={() => setQty(di.menuItemId, di.quantity - 1)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', color: '#F0F0F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Minus size={11} /></button>
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 13, minWidth: 16, textAlign: 'center' }}>{di.quantity}</span>
                    <button onClick={() => setQty(di.menuItemId, di.quantity + 1)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 4, width: 24, height: 24, cursor: 'pointer', color: '#F0F0F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Plus size={11} /></button>
                  </div>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: '#E8A045', minWidth: 45, textAlign: 'right' }}>{currency}{(item.price * di.quantity / 100).toFixed(0)}</span>
                  <button onClick={() => removeItem(di.menuItemId)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(231,76,60,0.5)', padding: 0 }}><Trash2 size={13} /></button>
                </div>
              )
            })}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Subtotal</span>
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 14, color: '#E8A045', fontWeight: 500 }}>{currency}{(subtotal / 100).toFixed(0)}</span>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: 8, flexShrink: 0 }}>
        <button onClick={saveDraft} disabled={draftItems.length === 0} style={{ flex: 1, padding: '9px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, cursor: draftItems.length === 0 ? 'not-allowed' : 'pointer', background: 'none', color: draftItems.length === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.6)', fontSize: 13, fontFamily: "'DM Sans',sans-serif" }}><Save size={14} style={{ display: 'inline', marginRight: 5 }} />Save Draft</button>
        {overrideAllergen && allergenConflict.length > 0 ? (
          <button onClick={sendToKitchen} style={{ flex: 2, padding: '9px', border: 'none', borderRadius: 8, cursor: 'pointer', background: '#E74C3C', color: '#fff', fontSize: 13, fontWeight: 500, fontFamily: "'DM Sans',sans-serif" }}>Override & Send ▶</button>
        ) : (
          <button onClick={sendToKitchen} disabled={draftItems.length === 0} style={{ flex: 2, padding: '9px', border: 'none', borderRadius: 8, cursor: draftItems.length === 0 ? 'not-allowed' : 'pointer', background: draftItems.length === 0 ? 'rgba(255,255,255,0.06)' : '#E8A045', color: draftItems.length === 0 ? 'rgba(255,255,255,0.2)' : '#0D0D0F', fontSize: 13, fontWeight: 500, fontFamily: "'DM Sans',sans-serif" }}><Send size={14} style={{ display: 'inline', marginRight: 5 }} />Send to Kitchen</button>
        )}
      </div>
    </div>
  )
}

export function Drawer() {
  const { state, dispatch } = useApp()
  const open = !!state.ui.drawerOpen
  const isMobile = useIsMobile(900)

  return (
    <>
      {open && (
        <div
          onClick={() => dispatch({ type: 'CLOSE_DRAWER' })}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 200, backdropFilter: 'blur(3px)' }}
        />
      )}
      <div
        style={{
          position: 'fixed',
          top: isMobile ? '100%' : 56,
          right: 0,
          bottom: 0,
          left: isMobile ? 0 : 'auto',
          width: isMobile ? '100%' : 420,
          height: isMobile ? (open ? '88dvh' : 0) : 'auto',
          maxHeight: isMobile ? '88dvh' : '100%',
          zIndex: 201,
          background: '#161618',
          borderLeft: isMobile ? 'none' : '1px solid rgba(255,255,255,0.07)',
          borderTop: isMobile ? '1px solid rgba(255,255,255,0.12)' : 'none',
          transform: isMobile ? (open ? 'translateY(-100%)' : 'translateY(0)') : (open ? 'translateX(0)' : 'translateX(100%)'),
          transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: open ? (isMobile ? '0 -20px 60px rgba(0,0,0,0.6)' : '-20px 0 60px rgba(0,0,0,0.5)') : 'none',
          borderRadius: isMobile ? '20px 20px 0 0' : 'none',
          overflow: 'hidden',
          paddingBottom: isMobile ? 'env(safe-area-inset-bottom, 12px)' : 0,
        }}
      >
        {isMobile && (
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.25)', margin: '10px auto 2px', flexShrink: 0 }} />
        )}
        <button
          onClick={() => dispatch({ type: 'CLOSE_DRAWER' })}
          style={{
            position: 'absolute',
            top: isMobile ? 12 : 14,
            right: 14,
            background: 'rgba(255,255,255,0.06)',
            border: 'none',
            borderRadius: 8,
            width: 32,
            height: 32,
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1,
          }}
        >
          <X size={16} />
        </button>
        {open && state.ui.drawerOpen === 'reservation' && <ReservationDrawer />}
        {open && state.ui.drawerOpen === 'order' && <OrderPanel />}
      </div>
    </>
  )
}
