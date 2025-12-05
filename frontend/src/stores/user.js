// 📂 src/stores/user.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import clienteService from '../services/clienteService'

export const useUserStore = defineStore('user', () => {
  const token = ref(null)
  const user = ref(null)
  const usuarios = ref([])
  const error = ref(null)

  async function login(dados) {
    try {
      console.log('🚀 Tentando login com dados:', dados)
      const res = await clienteService.loginCliente(dados)

      // Salva no estado
      token.value = res.token
      user.value = res.user
      error.value = null

      // Salva no localStorage
      if (res.token) {
        localStorage.setItem('token', res.token)
        console.log('🔑 Token salvo no localStorage:', res.token)
      } else {
        console.warn('⚠️ Backend não retornou token no login:', res)
      }

      return res
    } catch (err) {
      error.value = err.response?.data?.mensagem || err.message || 'Erro inesperado'
      console.error('❌ Erro no login:', error.value)
      throw err
    }
  }

  async function cadastrar(dados) {
    try {
      const res = await clienteService.cadastrarCliente(dados)
      token.value = res.token
      user.value = res.user
      error.value = null

      if (res.token) {
        localStorage.setItem('token', res.token)
        console.log('🔑 Token salvo no localStorage (cadastro):', res.token)
      }

      return res
    } catch (err) {
      error.value = err.response?.data?.mensagem || err.message || 'Erro inesperado'
      console.error('❌ Erro no cadastro:', error.value)
      throw err
    }
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    console.log('👋 Logout realizado, token removido do localStorage')
  }

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin' || user.value?.role === 'superadmin')
  const isSuperAdmin = computed(() => user.value?.role === 'superadmin')

  return {
    token, user, usuarios, error,
    login, cadastrar,
    listarUsuarios: async () => { /* ... */ }, // mantive simplificado
    atualizarRole: async () => { /* ... */ },
    atualizarStatus: async () => { /* ... */ },
    excluirUsuario: async () => { /* ... */ },
    logout,
    isAuthenticated, isAdmin, isSuperAdmin
  }
})
