import { useRef, useState, useCallback, useEffect } from 'react'
import { useApp, useIsMobile, TABLE_DIMS, STATUS_COLORS, nanoid, handleApiError, apiMappers, TODAY, computeEndTime } from '../../App'
import { api } from '../../apiClient'
import {
  Save,
  Undo2,
  Redo2,
  GitMerge,
  Trash2,
  Eye,
  Pencil,
  Plus,
  CalendarPlus,
  UserCheck,
  Lock,
  Unlock,
  ClipboardList,
  ShoppingBag,
  Map as MapIcon,
  LayoutGrid,
  Maximize2,
  ZoomIn,
} from 'lucide-react'

const GRID = 40
const SNAP_V = (v) => Math.round(v / GRID) * GRID

function TableSVG({ table, selected }) {
  const { type, status, label, capacity, groupId } = table
  const color = STATUS_COLORS[status]
  const bc = selected ? '#3B8BD4' : color
  const tf = `${bc}1E`
  const { w, h } = TABLE_DIMS[type]

  // Chair: contact point at (x,y), back extends away at rot=0 (negative y)
  const ch = (x, y, r, key) => (
    <g key={key} transform={`translate(${x},${y}) rotate(${r})`}>
      <rect x={-8.5} y={-14} width={17} height={4.5} rx={2} fill={bc} opacity={0.9} />
      <rect x={-8.5} y={-9} width={17} height={9} rx={3} fill={bc} opacity={0.72} />
      <rect x={-6} y={-7.5} width={12} height={6.5} rx={2} fill="rgba(255,255,255,0.18)" />
    </g>
  )

  const surface = (tx, ty, tw, th, rx = 5) => (
    <g>
      <rect x={tx} y={ty} width={tw} height={th} rx={rx} fill={tf} stroke={bc} strokeWidth={2} />
      <rect x={tx + 4} y={ty + 4} width={tw - 8} height={th * 0.32} rx={rx - 2} fill="rgba(255,255,255,0.07)" />
      <rect x={tx + 3} y={ty + 3} width={tw - 6} height={th - 6} rx={rx - 1} fill="none" stroke={bc} strokeWidth={0.5} opacity={0.3} />
    </g>
  )

  const lbl = (tx, ty, tw, th, sz = 12) => (
    <g>
      <text x={tx + tw / 2} y={ty + th / 2 + 0.5} textAnchor="middle" dominantBaseline="middle"
        fontSize={sz} fontWeight={700} fill="#F0F0F0" fontFamily="JetBrains Mono, monospace">{label}</text>
      <text x={tx + tw - 6} y={ty + th - 5} textAnchor="end" dominantBaseline="auto"
        fontSize={7} fill="rgba(255,255,255,0.45)" fontFamily="JetBrains Mono, monospace">{capacity}</text>
    </g>
  )

  const dot = (x, y) => groupId ? <circle cx={x} cy={y} r={4} fill={bc} /> : null

  switch (type) {
    case 'round2': {
      const [cx, cy, r] = [w / 2, h / 2, 18]
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {ch(cx, cy - r, 0, 'a')}
          <circle cx={cx} cy={cy} r={r} fill={tf} stroke={bc} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={r * 0.62} fill="rgba(255,255,255,0.07)" />
          <circle cx={cx} cy={cy} r={r - 3} fill="none" stroke={bc} strokeWidth={0.4} opacity={0.3} />
          {ch(cx, cy + r, 180, 'b')}
          <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight={700} fill="#F0F0F0" fontFamily="JetBrains Mono, monospace">{label}</text>
          {dot(7, 7)}
        </svg>
      )
    }
    case 'round4': {
      const [cx, cy, r] = [w / 2, h / 2, 25]
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {ch(cx, cy - r, 0, 'a')}
          {ch(cx - r, cy, -90, 'c')}
          <circle cx={cx} cy={cy} r={r} fill={tf} stroke={bc} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={r * 0.6} fill="rgba(255,255,255,0.07)" />
          <circle cx={cx} cy={cy} r={r - 3} fill="none" stroke={bc} strokeWidth={0.4} opacity={0.3} />
          {ch(cx + r, cy, 90, 'd')}
          {ch(cx, cy + r, 180, 'b')}
          <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight={700} fill="#F0F0F0" fontFamily="JetBrains Mono, monospace">{label}</text>
          {dot(9, 9)}
        </svg>
      )
    }
    case 'rect4': {
      const [tx, ty, tw, th] = [8, 15, 104, 50]
      const cxs = [tx + tw * 0.25, tx + tw * 0.75]
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {cxs.map((x, i) => ch(x, ty, 0, `t${i}`))}
          {surface(tx, ty, tw, th)}
          {lbl(tx, ty, tw, th)}
          {cxs.map((x, i) => ch(x, ty + th, 180, `b${i}`))}
          {dot(tx + 7, ty + 7)}
        </svg>
      )
    }
    case 'rect8': {
      const [tx, ty, tw, th] = [8, 15, 164, 50]
      const cxs = [1, 3, 5, 7].map(n => tx + n * tw / 8)
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {cxs.map((x, i) => ch(x, ty, 0, `t${i}`))}
          {surface(tx, ty, tw, th)}
          {lbl(tx, ty, tw, th)}
          {cxs.map((x, i) => ch(x, ty + th, 180, `b${i}`))}
          {dot(tx + 7, ty + 7)}
        </svg>
      )
    }
    case 'banquet12': {
      const [tx, ty, tw, th] = [8, 15, 264, 50]
      const cxs = [1, 3, 5, 7, 9, 11].map(n => tx + n * tw / 12)
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {cxs.map((x, i) => ch(x, ty, 0, `t${i}`))}
          {surface(tx, ty, tw, th)}
          {lbl(tx, ty, tw, th)}
          {cxs.map((x, i) => ch(x, ty + th, 180, `b${i}`))}
          {dot(tx + 7, ty + 7)}
        </svg>
      )
    }
    case 'cottage': {
      const [tx, ty, tw, th] = [16, 16, 168, 128]
      const tcxs = [tx + tw / 6, tx + tw / 2, tx + tw * 5 / 6]
      const lcys = [ty + th / 3, ty + th * 2 / 3]
      return (
        <svg width={w} height={h} style={{ display: 'block' }}>
          {tcxs.map((x, i) => ch(x, ty, 0, `t${i}`))}
          {lcys.map((y, i) => ch(tx, y, -90, `l${i}`))}
          <g>
            <rect x={tx} y={ty} width={tw} height={th} rx={8} fill={tf} stroke={bc} strokeWidth={2.5} />
            <rect x={tx + 3} y={ty + 3} width={tw - 6} height={th - 6} rx={6} fill="none" stroke={bc} strokeWidth={1.2} opacity={0.45} />
            <rect x={tx + 6} y={ty + 6} width={tw - 12} height={th * 0.3} rx={4} fill="rgba(255,255,255,0.07)" />
          </g>
          {lbl(tx, ty, tw, th, 13)}
          {lcys.map((y, i) => ch(tx + tw, y, 90, `r${i}`))}
          {tcxs.map((x, i) => ch(x, ty + th, 180, `bo${i}`))}
          {dot(tx + 9, ty + 9)}
        </svg>
      )
    }
    default:
      return null
  }
}

