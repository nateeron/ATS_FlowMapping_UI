import { useState, useMemo } from 'react'
import { BOX_LIST_FIELDS } from '../config/apiConfig'

const LABEL_DISPLAY = {
  ServiceName: 'Service Name',
  UIFunctionName: 'UI Function Name',
  ProjectBase_API_Name: 'Project Base API Name',
  Name_API_ControllerName: 'API Controller Name',
  Name_API_Function: 'API Function',
  Name_DataBase: 'Data Base',
  Name_Stored: 'Stored',
}

const TEXT_FALLBACKS = {
  ServiceName: ['uI_ServiceName', 'UI_ServiceName', 'ServiceName'],
  UIFunctionName: ['name_UIFunction', 'Name_FN_UI', 'UIFunctionName'],
  ProjectBase_API_Name: ['ProjectBase_Name', 'ProjectBase_API_Name'],
  Name_API_ControllerName: ['ControllerName', 'controllerName', 'Name_API_ControllerName'],
  Name_API_Function: ['Name_API_Function'],
  Name_Stored: ['Name_Stored'],
}

// Column order for UI Function table (all response fields)
const UI_FUNCTION_TABLE_COLUMNS = [
  'id_UI_Function',
  'name_UIFunction',
  'method',
  'path',
  'callAPI',
  'serviceName',
  'id_UI_Service',
  'createDate',
  'updateDate',
  'isActive',
  'req',
  'resp',
]

export default function DataBox({ boxKey, list = [], loading, error, onItemClick, onReload, activeId }) {
  const [search, setSearch] = useState('')
  const label = LABEL_DISPLAY[boxKey] ?? boxKey
  const fields = BOX_LIST_FIELDS[boxKey]

  const filtered = useMemo(() => {
    if (!search.trim()) return list
    const s = search.trim().toLowerCase()
    return list.filter((item) => {
      const str = typeof item === 'object' ? JSON.stringify(item) : String(item)
      return str.toLowerCase().includes(s)
    })
  }, [list, search])

  // value = id (จาก schema valueKey)
  const itemId = (item) => {
    if (item == null) return ''
    if (typeof item !== 'object') return String(item)
    if (fields?.valueKey != null && item[fields.valueKey] != null)
      return String(item[fields.valueKey])
    const idKey = Object.keys(item).find((k) => k.startsWith('id_') && item[k] != null)
    if (idKey) return String(item[idKey])
    if (item.id != null) return String(item.id)
    return String(item)
  }

  // text = ชื่อแสดง (จาก schema textKey)
  const displayValue = (item) => {
    if (item == null) return '—'
    if (typeof item !== 'object') return String(item)
    const keys = TEXT_FALLBACKS[boxKey] ?? (fields?.textKey ? [fields.textKey] : [])
    for (const k of keys) {
      if (item[k] != null) return String(item[k])
    }
    const nameKey = Object.keys(item).find((k) => k.startsWith('name_') && item[k] != null)
    if (nameKey) return String(item[nameKey])
    if (item.name != null) return item.name
    if (item.label != null) return item.label
    if (item.id != null) return String(item.id)
    return item.value ?? JSON.stringify(item).slice(0, 60)
  }

  const getStoredRowValues = (item) => {
    if (item == null || typeof item !== 'object')
      return { db: '—', stored: '—' }
    const db = item.name_DataBase ?? item.Name_DataBase ?? '—'
    const stored = item.name_Stored ?? item.Name_Stored ?? '—'
    return { db: String(db), stored: String(stored) }
  }

  const getUiFunctionRowValues = (item) => {
    if (item == null || typeof item !== 'object')
      return { fn: '—', path: '—' }
    const fn =
      item.name_UIFunction ??
      item.Name_FN_UI ??
      item.name_FN_UI ??
      item.UIFunctionName ??
      item.uIFunctionName ??
      '—'
    const path =
      item.path ??
      item.Path_FU ??
      item.path_FU ??
      item.Path ??
      '—'
    return { fn: String(fn), path: String(path) }
  }

  const isStoredBox = boxKey === 'Name_Stored'
  const isUiFunctionBox = boxKey === 'UIFunctionName'
  const isMutedBox = !isUiFunctionBox && !isStoredBox

  const tableColumns = useMemo(() => {
    if (!isUiFunctionBox || filtered.length === 0) return UI_FUNCTION_TABLE_COLUMNS
    const first = filtered[0]
    if (typeof first !== 'object' || first === null) return UI_FUNCTION_TABLE_COLUMNS
    const keys = Object.keys(first)
    return [...new Set([...UI_FUNCTION_TABLE_COLUMNS.filter((k) => keys.includes(k)), ...keys])]
  }, [isUiFunctionBox, filtered])

  const formatCell = (val) => {
    if (val == null) return '—'
    if (typeof val === 'boolean') return val ? 'Yes' : 'No'
    if (typeof val === 'object') return JSON.stringify(val).slice(0, 80) + (JSON.stringify(val).length > 80 ? '…' : '')
    const s = String(val)
    return s.length > 120 ? s.slice(0, 120) + '…' : s
  }

  return (
    <div className={`data-box ${isMutedBox ? 'data-box--muted' : ''} ${isUiFunctionBox ? 'data-box--table' : ''}`}>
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

      {isUiFunctionBox ? (
        <div className="data-box-table-wrap" aria-label={`${label} table`}>
          {loading ? (
            <div className="data-box-item data-box-item--loading">Loading…</div>
          ) : error ? (
            <div className="data-box-item data-box-item--error">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="data-box-item data-box-item--empty">No data</div>
          ) : (
            <table className="data-box-table">
              <thead>
                <tr>
                  {tableColumns.map((col) => (
                    <th key={col} className="data-box-table-th">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, i) => {
                  const id = itemId(item) || `item-${i}`
                  const isActive = activeId != null && activeId !== '' && id === String(activeId)
                  const handleClick = () => onItemClick?.(item, boxKey)
                  return (
                    <tr
                      key={id}
                      className={`data-box-table-tr ${isActive ? 'data-box-item--active' : ''}`}
                      onClick={handleClick}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleClick()
                        }
                      }}
                    >
                      {tableColumns.map((col) => (
                        <td key={col} className="data-box-table-td" title={formatCell(item[col])}>
                          {formatCell(item[col])}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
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
                const handleClick = () => onItemClick?.(item, boxKey)
                if (isStoredBox) {
                  const { db, stored } = getStoredRowValues(item)
                  return (
                    <li
                      key={id}
                      className={`data-box-item data-box-item--row-cols2 ${isActive ? 'data-box-item--active' : ''}`}
                      onClick={handleClick}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleClick()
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
                    onClick={handleClick}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleClick()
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
      )}
    </div>
  )
}
