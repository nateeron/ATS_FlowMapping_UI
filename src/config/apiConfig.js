const BOX_KEYS = [
  // จัดลำดับให้ UI Function Name และ Stored อยู่ด้านหน้าสุด (ชิดซ้าย)
  'UIFunctionName',
  'Name_Stored',
  'ServiceName',
  'ProjectBase_API_Name',
  'Name_API_ControllerName',
  'Name_API_Function',
]

// จาก schema_ADILibrary.json: แต่ละ Box ใช้ value = id, text = ชื่อแสดง
const BOX_LIST_FIELDS = {
  ServiceName: { valueKey: 'id_UI_ServiceName', textKey: 'uI_ServiceName' },
  UIFunctionName: { valueKey: 'id_FN_UI', textKey: 'Name_FN_UI' },
  ProjectBase_API_Name: { valueKey: 'id_API_ProjectBase', textKey: 'ProjectBase_Name' },
  Name_API_ControllerName: { valueKey: 'id_Controller', textKey: 'ControllerName' },
  Name_API_Function: { valueKey: 'id_API_Function', textKey: 'Name_API_Function' },
  Name_Stored: { valueKey: 'id_Stored', textKey: 'Name_Stored' },
}

// field id ที่ได้จาก API Mapping (Get_Mapping_By_StoredId / Get_Mapping_By_UiFunctionId)
// ใช้สำหรับเอาไป match กับ list เดิมในแต่ละ Box
const BOX_MAP_ID_FIELDS = {
  ServiceName: 'Id_UI_ServiceName',
  UIFunctionName: 'Id_FN_UI',
  ProjectBase_API_Name: 'Id_API_ProjectBase',
  Name_API_ControllerName: 'Id_Controller',
  Name_API_Function: 'Id_API_Function',
  Name_Stored: 'Id_Stored',
}

const DEFAULT_CONFIG = {
  baseUrl: '',
  subApis: Object.fromEntries(BOX_KEYS.map((k) => [k, `/${k}`])),
}

let cachedConfig = null

export async function loadApiConfig() {
  if (cachedConfig) return cachedConfig
  try {
    const base = import.meta.env.BASE_URL || '/'
    const url = `${base}config/apiConfig.json?t=${Date.now()}`
    const res = await fetch(url)
    if (!res.ok) throw new Error('Config fetch failed')
    const data = await res.json()
    cachedConfig = {
      baseUrl: data.baseUrl ?? DEFAULT_CONFIG.baseUrl,
      subApis: { ...DEFAULT_CONFIG.subApis, ...data.subApis },
    }
    return cachedConfig
  } catch {
    cachedConfig = DEFAULT_CONFIG
    return cachedConfig
  }
}

export function getApiUrl(config, boxKey) {
  const base = (config?.baseUrl ?? '').replace(/\/$/, '')
  const path = config?.subApis?.[boxKey] ?? `/${boxKey}`
  const sub = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${sub}` : sub
}

export { BOX_KEYS, BOX_LIST_FIELDS, BOX_MAP_ID_FIELDS }