function TableCard({ table, dragging, selected, shaking, editMode, onPointerDown, onClickLive }) {
  const dim = TABLE_DIMS[table.type]
  const bc = selected ? '#3B8BD4' : STATUS_COLORS[table.status]
  return (
    <div
      onPointerDown={editMode ? onPointerDown : undefined}
      onClick={!editMode ? onClickLive : undefined}
      style={{
        position: 'absolute',
        left: table.x,
        top: table.y,
        width: dim.w,
        height: dim.h,
        cursor: editMode ? 'grab' : 'pointer',
        userSelect: 'none',
        transition: dragging ? 'none' : 'opacity 0.15s, filter 0.15s',
        opacity: dragging ? 0.35 : 1,
        animation: shaking ? 'shake 0.4s ease-out' : undefined,
        zIndex: selected ? 5 : 2,
        filter: `drop-shadow(0 0 ${selected ? 8 : 4}px ${bc}${selected ? 'AA' : '44'})`,
      }}
    >
      <TableSVG table={table} selected={selected} />
    </div>
  )
}

function GroupConnectors({ tables }) {
  const groups = {}
  tables.forEach((t) => {
    if (t.groupId) {
      if (!groups[t.groupId]) groups[t.groupId] = []
      groups[t.groupId].push(t)
    }
  })
  return (
    <>
      {Object.values(groups).flatMap((group, gi) =>
        group.slice(0, -1).map((a, i) => {
          const b = group[i + 1]
          const da = TABLE_DIMS[a.type]
          const db = TABLE_DIMS[b.type]
          const ax = a.x + da.w / 2
          const ay = a.y + da.h / 2
          const bx = b.x + db.w / 2
          const by = b.y + db.h / 2
          const len = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2)
          const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
          return (
            <div
              key={`${gi}-${i}`}
              style={{
                position: 'absolute',
                left: ax,
                top: ay,
                width: len,
                height: 2,
                borderTop: '2px dashed rgba(59,139,212,0.45)',
                transformOrigin: '0 50%',
                transform: `rotate(${angle}deg)`,
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />
          )
        }),
      )}
    </>
  )
}

function ToolBtn({ icon, label, onClick, disabled, accent, danger }) {
  return (
    <button
      title={label}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '5px 10px',
        border: 'none',
        borderRadius: 6,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontFamily: "'DM Sans',sans-serif",
        fontSize: 12,
        fontWeight: 500,
        background: accent ? '#E8A045' : danger ? 'rgba(231,76,60,0.15)' : 'rgba(255,255,255,0.06)',
        color: accent
          ? '#0D0D0F'
          : danger
            ? '#E74C3C'
            : disabled
              ? 'rgba(255,255,255,0.25)'
              : 'rgba(255,255,255,0.75)',
        transition: 'all 0.1s ease-out',
      }}
    >
      {icon}
      {label}
    </button>
  )
}

const SPAWN_TYPES = [
  { type: 'round2', label: 'Round (2)', cap: 2 },
  { type: 'round4', label: 'Round (4)', cap: 4 },
  { type: 'rect4', label: 'Table (4)', cap: 4 },
  { type: 'rect8', label: 'Table (8)', cap: 8 },
  { type: 'banquet12', label: 'Banquet (12)', cap: 12 },
  { type: 'cottage', label: 'Cottage', cap: 12 },
]

function EditSidebar({ tables, onSpawn, onAddZone, zones, onDeleteTable, onDeleteZone, onRenameZone, onRecolorZone }) {
  const sortedTables = [...tables].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 900)
  const [editingZoneId, setEditingZoneId] = useState(null)
  const [editingZoneLabel, setEditingZoneLabel] = useState('')
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 900)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  const commitZoneRename = (id) => {
    const trimmed = editingZoneLabel.trim()
    if (trimmed) onRenameZone(id, trimmed)
    setEditingZoneId(null)
  }

  return (
    <div style={{ padding: isMobile ? 10 : 14, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', flex: 1 }}>
      <div>
        <p
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: 'rgba(255,255,255,0.35)',
            letterSpacing: 1,
            marginBottom: 8,
            textTransform: 'uppercase',
          }}
        >
          Add Table
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {SPAWN_TYPES.map((s) => (
            <button
              key={s.type}
              onClick={() => onSpawn(s.type, s.cap)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: isMobile ? '12px 8px' : '8px 6px',
                cursor: 'pointer',
                color: 'rgba(255,255,255,0.7)',
                fontSize: isMobile ? 12 : 11,
                fontFamily: "'DM Sans',sans-serif",
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                justifyContent: 'center',
                minHeight: isMobile ? 44 : 'auto',
                fontWeight: 500,
                transition: 'all 0.15s ease-out',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
            >
              <Plus size={isMobile ? 14 : 11} />
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: 'rgba(255,255,255,0.35)',
            letterSpacing: 1,
            marginBottom: 8,
            textTransform: 'uppercase',
          }}
        >
          Placed Tables
        </p>
        {sortedTables.length === 0 && (
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginBottom: 6 }}>No tables yet.</p>
        )}
        {sortedTables.map((table) => (
          <div key={table.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: isMobile ? 8 : 6, padding: '4px 0' }}>
            <span style={{ fontSize: isMobile ? 13 : 12, color: 'rgba(255,255,255,0.65)', flex: 1, fontWeight: 500 }}>{table.label}</span>
            <button
              onClick={() => onDeleteTable(table.id)}
              style={{
                background: 'rgba(231,76,60,0.12)',
                border: '1px solid rgba(231,76,60,0.35)',
                borderRadius: 6,
                padding: isMobile ? '8px 12px' : '2px 6px',
                cursor: 'pointer',
                color: '#E74C3C',
                fontSize: isMobile ? 12 : 11,
                fontFamily: "'DM Sans',sans-serif",
                minHeight: isMobile ? 36 : 'auto',
                fontWeight: 500,
                transition: 'all 0.15s ease-out',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.25)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.12)' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <div>
        <p
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: 'rgba(255,255,255,0.35)',
            letterSpacing: 1,
            marginBottom: 8,
            textTransform: 'uppercase',
          }}
        >
          Zones
        </p>
        {zones.map((zone) => (
          <div key={zone.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: isMobile ? 8 : 6, padding: '4px 0' }}>
            <input
              type="color"
              value={zone.color}
              onChange={(e) => onRecolorZone(zone.id, e.target.value)}
              title="Change zone color"
              style={{ width: 20, height: 20, borderRadius: 3, border: 'none', padding: 0, cursor: 'pointer', background: 'none', flexShrink: 0 }}
            />
            {editingZoneId === zone.id ? (
              <input
                value={editingZoneLabel}
                onChange={(e) => setEditingZoneLabel(e.target.value)}
                onBlur={() => commitZoneRename(zone.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); commitZoneRename(zone.id) }
                  if (e.key === 'Escape') setEditingZoneId(null)
                }}
                autoFocus
                maxLength={40}
                style={{
                  flex: 1, background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(232,160,69,0.6)', borderRadius: 5,
                  padding: '3px 7px', color: '#F0F0F0',
                  fontSize: isMobile ? 13 : 12, fontFamily: "'DM Sans',sans-serif", outline: 'none',
                }}
              />
            ) : (
              <span
                onClick={() => { setEditingZoneId(zone.id); setEditingZoneLabel(zone.label) }}
                title="Click to rename"
                style={{ fontSize: isMobile ? 13 : 12, color: 'rgba(255,255,255,0.6)', flex: 1, fontWeight: 500, cursor: 'text' }}
              >
                {zone.label}
              </span>
            )}
            <button
              onClick={() => onDeleteZone(zone.id)}
              style={{
                background: 'rgba(231,76,60,0.12)',
                border: '1px solid rgba(231,76,60,0.35)',
                borderRadius: 6,
                padding: isMobile ? '8px 12px' : '2px 6px',
                cursor: 'pointer',
                color: '#E74C3C',
                fontSize: isMobile ? 12 : 11,
                fontFamily: "'DM Sans',sans-serif",
                minHeight: isMobile ? 36 : 'auto',
                fontWeight: 500,
                transition: 'all 0.15s ease-out',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.25)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(231,76,60,0.12)' }}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          onClick={onAddZone}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: 'none',
            border: '1px dashed rgba(255,255,255,0.15)',
            borderRadius: 6,
            padding: '5px 10px',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.4)',
            fontSize: 11,
            fontFamily: "'DM Sans',sans-serif",
            width: '100%',
            justifyContent: 'center',
          }}
        >
          <Plus size={11} />
          Add Zone
        </button>
      </div>
    </div>
  )
}

