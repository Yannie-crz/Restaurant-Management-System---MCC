const STORE_KEY = '_rms_mock_db'
const ID_KEY = '_rms_mock_id'

function nextId() {
  const cur = parseInt(localStorage.getItem(ID_KEY) ?? '100', 10) || 100
  const next = cur + 1
  localStorage.setItem(ID_KEY, String(next))
  return next
}

const DEFAULT_DB = {
  tables: [],
  zones: [],
  reservations: [],
  menu: [],
  categories: [],
  orders: [],
  meta: [{
    id: 1,
    restaurant_name: 'MCC Restaurant',
    currency: '₱',
    open_time: '10:00:00',
    close_time: '23:00:00',
    slot_duration: 90,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }],
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) return { ...DEFAULT_DB, ...JSON.parse(raw) }
  } catch {}
  return { ...DEFAULT_DB, meta: [{ ...DEFAULT_DB.meta[0] }] }
}

function persist(db) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)) } catch {}
}

function apiErr(status, detail) {
  return Object.assign(new Error(detail), { status, data: { detail } })
}

function basePath(path) {
  return path.split('?')[0]
}

function qp(path) {
  return new URLSearchParams(path.includes('?') ? path.split('?')[1] : '')
}

export async function mockRequest(method, path, body) {
  const db = load()
  const bp = basePath(path)

  // ─── Auth ──────────────────────────────────────────────────────────────────
  if (method === 'POST' && bp === '/auth/login/') {
    const pin = String(body?.pin ?? '')
    if (!/^\d{4,6}$/.test(pin)) throw apiErr(401, 'Invalid PIN')
    // PIN 1234 → manager, PIN 5678 → waiter, anything else → manager
    const role = pin === '5678' ? 'waiter' : 'manager'
    return { access: 'mock-access-token', refresh: 'mock-refresh-token', user: { id: 1, role } }
  }
  if (method === 'POST' && bp === '/auth/logout/') return null
  if (method === 'POST' && bp === '/auth/token/refresh/') {
    return { access: 'mock-access-token' }
  }

  // ─── Meta ──────────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/meta/') return db.meta
  if (method === 'POST' && bp === '/meta/') {
    const item = { ...body, id: nextId() }
    db.meta = [item]
    persist(db)
    return item
  }
  const metaId = bp.match(/^\/meta\/(\d+)\/$/)?.[1]
  if (metaId) {
    const id = parseInt(metaId)
    if (method === 'PATCH') {
      db.meta = db.meta.map(m => m.id === id ? { ...m, ...body } : m)
      persist(db)
      return db.meta.find(m => m.id === id) ?? null
    }
  }

  // ─── Tables ────────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/tables/') return db.tables
  if (method === 'POST' && bp === '/tables/') {
    const item = { ...body, id: nextId() }
    db.tables.push(item)
    persist(db)
    return item
  }
  const tableClearId = bp.match(/^\/tables\/(\d+)\/clear\/$/)?.[1]
  if (method === 'POST' && tableClearId) {
    const id = parseInt(tableClearId)
    db.tables = db.tables.map(t => t.id === id ? { ...t, status: 'available' } : t)
    db.orders = db.orders.map(o =>
      o.table === id && ['open', 'sent', 'preparing', 'ready'].includes(o.status)
        ? { ...o, status: 'closed', served_at: new Date().toISOString() }
        : o
    )
    db.reservations = db.reservations.map(r =>
      (r.table_ids ?? []).includes(id) && (r.status === 'seated' || r.status === 'upcoming')
        ? { ...r, status: 'completed' }
        : r
    )
    persist(db)
    return db.tables.find(t => t.id === id) ?? null
  }
  const tableId = bp.match(/^\/tables\/(\d+)\/$/)?.[1]
  if (tableId) {
    const id = parseInt(tableId)
    if (method === 'PATCH') {
      db.tables = db.tables.map(t => t.id === id ? { ...t, ...body } : t)
      persist(db)
      return db.tables.find(t => t.id === id) ?? null
    }
    if (method === 'DELETE') {
      db.tables = db.tables.filter(t => t.id !== id)
      persist(db)
      return null
    }
  }

  // ─── Zones ─────────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/zones/') return db.zones
  if (method === 'POST' && bp === '/zones/') {
    const item = { ...body, id: nextId() }
    db.zones.push(item)
    persist(db)
    return item
  }
  const zoneId = bp.match(/^\/zones\/(\d+)\/$/)?.[1]
  if (zoneId) {
    const id = parseInt(zoneId)
    if (method === 'PATCH') {
      db.zones = db.zones.map(z => z.id === id ? { ...z, ...body } : z)
      persist(db)
      return db.zones.find(z => z.id === id) ?? null
    }
    if (method === 'DELETE') {
      db.zones = db.zones.filter(z => z.id !== id)
      persist(db)
      return null
    }
  }

  // ─── Reservations ──────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/reservations/') return db.reservations
  if (method === 'POST' && bp === '/reservations/') {
    const item = { ...body, id: nextId(), created_at: new Date().toISOString(), created_by: 1 }
    db.reservations.push(item)
    persist(db)
    return item
  }
  const resSeatId = bp.match(/^\/reservations\/(\d+)\/seat\/$/)?.[1]
  if (method === 'POST' && resSeatId) {
    const id = parseInt(resSeatId)
    db.reservations = db.reservations.map(r => r.id === id ? { ...r, status: 'seated' } : r)
    const res = db.reservations.find(r => r.id === id)
    if (res?.table_ids) {
      db.tables = db.tables.map(t =>
        res.table_ids.includes(t.id) ? { ...t, status: 'occupied' } : t
      )
    }
    persist(db)
    return res ?? null
  }
  const resCancelId = bp.match(/^\/reservations\/(\d+)\/cancel\/$/)?.[1]
  if (method === 'POST' && resCancelId) {
    const id = parseInt(resCancelId)
    db.reservations = db.reservations.map(r =>
      r.id === id ? { ...r, status: 'cancelled', cancel_reason: body?.cancel_reason ?? 'other' } : r
    )
    persist(db)
    return db.reservations.find(r => r.id === id) ?? null
  }
  const resNoShowId = bp.match(/^\/reservations\/(\d+)\/no_show\/$/)?.[1]
  if (method === 'POST' && resNoShowId) {
    const id = parseInt(resNoShowId)
    db.reservations = db.reservations.map(r => r.id === id ? { ...r, status: 'no-show' } : r)
    persist(db)
    return db.reservations.find(r => r.id === id) ?? null
  }
  const resId = bp.match(/^\/reservations\/(\d+)\/$/)?.[1]
  if (resId) {
    const id = parseInt(resId)
    if (method === 'PATCH') {
      db.reservations = db.reservations.map(r => r.id === id ? { ...r, ...body } : r)
      persist(db)
      return db.reservations.find(r => r.id === id) ?? null
    }
  }

  // ─── Categories ────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/categories/') return db.categories
  if (method === 'POST' && bp === '/categories/') {
    const item = { ...body, id: nextId() }
    db.categories.push(item)
    persist(db)
    return item
  }
  const catId = bp.match(/^\/categories\/(\d+)\/$/)?.[1]
  if (catId) {
    const id = parseInt(catId)
    if (method === 'PATCH') {
      db.categories = db.categories.map(c => c.id === id ? { ...c, ...body } : c)
      persist(db)
      return db.categories.find(c => c.id === id) ?? null
    }
    if (method === 'DELETE') {
      db.categories = db.categories.filter(c => c.id !== id)
      persist(db)
      return null
    }
  }

  // ─── Menu Items ────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/menu/') return db.menu
  if (method === 'POST' && bp === '/menu/') {
    const item = { ...body, id: nextId() }
    db.menu.push(item)
    persist(db)
    return item
  }
  const menuId = bp.match(/^\/menu\/(\d+)\/$/)?.[1]
  if (menuId) {
    const id = parseInt(menuId)
    if (method === 'PATCH') {
      db.menu = db.menu.map(i => i.id === id ? { ...i, ...body } : i)
      persist(db)
      return db.menu.find(i => i.id === id) ?? null
    }
    if (method === 'DELETE') {
      db.menu = db.menu.filter(i => i.id !== id)
      persist(db)
      return null
    }
  }

  // ─── Orders ────────────────────────────────────────────────────────────────
  if (method === 'GET' && bp === '/orders/') {
    const statusParam = qp(path).get('status')
    if (statusParam) {
      const statuses = statusParam.split(',')
      return db.orders.filter(o => statuses.includes(o.status))
    }
    return db.orders
  }
  if (method === 'POST' && bp === '/orders/') {
    const item = { ...body, id: nextId(), created_at: new Date().toISOString() }
    db.orders.push(item)
    persist(db)
    return item
  }
  const orderKitchenId = bp.match(/^\/orders\/(\d+)\/send_to_kitchen\/$/)?.[1]
  if (method === 'POST' && orderKitchenId) {
    const id = parseInt(orderKitchenId)
    db.orders = db.orders.map(o =>
      o.id === id ? { ...o, status: 'sent', sent_at: new Date().toISOString() } : o
    )
    persist(db)
    return db.orders.find(o => o.id === id) ?? null
  }
  const orderAdvanceId = bp.match(/^\/orders\/(\d+)\/advance_status\/$/)?.[1]
  if (method === 'POST' && orderAdvanceId) {
    const id = parseInt(orderAdvanceId)
    const NEXT = { sent: 'preparing', preparing: 'ready', ready: 'served', served: 'closed' }
    db.orders = db.orders.map(o =>
      o.id === id ? { ...o, status: NEXT[o.status] ?? o.status } : o
    )
    persist(db)
    return db.orders.find(o => o.id === id) ?? null
  }
  const orderId = bp.match(/^\/orders\/(\d+)\/$/)?.[1]
  if (orderId) {
    const id = parseInt(orderId)
    if (method === 'PATCH') {
      db.orders = db.orders.map(o => o.id === id ? { ...o, ...body } : o)
      persist(db)
      return db.orders.find(o => o.id === id) ?? null
    }
  }

  throw apiErr(404, `No mock handler: ${method} ${path}`)
}

export async function mockDownloadBlob(path) {
  const db = load()
  const params = qp(path)
  const start = params.get('start')
  const end = params.get('end')
  let rows = db.reservations
  if (start) rows = rows.filter(r => r.date >= start)
  if (end) rows = rows.filter(r => r.date <= end)
  const header = 'id,guest_name,guest_phone,party_size,date,start_time,end_time,status\n'
  const csv = header + rows.map(r =>
    [r.id, `"${(r.guest_name ?? '').replace(/"/g, '""')}"`, r.guest_phone ?? '', r.party_size, r.date, r.start_time, r.end_time, r.status].join(',')
  ).join('\n')
  return new Blob([csv], { type: 'text/csv' })
}
