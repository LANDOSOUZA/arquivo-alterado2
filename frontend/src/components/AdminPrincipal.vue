<script setup>
import { onMounted } from 'vue'
import { usePedidosStore } from '../stores/pedidos'
import PedidosPainel from './PedidosPainel.vue'
import EstoquePainel from './EstoquePainel.vue'

const pedidoStore = usePedidosStore()

onMounted(() => {
  pedidoStore.carregarPedidos()
})
</script>

<template>
  <div>
    <h2 class="text-xl font-semibold mb-4">📋 Painel Administrativo</h2>

    <!-- Painel de Pedidos -->
    <div class="mb-8">
      <PedidosPainel :isSuperAdmin="false" />
    </div>

    <!-- Painel de Estoque -->
    <div class="mb-8">
      <EstoquePainel />
    </div>
  </div>
</template>
