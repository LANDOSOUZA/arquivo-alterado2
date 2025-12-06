// 📂 src/services/produtoService.js
import api from './api'

export default {
  // ============================
  // 📌 Funcionalidades de Produtos
  // ============================

  // Lista todos os produtos
  async listarProdutos() {
    return api.get('/produto')
  },

  // Detalha um produto específico
  async detalharProduto(id) {
    return api.get(`/produto/${id}`)
  },

  // Cadastra um novo produto
  async cadastrarProduto(dados) {
    return api.post('/produto', dados)
  },

  // Atualiza um produto existente
  async atualizarProduto(id, dados) {
    return api.put(`/produto/${id}`, dados)
  },

  // Atualiza apenas o status de um produto
  async atualizarStatusProduto(id, status) {
    return api.patch(`/produto/${id}/status`, { status })
  },

  // Exclui um produto
  async excluirProduto(id) {
    return api.delete(`/produto/${id}`)
  }
}
