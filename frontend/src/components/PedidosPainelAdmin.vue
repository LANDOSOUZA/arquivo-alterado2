<script setup>
import { usePedidosStore } from '../stores/pedidos'   // plural
const pedidoStore = usePedidosStore()

const emit = defineEmits(['reporEstoque', 'anteciparPedido', 'cancelarPedido'])
</script>

<template>
  <div class="p-4 bg-white rounded shadow mt-6">
    <h2 class="text-xl font-bold text-[#005CA9] mb-4">🛒 Pedidos</h2>

    <div v-if="pedidoStore.pedidos.length">
      <div 
        v-for="pedido in pedidoStore.pedidos.slice(0,10)" 
        :key="pedido._id" 
        class="mb-8 border p-4 shadow"
      >
        <!-- Cabeçalho -->
        <h3 class="font-bold text-lg mb-2">
          Pedido {{ pedido.codigo }} — {{ pedido.data }} {{ pedido.hora }}
        </h3>
        <p>
          Status: 
          <span
            :class="{
              'bg-orange-200 text-orange-800 px-2 py-1 rounded': pedido.status === 'processando',
              'bg-green-200 text-green-800 px-2 py-1 rounded': pedido.status === 'em_processamento'
            }"
          >
            {{ pedido.status }}
          </span>
        </p>

        <!-- Tabela dos itens -->
        <table class="w-full border-collapse mt-4">
          <thead>
            <tr class="bg-gray-200">
              <th class="p-2 text-left">Código Produto</th>
              <th class="p-2 text-left">Descrição</th>
              <th class="p-2 text-center">Qtd</th>
              <th class="p-2 text-right">Preço Unitário</th>
              <th class="p-2 text-right">Preço Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pedido.itens" :key="item._id" class="border-b">
              <td class="p-2">{{ item.produtoId }}</td>
              <td class="p-2">{{ item.produtoId.nome }}</td>
              <td class="p-2 text-center">{{ item.quantidade }}</td>
              <td class="p-2 text-right">R$ {{ item.precoUnitario }}</td>
              <td class="p-2 text-right">R$ {{ item.subtotal }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Total -->
        <p class="mt-4 text-right font-bold">Total do pedido: R$ {{ pedido.total }}</p>

        <!-- Botões -->
        <div class="mt-4 flex gap-2">
          <button 
            @click="$emit('anteciparPedido', pedido._id)" 
            class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded"
          >
            ⏩ Liberar para produção
          </button>
          <button 
            @click="$emit('cancelarPedido', pedido._id)" 
            class="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded"
          >
            🛑 Cancelar
          </button>
          <button 
            v-if="pedido.status === 'processando'" 
            @click="$emit('reporEstoque', pedido, pedido.itens[0])" 
            class="bg-yellow-600 hover:bg-yellow-700 text-white px-2 py-1 rounded"
          >
            🔄 Repor Estoque
          </button>
        </div>
      </div>
    </div>

    <div v-else class="text-gray-600">Nenhum pedido encontrado.</div>
  </div>
</template>

