import { getApiUrl } from '../config/apiConfig'

export async function fetchBoxData(config, boxKey, activeFilter = null) {
  const url = getApiUrl(config, boxKey)
  const bodyValue = activeFilter != null && activeFilter !== '' ? activeFilter : ''
  const body = { [boxKey]: bodyValue }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`API error ${res.status}: ${url}`)
  const data = await res.json()
  const list = Array.isArray(data) ? data : data?.items ?? data?.data ?? (data ? [data] : [])
  return list
}

async function fetchMapEndpoint(config, endpointKey) {
  const url = getApiUrl(config, endpointKey)
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) throw new Error(`API error ${res.status}: ${url}`)
  const data = await res.json()
  return Array.isArray(data) ? data : data?.items ?? data?.data ?? (data ? [data] : [])
}

export async function fetchMapProjectApi(config) {
  return fetchMapEndpoint(config, 'Get_ADM_Map_Project_API')
}

export async function fetchMapApiStore(config) {
  return fetchMapEndpoint(config, 'Get_ADM_Map_API_Store')
}
