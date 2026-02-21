import { http } from './http'

export async function listServers(keyword) {
  const { data } = await http.get('/api/servers', { params: { keyword } })
  return data
}

export async function createServer(payload) {
  const { data } = await http.post('/api/servers', payload)
  return data
}

export async function updateServer(id, payload) {
  const { data } = await http.put(`/api/servers/${id}`, payload)
  return data
}

export async function deleteServer(id) {
  await http.delete(`/api/servers/${id}`)
}

