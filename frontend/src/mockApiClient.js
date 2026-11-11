const STORE_KEY = '_rms_mock_db'
const ID_KEY = '_rms_mock_id'

function nextId() {
  const cur = parseInt(localStorage.getItem(ID_KEY) ?? '100', 10) || 100
  const next = cur + 1
  localStorage.setItem(ID_KEY, String(next))
  return next
}

const DEFAULT_ZONES = [
  { id: 1, label: 'Indoor', color: '#1D3A5F', x: 80, y: 80, width: 400, height: 380 },
  { id: 2, label: 'Outdoor (Terrace)', color: '#1D3A2A', x: 460, y: 80, width: 180, height: 200 },
  { id: 3, label: 'Cottage Area', color: '#3A2A1D', x: 460, y: 300, width: 200, height: 220 },
]

const DEFAULT_TABLES = [
  { id: 1, label: 'T1', type: 'round4', x: 120, y: 100, rotation: 0, capacity: 4, status: 'available', zone_id: 1, notes: '' },
  { id: 2, label: 'T2', type: 'round4', x: 240, y: 100, rotation: 0, capacity: 4, status: 'available', zone_id: 1, notes: '' },
  { id: 3, label: 'T3', type: 'rect4', x: 380, y: 100, rotation: 0, capacity: 4, status: 'available', zone_id: 1, notes: '' },
  { id: 4, label: 'T4', type: 'rect4', x: 120, y: 240, rotation: 0, capacity: 4, status: 'available', zone_id: 1, notes: '' },
  { id: 5, label: 'T5', type: 'rect8', x: 280, y: 220, rotation: 0, capacity: 8, status: 'available', zone_id: 1, notes: '' },
  { id: 6, label: 'T6', type: 'banquet12', x: 100, y: 380, rotation: 0, capacity: 12, status: 'available', zone_id: 1, notes: '' },
  { id: 7, label: 'T7', type: 'round2', x: 480, y: 200, rotation: 0, capacity: 2, status: 'available', zone_id: 2, notes: '' },
  { id: 8, label: 'T8', type: 'cottage', x: 500, y: 340, rotation: 0, capacity: 8, status: 'available', zone_id: 3, notes: '' },
]

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Starters', icon: '', visible: true, order: 0 },
  { id: 2, name: 'Mains', icon: '', visible: true, order: 1 },
  { id: 3, name: 'Seafood', icon: '', visible: true, order: 2 },
  { id: 4, name: 'Desserts', icon: '', visible: true, order: 3 },
  { id: 5, name: 'Drinks', icon: '', visible: true, order: 4 },
]

const DEFAULT_MENU = [
  { id: 1, category: 1, name: 'Lumpia Shanghai', description: 'Crispy spring rolls with pork and vegetables', price: 18000, tags: [], available: true, image_url: '' },
  { id: 2, category: 1, name: 'Kare-kare Bites', description: 'Crispy pork belly bites with peanut glaze', price: 22000, tags: ['nuts'], available: true, image_url: '' },
  { id: 3, category: 1, name: 'Sinigang Soup', description: 'Tamarind sour broth cup', price: 16000, tags: [], available: true, image_url: '' },
  { id: 4, category: 2, name: 'Crispy Pata', description: 'Deep-fried pork knuckles with dipping sauces', price: 68000, tags: [], available: true, image_url: '' },
  { id: 5, category: 2, name: 'Lechon Kawali', description: 'Pan-roasted crispy pork belly slices', price: 45000, tags: [], available: true, image_url: '' },
  { id: 6, category: 2, name: 'Sinigang na Baboy', description: 'Pork belly in sour tamarind broth with vegetables', price: 38000, tags: [], available: true, image_url: '' },
  { id: 7, category: 2, name: 'Kare-kare', description: 'Rich oxtail stew in rich peanut sauce', price: 52000, tags: ['nuts'], available: true, image_url: '' },
  { id: 8, category: 2, name: 'Chicken Adobo', description: 'Braised chicken in soy-vinegar garlic sauce', price: 32000, tags: [], available: true, image_url: '' },
  { id: 9, category: 3, name: 'Grilled Tanigue', description: 'Seared kingfish steak with calamansi butter', price: 48000, tags: ['shellfish'], available: true, image_url: '' },
  { id: 10, category: 3, name: 'Sugpo sa Gata', description: 'Jumbo tiger prawns in spiced coconut cream', price: 58000, tags: ['shellfish', 'dairy'], available: true, image_url: '' },
  { id: 11, category: 3, name: 'Pinangat', description: 'Taro leaves filled with seafood in coconut milk', price: 36000, tags: ['shellfish'], available: true, image_url: '' },
  { id: 12, category: 4, name: 'Halo-halo Special', description: 'Shaved ice dessert with ube, leche flan & jellies', price: 18000, tags: ['dairy'], available: true, image_url: '' },
  { id: 13, category: 4, name: 'Leche Flan', description: 'Traditional rich caramel egg custard', price: 12000, tags: ['dairy'], available: true, image_url: '' },
  { id: 14, category: 4, name: 'Buko Pandan', description: 'Young coconut strips with pandan jelly in sweet cream', price: 14000, tags: ['dairy'], available: true, image_url: '' },
  { id: 15, category: 5, name: 'San Miguel Beer', description: 'Chilled local craft lager', price: 8500, tags: [], available: true, image_url: '' },
  { id: 16, category: 5, name: 'Calamansi Juice', description: 'Freshly squeezed Philippine lime juice', price: 6500, tags: [], available: true, image_url: '' },
  { id: 17, category: 5, name: 'Iced Tea House Blend', description: 'Brewed black tea with citrus honey', price: 5500, tags: [], available: true, image_url: '' },
  { id: 18, category: 5, name: 'Bottled Mineral Water', description: 'Purified water 500ml', price: 4500, tags: [], available: true, image_url: '' },
]

const DEFAULT_DB = {
  tables: DEFAULT_TABLES,
  zones: DEFAULT_ZONES,
  reservations: [],
  menu: DEFAULT_MENU,
  categories: DEFAULT_CATEGORIES,
  orders: [],
  meta: [{
    id: 1,
    restaurant_name: 'TableOS Bistro',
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
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.tables && parsed.tables.length > 0) {
        return { ...DEFAULT_DB, ...parsed }
      }
    }
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_DB))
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
    const mockUsers = {
      '1234': { id: 1, username: 'admin', role: 'manager' },
      '5678': { id: 2, username: 'manager', role: 'manager' },
      '0000': { id: 3, username: 'waiter', role: 'waiter' },
      '9999': { id: 4, username: 'kitchen', role: 'waiter' },
    }
    const user = mockUsers[pin]
    if (!user) throw apiErr(401, 'Invalid PIN')
    return { access: 'mock-access-token', refresh: 'mock-refresh-token', user }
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
