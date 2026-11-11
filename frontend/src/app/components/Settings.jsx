import { useState, useEffect } from 'react'
import { useApp, useIsMobile, handleApiError, TODAY } from '../../App'
import { api, downloadBlob } from '../../apiClient'
import { Settings as SettingsIcon, Download } from 'lucide-react'

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <h3 style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.35)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14 }}>
        {title}
      </h3>
      <div style={{ background: '#161618', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children, isMobile }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: isMobile ? 'flex-start' : 'center',
      flexDirection: isMobile ? 'column' : 'row',
      padding: '12px 16px',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
      gap: isMobile ? 8 : 0,
    }}>
      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', fontWeight: 300, flex: 1 }}>{label}</span>
      <div style={{ flex: isMobile ? 'none' : 1, display: 'flex', justifyContent: isMobile ? 'flex-start' : 'flex-end', width: isMobile ? '100%' : undefined }}>
        {children}
      </div>
    </div>
  )
}

function Inp({ value, onChange, type = 'text', isMobile }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: '#0D0D0F',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 6,
        padding: isMobile ? '10px 12px' : '5px 10px',
        color: '#F0F0F0',
        fontSize: 13,
        fontFamily: "'DM Sans',sans-serif",
        width: isMobile ? '100%' : 180,
        textAlign: isMobile ? 'left' : 'right',
        boxSizing: 'border-box',
        minHeight: isMobile ? 44 : undefined,
      }}
    />
  )
}

function DangerBtn({ icon, label, onClick, color = '#E74C3C' }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: `${color}18`,
        border: `1px solid ${color}40`,
        borderRadius: 8,
        padding: '10px 14px',
        cursor: 'pointer',
        color,
        fontSize: 13,
        fontFamily: "'DM Sans',sans-serif",
        minHeight: 44,
      }}
    >
      {icon}
      {label}
    </button>
  )
}

