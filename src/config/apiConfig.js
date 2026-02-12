const BOX_KEYS = [
  'ServiceName',
  'UIFunctionName',
  'ProjectBase_API_Name',
  'Name_API_ControllerName',
  'Name_API_Function',
  'Name_Stored',
]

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

export { BOX_KEYS }
