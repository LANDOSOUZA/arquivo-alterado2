// 📂 src/services/pedidoService.js
import api from './api'

export default {
  async liberarParaProducao(id) {
    return api.put(`/pedido/admin/${id}/status`, { status: 'em_processamento' })
  },

  async cadastrarPedido(itens) {
    return api.post('/pedido', { itens })
  },

  async listarPedidos() {
    return api.get('/pedido')
  },

  async historicoPedidos() {
    return api.get('/pedido/historico')
  },

  async cancelarPedido(id) {
    return api.patch(`/pedido/${id}/cancelar`, {})
  },

  async finalizarCompra(itens) {
    const { data } = await api.post('/pedido', { itens })
    return data
  },

  async limparPedidosCliente() {
    return api.delete('/pedido/limpar')
  },

  async detalharPedido(id) {
    return api.get(`/pedido/${id}`)
  },

  async atualizarPedido(id, dados) {
    return api.patch(`/pedido/${id}`, dados)
  },

  async limparPedidos() {
    return api.delete('/pedido/admin/limpar')
  },

  async gerarBalancete(periodo) {
    return api.get(`/pedido/admin/balancete?periodo=${periodo}`)
  },

  async anteciparPedido(id) {
    return api.put(`/pedido/admin/${id}/antecipar`, {})
  },

  async atualizarStatusPedido(id, status) {
    return api.put(`/pedido/admin/${id}/status`, { status })
  },

  async listarTodosPedidosAdmin() {
    return api.get('/pedido/admin')
  },

  async listarTodosPedidosSuperadmin() {
    return this.listarTodosPedidosAdmin()
  },

  async excluirTodosPedidosSuperadmin() {
    return this.limparPedidos()
  },

  async reordenarFilaMES(pedidoId, dados) {
    return api.put(`/pedido/mes/${pedidoId}/reordenar`, dados)
  }
}