function LiveSidebar({ tables, reservations, orders = [], zones = [], onSelectTable, isMobile }) {
  const available = tables.filter((t) => t.status === 'available').length
  const reserved = tables.filter((t) => t.status === 'reserved').length
  const occupied = tables.filter((t) => t.status === 'occupied').length
  const blocked = tables.filter((t) => t.status === 'blocked').length
  const TODAY_STR = new Date().toISOString().split('T')[0]
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const upcoming = reservations.filter((r) => {
    if (r.status !== 'upcoming' || r.date !== TODAY_STR) return false
    const rm = parseInt(r.startTime.split(':')[0]) * 60 + parseInt(r.startTime.split(':')[1])
    return rm - nowMin >= 0 && rm - nowMin <= 30
  })
  const sortedTables = [...tables].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))

  const legend = [
    { label: 'Available', color: '#2ECC71' },
    { label: 'Reserved', color: '#E8A045' },
    { label: 'Occupied', color: '#E74C3C' },
    { label: 'Blocked', color: '#7F8C8D' },
  ]

  return (
    <div style={{
      padding: isMobile ? '12px 14px 40px' : 14,
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      overflowY: 'auto',
      flex: 1,
    }}>
      {/* Quick Metrics Bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 6,
        background: '#0D0D0F',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 8,
        padding: '8px 6px',
        textAlign: 'center',
      }}>
        {[
          ['Available', available, '#2ECC71'],
          ['Occupied', occupied, '#E74C3C'],
          ['Reserved', reserved, '#E8A045'],
          ['Blocked', blocked, '#7F8C8D'],
        ].map(([l, v, c]) => (
          <div key={l}>
            <div style={{ fontSize: 15, fontWeight: 700, color: c, fontFamily: "'JetBrains Mono',monospace" }}>{v}</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* On Mobile: Full Interactive Table Cards List */}
      {isMobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.35)', letterSpacing: 1, textTransform: 'uppercase' }}>
              All Tables ({tables.length})
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
            {sortedTables.map((table) => {
              const zone = zones.find((z) => z.id === table.zoneId)
              const res = reservations.find(
                (r) => r.tableIds.includes(table.id) && (r.status === 'upcoming' || r.status === 'seated'),
              )
              const order = orders.find(
                (o) => o.tableId === table.id && o.status !== 'served' && o.status !== 'closed',
              )
              const color = STATUS_COLORS[table.status]

              return (
                <div
                  key={table.id}
                  onClick={() => onSelectTable && onSelectTable(table)}
                  style={{
                    background: '#161618',
                    border: `1px solid ${color}45`,
                    borderRadius: 8,
                    padding: 10,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 15, fontWeight: 700, color: '#F0F0F0' }}>
                      {table.label}
                    </span>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 10,
                        background: `${color}20`,
                        color,
                        textTransform: 'uppercase',
                      }}
                    >
                      {table.status}
                    </span>
                  </div>

                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{zone?.label || 'Indoor'}</span>
                    <span>{table.capacity} seats</span>
                  </div>

                  {res && (
                    <div style={{
                      fontSize: 10,
                      color: table.status === 'occupied' ? '#E74C3C' : '#E8A045',
                      background: 'rgba(0,0,0,0.3)',
                      padding: '3px 6px',
                      borderRadius: 4,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {res.guestName} {res.status === 'upcoming' ? `· ${res.startTime}` : ''}
                    </div>
                  )}

                  {order && (
                    <div style={{ fontSize: 10, color: '#3B8BD4', background: 'rgba(59,139,212,0.15)', padding: '2px 6px', borderRadius: 4 }}>
                      Order #{String(order.id).slice(-4)} ({order.status})
                    </div>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectTable && onSelectTable(table)
                    }}
                    style={{
                      marginTop: 2,
                      padding: '6px 0',
                      background: `${color}18`,
                      border: `1px solid ${color}35`,
                      borderRadius: 6,
                      color,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Action
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* Desktop Sidebar View */
        <>
          <div>
            <p style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.35)', letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' }}>
              Legend
            </p>
            {legend.map((l) => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: 300 }}>{l.label}</span>
              </div>
            ))}
          </div>
          <div>
            <p style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.35)', letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' }}>
              Today
            </p>
            {[
              ['Available', available, '#2ECC71'],
              ['Reserved', reserved, '#E8A045'],
              ['Occupied', occupied, '#E74C3C'],
              ['Blocked', blocked, '#7F8C8D'],
            ].map(([l, v, c]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', fontWeight: 300 }}>{l}</span>
                <span style={{ fontSize: 12, color: c, fontFamily: "'JetBrains Mono',monospace" }}>{v}</span>
              </div>
            ))}
            {tables.length > 0 && occupied === tables.length && (
              <div
                style={{
                  marginTop: 8,
                  background: 'rgba(232,160,69,0.15)',
                  border: '1px solid #E8A04560',
                  borderRadius: 6,
                  padding: '5px 8px',
                  fontSize: 11,
                  color: '#E8A045',
                  textAlign: 'center',
                }}
              >
                Full House
              </div>
            )}
          </div>
        </>
      )}

      {upcoming.length > 0 && (
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: 'rgba(255,255,255,0.35)', letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' }}>
            In 30 min
          </p>
          {upcoming.map((r) => (
            <div key={r.id} style={{ marginBottom: 5, background: 'rgba(232,160,69,0.08)', borderRadius: 6, padding: '5px 6px' }}>
              <p style={{ fontSize: 12, color: '#F0F0F0', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.guestName}</p>
              <p style={{ fontSize: 11, color: '#E8A045', margin: 0, fontFamily: "'JetBrains Mono',monospace" }}>
                {r.startTime} · {r.partySize}p
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TablePopup({
  table,
  x,
  y,
  onClose,
  state,
  onSeatWalkIn,
  onSeatReservation,
  onCancelReservation,
  onToggleBlock,
  onClearTable,
  isMobile,
}) {
  const { dispatch } = useApp()
  const res = state.reservations.find(
    (r) => r.tableIds.includes(table.id) && (r.status === 'upcoming' || r.status === 'seated'),
  )
  const order = state.orders.find((o) => o.tableId === table.id && o.status !== 'served' && o.status !== 'closed')
  const canReserve = state.auth.role === 'manager' || state.auth.role === 'waiter'
  const canOrder = canReserve
  const canCancel = state.auth.role === 'manager'

  const btn = (icon, label, onClick, color) => (
    <button
      key={label}
      onClick={() => {
        onClick()
        onClose()
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: isMobile ? 12 : 8,
        width: '100%',
        padding: isMobile ? '12px 14px' : '8px 12px',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: color ?? 'rgba(255,255,255,0.75)',
        fontSize: isMobile ? 14 : 13,
        fontFamily: "'DM Sans',sans-serif",
        textAlign: 'left',
        borderRadius: 8,
        minHeight: isMobile ? 44 : 'auto',
        transition: 'background 0.1s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
    >
      {icon}
      {label}
    </button>
  )

  const actions = []

  if (table.status === 'available') {
    if (canReserve)
      actions.push(
        btn(<CalendarPlus size={isMobile ? 16 : 14} />, 'New Reservation', () =>
          dispatch({ type: 'OPEN_DRAWER', payload: { type: 'reservation', data: { tableId: table.id } } }),
        ),
      )
    if (canOrder)
      actions.push(
        btn(
          <UserCheck size={isMobile ? 16 : 14} />,
          'Seat Walk-In',
          () => onSeatWalkIn(table),
          '#2ECC71',
        ),
      )
    if (canCancel)
      actions.push(btn(<Lock size={isMobile ? 16 : 14} />, 'Block Table', () => onToggleBlock(table, 'blocked'), '#7F8C8D'))
  } else if (table.status === 'reserved') {
    if (canOrder)
      actions.push(btn(<UserCheck size={isMobile ? 16 : 14} />, 'Seat Now', () => res && onSeatReservation(res), '#2ECC71'))
    if (res)
      actions.push(
        btn(<ClipboardList size={isMobile ? 16 : 14} />, 'View Reservation', () =>
          dispatch({ type: 'OPEN_DRAWER', payload: { type: 'reservation', data: { reservationId: res.id } } }),
        ),
      )
    if (canCancel && res)
      actions.push(
        btn(
          <Unlock size={isMobile ? 16 : 14} />,
          'Cancel Booking',
          () =>
            dispatch({
              type: 'SHOW_CONFIRM',
              payload: {
                title: 'Cancel Booking',
                message: `Cancel reservation for ${res.guestName}?`,
                select: {
                  options: [
                    { value: 'guest_request', label: 'Guest request' },
                    { value: 'no_response', label: 'No response' },
                    { value: 'overbooking', label: 'Overbooking' },
                    { value: 'other', label: 'Other' },
                  ],
                },
                onConfirm: (reason) => onCancelReservation(res, reason),
              },
            }),
          '#E74C3C',
        ),
      )
  } else if (table.status === 'occupied') {
    if (canOrder)
      actions.push(
        btn(
          <ShoppingBag size={isMobile ? 16 : 14} />,
          order ? 'View Order' : 'New Order',
          () => dispatch({ type: 'OPEN_DRAWER', payload: { type: 'order', data: { tableId: table.id } } }),
        ),
      )
    if (canOrder)
      actions.push(
        btn(
          <Trash2 size={isMobile ? 16 : 14} />,
          'Mark Done / Clear',
          () =>
            dispatch({
              type: 'SHOW_CONFIRM',
              payload: {
                title: 'Clear Table',
                message: `Clear ${table.label}? Order will be marked served and table freed.`,
                onConfirm: () => onClearTable(table),
              },
            }),
          '#E74C3C',
        ),
      )
  } else if (table.status === 'blocked') {
    if (canCancel) actions.push(btn(<Unlock size={isMobile ? 16 : 14} />, 'Unblock Table', () => onToggleBlock(table, 'available'), '#2ECC71'))
  }

  if (isMobile) {
    return (
      <>
        <div
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, zIndex: 400, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)' }}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 401,
            background: '#161618',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '18px 18px 0 0',
            padding: '12px 16px',
            paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
            boxShadow: '0 -10px 40px rgba(0,0,0,0.6)',
            animation: 'slideUp 0.2s ease-out',
          }}
        >
          <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.2)', margin: '0 auto 12px' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.07)', marginBottom: 8 }}>
            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 16, fontWeight: 700, color: '#F0F0F0' }}>
              {table.label}
            </span>
            <span style={{ fontSize: 11, color: STATUS_COLORS[table.status], background: `${STATUS_COLORS[table.status]}20`, padding: '3px 8px', borderRadius: 12, fontWeight: 600 }}>
              {table.status.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {actions}
            <button
              onClick={onClose}
              style={{
                width: '100%',
                marginTop: 6,
                padding: '12px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                color: 'rgba(255,255,255,0.6)',
                fontSize: 14,
                fontWeight: 500,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                minHeight: 44,
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </>
    )
  }

  const POPUP_W = 200
  const estimatedH = 52 + actions.length * 38
  const popupLeft = (x === 0 && y === 0)
    ? Math.max(8, (window.innerWidth - POPUP_W) / 2)
    : Math.max(8, Math.min(x - POPUP_W / 2, window.innerWidth - POPUP_W - 8))
  const popupTop = (x === 0 && y === 0)
    ? Math.max(8, (window.innerHeight - estimatedH) / 2)
    : (y + 8 + estimatedH < window.innerHeight - 10 ? y + 8 : Math.max(8, y - estimatedH - 8))

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        left: popupLeft,
        top: popupTop,
        zIndex: 400,
        background: '#1A1A1C',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 10,
        padding: '6px',
        minWidth: POPUP_W,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ padding: '6px 10px 8px', borderBottom: '1px solid rgba(255,255,255,0.07)', marginBottom: 4 }}>
        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 14, fontWeight: 500, color: '#F0F0F0' }}>
          {table.label}
        </span>
        <span style={{ fontSize: 11, color: STATUS_COLORS[table.status], marginLeft: 8 }}>{table.status}</span>
      </div>
      {actions}
    </div>
  )
}

