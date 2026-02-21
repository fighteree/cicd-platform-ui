import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../stores/auth'

export const http = axios.create({
  baseURL: '/'
})

http.interceptors.request.use((config) => {
  const auth = useAuthStore()
  if (auth.token) config.headers.Authorization = `Bearer ${auth.token}`
  return config
})

/** 统一从后端错误响应中取出 message 并提示用户 */
function getErrorMessage(err) {
  const msg = err?.response?.data?.message
  if (msg && typeof msg === 'string') return msg
  return err?.message || '请求失败，请稍后重试'
}

http.interceptors.response.use(
  (res) => res,
  (err) => {
    ElMessage.error(getErrorMessage(err))
    return Promise.reject(err)
  }
)

