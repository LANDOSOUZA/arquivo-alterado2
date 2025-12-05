// 📂 src/stores/pedidos.js
import clpService from '../services/clpService'
import { defineStore } from 'pinia'
import { useProdutoStore } from './produto'
import pedidoService from '../services/pedidoService'

export const usePedidosStore = defineStore('pedidos', {
  state: () => ({
    pedidos: [],
    historico: [],
    error: null,
    loading: false
  }),

  getters: {
    formatarStatus: () => (status) => {
      const mapa = {
        iniciado: 'iniciado',
        em_processamento: 'em_processamento',
        pronto: 'pronto',
        cancelado: 'cancelado'
      }
      return mapa[status] || status
    },

    formatarData: () => (data) => {
      return new Date(data).toLocaleString('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short'
      })
    },

    getQuantidade: () => (pedido, produtoId) => {
      const item = pedido?.itens?.find(i => i.produtoId === produtoId)
      return item ? item.quantidade : 0
    }
  },

  actions: {
    setErro(err) {
      console.error('[pedidos.store] erro:', err)
      this.error = err
    },

    async carregarPedidos() {
      this.loading = true
      this.error = null
      try {
        const produtoStore = useProdutoStore()

        // ✅ garante que os produtos estejam carregados antes de montar os pedidos
        if (!produtoStore.produtos.length) {
          await produtoStore.listarProdutos()
        }

        const { data } = await pedidoService.listarPedidos()
        const lista = Array.isArray(data?.pedidos) ? data.pedidos : []

        this.pedidos = lista.map(p => {
          const itens = Array.isArray(p.itens)
            ? p.itens.map(i => {
                const produtoId = typeof i.produtoId === 'object' && i.produtoId?._id
                  ? i.produtoId._id
                  : i.produtoId

                const produto = produtoStore.produtos.find(prod => prod._id === produtoId)
                const descricao = produto ? produto.nome : 'Produto não encontrado'

                return {
                  ...i,
                  produtoId,
                  descricao,
                  // usa valores do backend se existirem, senão calcula
                  precoUnitario: i.precoUnitario ?? (produto ? produto.preco : 0),
                  subtotal: i.subtotal ?? ((produto ? produto.preco : 0) * i.quantidade)
                }
              })
            : []

          // usa o total do backend se existir, senão calcula
          const total = p.total ?? itens.reduce((acc, i) => acc + i.subtotal, 0)

          return {
            ...p,
            itens,
            total
          }
        })

        console.log('[STORE] pedidos carregados:', this.pedidos)
        return this.pedidos
      } catch (err) {
        this.setErro(err)
        throw err
      } finally {
        this.loading = false
      }
    },

    async adicionarPedido(itens) {
      this.error = null
      try {
        const { data } = await pedidoService.cadastrarPedido(itens)
        const pedido = data?.pedido
        if (pedido) {
          const produtoStore = useProdutoStore()   // ✅ aqui dentro
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          const idx = this.pedidos.findIndex(p => p._id === normalizado._id)
          if (idx !== -1) {
            this.pedidos[idx] = normalizado
          } else {
            this.pedidos.push(normalizado)
          }
          return normalizado
        }
        return null
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },
    
    async finalizarCompra(itens) {
      this.error = null
      try {
        // itens: [{ produtoId: '<_id>', quantidade: N }]
        const { data } = await pedidoService.cadastrarPedido(itens)
        const pedido = data?.pedido
        if (pedido) {
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          const idx = this.pedidos.findIndex(p => p._id === normalizado._id)
          if (idx !== -1) {
            this.pedidos[idx] = normalizado
          } else {
            this.pedidos.push(normalizado)
          }
        }
        return {
          mensagem: data?.mensagem || 'Compra finalizada com sucesso',
          pedido: data?.pedido || null
        }
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async atualizarStatus(id, novoStatus) {
      this.error = null
      try {
        const { data } = await pedidoService.atualizarPedido(id, { status: novoStatus })
        const pedido = data?.pedido
        if (pedido) {
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          const idx = this.pedidos.findIndex(p => p._id === id)
          if (idx !== -1) {
            this.pedidos[idx] = normalizado
            this.pedidos = [...this.pedidos]
          }
          return normalizado
        }
        return null
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async mudarParaProcessando(pedidoId) {
      try {
        // reaproveita a função atualizarStatus
        return await this.atualizarStatus(pedidoId, 'processando')
      } catch (err) {
        console.error('Erro ao mudar para processando:', err)
        throw err
      }
    },

    async carregarHistorico() {
      this.error = null
      try {
        const { data } = await pedidoService.historicoPedidos()
        const lista = Array.isArray(data?.pedidos) ? data.pedidos : []
        this.historico = lista.map(p => ({
          ...p,
          itens: Array.isArray(p.itens)
            ? p.itens.map(i => ({
                ...i,
                produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                  ? i.produtoId._id
                  : i.produtoId
              }))
            : []
        }))
        return this.historico
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async limparPedidosCliente() {
      this.error = null
      try {
        await pedidoService.limparPedidosCliente()
        this.pedidos = []
        this.historico = []
        return {}
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async listarTodosPedidosAdmin() {
      this.error = null
      try {
        const { data } = await pedidoService.listarTodosPedidosAdmin()
        const lista = Array.isArray(data?.pedidos) ? data.pedidos : []

        this.pedidos = lista.map(p => {
          // calcula o total do pedido
          const total = Array.isArray(p.itens)
            ? p.itens.reduce((acc, i) => {
                const produto = produtoStore.produtos.find(prod => prod._id === i.produtoId)
                return produto ? acc + produto.preco * i.quantidade : acc
              }, 0)
            : 0

          return {
            ...p,
            total,
            itens: Array.isArray(p.itens)
              ? p.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
        })

        console.log('[STORE] pedidos carregados (admin):', this.pedidos)
        return this.pedidos
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async liberarPedido(id) {
      this.error = null
      try {
        const { data } = await pedidoService.liberarPedido(id)
        const pedido = data?.pedido
        if (pedido) {
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          const idx = this.pedidos.findIndex(p => p._id === id)
          if (idx !== -1) {
            this.pedidos[idx] = normalizado
            this.pedidos = [...this.pedidos]
          }
          return normalizado
        }
        return null
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async excluirPedidosClienteAdmin(codigoCliente) {
      this.error = null
      try {
        await pedidoService.excluirPedidosClienteAdmin(codigoCliente)
        this.pedidos = this.pedidos.filter(p => p.codigoCliente !== codigoCliente)
        return this.pedidos
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async limparPedidos() {
      this.error = null
      try {
        await pedidoService.limparPedidos()
        this.pedidos = []
        return []
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async reporEstoqueEPedido(pedidoId, itemId) {
      try {
        const response = await clpService.atualizarStatusCLP(
          pedidoId,
          'em_processamento',
          itemId // sempre o _id do produto (string)
        )
        return response.data
      } catch (err) {
        console.error('Erro ao repor estoque:', err)
        throw err
      }
    },

    async listarTodosPedidosAdmin() {
      this.error = null
      try {
        const { data } = await pedidoService.listarTodosPedidosAdmin()
        const lista = Array.isArray(data?.pedidos) ? data.pedidos : []

        this.pedidos = lista.map(p => {
          const itens = Array.isArray(p.itens)
            ? p.itens.map(i => {
                const produto = i.produtoId // já vem populado

                const precoUnitario = produto?.preco ?? 0
                const descricao = produto?.nome ?? 'Produto não encontrado'
                const subtotal = precoUnitario * i.quantidade

                return {
                  ...i,
                  produtoId: produto,   // mantém o objeto completo
                  descricao,
                  precoUnitario,
                  subtotal
                }
              })
            : []

          const total = itens.reduce((acc, i) => acc + i.subtotal, 0)

          return {
            ...p,
            itens,
            total
          }
        })

        console.log('[STORE] pedidos carregados (admin):', this.pedidos)
        return this.pedidos
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },


    async listarTodosPedidosSuperadmin() {
      this.error = null
      try {
        // ✅ inicializa o store de produtos dentro da action
        const produtoStore = useProdutoStore()
        console.log('[STORE] produtos disponíveis (superadmin):', produtoStore.produtos)

        const { data } = await pedidoService.listarTodosPedidosSuperadmin()
        const lista = Array.isArray(data?.pedidos) ? data.pedidos : []

        this.pedidos = lista.map(p => {
          // calcula o total do pedido com base nos produtos
          const total = Array.isArray(p.itens)
            ? p.itens.reduce((acc, i) => {
                const produto = produtoStore.produtos.find(prod => prod._id === i.produtoId)
                const preco = produto ? produto.preco : 0
                return acc + preco * i.quantidade
              }, 0)
            : 0

          // normaliza os itens
          const itens = Array.isArray(p.itens)
            ? p.itens.map(i => ({
                ...i,
                produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                  ? i.produtoId._id
                  : i.produtoId
              }))
            : []

          return {
            ...p,
            total,
            itens
          }
        })

        console.log('[STORE] pedidos carregados (superadmin):', this.pedidos)
        return this.pedidos
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async liberarParaProducao(id) {
      this.error = null
      try {
        const { data } = await pedidoService.liberarParaProducao(id)
        const pedido = data?.pedido
        if (pedido) {
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          const idx = this.pedidos.findIndex(p => p._id === id)
          if (idx !== -1) this.pedidos[idx] = normalizado
          return normalizado
        }
        return null
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async excluirTodosPedidosSuperadmin() {
      this.error = null
      try {
        await pedidoService.excluirTodosPedidosSuperadmin()
        this.pedidos = []
        this.historico = []
        return []
      } catch (err) {
        this.setErro(err)
        throw err
      }
    },

    async cancelarPedido(id) {
      this.error = null
      const idx = this.pedidos.findIndex(p => p._id === id)
      const snapshot = [...this.pedidos]

      if (idx !== -1) {
        this.pedidos[idx] = { ...this.pedidos[idx], status: 'cancelado' }
        this.pedidos = [...this.pedidos]
      }

      try {
        const { data } = await pedidoService.cancelarPedido(id)
        const pedido = data?.pedido
        if (idx !== -1 && pedido) {
          const normalizado = {
            ...pedido,
            itens: Array.isArray(pedido.itens)
              ? pedido.itens.map(i => ({
                  ...i,
                  produtoId: typeof i.produtoId === 'object' && i.produtoId?._id
                    ? i.produtoId._id
                    : i.produtoId
                }))
              : []
          }
          this.pedidos[idx] = normalizado
          this.pedidos = [...this.pedidos]
        }
        return data?.pedido ?? null
      } catch (err) {
        this.pedidos = snapshot
        this.setErro(err)
        throw err
      }
    }
  }
})
