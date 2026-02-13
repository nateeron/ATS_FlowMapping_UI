import { useState, useEffect, useCallback, useMemo } from 'react'
import Prism from 'prismjs'
import 'prismjs/components/prism-json'
import { loadApiConfig } from './config/apiConfig'
import { fetchAllMapFunction } from './services/api'
import './App.css'

const TABLE_COLUMNS = [
  'serviceName',
  'name_UIFunction',
  'callAPI',
  'projectBase_API_Name',
  'name_API_ControllerName',
  'name_API_Function',
  'name_DataBase',
  'name_Stored',
]

const DEFAULT_COLUMN_WIDTHS = {
  View: 56,
  name_UIFunction: 160,
  callAPI: 140,
  serviceName: 120,
  projectBase_API_Name: 140,
  name_API_ControllerName: 140,
  name_API_Function: 140,
  name_DataBase: 100,
  name_Stored: 100,
}

const SORT_DEFAULT = 'serviceName'
const SORT_TIEBREAKER = 'name_UIFunction'
const VIEW_SORT_FIELD = 'id_UI_Function'

function getSortField(columnKey) {
  return columnKey === 'View' ? VIEW_SORT_FIELD : columnKey
}

function compareCell(a, b, dir) {
  const na = a == null || a === ''
  const nb = b == null || b === ''
  if (na && nb) return 0
  if (na) return 1
  if (nb) return -1
  const numA = typeof a === 'number'
  const numB = typeof b === 'number'
  let cmp
  if (numA && numB) cmp = a - b
  else if (numA) cmp = -1
  else if (numB) cmp = 1
  else cmp = String(a).localeCompare(String(b), undefined, { numeric: true })
  return dir === 'desc' ? -cmp : cmp
}

const DIALOG_FIELDS = [
  { key: 'name_UIFunction', label: 'UI Function' },
  { key: 'method', label: 'Method' },
  { key: 'path', label: 'Path' },
  { key: 'projectBase_API_Name', label: 'Project Base API Name' },
  { key: 'name_API_Function', label: 'API Function' },
  { key: 'name_Stored', label: 'Stored' },
]

// Format JSON with 4-space indent; use Prism for syntax highlighting
function formatJsonString(str) {
  const raw = String(str).trim()
  if (!raw) return ''
  try {
    const parsed = JSON.parse(raw)
    return JSON.stringify(parsed, null, 4)
  } catch {
    return raw
  }
}

function JsonCode({ text, className = '' }) {
  if (text == null || String(text).trim() === '') {
    return (
      <pre className={`app-json-code ${className}`.trim()}>
        <code><span className="app-json-placeholder">—</span></code>
      </pre>
    )
  }
  const formatted = formatJsonString(text)
  const html = Prism.highlight(formatted, Prism.languages.json, 'json')
  return (
    <pre className={`app-json-code ${className}`.trim()}>
      <code className="language-json" dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  )
}

function formatCell(val) {
  if (val == null || val === '') return '—'
  if (typeof val === 'object') return JSON.stringify(val).slice(0, 60) + '…'
  const s = String(val)
  return s.length > 80 ? s.slice(0, 80) + '…' : s
}

// ดึงค่าของ cell ตาม column (รองรับชื่อ field ที่ API อาจใช้ต่างกัน)
function getCellValue(row, col) {
  if (row == null) return null
  let val = row[col]
  if (val != null && val !== '') return val
  const fallbacks = {
    serviceName: ['uI_ServiceName', 'UI_ServiceName'],
    name_UIFunction: ['Name_FN_UI', 'UIFunctionName'],
    callAPI: ['CallAPI'],
    projectBase_API_Name: ['ProjectBase_Name', 'projectBase_Name'],
    name_API_ControllerName: ['ControllerName', 'name_API_ControllerName', 'Name_API_ControllerName'],
    name_API_Function: ['Name_API_Function', 'name_API_Function'],
    name_DataBase: ['Name_DataBase', 'name_DataBase'],
    name_Stored: ['Name_Stored', 'name_Stored'],
  }
  const keys = fallbacks[col]
  if (keys) for (const k of keys) if (row[k] != null && row[k] !== '') return row[k]
  return row[col]
}

