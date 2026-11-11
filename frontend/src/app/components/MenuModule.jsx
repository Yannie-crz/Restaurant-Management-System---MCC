import { useState } from 'react'
import { useApp, useIsMobile, handleApiError, apiMappers, TAG_TO_API } from '../../App'
import { api } from '../../apiClient'
import { BookOpen, ChevronDown, ChevronRight, Plus, Edit2, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'

const TAGS = ['Vegan', 'GF', 'Spicy', 'Contains Nuts', 'Contains Dairy', 'Contains Shellfish']
const TAG_COLORS = {
  'Vegan': '#2ECC71', 'GF': '#3B8BD4', 'Spicy': '#E74C3C',
  'Contains Nuts': '#E8A045', 'Contains Dairy': '#9B59B6', 'Contains Shellfish': '#1ABC9C',
}

function TagChip({ tag, selected, onClick }) {
  const c = TAG_COLORS[tag]
  return (
    <span
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 3, padding: '4px 9px',
        borderRadius: 10, fontSize: 12, fontWeight: 500,
        cursor: onClick ? 'pointer' : 'default',
        background: selected ? `${c}25` : 'rgba(255,255,255,0.05)',
        border: `1px solid ${selected ? c : 'transparent'}`,
        color: selected ? c : 'rgba(255,255,255,0.3)',
        transition: 'all 0.1s', userSelect: 'none',
        minHeight: onClick ? 32 : undefined,
      }}
    >
      {tag}
    </span>
  )
}

