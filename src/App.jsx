import { useState, useEffect, useCallback, useMemo } from 'react'
import { loadApiConfig, BOX_KEYS, BOX_LIST_FIELDS } from './config/apiConfig'
import { fetchBoxData, fetchMappingByStoredId, fetchMappingByUiFunctionId } from './services/api'
import DataBox from './components/DataBox'
import './App.css'

export default function App() {
  const [config, setConfig] = useState(null)
  const [boxData, setBoxData] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, []])))
  const [boxError, setBoxError] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, null])))
  const [loading, setLoading] = useState(() => Object.fromEntries(BOX_KEYS.map((k) => [k, false])))
  const [activeItem, setActiveItem] = useState(null)
  const [activeBoxKey, setActiveBoxKey] = useState(null)
  const [mappingSummary, setMappingSummary] = useState([])
  const [configError, setConfigError] = useState(null)

  useEffect(() => {
    loadApiConfig()
      .then(setConfig)
      .catch((e) => setConfigError(e?.message ?? 'Failed to load config'))
  }, [])

  const loadAllBoxes = useCallback(
    async (filter = null) => {
      if (!config) return
      let filterValue = null
      if (filter != null) {
        if (typeof filter === 'object') {
          // set val = id ตาม Map (เลือกทีละ 1, ใช้ id ในการหา)
          const mapIdKeys = ['id_Map_Project_API', 'id_FN_UI', 'id_API_Function', 'id_Controller', 'id_Stored']
          const idKey =
            mapIdKeys.find((k) => filter[k] != null) ||
            Object.keys(filter).find((k) => k.startsWith('id_') && filter[k] != null) ||
            (filter.id != null ? 'id' : null)
          if (idKey) {
            filterValue = String(filter[idKey])
          } else {
            filterValue = JSON.stringify(filter)
          }
        } else {
          filterValue = String(filter)
        }
      }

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
    loadAllBoxes(null)
  }, [config, loadAllBoxes])

  const handleItemClick = useCallback(
    (item, boxKey) => {
      // Box Stored: log id/text และ call API Mapping แล้วใช้ id จาก resp filter Box อื่น
      if (boxKey === 'Name_Stored' && config && item) {
        const storedField = BOX_LIST_FIELDS.Name_Stored?.valueKey ?? 'id_Stored'
        const idStored = item[storedField]
        const text = item.Name_Stored ?? item.name_Stored ?? ''
        console.log('[Stored click]', { id_Stored: idStored, text })
        if (idStored == null) return

        ;(async () => {
          try {
            const resp = await fetchMappingByStoredId(config, idStored)
            console.log('[Get_Mapping_By_StoredId]', {
              path: config.subApis?.Get_Mapping_By_StoredId,
              req: { id_Stored: idStored },
              resp,
            })

            const mappings = Array.isArray(resp) ? resp : []

            // log value,text ของทุก Box จาก resp (ตาม mapping id + ชื่อที่เกี่ยวข้อง)
            const summary = mappings.map((m) => ({
              ServiceName: {
                value: m.id_UI_ServiceName,
                text: m.serviceName,
              },
              UIFunctionName: {
                value: m.id_FN_UI,
                text: m.uiFunctionName,
              },
              Path: {
                value: null,
                text: m.path ?? m.Path_FU ?? '',
              },
              ProjectBase_API_Name: {
                value: m.id_API_ProjectBase,
                text: m.projectBase_API_Name,
              },
              Name_API_ControllerName: {
                value: m.id_Controller,
                text: m.name_API_ControllerName,
              },
              Name_API_Function: {
                value: m.id_API_Function,
                text: m.name_API_Function,
              },
              Name_Stored: {
                value: m.id_Stored,
                text: m.name_Stored,
              },
            }))
            console.log('[Mapping value/text by box]', summary)
            setMappingSummary(summary)

            // สร้าง list ใหม่ของแต่ละ Box จาก resp โดยตรง (ไม่ filter จากของเดิม)
            setBoxData((prev) => {
              const next = { ...prev }
              // เคลียร์เฉพาะ Box ที่ต้องการให้ถูก filter
              next.ServiceName = []
              next.UIFunctionName = []
              next.Name_API_Function = []
              next.Name_API_ControllerName = []
              next.ProjectBase_API_Name = []

              const pushDistinct = (boxKey, valueKey, rowObj) => {
                if (!valueKey) return
                const idVal = rowObj[valueKey]
                if (idVal == null) return
                const idStr = String(idVal)
                if (!next[boxKey].some((r) => String(r[valueKey]) === idStr)) {
                  next[boxKey].push(rowObj)
                }
              }

              mappings.forEach((m) => {
                // Service Name
                if (m.id_UI_ServiceName != null) {
                  pushDistinct('ServiceName', BOX_LIST_FIELDS.ServiceName.valueKey, {
                    id_UI_ServiceName: m.id_UI_ServiceName,
                    uI_ServiceName: m.serviceName,
                  })
                }

                // UI Function Name
                if (m.id_FN_UI != null) {
                  pushDistinct('UIFunctionName', BOX_LIST_FIELDS.UIFunctionName.valueKey, {
                    id_FN_UI: m.id_FN_UI,
                    Name_FN_UI: m.uiFunctionName,
                  })
                }

                // API Function
                if (m.id_API_Function != null) {
                  pushDistinct('Name_API_Function', BOX_LIST_FIELDS.Name_API_Function.valueKey, {
                    id_API_Function: m.id_API_Function,
                    Name_API_Function: m.name_API_Function,
                  })
                }

                // API Controller Name
                if (m.id_Controller != null) {
                  pushDistinct(
                    'Name_API_ControllerName',
                    BOX_LIST_FIELDS.Name_API_ControllerName.valueKey,
                    {
                      id_Controller: m.id_Controller,
                      ControllerName: m.name_API_ControllerName,
                    }
                  )
                }

                // Project Base API Name
                if (m.id_API_ProjectBase != null) {
                  pushDistinct(
                    'ProjectBase_API_Name',
                    BOX_LIST_FIELDS.ProjectBase_API_Name.valueKey,
                    {
                      id_API_ProjectBase: m.id_API_ProjectBase,
                      ProjectBase_Name: m.projectBase_API_Name,
                    }
                  )
                }
              })

              return next
            })
          } catch (e) {
            console.error('Get_Mapping_By_StoredId error', e)
          }
        })()

        return
      }

      // Box UI Function Name: call API Mapping แบบเดียวกัน (ใช้ Id_FN_UI)
      if (boxKey === 'UIFunctionName' && config && item) {
        const fnField = BOX_LIST_FIELDS.UIFunctionName?.valueKey ?? 'id_FN_UI'
        const idFnUi = item[fnField]
        const text = item.Name_FN_UI ?? item.UIFunctionName ?? ''
        console.log('[UIFunction click]', { id_FN_UI: idFnUi, text })
        if (idFnUi == null) return

        ;(async () => {
          try {
            const resp = await fetchMappingByUiFunctionId(config, idFnUi)
            console.log('[Get_Mapping_By_UiFunctionId]', {
              path: config.subApis?.Get_Mapping_By_UiFunctionId,
              req: { Id_FN_UI: idFnUi },
              resp,
            })

            const mappings = Array.isArray(resp) ? resp : []

            const summary = mappings.map((m) => ({
              ServiceName: {
                value: m.id_UI_ServiceName,
                text: m.serviceName,
              },
              UIFunctionName: {
                value: m.id_FN_UI,
                text: m.uiFunctionName,
              },
              Path: {
                value: null,
                text: m.path ?? m.Path_FU ?? '',
              },
              ProjectBase_API_Name: {
                value: m.id_API_ProjectBase,
                text: m.projectBase_API_Name,
              },
              Name_API_ControllerName: {
                value: m.id_Controller,
                text: m.name_API_ControllerName,
              },
              Name_API_Function: {
                value: m.id_API_Function,
                text: m.name_API_Function,
              },
              Name_Stored: {
                value: m.id_Stored,
                text: m.name_Stored,
              },
            }))
            console.log('[Mapping value/text by box from UI]', summary)
            setMappingSummary(summary)

            // ใช้ resp มาสร้าง list ใหม่เหมือนกรณี Stored แต่คราวนี้รวม Stored ด้วย
            setBoxData((prev) => {
              const next = { ...prev }
              next.ServiceName = []
              next.Name_API_Function = []
              next.Name_API_ControllerName = []
              next.ProjectBase_API_Name = []
              next.Name_Stored = []

              const pushDistinct = (boxKey, valueKey, rowObj) => {
                if (!valueKey) return
                const idVal = rowObj[valueKey]
                if (idVal == null) return
                const idStr = String(idVal)
                if (!next[boxKey].some((r) => String(r[valueKey]) === idStr)) {
                  next[boxKey].push(rowObj)
                }
              }

              mappings.forEach((m) => {
                if (m.id_UI_ServiceName != null) {
                  pushDistinct('ServiceName', BOX_LIST_FIELDS.ServiceName.valueKey, {
                    id_UI_ServiceName: m.id_UI_ServiceName,
                    uI_ServiceName: m.serviceName,
                  })
                }

                if (m.id_API_Function != null) {
                  pushDistinct('Name_API_Function', BOX_LIST_FIELDS.Name_API_Function.valueKey, {
                    id_API_Function: m.id_API_Function,
                    Name_API_Function: m.name_API_Function,
                  })
                }

                if (m.id_Controller != null) {
                  pushDistinct(
                    'Name_API_ControllerName',
                    BOX_LIST_FIELDS.Name_API_ControllerName.valueKey,
                    {
                      id_Controller: m.id_Controller,
                      ControllerName: m.name_API_ControllerName,
                    }
                  )
                }

                if (m.id_API_ProjectBase != null) {
                  pushDistinct(
                    'ProjectBase_API_Name',
                    BOX_LIST_FIELDS.ProjectBase_API_Name.valueKey,
                    {
                      id_API_ProjectBase: m.id_API_ProjectBase,
                      ProjectBase_Name: m.projectBase_API_Name,
                    }
                  )
                }

                if (m.id_Stored != null) {
                  pushDistinct('Name_Stored', BOX_LIST_FIELDS.Name_Stored.valueKey, {
                    id_Stored: m.id_Stored,
                    Name_DataBase: m.name_DataBase,
                    Name_Stored: m.name_Stored,
                  })
                }
              })

              return next
            })
          } catch (e) {
            console.error('Get_Mapping_By_UiFunctionId error', e)
          }
        })()

        return
      }

      // Box อื่น: แค่ set active ไว้ใช้ highlight ภายใน Box เท่านั้น (ไม่มี mapping action)
      setActiveItem(item)
      setActiveBoxKey(boxKey)
    },
    [config]
  )

  const handleReload = useCallback(() => {
    setActiveItem(null)
    setActiveBoxKey(null)
    setMappingSummary([])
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
        </header>
        {mappingSummary.length > 0 && (
          <div className="app-topbar">
            {mappingSummary.map((m, idx) => (
              <div className="app-topbar-card" key={idx}>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">Service Name:</span>
                  <span className="app-topbar-text">{m.ServiceName.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.ServiceName.value ?? '-'})</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">UI Function Name:</span>
                  <span className="app-topbar-text">{m.UIFunctionName.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.UIFunctionName.value ?? '-'})</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">Path:</span>
                  <span className="app-topbar-text">{m.Path?.text || '-'}</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">Project Base API Name:</span>
                  <span className="app-topbar-text">{m.ProjectBase_API_Name.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.ProjectBase_API_Name.value ?? '-'})</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">API Controller Name:</span>
                  <span className="app-topbar-text">{m.Name_API_ControllerName.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.Name_API_ControllerName.value ?? '-'})</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">API Function:</span>
                  <span className="app-topbar-text">{m.Name_API_Function.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.Name_API_Function.value ?? '-'})</span>
                </div>
                <div className="app-topbar-item">
                  <span className="app-topbar-label">Stored:</span>
                  <span className="app-topbar-text">{m.Name_Stored.text || '-'}</span>
                  <span className="app-topbar-id">(ID: {m.Name_Stored.value ?? '-'})</span>
                </div>
              </div>
            ))}
          </div>
        )}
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
