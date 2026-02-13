import { BOX_KEYS } from '../config/apiConfig'
import { fetchMapProjectApi, fetchMapApiStore, fetchBoxData } from '../services/api'

// SQL column mapping: us.UI_ServiceName AS ServiceName, uf.Name_FN_UI AS UIFunctionName,
// PB.ProjectBase_Name AS ProjectBase_API_Name, ac.ControllerName AS Name_API_ControllerName,
// af.Name_API_Function AS Name_API_Function, dbs.Name_DataBase, dbs.Name_Stored
const FIELD_BY_BOX = {
  ServiceName: ['uI_ServiceName', 'UI_ServiceName', 'ServiceName'],
  UIFunctionName: ['name_UIFunction', 'Name_FN_UI', 'UIFunctionName'],
  ProjectBase_API_Name: ['ProjectBase_Name', 'ProjectBase_API_Name'],
  Name_API_ControllerName: ['ControllerName', 'controllerName', 'Name_API_ControllerName'],
  Name_API_Function: ['Name_API_Function'],
  Name_DataBase: ['Name_DataBase', 'name_DataBase'],
  Name_Stored: ['Name_Stored'],
}

function getRowValue(row, boxKey) {
  if (row == null) return null
  const keys = FIELD_BY_BOX[boxKey]
  if (keys) for (const k of keys) if (row[k] != null) return row[k]
  const nameKey = Object.keys(row).find((k) => k.startsWith('name_') && row[k] != null)
  return nameKey ? row[nameKey] : row.name ?? row.label ?? row.id ?? null
}

function getItemValue(item, boxKey) {
  if (item == null) return null
  if (typeof item !== 'object') return item
  const keys = FIELD_BY_BOX[boxKey]
  if (keys) for (const k of keys) if (item[k] != null) return item[k]
  const nameKey = Object.keys(item).find((k) => k.startsWith('name_') && item[k] != null)
  return nameKey ? item[nameKey] : item.name ?? item.label ?? item.id ?? null
}

function buildItemFromRow(row, boxKey) {
  if (row == null || typeof row !== 'object') return row
  const item = { ...row }
  if (boxKey === 'ServiceName') item.uI_ServiceName = getRowValue(row, boxKey)
  if (boxKey === 'Name_API_ControllerName') item.controllerName = getRowValue(row, boxKey)
  return item
}

// SQL: ADM_Map_API_Store mas LEFT JOIN on mas.id_API_Function = mp.id_API_Function AND mas.id_Controller = ac.id_Controller
// So join key is (id_API_Function, id_Controller) only - numeric IDs, not names
function mergeMapData(projectApi, apiStore) {
  if (!Array.isArray(projectApi) || projectApi.length === 0) return []
  if (!Array.isArray(apiStore) || apiStore.length === 0)
    return projectApi.map((p) => ({ ...p, Name_DataBase: null, Name_Stored: null, id_Stored: null }))
  const byKey = (r) => {
    const idFn = r.id_API_Function != null ? String(r.id_API_Function) : ''
    const idCtrl = r.id_Controller != null ? String(r.id_Controller) : ''
    return `${idFn}_${idCtrl}`
  }
  return projectApi.flatMap((p) => {
    const key = byKey(p)
    const stores = apiStore.filter((s) => byKey(s) === key)
    if (stores.length === 0) return [{ ...p, Name_DataBase: null, Name_Stored: null, id_Stored: null }]
    return stores.map((s) => ({ ...p, ...s }))
  })
}

function filterRows(rows, filters) {
  if (!rows.length) return rows
  return rows.filter((row) => {
    for (const boxKey of Object.keys(filters)) {
      const selected = filters[boxKey]
      if (selected == null) continue
      if (boxKey === 'Name_Stored') {
        const rowDb = getRowValue(row, 'Name_DataBase')
        const rowSt = getRowValue(row, 'Name_Stored')
        const selDb = getItemValue(selected, 'Name_DataBase') ?? selected.name_DataBase
        const selSt = getItemValue(selected, 'Name_Stored')
        if (String(rowDb ?? '') !== String(selDb ?? '') || String(rowSt ?? '') !== String(selSt ?? '')) return false
        continue
      }
      if (boxKey === 'Name_API_Function') {
        if (selected.id_API_Function != null && row.id_API_Function != null) {
          if (Number(selected.id_API_Function) !== Number(row.id_API_Function)) return false
          continue
        }
        const rowVal = getRowValue(row, boxKey)
        const selVal = getItemValue(selected, boxKey)
        if (String(rowVal ?? '') !== String(selVal ?? '')) return false
        continue
      }
      const rowVal = getRowValue(row, boxKey)
      const selVal = getItemValue(selected, boxKey)
      if (rowVal == null && selVal == null) continue
      if (String(rowVal) !== String(selVal)) return false
    }
    return true
  })
}

function getDistinctItems(rows, boxKey) {
  const seen = new Set()
  const list = []
  for (const row of rows) {
    let key
    if (boxKey === 'Name_Stored') {
      const idStored = row.id_Stored != null ? String(row.id_Stored) : null
      const db = getRowValue(row, 'Name_DataBase')
      const st = getRowValue(row, 'Name_Stored')
      key = idStored != null ? idStored : `${db ?? '__null__'}_${st ?? '__null__'}`
    } else if (boxKey === 'Name_API_Function') {
      const idFn = row.id_API_Function != null ? String(row.id_API_Function) : null
      const name = getRowValue(row, boxKey)
      key = idFn != null ? idFn : (name ?? '__null__')
    } else {
      const v = getRowValue(row, boxKey)
      key = v == null ? '__null__' : String(v)
    }
    if (seen.has(key)) continue
    seen.add(key)
    list.push(buildItemFromRow(row, boxKey))
  }
  return list
}

