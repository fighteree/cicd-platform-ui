import { http } from './http'

export async function listRepos(keyword) {
  const { data } = await http.get('/api/repos', { params: { keyword } })
  return data
}

export async function createRepo(payload) {
  const { data } = await http.post('/api/repos', payload)
  return data
}

export async function updateRepo(id, payload) {
  const { data } = await http.put(`/api/repos/${id}`, payload)
  return data
}

export async function deleteRepo(id) {
  await http.delete(`/api/repos/${id}`)
}

export async function repoBranches(id) {
  const { data } = await http.get(`/api/repos/${id}/branches`)
  return data
}