export function Settings() {
  const { state, dispatch } = useApp()
  const [name, setName] = useState(state.meta.restaurantName)
  const [currency, setCurrency] = useState(state.meta.currency)
  const [openTime, setOpenTime] = useState(state.meta.openTime)
  const [closeTime, setCloseTime] = useState(state.meta.closeTime)
  const [slot, setSlot] = useState(String(state.meta.slotDuration))
  const [dirty, setDirty] = useState(false)
  const isMobile = useIsMobile(900)
  const [exportStart, setExportStart] = useState(TODAY)
  const [exportEnd, setExportEnd] = useState(TODAY)
  const canExport = state.auth.role === 'manager'

  useEffect(() => {
    if (!dirty) {
      setName(state.meta.restaurantName || '')
      setCurrency(state.meta.currency || '₱')
      setOpenTime(state.meta.openTime || '10:00')
      setCloseTime(state.meta.closeTime || '23:00')
      setSlot(String(state.meta.slotDuration || 90))
    }
  }, [state.meta, dirty])

  const saveMeta = async () => {
    const slotNum = parseInt(slot, 10)
    if (isNaN(slotNum) || slotNum < 15) {
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Slot duration must be at least 15 minutes', type: 'error' } })
      return
    }
    if (openTime >= closeTime) {
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Close time must be after open time', type: 'error' } })
      return
    }
    const payload = {
      restaurant_name: name,
      currency,
      open_time: openTime,
      close_time: closeTime,
      slot_duration: slotNum,
      timezone: state.meta.timezone,
    }
    try {
      if (state.meta.id) {
        await api.patch(`/meta/${state.meta.id}/`, payload)
      } else {
        const created = await api.post('/meta/', payload)
        dispatch({ type: 'UPDATE_META', payload: { id: created.id } })
      }
      dispatch({ type: 'UPDATE_META', payload: { restaurantName: name, currency, openTime, closeTime, slotDuration: slotNum } })
      setDirty(false)
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Settings saved', type: 'success' } })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const exportCsv = async () => {
    if (exportEnd < exportStart) {
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'End date must be on or after start date', type: 'error' } })
      return
    }
    try {
      const params = new URLSearchParams({ start: exportStart, end: exportEnd })
      const blob = await downloadBlob(`/reservations/export_csv/?${params}`)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      const prefix = (state.meta.restaurantName || 'tableos').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      a.download = `${prefix}-reservations-${exportStart}-${exportEnd}.csv`
      a.click()
      URL.revokeObjectURL(a.href)
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'CSV exported', type: 'success' } })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const field = (label, value, setter, type = 'text') => (
    <Field label={label} isMobile={isMobile}>
      <Inp type={type} value={value} onChange={(v) => { setter(v); setDirty(true) }} isMobile={isMobile} />
    </Field>
  )

  const selectStyle = {
    background: '#0D0D0F',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6,
    padding: isMobile ? '10px 12px' : '5px 10px',
    color: '#F0F0F0',
    fontSize: 13,
    fontFamily: "'DM Sans',sans-serif",
    width: isMobile ? '100%' : undefined,
    minHeight: isMobile ? 44 : undefined,
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', background: '#0D0D0F' }}>
      <div style={{ maxWidth: 600, margin: '0 auto', padding: isMobile ? '16px 14px' : '24px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SettingsIcon size={20} color="#E8A045" />
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>System Settings</h2>
          </div>
          <button
            onClick={saveMeta}
            disabled={!dirty}
            style={{
              background: dirty ? '#E8A045' : 'rgba(255,255,255,0.06)',
              border: dirty ? 'none' : '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              padding: isMobile ? '10px 16px' : '7px 18px',
              cursor: dirty ? 'pointer' : 'not-allowed',
              color: dirty ? '#0D0D0F' : 'rgba(255,255,255,0.3)',
              fontSize: 13,
              fontWeight: 600,
              fontFamily: "'DM Sans',sans-serif",
              minHeight: isMobile ? 44 : undefined,
              transition: 'all 0.15s ease',
            }}
          >
            {dirty ? 'Save Changes' : 'Saved'}
          </button>
        </div>

        <Section title="System Branding & Information">
          <Field label="System / Restaurant Name" isMobile={isMobile}>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setDirty(true) }}
              placeholder="e.g. TableOS"
              style={{
                background: '#0D0D0F',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 6,
                padding: isMobile ? '10px 12px' : '6px 12px',
                color: '#F0F0F0',
                fontSize: 13,
                fontFamily: "'DM Sans',sans-serif",
                width: isMobile ? '100%' : 220,
                textAlign: isMobile ? 'left' : 'right',
                boxSizing: 'border-box',
                minHeight: isMobile ? 44 : undefined,
              }}
            />
          </Field>
          {field('Currency Symbol', currency, setCurrency)}
        </Section>

        <Section title="Operating Hours">
          {field('Opens', openTime, setOpenTime, 'time')}
          {field('Closes', closeTime, setCloseTime, 'time')}
          <Field label="Default Slot Duration" isMobile={isMobile}>
            <select value={slot} onChange={(e) => { setSlot(e.target.value); setDirty(true) }} style={selectStyle}>
              <option value="60">60 min</option>
              <option value="90">90 min</option>
              <option value="120">120 min</option>
              <option value="180">180 min</option>
            </select>
          </Field>
        </Section>

        <Section title="Data Management">
          {canExport && (
            <>
              <Field label="Export From" isMobile={isMobile}>
                <input type="date" value={exportStart} onChange={e => setExportStart(e.target.value)} style={{ background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: isMobile ? '10px 12px' : '5px 10px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", width: isMobile ? '100%' : 180, boxSizing: 'border-box', minHeight: isMobile ? 44 : undefined }} />
              </Field>
              <Field label="Export To" isMobile={isMobile}>
                <input type="date" value={exportEnd} onChange={e => setExportEnd(e.target.value)} style={{ background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: isMobile ? '10px 12px' : '5px 10px', color: '#F0F0F0', fontSize: 13, fontFamily: "'DM Sans',sans-serif", width: isMobile ? '100%' : 180, boxSizing: 'border-box', minHeight: isMobile ? 44 : undefined }} />
              </Field>
              <div style={{ padding: '12px 16px' }}>
                <DangerBtn icon={<Download size={14} />} label="Export Reservations CSV" onClick={exportCsv} color="#E8A045" />
              </div>
            </>
          )}
          {!canExport && (
            <div style={{ padding: 16, color: 'rgba(255,255,255,0.3)', fontSize: 13, fontWeight: 300 }}>Manager access required to export data.</div>
          )}
        </Section>

        <Section title="System Info">
          <Field label="Last Layout Save" isMobile={isMobile}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: 300 }}>
              {state.layout.savedAt ? new Date(state.layout.savedAt).toLocaleString() : 'Never'}
            </span>
          </Field>
          <Field label="Timezone" isMobile={isMobile}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', fontWeight: 300 }}>{state.meta.timezone}</span>
          </Field>
        </Section>
      </div>
    </div>
  )
}
