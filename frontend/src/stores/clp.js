// 📂 src/stores/clp.js
import { defineStore } from 'pinia'
import clpService from '../services/clpService'

export const useClpStore = defineStore('clp', {
  state: () => ({
    status: {},     // dados retornados pelo backend
    loading: false, // indica se está carregando
    error: null     // mensagem de erro
  }),

  actions: {
    async lerStatus() {
      this.loading = true
      this.error = null
      try {
        const { data } = await clpService.lerStatus()
        this.status = data || {}
      } catch (err) {
        this.error = err.response?.data?.mensagem || err.message
      } finally {
        this.loading = false
      }
    },

    async iniciarProducao() {
      this.loading = true
      this.error = null
      try {
        await clpService.iniciarProducao()
        await this.lerStatus() // atualiza status após comando
      } catch (err) {
        this.error = err.response?.data?.mensagem || err.message
      } finally {
        this.loading = false
      }
    },

    async resetPLC() {
      this.loading = true
      this.error = null
      try {
        await clpService.resetPLC()
        await this.lerStatus()
      } catch (err) {
        this.error = err.response?.data?.mensagem || err.message
      } finally {
        this.loading = false
      }
    },

    async abortarPedido() {
      this.loading = true
      this.error = null
      try {
        await clpService.abortarPedido()
        await this.lerStatus()
      } catch (err) {
        this.error = err.response?.data?.mensagem || err.message
      } finally {
        this.loading = false
      }
    },

    async enviarPedido(op, produto, quant) {
      this.loading = true
      this.error = null
      try {
        await clpService.enviarPedido(op, produto, quant)
        await this.lerStatus()
      } catch (err) {
        this.error = err.response?.data?.mensagem || err.message
      } finally {
        this.loading = false
      }
    }
  },

  getters: {
    producaoInfo: (state) => ({
      boas: state.status.mesPcsBoas ?? 0,
      ruins: state.status.mesPcsRuins ?? 0,
      ciclo: state.status.mesProd ? `${state.status.mesProd}s` : 'N/A'
    })
  }
})