const initialState = {
  config: null,
  configError: null,
  mapProjectApi: [],
  mapApiStore: [],
  loading: false,
  error: null,
  filters: {},
  activeBoxKey: null,
}

export function getBoxLists(state) {
  const s = state ?? initialState
  const { mapProjectApi, mapApiStore, filters } = s
  const merged = mergeMapData(mapProjectApi, mapApiStore)
  const filtered = filterRows(merged, filters)
  const lists = {}
  for (const boxKey of BOX_KEYS) {
    lists[boxKey] = getDistinctItems(filtered, boxKey)
  }
  return lists
}

export function getActiveId(state) {
  const { filters, activeBoxKey } = state ?? initialState
  const byBox = activeBoxKey ? filters[activeBoxKey] : null
  if (byBox == null) return null
  if (typeof byBox !== 'object') return String(byBox)
  if (activeBoxKey === 'Name_Stored' && byBox.id_Stored != null) return String(byBox.id_Stored)
  if (activeBoxKey === 'Name_API_Function' && byBox.id_API_Function != null) return String(byBox.id_API_Function)
  if (activeBoxKey === 'UIFunctionName' && byBox.id_UI_Function != null) return String(byBox.id_UI_Function)
  if (byBox.id_FN_UI != null) return String(byBox.id_FN_UI)
  if (byBox.id != null) return String(byBox.id)
  if (byBox.id_Controller != null) return String(byBox.id_Controller)
  return getItemValue(byBox, activeBoxKey) ?? null
}

const SET_CONFIG = 'map/setConfig'
const SET_CONFIG_ERROR = 'map/setConfigError'
const SET_MAP_PROJECT_API = 'map/setMapProjectApi'
const SET_MAP_API_STORE = 'map/setMapApiStore'
const SET_LOADING = 'map/setLoading'
const SET_ERROR = 'map/setError'
const SET_FILTER = 'map/setFilter'
const CLEAR_FILTERS = 'map/clearFilters'

export function setConfig(payload) {
  return { type: SET_CONFIG, payload }
}
export function setConfigError(payload) {
  return { type: SET_CONFIG_ERROR, payload }
}
export function setMapProjectApi(payload) {
  return { type: SET_MAP_PROJECT_API, payload }
}
export function setMapApiStore(payload) {
  return { type: SET_MAP_API_STORE, payload }
}
export function setLoading(payload) {
  return { type: SET_LOADING, payload }
}
export function setError(payload) {
  return { type: SET_ERROR, payload }
}
export function setFilter(boxKey, item) {
  return { type: SET_FILTER, payload: { boxKey, item } }
}
export function clearFilters() {
  return { type: CLEAR_FILTERS }
}

function mapReducer(state = initialState, action) {
  switch (action.type) {
    case SET_CONFIG:
      return { ...state, config: action.payload, configError: null }
    case SET_CONFIG_ERROR:
      return { ...state, configError: action.payload }
    case SET_MAP_PROJECT_API:
      return { ...state, mapProjectApi: Array.isArray(action.payload) ? action.payload : [], error: null }
    case SET_MAP_API_STORE:
      return { ...state, mapApiStore: Array.isArray(action.payload) ? action.payload : [], error: null }
    case SET_LOADING:
      return { ...state, loading: action.payload }
    case SET_ERROR:
      return { ...state, error: action.payload }
    case SET_FILTER: {
      const { boxKey, item } = action.payload
      if (!boxKey) return state
      return {
        ...state,
        filters: { ...state.filters, [boxKey]: item },
        activeBoxKey: boxKey,
      }
    }
    case CLEAR_FILTERS:
      return { ...state, filters: {}, activeBoxKey: null }
    default:
      return state
  }
}

export const loadMapData = () => async (dispatch, getState) => {
  const config = getState().config
  if (!config) return
  dispatch(setLoading(true))
  dispatch(setError(null))
  try {
    const [projectApi, apiStore] = await Promise.all([
      fetchMapProjectApi(config),
      fetchMapApiStore(config),
    ])
    dispatch(setMapProjectApi(projectApi))
    dispatch(setMapApiStore(apiStore))
  } catch (e) {
    dispatch(setError(e?.message ?? String(e)))
  } finally {
    dispatch(setLoading(false))
  }
}

function getFilterValueForApi(filters, activeBoxKey) {
  const item = activeBoxKey ? filters[activeBoxKey] : null
  if (item == null) return null
  if (typeof item !== 'object') return String(item)
  return JSON.stringify(item)
}

export const loadAllBoxes = () => async (dispatch, getState) => {
  // คงฟังก์ชันไว้เผื่อใช้ภายหลัง แต่ตอนนี้ไม่เรียกใช้แล้ว
  // เพราะ UI ใช้ข้อมูลจาก mapProjectApi + mapApiStore แล้ว filter ฝั่ง client
}

export default mapReducer