function ItemForm({ categoryId, item, onSave, onCancel, currency }) {
  const isMobile = useIsMobile()
  const [name, setName] = useState(item?.name ?? '')
  const [desc, setDesc] = useState(item?.description ?? '')
  const [price, setPrice] = useState(item ? String(item.price / 100) : '')
  const [tags, setTags] = useState(item?.tags ?? [])
  const [avail, setAvail] = useState(item?.available ?? true)
  const [err, setErr] = useState(null)

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) { setErr('Name is required'); return }
    const priceNum = parseFloat(price)
    if (isNaN(priceNum) || priceNum < 0) { setErr('Enter a valid price'); return }
    onSave({ name: trimmed, description: desc.trim(), price: Math.round(priceNum * 100), tags, available: avail, categoryId, imageUrl: item?.imageUrl ?? '' })
  }

  const inputStyle = {
    width: '100%', background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 6, padding: isMobile ? '10px 12px' : '7px 10px', color: '#F0F0F0',
    fontSize: 13, fontFamily: "'DM Sans',sans-serif", outline: 'none', boxSizing: 'border-box',
    minHeight: isMobile ? 44 : undefined,
  }

  const inp = (val, setter, placeholder, type = 'text') => (
    <input type={type} value={val} onChange={e => { setter(e.target.value); setErr(null) }} placeholder={placeholder} style={inputStyle} />
  )

  const btnBase = {
    borderRadius: 6, cursor: 'pointer', fontSize: 13, fontFamily: "'DM Sans',sans-serif",
    minHeight: isMobile ? 44 : undefined, padding: isMobile ? '10px 16px' : '6px 12px',
  }

  return (
    <div style={{ background: '#0D0D0F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: 14, margin: '8px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {inp(name, setName, 'Item name *')}
      {inp(desc, setDesc, 'Description (optional)')}
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 8 }}>
        <input
          type="number" value={price} onChange={e => { setPrice(e.target.value); setErr(null) }}
          placeholder="Price" min={0} step={0.01}
          style={{ ...inputStyle, flex: 1 }}
        />
        <button
          onClick={() => setAvail(a => !a)}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            background: avail ? 'rgba(46,204,113,0.1)' : 'rgba(255,255,255,0.05)',
            border: `1px solid ${avail ? '#2ECC71' : 'rgba(255,255,255,0.1)'}`,
            borderRadius: 6, padding: isMobile ? '10px 12px' : '7px 12px',
            cursor: 'pointer', color: avail ? '#2ECC71' : 'rgba(255,255,255,0.4)',
            fontSize: 13, fontFamily: "'DM Sans',sans-serif",
            minHeight: isMobile ? 44 : undefined,
          }}
        >
          {avail ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
          {avail ? 'Available' : 'Unavailable'}
        </button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {TAGS.map(t => <TagChip key={t} tag={t} selected={tags.includes(t)} onClick={() => setTags(ts => ts.includes(t) ? ts.filter(x => x !== t) : [...ts, t])} />)}
      </div>
      {err && <p style={{ color: '#E74C3C', fontSize: 12, margin: 0 }}>{err}</p>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button onClick={onCancel} style={{ ...btnBase, background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Cancel</button>
        <button onClick={submit} style={{ ...btnBase, background: '#E8A045', border: 'none', color: '#0D0D0F', fontWeight: 500 }}>Save Item</button>
      </div>
    </div>
  )
}

function CategorySection({ cat, canEdit, currency }) {
  const isMobile = useIsMobile()
  const { state, dispatch } = useApp()
  const [open, setOpen] = useState(true)
  const [addingItem, setAddingItem] = useState(false)
  const [editingItemId, setEditingItemId] = useState(null)
  const items = state.menu.items.filter(i => i.categoryId === cat.id)
  const { mapMenuItemFromApi } = apiMappers

  const iconBtnStyle = {
    background: 'none', border: 'none', cursor: 'pointer', padding: isMobile ? 8 : 2,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    minHeight: isMobile ? 40 : undefined, minWidth: isMobile ? 40 : undefined,
    borderRadius: isMobile ? 6 : undefined,
  }

  return (
    <div style={{ marginBottom: 4 }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: isMobile ? '12px 16px' : '10px 16px', background: 'rgba(255,255,255,0.03)', cursor: 'pointer', borderRadius: 8, transition: 'background 0.1s', minHeight: isMobile ? 52 : undefined }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
      >
        {open ? <ChevronDown size={15} color="rgba(255,255,255,0.4)" /> : <ChevronRight size={15} color="rgba(255,255,255,0.4)" />}
        <span style={{ fontSize: 16 }}>{cat.icon}</span>
        <span style={{ fontSize: 14, fontWeight: 500, color: '#F0F0F0', flex: 1 }}>{cat.name}</span>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>{items.length} items</span>
        {canEdit && (
          <>
            <button
              onClick={async (e) => {
                e.stopPropagation()
                const nextVisible = !cat.visible
                dispatch({ type: 'UPDATE_MENU_CATEGORY', payload: { id: cat.id, visible: nextVisible } })
                try {
                  await api.patch(`/categories/${cat.id}/`, { visible: nextVisible })
                } catch (err) {
                  handleApiError(dispatch, err)
                }
              }}
              style={{ ...iconBtnStyle, color: cat.visible ? '#2ECC71' : 'rgba(255,255,255,0.2)' }}
            >
              {cat.visible ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                dispatch({
                  type: 'SHOW_CONFIRM',
                  payload: {
                    title: 'Delete Category',
                    message: `Delete "${cat.name}"? All ${items.length} item(s) in this category will also be deleted.`,
                    onConfirm: async () => {
                      try {
                        await api.delete(`/categories/${cat.id}/`)
                        dispatch({ type: 'DELETE_MENU_CATEGORY', payload: cat.id })
                        items.forEach(i => dispatch({ type: 'DELETE_MENU_ITEM', payload: i.id }))
                      } catch (err) {
                        handleApiError(dispatch, err)
                      }
                    },
                  },
                })
              }}
              style={{ ...iconBtnStyle, color: '#E74C3C55' }}
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
      {open && (
        <div style={{ padding: '4px 8px' }}>
          {items.map(item =>
            editingItemId === item.id ? (
              <ItemForm
                key={item.id}
                categoryId={cat.id}
                item={item}
                currency={currency}
                onSave={async (data) => {
                  dispatch({ type: 'UPDATE_MENU_ITEM', payload: { id: item.id, ...data } })
                  try {
                    const updated = await api.patch(`/menu/${item.id}/`, {
                      name: data.name, description: data.description, price: data.price,
                      tags: (data.tags ?? []).map((tag) => TAG_TO_API[tag] ?? tag),
                      available: data.available, category: cat.id, image_url: item.imageUrl ?? '',
                    })
                    dispatch({ type: 'UPDATE_MENU_ITEM', payload: mapMenuItemFromApi(updated) })
                  } catch (err) {
                    handleApiError(dispatch, err)
                  } finally {
                    setEditingItemId(null)
                  }
                }}
                onCancel={() => setEditingItemId(null)}
              />
            ) : (
              <div
                key={item.id}
                style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 10, padding: isMobile ? '10px 8px' : '8px 10px', borderRadius: 6, opacity: item.available ? 1 : 0.45, transition: 'background 0.1s', minHeight: isMobile ? 52 : undefined }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 2 }}>
                    <span style={{ fontSize: 13, color: '#F0F0F0' }}>{item.name}</span>
                    {item.tags.map(t => <TagChip key={t} tag={t} selected />)}
                    {!item.available && <span style={{ fontSize: 11, color: '#7F8C8D', background: 'rgba(127,140,141,0.1)', padding: '2px 6px', borderRadius: 3 }}>unavailable</span>}
                  </div>
                  {item.description && <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', margin: 0, fontWeight: 300 }}>{item.description}</p>}
                </div>
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 13, color: '#E8A045', flexShrink: 0 }}>
                  {currency}{(item.price / 100).toFixed(0)}
                </span>
                {canEdit && (
                  <>
                    <button onClick={() => setEditingItemId(item.id)} style={{ ...iconBtnStyle, color: 'rgba(255,255,255,0.3)' }}><Edit2 size={14} /></button>
                    <button
                      onClick={() => dispatch({
                        type: 'SHOW_CONFIRM',
                        payload: {
                          title: 'Delete Item',
                          message: `Delete "${item.name}"?`,
                          onConfirm: async () => {
                            try {
                              await api.delete(`/menu/${item.id}/`)
                              dispatch({ type: 'DELETE_MENU_ITEM', payload: item.id })
                            } catch (err) { handleApiError(dispatch, err) }
                          },
                        },
                      })}
                      style={{ ...iconBtnStyle, color: '#E74C3C55' }}
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      onClick={async () => {
                        const nextAvailable = !item.available
                        dispatch({ type: 'UPDATE_MENU_ITEM', payload: { id: item.id, available: nextAvailable } })
                        try { await api.patch(`/menu/${item.id}/`, { available: nextAvailable }) } catch (err) { handleApiError(dispatch, err) }
                      }}
                      style={{ ...iconBtnStyle, color: item.available ? '#2ECC71' : 'rgba(255,255,255,0.2)' }}
                    >
                      {item.available ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                    </button>
                  </>
                )}
              </div>
            )
          )}
          {canEdit && !addingItem && (
            <button
              onClick={() => setAddingItem(true)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                padding: isMobile ? '12px 10px' : '6px 10px', background: 'none',
                border: '1px dashed rgba(255,255,255,0.12)', borderRadius: 6, cursor: 'pointer',
                color: 'rgba(255,255,255,0.3)', fontSize: 13, fontFamily: "'DM Sans',sans-serif",
                margin: '4px 0', width: '100%', minHeight: isMobile ? 48 : undefined,
              }}
            >
              <Plus size={14} />Add Item
            </button>
          )}
          {canEdit && addingItem && (
            <ItemForm
              categoryId={cat.id}
              currency={currency}
              onSave={async (data) => {
                try {
                  const created = await api.post('/menu/', {
                    name: data.name, description: data.description, price: data.price,
                    tags: (data.tags ?? []).map((tag) => TAG_TO_API[tag] ?? tag),
                    available: data.available, category: cat.id, image_url: data.imageUrl ?? '',
                  })
                  dispatch({ type: 'ADD_MENU_ITEM', payload: mapMenuItemFromApi(created) })
                } catch (err) {
                  handleApiError(dispatch, err)
                } finally {
                  setAddingItem(false)
                }
              }}
              onCancel={() => setAddingItem(false)}
            />
          )}
        </div>
      )}
    </div>
  )
}

