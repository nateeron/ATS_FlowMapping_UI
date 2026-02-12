import { useState, useEffect, useCallback, useMemo } from 'react'
import { loadApiConfig, BOX_KEYS } from './config/apiConfig'
import { fetchBoxData } from './services/api'
import DataBox from './components/DataBox'
import './App.css'

export default function App() {
  const [config, setConfig] = useState(null)
  const [boxData, setBoxData] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, []])))
  const [boxError, setBoxError] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, null])))
  const [loading, setLoading] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, false])))
  const [activeItem, setActiveItem] = useState(null)
  const [activeBoxKey, setActiveBoxKey] = useState(null)
  const [filterItem, setFilterItem] = useState(null)
  const [configError, setConfigError] = useState(null)

  useEffect(() => {
    loadApiConfig()
      .then(setConfig)
      .catch((e) => setConfigError(e?.message ?? 'Failed to load config'))
  }, [])

  const loadAllBoxes = useCallback(
    async (filter = null) => {
      if (!config) return
      const filterValue =
        filter != null
          ? typeof filter === 'object'
            ? JSON.stringify(filter)
            : String(filter)
          : null

      setLoading(Object.fromEntries(BOX_KEYS.map((k) => [k, true])))
      setBoxError(Object.fromEntries(BOX_KEYS.map((k) => [k, null])))

      try {
        const results = await Promise.allSettled(
          BOX_KEYS.map((key) => fetchBoxData(config, key, filterValue))
        )

        setBoxData((prev) => {
          const next = { ...prev }
          BOX_KEYS.forEach((key, i) => {
            const r = results[i]
            next[key] = r.status === 'fulfilled' ? r.value : []
          })
          return next
        })

        setBoxError((prev) => {
          const next = { ...prev }
          BOX_KEYS.forEach((key, i) => {
            const r = results[i]
            next[key] =
              r.status === 'rejected'
                ? r.reason?.message ?? String(r.reason)
                : null
          })
          return next
        })
      } finally {
        setLoading(Object.fromEntries(BOX_KEYS.map((k) => [k, false])))
      }
    },
    [config]
  )

  useEffect(() => {
    if (!config) return
    loadAllBoxes(filterItem)
  }, [config, filterItem, loadAllBoxes])

  const handleItemClick = useCallback((item, boxKey) => {
    setActiveItem(item)
    setActiveBoxKey(boxKey)
    // ใช้ UIFunctionName เป็น filter หลักสำหรับเรียก API
    if (boxKey === 'UIFunctionName') {
      setFilterItem(item)
    }
  }, [])

  const handleReload = useCallback(() => {
    setActiveItem(null)
    setActiveBoxKey(null)
    setFilterItem(null)
    loadAllBoxes(null)
  }, [loadAllBoxes])

  const activeId = useMemo(() => {
    if (activeItem == null) return null
    if (typeof activeItem !== 'object') return String(activeItem)
    const idKey = Object.keys(activeItem).find(
      (k) => k.startsWith('id_') && activeItem[k] != null
    )
    if (idKey) return String(activeItem[idKey])
    if (activeItem.id != null) return String(activeItem.id)
    return null
  }, [activeItem])

  if (configError) {
    return (
      <div className="app app--fullpage app--dark">
        <div className="app-error">
          Config error: {configError}. Check <code>public/config/apiConfig.json</code> and base URL.
        </div>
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
          {activeBoxKey && activeItem && (
            <span className="app-active">
              Filter box: {activeBoxKey}
            </span>
          )}
        </header>
        <div className="app-boxes">
          {BOX_KEYS.map((boxKey) => (
            <DataBox
              key={boxKey}
              boxKey={boxKey}
              list={boxData[boxKey] ?? []}
              loading={loading[boxKey]}
              error={boxError[boxKey]}
              onItemClick={handleItemClick}
              onReload={handleReload}
              activeId={activeId}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