export function FloorPlan() {
  const { state, dispatch } = useApp()
  const { tables, zones } = state.layout
  const { editMode, selectedTableIds } = state.ui
  const canEdit = state.auth.role === 'manager'
  const isMobile = useIsMobile(900)
  const [mobileTab, setMobileTab] = useState('map')
  const [zoomMode, setZoomMode] = useState('fit')
  const [canvasWidth, setCanvasWidth] = useState(0)
  const [drag, setDrag] = useState(null)
  const [zoneDrag, setZoneDrag] = useState(null)
  const [shakingIds, setShakingIds] = useState([])
  const [popup, setPopup] = useState(null)
  const [canvasZoneEdit, setCanvasZoneEdit] = useState(null)
  const canvasRef = useRef(null)
  const dirtyTableIds = useRef(new Set())
  const dirtyZoneIds = useRef(new Set())

  const CONTENT_W = 960
  const CONTENT_H = 540

  useEffect(() => {
    if (!canvasRef.current) return
    const update = () => {
      if (canvasRef.current) {
        setCanvasWidth(canvasRef.current.clientWidth)
      }
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [mobileTab])

  const autoScale = (isMobile && zoomMode === 'fit' && canvasWidth > 0)
    ? Math.min(1, Math.max(0.35, (canvasWidth - 16) / CONTENT_W))
    : 1

  const { mapTableFromApi, mapZoneFromApi, mapReservationFromApi } = apiMappers

  useEffect(() => {
    setPopup(null)
  }, [state.ui.editMode])

  const patchTable = async (id, payload) => {
    const apiPayload = {
      ...payload,
      group_id: payload.groupId,
      zone_id: payload.zoneId,
    }
    delete apiPayload.groupId
    delete apiPayload.zoneId
    try {
      await api.patch(`/tables/${id}/`, apiPayload)
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handlePointerDown = useCallback(
    (e, table) => {
      if (!editMode) return
      e.preventDefault()
      e.stopPropagation()
      if (isMobile) {
        canvasRef.current.style.touchAction = 'none'
      }
      const rect = canvasRef.current.getBoundingClientRect()
      const pt = isMobile ? 64 : 10
      const curX = (e.clientX - rect.left) / autoScale
      const curY = (e.clientY - rect.top - pt) / autoScale
      setDrag({
        tableId: table.id,
        offX: curX - table.x,
        offY: curY - table.y,
        curX: table.x,
        curY: table.y,
      })
      canvasRef.current.setPointerCapture(e.pointerId)
    },
    [editMode, isMobile, autoScale],
  )

  const handlePointerMove = useCallback(
    (e) => {
      if (!drag) return
      const rect = canvasRef.current.getBoundingClientRect()
      const pt = isMobile ? 64 : 10
      const curX = (e.clientX - rect.left) / autoScale
      const curY = (e.clientY - rect.top - pt) / autoScale
      setDrag((d) => (d ? { ...d, curX: curX - d.offX, curY: curY - d.offY } : null))
    },
    [drag, autoScale, isMobile],
  )

  const handlePointerUp = useCallback(
    (e) => {
      if (!drag) return
      if (isMobile) {
        canvasRef.current.style.touchAction = 'auto'
      }
      const rect = canvasRef.current.getBoundingClientRect()
      const pt = isMobile ? 64 : 10
      const curX = (e.clientX - rect.left) / autoScale
      const curY = (e.clientY - rect.top - pt) / autoScale
      const rawX = curX - drag.offX
      const rawY = curY - drag.offY
      const snX = Math.max(20, Math.min(SNAP_V(rawX), CONTENT_W - 60))
      const snY = Math.max(20, Math.min(SNAP_V(rawY), CONTENT_H - 60))
      const moving = tables.find((t) => t.id === drag.tableId)
      if (!moving) { setDrag(null); return }
      const dim = TABLE_DIMS[moving.type]
      const collision = tables.find((o) => {
        if (o.id === drag.tableId) return false
        const od = TABLE_DIMS[o.type]
        const p = 0
        return snX - p < o.x + od.w + p && snX + dim.w + p > o.x - p && snY - p < o.y + od.h + p && snY + dim.h + p > o.y - p
      })
      if (collision) {
        setShakingIds((ids) => [...ids, collision.id])
        setTimeout(() => setShakingIds((ids) => ids.filter((id) => id !== collision.id)), 500)
        dispatch({ type: 'SHOW_TOAST', payload: { message: `Cannot place here — overlaps with ${collision.label}`, type: 'error' } })
      } else {
        dispatch({ type: 'MOVE_TABLE', payload: { id: drag.tableId, x: snX, y: snY } })
        dirtyTableIds.current.add(drag.tableId)
      }
      setDrag(null)
    },
    [drag, tables, dispatch, isMobile],
  )

  const handleSpawn = async (type, cap) => {
    const nums = tables.map((t) => parseInt(t.label.replace(/\D/g, ''))).filter((n) => !isNaN(n))
    const next = nums.length > 0 ? Math.max(...nums) + 1 : 1
    const payload = {
      label: `T${next}`,
      type,
      x: SNAP_V(80 + Math.random() * 200),
      y: SNAP_V(80 + Math.random() * 120),
      rotation: 0,
      capacity: cap,
      status: 'available',
      group_id: null,
      zone_id: null,
      notes: '',
    }
    try {
      const created = await api.post('/tables/', payload)
      dispatch({ type: 'ADD_TABLE', payload: mapTableFromApi(created) })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleAddZone = async () => {
    try {
      const created = await api.post('/zones/', { label: 'New Zone', color: '#1D3A5F', x: 80, y: 80, width: 200, height: 150 })
      dispatch({ type: 'ADD_ZONE', payload: mapZoneFromApi(created) })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleRenameZone = async (id, label) => {
    dispatch({ type: 'UPDATE_ZONE', payload: { id, label } })
    await patchZone(id, { label })
  }

  const handleRecolorZone = async (id, color) => {
    dispatch({ type: 'UPDATE_ZONE', payload: { id, color } })
    await patchZone(id, { color })
  }

  const patchZone = async (id, payload) => {
    try {
      await api.patch(`/zones/${id}/`, payload)
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleZonePointerDown = useCallback(
    (e, zoneId, handle) => {
      if (!editMode) return
      e.preventDefault()
      e.stopPropagation()
      if (isMobile) {
        canvasRef.current.style.touchAction = 'none'
      }
      const zone = zones.find((z) => z.id === zoneId)
      if (!zone) return
      const rect = canvasRef.current.getBoundingClientRect()
      setZoneDrag({
        zoneId,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        origX: zone.x,
        origY: zone.y,
        origW: zone.width,
        origH: zone.height,
      })
      canvasRef.current.setPointerCapture(e.pointerId)
    },
    [editMode, zones, isMobile],
  )

  const handleZoneMove = useCallback(
    (e) => {
      if (!zoneDrag) return
      const zone = zones.find((z) => z.id === zoneDrag.zoneId)
      if (!zone) return
      const dx = (e.clientX - zoneDrag.startX) / autoScale
      const dy = (e.clientY - zoneDrag.startY) / autoScale
      let newX = zoneDrag.origX
      let newY = zoneDrag.origY
      let newW = zoneDrag.origW
      let newH = zoneDrag.origH

      if (zoneDrag.handle === 'move') {
        newX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        newY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
      } else if (zoneDrag.handle === 'se') {
        newW = Math.max(60, SNAP_V(zoneDrag.origW + dx))
        newH = Math.max(60, SNAP_V(zoneDrag.origH + dy))
      } else if (zoneDrag.handle === 'ne') {
        newW = Math.max(60, SNAP_V(zoneDrag.origW + dx))
        newY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
        newH = Math.max(60, SNAP_V(zoneDrag.origH - dy))
      } else if (zoneDrag.handle === 'sw') {
        newX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        newH = Math.max(60, SNAP_V(zoneDrag.origH + dy))
        newW = Math.max(60, SNAP_V(zoneDrag.origW - dx))
      } else if (zoneDrag.handle === 'nw') {
        newX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        newY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
        newW = Math.max(60, SNAP_V(zoneDrag.origW - dx))
        newH = Math.max(60, SNAP_V(zoneDrag.origH - dy))
      }

      dispatch({
        type: 'UPDATE_ZONE',
        payload: { id: zoneDrag.zoneId, x: Math.round(newX), y: Math.round(newY), width: Math.round(newW), height: Math.round(newH) },
      })
    },
    [zoneDrag, zones, dispatch, autoScale],
  )

  const handleZoneUp = useCallback(
    (e) => {
      if (!zoneDrag) return
      if (isMobile) {
        canvasRef.current.style.touchAction = 'auto'
      }
      const zone = zones.find((z) => z.id === zoneDrag.zoneId)
      if (!zone) {
        setZoneDrag(null)
        return
      }

      const dx = (e.clientX - zoneDrag.startX) / autoScale
      const dy = (e.clientY - zoneDrag.startY) / autoScale
      let finalX = zoneDrag.origX
      let finalY = zoneDrag.origY
      let finalW = zoneDrag.origW
      let finalH = zoneDrag.origH

      if (zoneDrag.handle === 'move') {
        finalX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        finalY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
      } else if (zoneDrag.handle === 'se') {
        finalW = Math.max(60, SNAP_V(zoneDrag.origW + dx))
        finalH = Math.max(60, SNAP_V(zoneDrag.origH + dy))
      } else if (zoneDrag.handle === 'ne') {
        finalW = Math.max(60, SNAP_V(zoneDrag.origW + dx))
        finalY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
        finalH = Math.max(60, SNAP_V(zoneDrag.origH - dy))
      } else if (zoneDrag.handle === 'sw') {
        finalX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        finalH = Math.max(60, SNAP_V(zoneDrag.origH + dy))
        finalW = Math.max(60, SNAP_V(zoneDrag.origW - dx))
      } else if (zoneDrag.handle === 'nw') {
        finalX = SNAP_V(Math.max(0, zoneDrag.origX + dx))
        finalY = SNAP_V(Math.max(0, zoneDrag.origY + dy))
        finalW = Math.max(60, SNAP_V(zoneDrag.origW - dx))
        finalH = Math.max(60, SNAP_V(zoneDrag.origH - dy))
      }

      dirtyZoneIds.current.add(zone.id)
      patchZone(zone.id, { x: Math.round(finalX), y: Math.round(finalY), width: Math.round(finalW), height: Math.round(finalH) })
      setZoneDrag(null)
    },
    [zoneDrag, zones, isMobile],
  )

  const handleToggleBlock = async (table, status) => {
    dispatch({ type: 'SET_TABLE_STATUS', payload: { id: table.id, status } })
    await patchTable(table.id, { status })
  }

  const handleSeatWalkIn = async (table) => {
    const now = new Date()
    const startTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const endTime = computeEndTime(startTime, state.meta.slotDuration)
    try {
      const res = await api.post('/reservations/', {
        guest_name: 'Walk-in',
        party_size: 1,
        table_ids: [table.id],
        date: TODAY,
        start_time: startTime,
        end_time: endTime,
        status: 'seated',
      })
      const mapped = mapReservationFromApi(res)
      dispatch({ type: 'ADD_RESERVATION', payload: mapped })
      dispatch({ type: 'SET_TABLE_STATUS', payload: { id: table.id, status: 'occupied' } })
      dispatch({ type: 'SHOW_TOAST', payload: { message: `Walk-in seated at ${table.label}`, type: 'success' } })
      await patchTable(table.id, { status: 'occupied' })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleSeatReservation = async (res) => {
    try {
      const updated = await api.post(`/reservations/${res.id}/seat/`, {})
      const mapped = mapReservationFromApi(updated)
      dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
      mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'occupied' } }))
      dispatch({ type: 'SHOW_TOAST', payload: { message: `${res.guestName} seated`, type: 'success' } })
      // backend /seat/ already updates table status server-side; no patchTable needed
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleCancelReservation = async (res, reason) => {
    try {
      const updated = await api.post(`/reservations/${res.id}/cancel/`, { cancel_reason: reason ?? 'other' })
      const mapped = apiMappers.mapReservationFromApi(updated)
      dispatch({ type: 'UPDATE_RESERVATION', payload: mapped })
      mapped.tableIds.forEach((id) => dispatch({ type: 'SET_TABLE_STATUS', payload: { id, status: 'available' } }))
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Reservation cancelled', type: 'warning' } })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleClearTable = async (table) => {
    dispatch({ type: 'CLEAR_TABLE', payload: table.id })
    try {
      await api.post(`/tables/${table.id}/clear/`, {})
      dispatch({ type: 'SHOW_TOAST', payload: { message: `${table.label} cleared`, type: 'success' } })
      // /clear/ endpoint handles table status server-side; no patchTable needed
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const handleMerge = async () => {
    const groupId = 'grp_' + nanoid(6)
    dispatch({ type: 'MERGE_TABLES', payload: { tableIds: selectedTableIds, groupId } })
    dispatch({ type: 'SHOW_TOAST', payload: { message: 'Tables merged', type: 'success' } })
    await Promise.all(selectedTableIds.map((id) => patchTable(id, { groupId })))
  }

  const handleUnmerge = async (groupId) => {
    dispatch({ type: 'UNMERGE_TABLES', payload: groupId })
    await Promise.all(
      tables.filter((t) => t.groupId === groupId).map((t) => patchTable(t.id, { groupId: null })),
    )
  }

  const handleDeleteTable = async (tableId) => {
    dispatch({ type: 'CLEAR_SELECTION' })
    try {
      await api.delete(`/tables/${tableId}/`)
      dispatch({ type: 'DELETE_TABLE', payload: tableId })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const confirmDeleteTable = (tableId) => {
    const table = tables.find((t) => t.id === tableId)
    dispatch({
      type: 'SHOW_CONFIRM',
      payload: {
        title: 'Remove Table',
        message: `Remove ${table?.label ?? 'this table'}?`,
        onConfirm: () => handleDeleteTable(tableId),
      },
    })
  }

  const handleDeleteZone = async (zoneId) => {
    try {
      await api.delete(`/zones/${zoneId}/`)
      dispatch({ type: 'DELETE_ZONE', payload: zoneId })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const confirmDeleteZone = (zoneId) => {
    const zone = zones.find((z) => z.id === zoneId)
    dispatch({
      type: 'SHOW_CONFIRM',
      payload: {
        title: 'Remove Zone',
        message: `Remove ${zone?.label ?? 'this zone'}?`,
        onConfirm: () => handleDeleteZone(zoneId),
      },
    })
  }

  const handleSaveLayout = async () => {
    const ids = Array.from(dirtyTableIds.current)
    dirtyTableIds.current.clear()
    dispatch({ type: 'SAVE_LAYOUT' })
    if (ids.length === 0) {
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Layout saved', type: 'success' } })
      return
    }
    const byId = new Map(tables.map((t) => [t.id, t]))
    try {
      await Promise.all(
        ids.map((id) => {
          const table = byId.get(id)
          if (!table) return null
          return patchTable(id, { x: table.x, y: table.y, rotation: table.rotation, groupId: table.groupId, zoneId: table.zoneId })
        }),
      )
      dispatch({ type: 'SHOW_TOAST', payload: { message: 'Layout saved', type: 'success' } })
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  const savedAgo = state.layout.savedAt
    ? (() => {
      const d = Math.floor((Date.now() - new Date(state.layout.savedAt).getTime()) / 60000)
      return d === 0 ? 'just now' : `${d} min ago`
    })()
    : null

  const popupTable = popup ? tables.find((t) => t.id === popup.tableId) : null

  return (
    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {/* Floating Controls Bar */}
      <div style={{
        position: 'fixed',
        top: isMobile ? 66 : 64,
        left: isMobile ? 10 : 20,
        right: isMobile ? 10 : 'auto',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pointerEvents: 'none',
      }}>
        {/* Left: Mode toggle */}
        {canEdit && (
          <div style={{
            display: 'flex',
            background: '#161618',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)',
            overflow: 'hidden',
            boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            pointerEvents: 'auto',
          }}>
            {[
              { active: !editMode, label: 'Live', icon: <Eye size={13} />, toggle: editMode },
              { active: editMode, label: 'Edit', icon: <Pencil size={13} />, toggle: !editMode },
            ].map((b) => (
              <button
                key={b.label}
                onClick={() => {
                  if (b.toggle) dispatch({ type: 'TOGGLE_EDIT_MODE' })
                }}
                style={{
                  padding: isMobile ? '6px 12px' : '7px 14px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 500,
                  fontFamily: "'DM Sans',sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: b.active ? '#E8A045' : 'transparent',
                  color: b.active ? '#0D0D0F' : 'rgba(255,255,255,0.45)',
                  transition: 'all 0.1s',
                  minHeight: isMobile ? 36 : 'auto',
                }}
              >
                {b.icon}
                {b.label}
              </button>
            ))}
          </div>
        )}

        {/* Right: Mobile View Toggle (Map vs Tables/Tools) */}
        {isMobile && (
          <div style={{
            display: 'flex',
            background: '#161618',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)',
            overflow: 'hidden',
            boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            pointerEvents: 'auto',
            marginLeft: 'auto',
            gap: 0,
          }}>
            {mobileTab === 'map' && (
              <button
                onClick={() => setZoomMode((m) => (m === 'fit' ? '100' : 'fit'))}
                title="Toggle map fit vs 1:1 view"
                style={{
                  padding: '6px 10px',
                  border: 'none',
                  borderRight: '1px solid rgba(255,255,255,0.1)',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  fontFamily: "'DM Sans', sans-serif",
                  background: 'transparent',
                  color: '#3B8BD4',
                  minHeight: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {zoomMode === 'fit' ? <ZoomIn size={12} /> : <Maximize2 size={12} />}
                <span>{zoomMode === 'fit' ? '100%' : 'Fit'}</span>
              </button>
            )}
            <button
              onClick={() => setMobileTab('map')}
              style={{
                padding: '6px 11px',
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 500,
                fontFamily: "'DM Sans', sans-serif",
                background: mobileTab === 'map' ? '#E8A045' : 'transparent',
                color: mobileTab === 'map' ? '#0D0D0F' : 'rgba(255,255,255,0.6)',
                minHeight: 36,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <MapIcon size={12} />
              <span>Map</span>
            </button>
            <button
              onClick={() => setMobileTab('sidebar')}
              style={{
                padding: '6px 11px',
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 500,
                fontFamily: "'DM Sans', sans-serif",
                background: mobileTab === 'sidebar' ? '#E8A045' : 'transparent',
                color: mobileTab === 'sidebar' ? '#0D0D0F' : 'rgba(255,255,255,0.6)',
                minHeight: 36,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <LayoutGrid size={12} />
              <span>{editMode ? 'Tools' : `Tables (${tables.length})`}</span>
            </button>
          </div>
        )}
      </div>

      <div
        ref={canvasRef}
        style={{
          display: isMobile && mobileTab !== 'map' ? 'none' : 'block',
          flex: 1,
          height: '100%',
          width: '100%',
          background: '#0A1628',
          backgroundImage:
            'linear-gradient(rgba(56,139,255,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(56,139,255,0.06) 1px,transparent 1px)',
          backgroundSize: '40px 40px',
          position: 'relative',
          overflowX: autoScale < 1 ? 'hidden' : 'auto',
          overflowY: 'auto',
          cursor: drag ? 'grabbing' : 'default',
          touchAction: 'auto',
          paddingTop: isMobile ? 64 : 10,
        }}
        onPointerMove={(e) => {
          handlePointerMove(e)
          handleZoneMove(e)
        }}
        onPointerUp={(e) => {
          handlePointerUp(e)
          handleZoneUp(e)
        }}
        onClick={() => {
          setPopup(null)
          dispatch({ type: 'CLEAR_SELECTION' })
        }}
      >
        <div
          style={{
            width: autoScale !== 1 ? `${Math.round(CONTENT_W * autoScale)}px` : `${CONTENT_W}px`,
            height: autoScale !== 1 ? `${Math.round(CONTENT_H * autoScale)}px` : `${CONTENT_H}px`,
            position: 'relative',
            margin: isMobile ? '8px auto 20px' : '10px 0 0 10px',
            overflow: 'visible',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: CONTENT_W,
              height: CONTENT_H,
              transform: autoScale !== 1 ? `scale(${autoScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            {zones.map((zone) => (
          <div
            key={zone.id}
            style={{
              position: 'absolute',
              left: zone.x,
              top: zone.y,
              width: zone.width,
              height: zone.height,
              background: zone.color + '20',
              border: `1px dashed ${zone.color}55`,
              borderRadius: 8,
              pointerEvents: editMode ? 'auto' : 'none',
              cursor: editMode ? 'move' : 'default',
            }}
            onPointerDown={(e) => handleZonePointerDown(e, zone.id, 'move')}
          >
            {editMode && canvasZoneEdit?.id === zone.id ? (
              <input
                value={canvasZoneEdit.label}
                onChange={(e) => setCanvasZoneEdit((v) => ({ ...v, label: e.target.value }))}
                onBlur={() => {
                  const trimmed = canvasZoneEdit.label.trim()
                  if (trimmed) handleRenameZone(zone.id, trimmed)
                  setCanvasZoneEdit(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
                  if (e.key === 'Escape') setCanvasZoneEdit(null)
                }}
                autoFocus
                maxLength={40}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  position: 'absolute', top: 3, left: 6,
                  background: 'rgba(13,13,15,0.85)', border: `1px solid ${zone.color}`,
                  borderRadius: 4, padding: '2px 6px', color: '#F0F0F0',
                  fontSize: 11, fontFamily: "'DM Sans',sans-serif", outline: 'none',
                  width: Math.min(zone.width - 20, 140),
                }}
              />
            ) : (
              <span
                onDoubleClick={editMode ? (e) => { e.stopPropagation(); setCanvasZoneEdit({ id: zone.id, label: zone.label }) } : undefined}
                title={editMode ? 'Double-click to rename' : undefined}
                style={{ position: 'absolute', top: 5, left: 8, fontSize: 11, fontWeight: 300, color: zone.color + 'BB', pointerEvents: editMode ? 'auto' : 'none', cursor: editMode ? 'text' : 'default' }}
              >
                {zone.label}
              </span>
            )}
            {editMode && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    bottom: -4,
                    right: -4,
                    width: 12,
                    height: 12,
                    background: zone.color,
                    border: '2px solid #0A1628',
                    borderRadius: '50%',
                    cursor: 'nwse-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={(e) => handleZonePointerDown(e, zone.id, 'se')}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    width: 12,
                    height: 12,
                    background: zone.color,
                    border: '2px solid #0A1628',
                    borderRadius: '50%',
                    cursor: 'nesw-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={(e) => handleZonePointerDown(e, zone.id, 'ne')}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: -4,
                    left: -4,
                    width: 12,
                    height: 12,
                    background: zone.color,
                    border: '2px solid #0A1628',
                    borderRadius: '50%',
                    cursor: 'nesw-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={(e) => handleZonePointerDown(e, zone.id, 'sw')}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: -4,
                    left: -4,
                    width: 12,
                    height: 12,
                    background: zone.color,
                    border: '2px solid #0A1628',
                    borderRadius: '50%',
                    cursor: 'nwse-resize',
                    zIndex: 10,
                  }}
                  onPointerDown={(e) => handleZonePointerDown(e, zone.id, 'nw')}
                />
              </>
            )}
          </div>
        ))}
        <GroupConnectors tables={tables} />
        {tables.map((table) => {
          const isDragging = drag?.tableId === table.id
          const displayTable = isDragging ? { ...table, x: drag.curX, y: drag.curY } : table
          return (
            <TableCard
              key={table.id}
              table={displayTable}
              dragging={isDragging}
              selected={selectedTableIds.includes(table.id)}
              shaking={shakingIds.includes(table.id)}
              editMode={editMode}
              onPointerDown={(e) => {
                if (e.shiftKey && editMode) {
                  e.stopPropagation()
                  dispatch({ type: 'SELECT_TABLE', payload: table.id })
                } else {
                  handlePointerDown(e, table)
                }
              }}
              onClickLive={(e) => {
                e.stopPropagation()
                const rect = e.currentTarget.getBoundingClientRect()
                setPopup({ tableId: table.id, x: rect.left + rect.width / 2, y: rect.bottom })
              }}
            />
          )
        })}
        {tables.length === 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              color: 'rgba(56,139,255,0.35)',
            }}
          >
            <LayoutGrid size={48} style={{ opacity: 0.3 }} />
            <p style={{ fontWeight: 300, fontSize: 16 }}>No tables on canvas</p>
            <p style={{ fontSize: 13, opacity: 0.6 }}>Switch to Edit Mode and add your first table</p>
          </div>
        )}
          </div>
        </div>

        {editMode && (!isMobile || !state.ui.drawerOpen) && (
          <div
            style={{
              position: 'fixed',
              bottom: isMobile ? 90 : 56,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: 6,
              background: '#161618',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 10,
              padding: '8px 10px',
              alignItems: 'center',
              zIndex: 300,
              pointerEvents: 'auto',
            }}
          >
            <ToolBtn icon={<Undo2 size={14} />} label="Undo" onClick={() => dispatch({ type: 'UNDO' })} disabled={state.layout.historyIndex <= 0} />
            <ToolBtn icon={<Redo2 size={14} />} label="Redo" onClick={() => dispatch({ type: 'REDO' })} disabled={state.layout.historyIndex >= state.layout.history.length - 1} />
            <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.1)' }} />
            {selectedTableIds.length >= 2 && <ToolBtn icon={<GitMerge size={14} />} label="Merge" onClick={handleMerge} accent />}
            {selectedTableIds.length === 1 &&
              (() => {
                const sel = tables.find((t) => t.id === selectedTableIds[0])
                return sel?.groupId ? <ToolBtn icon={<GitMerge size={14} />} label="Unmerge" onClick={() => handleUnmerge(sel.groupId)} /> : null
              })()}
            {selectedTableIds.length === 1 && state.auth.role === 'manager' && (
              <ToolBtn
                icon={<Trash2 size={14} />}
                label="Remove"
                onClick={() => confirmDeleteTable(selectedTableIds[0])}
                danger
              />
            )}
            <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.1)' }} />
            <ToolBtn icon={<Save size={14} />} label="Save Layout" onClick={handleSaveLayout} accent />
            {savedAgo && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>Saved {savedAgo}</span>}
          </div>
        )}
      </div>

      <div style={{
        display: isMobile && mobileTab !== 'sidebar' ? 'none' : 'flex',
        width: isMobile ? '100%' : 220,
        height: '100%',
        background: '#161618',
        borderLeft: isMobile ? 'none' : '1px solid rgba(255,255,255,0.07)',
        flexDirection: 'column',
        overflow: 'hidden',
        paddingTop: isMobile ? 54 : 0,
      }}>
        {editMode ? (
          <EditSidebar tables={tables} onSpawn={handleSpawn} onAddZone={handleAddZone} zones={zones} onDeleteTable={confirmDeleteTable} onDeleteZone={confirmDeleteZone} onRenameZone={handleRenameZone} onRecolorZone={handleRecolorZone} />
        ) : (
          <LiveSidebar
            tables={tables}
            reservations={state.reservations}
            orders={state.orders}
            zones={zones}
            onSelectTable={(table) => setPopup({ tableId: table.id, x: 0, y: 0 })}
            isMobile={isMobile}
          />
        )}
      </div>

      {popupTable && popup && (
        <TablePopup
          table={popupTable}
          x={popup.x}
          y={popup.y}
          onClose={() => setPopup(null)}
          state={state}
          onSeatWalkIn={handleSeatWalkIn}
          onSeatReservation={handleSeatReservation}
          onCancelReservation={handleCancelReservation}
          onToggleBlock={handleToggleBlock}
          onClearTable={handleClearTable}
          isMobile={isMobile}
        />
      )}

      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`}</style>
    </div>
  )
}
