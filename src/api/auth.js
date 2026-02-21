import { http } from './http'

export async function loginApi(payload) {
  const { data } = await http.post('/api/auth/login', payload)
  return data
}

