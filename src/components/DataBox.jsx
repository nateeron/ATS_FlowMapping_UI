import { useState, useMemo } from 'react'

const LABEL_DISPLAY = {
  ServiceName: 'Service Name',
  UIFunctionName: 'UI Function Name',
  ProjectBase_API_Name: 'Project Base API Name',
  Name_API_ControllerName: 'API Controller Name',
  Name_API_Function: 'API Function',
  Name_DataBase: 'Data Base',
  Name_Stored: 'Stored',
}

export default function DataBox({ boxKey, list = [], loading, error, onItemClick, onReload, activeId }) {
  const [search, setSearch] = useState('')
  const label = LABEL_DISPLAY[boxKey] ?? boxKey

  const filtered = useMemo(() => {
    if (!search.trim()) return list
    const s = search.trim().toLowerCase()
    return list.filter((item) => {
      const str = typeof item === 'object' ? JSON.stringify(item) : String(item)
      return str.toLowerCase().includes(s)
    })
  }, [list, search])

  const displayValue = (item) => {
    if (item == null) return '—'
    if (typeof item !== 'object') return String(item)

    // แสดงตาม column ของแต่ละ Box จากผล SQL
    if (boxKey === 'ServiceName') {
      const v = item.uI_ServiceName ?? item.ServiceName ?? item.UI_ServiceName
      if (v != null) return String(v)
    }

    if (boxKey === 'UIFunctionName') {
      const v = item.UIFunctionName ?? item.Name_FN_UI
      if (v != null) return String(v)
    }

    if (boxKey === 'ProjectBase_API_Name') {
      const v = item.ProjectBase_API_Name ?? item.ProjectBase_Name
      if (v != null) return String(v)
    }

    if (boxKey === 'Name_API_ControllerName') {
      const v = item.controllerName ?? item.ControllerName ?? item.Name_API_ControllerName
      if (v != null) return String(v)
    }

    if (boxKey === 'Name_API_Function') {
      const v = item.Name_API_Function
      if (v != null) return String(v)
    }

    const nameKey = Object.keys(item).find((k) => k.startsWith('name_') && item[k] != null)
    if (nameKey) return String(item[nameKey])
    if (item.name != null) return item.name
    if (item.label != null) return item.label
    if (item.id != null) return String(item.id)
    return item.value ?? JSON.stringify(item).slice(0, 60)
  }

  const itemId = (item) => {
    if (item == null) return ''
    if (typeof item !== 'object') return String(item)
    const idKey = Object.keys(item).find((k) => k.startsWith('id_') && item[k] != null)
    if (idKey) return String(item[idKey])
    if (item.id != null) return String(item.id)
    return String(item)
  }

  const getStoredRowValues = (item) => {
    if (item == null || typeof item !== 'object')
      return { db: '—', stored: '—' }
    const db = item.name_DataBase ?? item.Name_DataBase ?? '—'
    const stored = item.name_Stored ?? item.Name_Stored ?? '—'
    return { db: String(db), stored: String(stored) }
  }

  const isStoredBox = boxKey === 'Name_Stored'

  return (
    <div className="data-box">
      <div className="data-box-header">
        <span className="data-box-label">{label}</span>
        <div className="data-box-header-actions">
          <button
            type="button"
            className="data-box-reload"
            onClick={() => onReload?.()}
            disabled={loading}
            title="Reload list"
            aria-label={`Reload ${label}`}
          >
            <span className="data-box-reload-icon" aria-hidden>↻</span>
          </button>
          <span className="data-box-count">{loading ? '…' : filtered.length}</span>
        </div>
      </div>
      <div className="data-box-search-wrap">
        <input
          type="text"
          className="data-box-search"
          placeholder={`Search ${label}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={`Search ${label} only`}
        />
      </div>
      <ul
        className={`data-box-list ${isStoredBox ? 'data-box-list--stored-cols' : ''}`}
        aria-label={`${label} list`}
      >
        {loading ? (
          <li className="data-box-item data-box-item--loading">Loading…</li>
        ) : error ? (
          <li className="data-box-item data-box-item--error">{error}</li>
        ) : filtered.length === 0 ? (
          <li className="data-box-item data-box-item--empty">No data</li>
        ) : (
          <>
            {isStoredBox && (
              <li className="data-box-item data-box-item--header" aria-hidden>
                <span className="data-box-item-col">{LABEL_DISPLAY.Name_DataBase}</span>
                <span className="data-box-item-col">{LABEL_DISPLAY.Name_Stored}</span>
              </li>
            )}
            {filtered.map((item, i) => {
            const id = itemId(item) || `item-${i}`
            const isActive = activeId != null && activeId !== '' && id === String(activeId)
            if (isStoredBox) {
              const { db, stored } = getStoredRowValues(item)
              return (
                <li
                  key={id}
                  className={`data-box-item data-box-item--row-cols2 ${isActive ? 'data-box-item--active' : ''}`}
                  onClick={() => onItemClick?.(item, boxKey)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onItemClick?.(item, boxKey)
                    }
                  }}
                >
                  <span className="data-box-item-col" title={db}>{db}</span>
                  <span className="data-box-item-col" title={stored}>{stored}</span>
                </li>
              )
            }
            return (
              <li
                key={id}
                className={`data-box-item ${isActive ? 'data-box-item--active' : ''}`}
                onClick={() => onItemClick?.(item, boxKey)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onItemClick?.(item, boxKey)
                  }
                }}
              >
                {displayValue(item)}
              </li>
            )
          })}
          </>
        )}
      </ul>
    </div>
  )
}
