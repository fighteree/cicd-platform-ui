import { http } from './http'

export async function listTasks(keyword, repoId) {
  const { data } = await http.get('/api/tasks', { params: { keyword, repoId } })
  return data
}

export async function createTask(payload) {
  const { data } = await http.post('/api/tasks', payload)
  return data
}

export async function updateTask(id, payload) {
  const { data } = await http.put(`/api/tasks/${id}`, payload)
  return data
}

export async function deleteTask(id) {
  await http.delete(`/api/tasks/${id}`)
}

