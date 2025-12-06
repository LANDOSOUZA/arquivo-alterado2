// 📂 src/services/authService.js
import api from './api'
import jwtDecode from 'jwt-decode'

const authService = {
  async login(email, senha) {
    try {
      const { data } = await api.post('/login', { email, senha })

      // 🔑 Salva token e role no localStorage
      if (data?.token) {
        localStorage.setItem('token', data.token)
      }
      if (data?.usuario?.role) {
        localStorage.setItem('role', data.usuario.role)
      }

      return { usuario: data.usuario, token: data.token }
    } catch (err) {
      const msg = err?.response?.data?.mensagem || err.message
      console.error('❌ Erro no login:', msg)
      throw err
    }
  },

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
  },

  getToken() {
    return localStorage.getItem('token')
  },

  getRole() {
    return localStorage.getItem('role')
  },

  isAuthenticated() {
    const token = localStorage.getItem('token')
    if (!token) return false
    try {
      const { exp } = jwtDecode(token)
      return Date.now() < exp * 1000
    } catch {
      return false
    }
  },

  async refreshToken() {
    try {
      const { data } = await api.post('/refresh')

      if (data?.token) {
        localStorage.setItem('token', data.token)
      }

      return data.token
    } catch (err) {
      const msg = err?.response?.data?.mensagem || err.message
      console.error('❌ Erro ao atualizar token:', msg)
      throw err
    }
  }
}

export default authService
