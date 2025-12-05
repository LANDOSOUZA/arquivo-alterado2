import api from './api'

// Helper para POST em /clp/*
async function postClp(endpoint, action, body = {}) {
  try {
    const token = localStorage.getItem('token')
    console.log(`📡 POST /clp/${endpoint} → token atual:`, token)

    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    if (!token) {
      console.warn('⚠️ Nenhum token encontrado, requisição vai sem Authorization')
    }

    const res = await api.post(`/clp/${endpoint}`, body, { headers })
    console.log(`✅ POST /clp/${endpoint} resposta:`, res.status, res.data)
    return res
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.mensagem || err.message
    console.error(`❌ Erro ao ${action}:`, msg)
    throw err
  }
}

// Helper para GET em /clp/*
async function getClp(endpoint, action, params = {}) {
  try {
    const token = localStorage.getItem('token')
    console.log(`📡 GET /clp/${endpoint} → token atual:`, token)

    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    if (!token) {
      console.warn('⚠️ Nenhum token encontrado, requisição vai sem Authorization')
    }

    const res = await api.get(`/clp/${endpoint}`, { params, headers })
    console.log(`✅ GET /clp/${endpoint} resposta:`, res.status, res.data)
    return res
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.mensagem || err.message
    console.error(`❌ Erro ao ${action}:`, msg)
    throw err
  }
}

export default {
  async lerStatus() {
    console.log('🔎 Chamando lerStatus()')
    return getClp('status', 'ler status do CLP')
  },

  async iniciarProducao() {
    console.log('🔎 Chamando iniciarProducao()')
    return postClp('iniciar', 'iniciar produção')
  },

  async resetPLC() {
    console.log('🔎 Chamando resetPLC()')
    return postClp('reset', 'resetar PLC')
  },

  async abortarPedido() {
    console.log('🔎 Chamando abortarPedido()')
    return postClp('abortar', 'abortar pedido')
  },

  async enviarPedido(op, produto, quant) {
    console.log('🔎 Chamando enviarPedido()', { op, produto, quant })
    return postClp('pedido', 'enviar pedido ao CLP', { op, produto, quant })
  },

  async atualizarStatusCLP(pedidoId, status, itemId) {
    console.log('🔎 Chamando atualizarStatusCLP()', { pedidoId, status, itemId })

    const token = localStorage.getItem('token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}

    const res = await api.put(`/pedido/admin/${pedidoId}/status`, { status }, { headers })
    console.log(`✅ PUT /pedido/admin/${pedidoId}/status resposta:`, res.status, res.data)
    return res
  }
}
