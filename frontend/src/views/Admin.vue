<script setup>
import { onMounted } from 'vue'
import { usePedidosStore } from '../stores/pedidos'
import api from '../services/api'

import PedidosPainelAdmin from '../components/PedidosPainelAdmin.vue'
import ProdutosPainel from '../components/ProdutosPainel.vue'
import UsuariosPainel from '../components/UsuariosPainel.vue'
import { useToast } from 'vue-toastification'
import clpService from '../services/clpService'
import ClpPainel from '../components/ClpPainel.vue'

const toast = useToast()
const pedidoStore = usePedidosStore()

onMounted(() => {
  // chama a action do store para carregar os pedidos
  pedidoStore.listarTodosPedidosAdmin()
})

async function reporEstoque(pedido, item) {
  try {
    const produtoId = item?.produtoId
    if (!produtoId) {
      toast.error('❌ Produto inválido no item')
      return
    }

    // chamada direta para a rota do backend
    const res = await api.put(`/pedido/admin/${pedido._id}/status`, {
      status: 'em_processamento'
    })

    toast.success(res.data.mensagem)
    pedido.status = res.data.pedido.status
  } catch (err) {
    toast.error('❌ Erro ao repor estoque')
    console.error(err)
  }
}

const anteciparPedido = async (pedidoId) => {
  toast.info(`⏩ Pedido ${pedidoId} antecipado`)
}

const cancelarPedido = async (pedidoId) => {
  toast.info(`🛑 Pedido ${pedidoId} cancelado`)
}
</script>

<template>
  <div class="p-6">
    <h1 class="text-2xl font-bold mb-4">📋 Painel Administrativo</h1>

    <PedidosPainelAdmin 
      @reporEstoque="reporEstoque" 
      @anteciparPedido="anteciparPedido" 
      @cancelarPedido="cancelarPedido" 
    />
    <ProdutosPainel />
    <UsuariosPainel />
    <!-- Painel CLP -->
    <div class="mt-8">
      <h2 class="text-xl font-bold">⚙️ Administração</h2>
      <ClpPainel />
    </div>
  </div>
</template>