export function MenuModule() {
  const isMobile = useIsMobile()
  const { state, dispatch } = useApp()
  const [newCatName, setNewCatName] = useState('')
  const [addingCat, setAddingCat] = useState(false)
  const canEdit = state.auth.role === 'manager'
  const currency = state.meta.currency
  const { mapCategoryFromApi } = apiMappers

  const cats = [...state.menu.categories].sort((a, b) => a.order - b.order)

  const addCategory = async () => {
    if (!newCatName.trim()) return
    try {
      const created = await api.post('/categories/', { name: newCatName.trim(), icon: '', visible: true, order: cats.length })
      dispatch({ type: 'ADD_MENU_CATEGORY', payload: mapCategoryFromApi(created) })
      setNewCatName('')
      setAddingCat(false)
    } catch (err) {
      handleApiError(dispatch, err)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0D0D0F', overflow: 'hidden' }}>
      <div style={{ padding: isMobile ? '10px 14px' : '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <BookOpen size={18} color="#E8A045" />
          <h2 style={{ margin: 0, fontSize: isMobile ? 16 : 18, fontWeight: 500 }}>Menu</h2>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginLeft: 4 }}>{state.menu.items.length} items · {state.menu.categories.length} categories</span>
          <div style={{ flex: 1 }} />
          {canEdit && (
            <button
              onClick={() => setAddingCat(a => !a)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8, padding: isMobile ? '10px 14px' : '7px 14px', cursor: 'pointer',
                color: 'rgba(255,255,255,0.7)', fontSize: 13, fontFamily: "'DM Sans',sans-serif",
                minHeight: isMobile ? 44 : undefined,
              }}
            >
              <Plus size={14} />Category
            </button>
          )}
        </div>
      </div>

      {addingCat && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div style={{ maxWidth: 1080, margin: '0 auto', width: '100%', display: 'flex', gap: 8, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
            <input
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="Category name"
              onKeyDown={e => { if (e.key === 'Enter') void addCategory() }}
              style={{
                flex: 1, minWidth: isMobile ? '100%' : 0, background: '#161618',
                border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6,
                padding: isMobile ? '10px 12px' : '7px 10px', color: '#F0F0F0',
                fontSize: 13, fontFamily: "'DM Sans',sans-serif",
                minHeight: isMobile ? 44 : undefined,
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, width: isMobile ? '100%' : undefined }}>
              <button
                onClick={addCategory}
                style={{
                  flex: isMobile ? 1 : undefined, background: '#E8A045', border: 'none', borderRadius: 6,
                  padding: isMobile ? '10px 14px' : '7px 14px', cursor: 'pointer', color: '#0D0D0F',
                  fontSize: 13, fontWeight: 500, fontFamily: "'DM Sans',sans-serif",
                  minHeight: isMobile ? 44 : undefined,
                }}
              >
                Add
              </button>
              <button
                onClick={() => setAddingCat(false)}
                style={{
                  flex: isMobile ? 1 : undefined, background: 'none', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 6, padding: isMobile ? '10px 12px' : '7px 12px', cursor: 'pointer',
                  color: 'rgba(255,255,255,0.4)', fontSize: 13, fontFamily: "'DM Sans',sans-serif",
                  minHeight: isMobile ? 44 : undefined,
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '8px 10px' : '16px 20px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto', width: '100%' }}>
          {cats.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', paddingTop: 60 }}>
              <BookOpen size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p>No menu categories yet</p>
            </div>
          ) : (
            cats.map(cat => <CategorySection key={cat.id} cat={cat} canEdit={canEdit} currency={currency} />)
          )}
        </div>
      </div>
    </div>
  )
}
