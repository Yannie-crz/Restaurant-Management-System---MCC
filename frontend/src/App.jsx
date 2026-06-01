import { useReducer, useContext, useEffect, createContext } from 'react'
import { api, setAccessToken } from './apiClient'

import { AuthScreen } from './app/components/AuthScreen'
import { TopNav } from './app/components/TopNav'
import { FloorPlan } from './app/components/FloorPlan'
import { Reservations } from './app/components/Reservations'
import { MenuModule } from './app/components/MenuModule'
import { Kitchen } from './app/components/Kitchen'
import { Settings } from './app/components/Settings'
import { Drawer } from './app/components/Drawer'
import { ToastStack } from './app/components/Toast'
import { ConfirmModal, InfoModal } from './app/components/Modal'

export const nanoid = (n = 8) => Math.random().toString(36).slice(2, 2 + n)
export const TODAY = new Date().toISOString().split('T')[0]
export const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const timesOverlap = (s1, e1, s2, e2) =>
  toMinutes(s1) < toMinutes(e2) && toMinutes(s2) < toMinutes(e1)
export const computeEndTime = (start, dur) => {
  const m = toMinutes(start) + dur
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
export const formatPrice = (p, currency = '₱') => `${currency}${(p / 100).toFixed(0)}`

export const TABLE_DIMS = {
  round2: { w: 80, h: 80 },
  round4: { w: 100, h: 100 },
  rect4: { w: 120, h: 80 },
  rect8: { w: 180, h: 80 },
  banquet12: { w: 280, h: 80 },
  cottage: { w: 200, h: 160 },
}

export const STATUS_COLORS = {
  available: '#2ECC71',
  reserved: '#E8A045',
  occupied: '#E74C3C',
  blocked: '#7F8C8D',
}

export const TAG_FROM_API = {
  vegan: 'Vegan',
  gf: 'GF',
  spicy: 'Spicy',
  nuts: 'Contains Nuts',
  dairy: 'Contains Dairy',
  shellfish: 'Contains Shellfish',
}

export const TAG_TO_API = Object.fromEntries(Object.entries(TAG_FROM_API).map(([k, v]) => [v, k]))

export const ROLE_LABELS = {
  manager: 'Admin/Manager',
  waiter: 'Waiter/Kitchen',
}

export const hasConflict = (tableIds, date, start, end, reservations, excludeId) =>
  reservations.find(
    (r) =>
      r.id !== excludeId &&
      r.status !== 'cancelled' &&
      r.status !== 'no-show' &&
      r.tableIds.some((id) => tableIds.includes(id)) &&
      r.date === date &&
      timesOverlap(r.startTime, r.endTime, start, end),
  )

export const handleApiError = (dispatch, error, options = {}) => {
  if (error?.status === 401) {
    setAccessToken(null)
    dispatch({ type: 'LOGOUT' })
    dispatch({
      type: 'SHOW_TOAST',
      payload: { message: 'Session expired. Please sign in again.', type: 'warning' },
    })
    return
  }
  if (error?.status === 403) {
    dispatch({
      type: 'SHOW_INFO',
      payload: {
        title: 'Access denied',
        message: options.forbiddenMessage ?? 'This action requires Manager access or above.',
      },
    })
    return
  }
  if (error?.isNetwork) {
    dispatch({
      type: 'SHOW_TOAST',
      payload: {
        message: 'Connection lost — changes will not be saved',
        type: 'error',
        action: options.retry ? { label: 'Retry', onClick: options.retry } : undefined,
      },
    })
    return
  }
  if (options.silent) return
  const detail = error?.data?.detail ?? error?.message ?? 'Something went wrong'
  dispatch({ type: 'SHOW_TOAST', payload: { message: detail, type: 'error' } })
}

const initialState = {
  meta: {
    id: null,
    restaurantName: 'TableOS Demo',
    currency: '₱',
    openTime: '10:00',
    closeTime: '23:00',
    slotDuration: 90,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  },
  auth: { role: null, sessionStart: null },
  layout: { tables: [], zones: [], history: [], historyIndex: 0, savedAt: null },
  reservations: [],
  menu: { categories: [], items: [] },
  orders: [],
  ui: {
    activeModule: 'floor',
    selectedTableIds: [],
    editMode: false,
    drawerOpen: null,
    drawerPayload: null,
    toasts: [],
    confirmModal: null,
    infoModal: null,
  },
}

const mapTableFromApi = (t) => ({
  id: t.id,
  label: t.label,
  type: t.type,
  x: t.x,
  y: t.y,
  rotation: t.rotation,
  capacity: t.capacity,
  status: t.status,
  groupId: t.group_id ?? null,
  zoneId: t.zone_id ?? null,
  notes: t.notes ?? '',
})

const mapZoneFromApi = (z) => ({
  id: z.id,
  label: z.label,
  color: z.color,
  x: z.x,
  y: z.y,
  width: z.width,
  height: z.height,
})

const trimTime = (t) => (t ? t.slice(0, 5) : t)

const mapReservationFromApi = (r) => ({
  id: r.id,
  guestName: r.guest_name,
  guestPhone: r.guest_phone ?? '',
  partySize: r.party_size,
  tableIds: r.table_ids ?? [],
  date: r.date,
  startTime: trimTime(r.start_time),
  endTime: trimTime(r.end_time),
  status: r.status,
  specialRequests: r.special_requests ?? '',
  allergies: r.allergies ?? [],
  addOns: r.add_ons ?? [],
  cancelReason: r.cancel_reason ?? '',
  createdAt: r.created_at ?? new Date().toISOString(),
  createdBy: r.created_by ?? null,
  snapshotPrices: r.snapshot_prices ?? {},
})

const mapCategoryFromApi = (c) => ({
  id: c.id,
  name: c.name,
  icon: c.icon ?? '',
  visible: c.visible,
  order: c.order ?? 0,
})

const mapMenuItemFromApi = (i) => ({
  id: i.id,
  categoryId: i.category,
  name: i.name,
  description: i.description ?? '',
  price: i.price,
  tags: (i.tags ?? []).map((tag) => TAG_FROM_API[tag] ?? tag),
  available: i.available,
  imageUrl: i.image_url ?? '',
})

const mapOrderFromApi = (o) => ({
  id: o.id,
  tableId: o.table,
  reservationId: o.reservation ?? null,
  items: o.items ?? [],
  status: o.status,
  total: o.total ?? 0,
  allergyAlert: o.allergy_alert ?? false,
  snapshotPrices: o.snapshot_prices ?? {},
  createdAt: o.created_at ?? null,
  sentAt: o.sent_at ?? null,
  servedAt: o.served_at ?? null,
})

function reducer(state, action) {
  switch (action.type) {
    case 'SET_AUTH':
      return {
        ...state,
        auth: { role: action.payload.role, sessionStart: new Date().toISOString() },
      }
    case 'LOGOUT':
      return {
        ...initialState,
        auth: { role: null, sessionStart: null },
        ui: { ...initialState.ui, drawerOpen: null },
      }
    case 'HYDRATE':
      return {
        ...state,
        meta: action.payload.meta ?? state.meta,
        layout: {
          ...state.layout,
          tables: action.payload.tables ?? [],
          zones: action.payload.zones ?? [],
          history: [],
          historyIndex: 0,
        },
        reservations: action.payload.reservations ?? [],
        menu: {
          categories: action.payload.categories ?? [],
          items: action.payload.menu ?? [],
        },
        orders: action.payload.orders ?? [],
      }
    case 'SET_MODULE':
      return { ...state, ui: { ...state.ui, activeModule: action.payload } }
    case 'TOGGLE_EDIT_MODE':
      return {
        ...state,
        ui: { ...state.ui, editMode: !state.ui.editMode, selectedTableIds: [], drawerOpen: null },
      }

    case 'ADD_TABLE': {
      const layout = pushHistory(state.layout)
      return { ...state, layout: { ...layout, tables: [...layout.tables, action.payload] } }
    }
    case 'MOVE_TABLE': {
      const layout = pushHistory(state.layout)
      return {
        ...state,
        layout: {
          ...layout,
          tables: layout.tables.map((t) =>
            t.id === action.payload.id ? { ...t, x: action.payload.x, y: action.payload.y } : t,
          ),
        },
      }
    }
    case 'UPDATE_TABLE':
      return {
        ...state,
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            t.id === action.payload.id ? { ...t, ...action.payload } : t,
          ),
        },
      }
    case 'DELETE_TABLE': {
      const layout = pushHistory(state.layout)
      return { ...state, layout: { ...layout, tables: layout.tables.filter((t) => t.id !== action.payload) } }
    }
    case 'SET_TABLE_STATUS':
      return {
        ...state,
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            t.id === action.payload.id ? { ...t, status: action.payload.status } : t,
          ),
        },
      }
    case 'MERGE_TABLES':
      return {
        ...state,
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            action.payload.tableIds.includes(t.id) ? { ...t, groupId: action.payload.groupId } : t,
          ),
        },
        ui: { ...state.ui, selectedTableIds: [] },
      }
    case 'UNMERGE_TABLES':
      return {
        ...state,
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            t.groupId === action.payload ? { ...t, groupId: null } : t,
          ),
        },
      }
    case 'SAVE_LAYOUT':
      return { ...state, layout: { ...state.layout, savedAt: new Date().toISOString() } }
    case 'UNDO': {
      if (state.layout.historyIndex <= 0) return state
      const idx = state.layout.historyIndex - 1
      const snap = state.layout.history[idx]
      return { ...state, layout: { ...state.layout, ...snap, historyIndex: idx } }
    }
    case 'REDO': {
      if (state.layout.historyIndex >= state.layout.history.length - 1) return state
      const idx = state.layout.historyIndex + 1
      const snap = state.layout.history[idx]
      return { ...state, layout: { ...state.layout, ...snap, historyIndex: idx } }
    }

    case 'ADD_RESERVATION':
      return { ...state, reservations: [...state.reservations, action.payload] }
    case 'UPDATE_RESERVATION':
      return {
        ...state,
        reservations: state.reservations.map((r) =>
          r.id === action.payload.id ? { ...r, ...action.payload } : r,
        ),
      }
    case 'SEAT_RESERVATION': {
      const res = state.reservations.find((r) => r.id === action.payload)
      if (!res) return state
      return {
        ...state,
        reservations: state.reservations.map((r) =>
          r.id === action.payload ? { ...r, status: 'seated' } : r,
        ),
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            res.tableIds.includes(t.id) ? { ...t, status: 'occupied' } : t,
          ),
        },
      }
    }
    case 'SEAT_WALKIN': {
      const walkinId = 'res_' + nanoid(10)
      const tableIds = action.payload.groupId
        ? state.layout.tables.filter((t) => t.groupId === action.payload.groupId).map((t) => t.id)
        : [action.payload.tableId]
      const now = new Date()
      const startTime = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`
      const walkin = {
        id: walkinId,
        guestName: 'Walk-in',
        guestPhone: '',
        partySize: 1,
        tableIds,
        date: TODAY,
        startTime,
        endTime: computeEndTime(startTime, 90),
        status: 'seated',
        specialRequests: '',
        allergies: [],
        addOns: [],
        createdAt: now.toISOString(),
        createdBy: state.auth.role ?? 'waiter',
        snapshotPrices: {},
      }
      return {
        ...state,
        reservations: [...state.reservations, walkin],
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            tableIds.includes(t.id) ? { ...t, status: 'occupied' } : t,
          ),
        },
      }
    }
    case 'CLEAR_TABLE': {
      const tableId = action.payload
      const tableIds = (() => {
        const t = state.layout.tables.find((x) => x.id === tableId)
        if (t?.groupId)
          return state.layout.tables.filter((x) => x.groupId === t.groupId).map((x) => x.id)
        return [tableId]
      })()
      return {
        ...state,
        orders: state.orders.map((o) =>
          tableIds.includes(o.tableId) &&
          (o.status === 'open' || o.status === 'sent' || o.status === 'preparing' || o.status === 'ready')
            ? { ...o, status: 'served', servedAt: new Date().toISOString() }
            : o,
        ),
        reservations: state.reservations.map((r) =>
          r.tableIds.some((id) => tableIds.includes(id)) && r.status === 'seated'
            ? { ...r, status: 'completed' }
            : r,
        ),
        layout: {
          ...state.layout,
          tables: state.layout.tables.map((t) =>
            tableIds.includes(t.id) ? { ...t, status: 'available' } : t,
          ),
        },
      }
    }

    case 'ADD_ORDER':
      return { ...state, orders: [...state.orders, action.payload] }
    case 'SET_ORDERS':
      return { ...state, orders: action.payload }
    case 'UPDATE_ORDER':
      return {
        ...state,
        orders: state.orders.map((o) => (o.id === action.payload.id ? { ...o, ...action.payload } : o)),
      }
    case 'ADVANCE_ORDER_STATUS': {
      const next = {
        open: 'sent',
        sent: 'preparing',
        preparing: 'ready',
        ready: 'served',
        served: 'closed',
        closed: 'closed',
      }
      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.payload
            ? {
                ...o,
                status: next[o.status],
                ...(o.status === 'open' ? { sentAt: new Date().toISOString() } : {}),
                ...(o.status === 'ready' ? { servedAt: new Date().toISOString() } : {}),
              }
            : o,
        ),
      }
    }

    case 'ADD_MENU_CATEGORY':
      return { ...state, menu: { ...state.menu, categories: [...state.menu.categories, action.payload] } }
    case 'UPDATE_MENU_CATEGORY':
      return {
        ...state,
        menu: {
          ...state.menu,
          categories: state.menu.categories.map((c) =>
            c.id === action.payload.id ? { ...c, ...action.payload } : c,
          ),
        },
      }
    case 'DELETE_MENU_CATEGORY':
      return {
        ...state,
        menu: { ...state.menu, categories: state.menu.categories.filter((c) => c.id !== action.payload) },
      }
    case 'ADD_MENU_ITEM':
      return { ...state, menu: { ...state.menu, items: [...state.menu.items, action.payload] } }
    case 'UPDATE_MENU_ITEM':
      return {
        ...state,
        menu: {
          ...state.menu,
          items: state.menu.items.map((i) =>
            i.id === action.payload.id ? { ...i, ...action.payload } : i,
          ),
        },
      }
    case 'DELETE_MENU_ITEM':
      return { ...state, menu: { ...state.menu, items: state.menu.items.filter((i) => i.id !== action.payload) } }

    case 'ADD_ZONE':
      return { ...state, layout: { ...state.layout, zones: [...state.layout.zones, action.payload] } }
    case 'UPDATE_ZONE':
      return {
        ...state,
        layout: {
          ...state.layout,
          zones: state.layout.zones.map((z) =>
            z.id === action.payload.id ? { ...z, ...action.payload } : z,
          ),
        },
      }
    case 'DELETE_ZONE':
      return { ...state, layout: { ...state.layout, zones: state.layout.zones.filter((z) => z.id !== action.payload) } }

    case 'OPEN_DRAWER':
      return { ...state, ui: { ...state.ui, drawerOpen: action.payload.type, drawerPayload: action.payload.data } }
    case 'CLOSE_DRAWER':
      return { ...state, ui: { ...state.ui, drawerOpen: null, drawerPayload: null } }
    case 'SELECT_TABLE': {
      const already = state.ui.selectedTableIds.includes(action.payload)
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedTableIds: already
            ? state.ui.selectedTableIds.filter((id) => id !== action.payload)
            : [...state.ui.selectedTableIds, action.payload],
        },
      }
    }
    case 'CLEAR_SELECTION':
      return { ...state, ui: { ...state.ui, selectedTableIds: [] } }

    case 'SHOW_TOAST': {
      const toast = {
        id: nanoid(6),
        message: action.payload.message,
        type: action.payload.type,
        duration: action.payload.duration ?? 4000,
        action: action.payload.action,
      }
      return { ...state, ui: { ...state.ui, toasts: [...state.ui.toasts.slice(-2), toast] } }
    }
    case 'DISMISS_TOAST':
      return { ...state, ui: { ...state.ui, toasts: state.ui.toasts.filter((t) => t.id !== action.payload) } }
    case 'SHOW_CONFIRM':
      return { ...state, ui: { ...state.ui, confirmModal: action.payload } }
    case 'CLOSE_CONFIRM':
      return { ...state, ui: { ...state.ui, confirmModal: null } }
    case 'SHOW_INFO':
      return { ...state, ui: { ...state.ui, infoModal: action.payload } }
    case 'CLOSE_INFO':
      return { ...state, ui: { ...state.ui, infoModal: null } }
    case 'UPDATE_META':
      return { ...state, meta: { ...state.meta, ...action.payload } }

    default:
      return state
  }
}

const pushHistory = (layout) => {
  const snap = { tables: layout.tables, zones: layout.zones }
  const hist = [...layout.history.slice(0, layout.historyIndex + 1), snap].slice(-10)
  return { ...layout, history: hist, historyIndex: hist.length - 1 }
}

export const AppContext = createContext(null)
export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('no ctx')
  return ctx
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    if (!state.auth.role) return
    let active = true
    const load = async () => {
      try {
        const [tables, zones, reservations, menu, categories, orders, meta] = await Promise.all([
          api.get('/tables/'),
          api.get('/zones/'),
          api.get('/reservations/'),
          api.get('/menu/'),
          api.get('/categories/'),
          api.get('/orders/'),
          api.get('/meta/'),
        ])
        if (!active) return
        dispatch({
          type: 'HYDRATE',
          payload: {
            tables: tables.map(mapTableFromApi),
            zones: zones.map(mapZoneFromApi),
            reservations: reservations.map(mapReservationFromApi),
            menu: menu.map(mapMenuItemFromApi),
            categories: categories.map(mapCategoryFromApi),
            orders: orders.map(mapOrderFromApi),
            meta: meta[0]
              ? {
                  id: meta[0].id,
                  restaurantName: meta[0].restaurant_name,
                  currency: meta[0].currency,
                  openTime: trimTime(meta[0].open_time),
                  closeTime: trimTime(meta[0].close_time),
                  slotDuration: meta[0].slot_duration,
                  timezone: meta[0].timezone,
                }
              : state.meta,
          },
        })
      } catch (err) {
        handleApiError(dispatch, err)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [state.auth.role])

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div
        style={{
          fontFamily: "'DM Sans', sans-serif",
          background: '#0D0D0F',
          color: '#F0F0F0',
          minHeight: '100vh',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            opacity: 0.05,
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E\")",
            mixBlendMode: 'soft-light',
          }}
        />
        {!state.auth.role ? (
          <AuthScreen />
        ) : (
          <>
            <TopNav />
            <div style={{ paddingTop: typeof window !== 'undefined' && window.innerWidth < 900 ? 64 : 56, height: 'calc(100vh - 64px)' }}>
              {state.ui.activeModule === 'floor' && <FloorPlan />}
              {state.ui.activeModule === 'reservations' && <Reservations />}
              {state.ui.activeModule === 'menu' && <MenuModule />}
              {state.ui.activeModule === 'kitchen' && <Kitchen />}
              {state.ui.activeModule === 'settings' && <Settings />}
            </div>
            <Drawer />
            <ToastStack />
            <ConfirmModal />
            <InfoModal />
          </>
        )}
      </div>
    </AppContext.Provider>
  )
}

export const apiMappers = {
  mapTableFromApi,
  mapZoneFromApi,
  mapReservationFromApi,
  mapMenuItemFromApi,
  mapCategoryFromApi,
  mapOrderFromApi,
}
