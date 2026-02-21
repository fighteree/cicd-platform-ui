import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    tenantId: Number(localStorage.getItem('tenantId') || 0),
    username: localStorage.getItem('username') || '',
    role: localStorage.getItem('role') || ''
  }),
  actions: {
    setLogin(res) {
      this.token = res.token
      this.tenantId = res.tenantId
      this.username = res.username
      this.role = res.role
      localStorage.setItem('token', this.token)
      localStorage.setItem('tenantId', String(this.tenantId))
      localStorage.setItem('username', this.username)
      localStorage.setItem('role', this.role)
    },
    logout() {
      this.token = ''
      this.tenantId = 0
      this.username = ''
      this.role = ''
      localStorage.removeItem('token')
      localStorage.removeItem('tenantId')
      localStorage.removeItem('username')
      localStorage.removeItem('role')
    }
  }
})