export default function App() {
  const [config, setConfig] = useState(null)
  const [configError, setConfigError] = useState(null)
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [columnFilters, setColumnFilters] = useState(() =>
    Object.fromEntries(TABLE_COLUMNS.map((c) => [c, '']))
  )
  const [columnWidths, setColumnWidths] = useState(() => ({ ...DEFAULT_COLUMN_WIDTHS }))
  const [resizing, setResizing] = useState(null)
  const [sortBy, setSortBy] = useState(SORT_DEFAULT)
  const [sortDir, setSortDir] = useState('asc')
  const [viewRow, setViewRow] = useState(null)

  useEffect(() => {
    loadApiConfig()
      .then(setConfig)
      .catch((e) => setConfigError(e?.message ?? 'Failed to load config'))
  }, [])

  const loadTable = useCallback(async () => {
    if (!config) return
    setColumnFilters(() => Object.fromEntries(TABLE_COLUMNS.map((c) => [c, ''])))
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAllMapFunction(config, '')
      setList(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e?.message ?? String(e))
      setList([])
    } finally {
      setLoading(false)
    }
  }, [config])

  useEffect(() => {
    if (!config) return
    loadTable()
  }, [config, loadTable])

  const setColumnFilter = useCallback((col, value) => {
    setColumnFilters((prev) => ({ ...prev, [col]: value }))
  }, [])

  const filtered = useMemo(() => {
    return list.filter((row) =>
      TABLE_COLUMNS.every((col) => {
        const q = (columnFilters[col] ?? '').trim().toLowerCase()
        if (!q) return true
        const cell = getCellValue(row, col)
        const str = cell == null ? '' : String(cell).toLowerCase()
        return str.includes(q)
      })
    )
  }, [list, columnFilters])

  const hasActiveFilter = TABLE_COLUMNS.some((col) => (columnFilters[col] ?? '').trim() !== '')

  const sorted = useMemo(() => {
    const field = getSortField(sortBy)
    return [...filtered].sort((a, b) => {
      const valA = sortBy === 'View' ? a[field] : getCellValue(a, sortBy)
      const valB = sortBy === 'View' ? b[field] : getCellValue(b, sortBy)
      let cmp = compareCell(valA, valB, sortDir)
      if (cmp !== 0) return cmp
      return compareCell(getCellValue(a, SORT_TIEBREAKER), getCellValue(b, SORT_TIEBREAKER), 'asc')
    })
  }, [filtered, sortBy, sortDir])

  const handleSort = useCallback((columnKey) => {
    if (sortBy === columnKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(columnKey)
      setSortDir('asc')
    }
  }, [sortBy])

  const handleSortClick = useCallback((columnKey, e) => {
    if (e.target.closest('input') || e.target.closest('.app-table-resize')) return
    handleSort(columnKey)
  }, [handleSort])

  const handleResizeStart = useCallback((colKey, e) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = columnWidths[colKey] ?? 100
    setResizing({ colKey, startX, startW })
  }, [columnWidths])

  useEffect(() => {
    if (!resizing) return
    const onMove = (e) => {
      const delta = e.clientX - resizing.startX
      const newW = Math.max(40, resizing.startW + delta)
      setColumnWidths((prev) => ({ ...prev, [resizing.colKey]: newW }))
    }
    const onEnd = () => setResizing(null)
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onEnd)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onEnd)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [resizing])

  if (configError) {
    return (
      <div className="app app--fullpage app--dark">
        <div className="app-error">Config error: {configError}</div>
      </div>
    )
  }

  if (!config) {
    return (
      <div className="app app--fullpage app--dark">
        <div className="app-loading">Loading config…</div>
      </div>
    )
  }

  return (
    <div className="app app--fullpage app--dark">
      <div className="app-inner">
        <header className="app-header">
          <h1 className="app-title">ATS Flow Mapping</h1>
          <div className="app-header-actions">
            <button
              type="button"
              className="app-btn app-btn-reload"
              onClick={loadTable}
              disabled={loading}
              title="Reload"
              aria-label="Reload table"
            >
              <span aria-hidden>↻</span> Reload
            </button>
          </div>
        </header>

        <div className="app-main">
          <div className="app-table-toolbar">
            <span className="app-table-count">
              {loading ? '…' : hasActiveFilter ? `${filtered.length} แถวที่ตรง (จาก ${list.length})` : `${filtered.length} แถว`}
            </span>
          </div>

          <div className="app-table-wrap">
            {loading && list.length === 0 ? (
              <div className="app-table-message">Loading…</div>
            ) : error ? (
              <div className="app-table-message app-table-message--error">{error}</div>
            ) : list.length === 0 ? (
              <div className="app-table-message">No data</div>
            ) : (
              <table className="app-table app-table--resizable" style={{ tableLayout: 'fixed' }}>
                <colgroup>
                  <col style={{ width: columnWidths.View }} />
                  {TABLE_COLUMNS.map((col) => (
                    <col key={col} style={{ width: columnWidths[col] }} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th
                      className={`app-table-th app-table-th--action app-table-th--sortable ${sortBy === 'View' ? 'app-table-th--sorted' : ''}`}
                      onClick={(e) => handleSortClick('View', e)}
                      title="Sort by View (ID)"
                    >
                      <span className="app-table-th-inner">
                        View
                        {sortBy === 'View' && (
                          <span className="app-table-sort-icon" aria-hidden>
                            {sortDir === 'asc' ? ' ↑' : ' ↓'}
                          </span>
                        )}
                      </span>
                    </th>
                    {TABLE_COLUMNS.map((col) => (
                      <th
                        key={col}
                        className={`app-table-th app-table-th--resizable app-table-th--sortable ${sortBy === col ? 'app-table-th--sorted' : ''}`}
                        style={{ width: columnWidths[col] }}
                        onClick={(e) => handleSortClick(col, e)}
                        title={`Sort by ${col}`}
                      >
                        <span className="app-table-th-inner">
                          {col}
                          {sortBy === col && (
                            <span className="app-table-sort-icon" aria-hidden>
                              {sortDir === 'asc' ? ' ↑' : ' ↓'}
                            </span>
                          )}
                        </span>
                        <input
                          type="text"
                          className="app-table-filter"
                          placeholder="Search…"
                          value={columnFilters[col] ?? ''}
                          onChange={(e) => setColumnFilter(col, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Search ${col}`}
                        />
                        <span
                          className="app-table-resize"
                          onMouseDown={(e) => handleResizeStart(col, e)}
                          role="separator"
                          aria-orientation="vertical"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sorted.length === 0 ? (
                    <tr className="app-table-tr app-table-tr--empty">
                      <td colSpan={TABLE_COLUMNS.length + 1} className="app-table-td app-table-td--empty">
                        ไม่พบแถวที่ตรงกับคำค้น
                      </td>
                    </tr>
                  ) : (
                    sorted.map((row, i) => (
                      <tr key={`${row.id_UI_Function ?? 'r'}-${i}`} className="app-table-tr">
                        <td className="app-table-td app-table-td--action">
                          <button
                            type="button"
                            className="app-btn-icon"
                            onClick={() => setViewRow(row)}
                            title="View details"
                            aria-label="View details"
                          >
                            <span aria-hidden>👁</span>
                          </button>
                        </td>
                        {TABLE_COLUMNS.map((col) => (
                          <td key={col} className="app-table-td" title={formatCell(getCellValue(row, col))}>
                            {formatCell(getCellValue(row, col))}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {viewRow != null && (
        <div
          className="app-dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
        >
          <div className="app-dialog">
            <div className="app-dialog-header">
              <h2 id="dialog-title" className="app-dialog-title">
                {viewRow.name_UIFunction ?? '—'}
              </h2>
              <button
                type="button"
                className="app-btn app-dialog-close"
                onClick={() => setViewRow(null)}
                aria-label="Close"
              >
                Close
              </button>
            </div>
            <div className="app-dialog-body">
              <div className="app-dialog-info">
                {DIALOG_FIELDS.map(({ key, label }) => (
                  <div key={key} className="app-dialog-row">
                    <span className="app-dialog-label">{label}:</span>
                    <span className="app-dialog-value app-dialog-value--text">
                      {viewRow[key] != null && viewRow[key] !== '' ? String(viewRow[key]) : '—'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="app-dialog-codes">
                <div className="app-dialog-box">
                  <span className="app-dialog-box-label">Request:</span>
                  <div className="app-dialog-code-wrap">
                    <JsonCode text={viewRow.req} />
                  </div>
                </div>
                <div className="app-dialog-box">
                  <span className="app-dialog-box-label">Response:</span>
                  <div className="app-dialog-code-wrap">
                    <JsonCode text={viewRow.resp} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
