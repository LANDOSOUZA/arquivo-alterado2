// frontend/src/components/PedidosPainel.vue
<script setup>
import { ref, onMounted } from 'vue'
import { usePedidosStore } from '../stores/pedidos'

const pedidoStore = usePedidosStore()
const logs = ref([])
const erro = ref('')

async function carregarPedidos() {
  try {
    await pedidoStore.listarTodosPedidosAdmin()
    logs.value.push(`Carregados ${pedidoStore.pedidos.length} pedidos`)
  } catch (err) {
    erro.value = 'Erro ao carregar pedidos'
  }
}

async function anteciparPedido(id) {
  try {
    const status = await pedidoStore.anteciparPedido(id)
    logs.value.push(`Pedido ${id} antecipado para "${status}"`)
    await carregarPedidos()
  } catch {
    logs.value.push(`Erro ao antecipar pedido ${id}`)
  }
}

async function cancelarPedido(id) {
  try {
    const status = await pedidoStore.cancelarPedido(id)
    logs.value.push(`Pedido ${id} cancelado — novo status: "${status}"`)
    await carregarPedidos()
  } catch {
    logs.value.push(`Erro ao cancelar pedido ${id}`)
  }
}

async function reporEstoque(pedido, item) {
  try {
    const produtoId = item.produtoId
    if (!produtoId) throw new Error('ProdutoId não encontrado no item')

    const response = await pedidoStore.reporEstoqueEPedido(pedido._id, produtoId)
    console.log("🔎 Resposta do backend:", response)
    logs.value.push(response.message || 'Estoque reposto com sucesso')

    // Atualiza o pedido localmente com o status retornado
    const idx = pedidoStore.pedidos.findIndex(p => p._id === pedido._id)
    if (idx !== -1 && response.pedido) {
      pedidoStore.pedidos[idx] = { ...pedidoStore.pedidos[idx], ...response.pedido }
    }

    await carregarPedidos()
  } catch (err) {
    logs.value.push(`Erro ao repor estoque do pedido ${pedido._id}: ${err.message}`)
  }
}


async function finalizarCompra(itens) {
  logs.value.push('Finalizando compra...')
  try {
    const response = await pedidoStore.finalizarCompra(itens)
    logs.value.push(response.mensagem || 'Compra finalizada com sucesso!')
    await carregarPedidos()
  } catch (err) {
    logs.value.push(`Erro ao finalizar compra: ${err.message}`)
  }
}

async function excluirPedidosCliente(codigoCliente) {
  if (!confirm('Tem certeza que deseja excluir todos os pedidos deste cliente?')) return
  try {
    await pedidoStore.excluirPedidosClienteAdmin(codigoCliente)
    logs.value.push(`Pedidos do cliente ${codigoCliente} excluídos`)
    await carregarPedidos()
  } catch {
    logs.value.push(`Erro ao excluir pedidos do cliente ${codigoCliente}`)
  }
}

async function limparPedidos() {
  if (!confirm('Tem certeza que deseja limpar TODOS os pedidos?')) return
  try {
    await pedidoStore.limparPedidos()
    logs.value.push('Todos os pedidos foram removidos')
    await carregarPedidos()
  } catch {
    logs.value.push('Erro ao limpar pedidos')
  }
}

function getEmoji(nomeProduto) {
  const mapa = { laranja: '🍊', uva: '🍇', abacaxi: '🍍' }
  return mapa[nomeProduto] || '🥤'
}

onMounted(() => carregarPedidos())
</script>

<template>
  <div class="p-4 bg-white rounded shadow mt-6">
    <h2 class="text-xl font-bold text-[#005CA9] mb-4">🛒 Pedidos</h2>

    <div v-if="erro" class="text-red-600 mb-2">{{ erro }}</div>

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
        <p>Status: {{ pedido.status }}</p>
        <p>Cliente: {{ pedido.clienteId?.nome }} ({{ pedido.clienteId?.email }})</p>

        <!-- Tabela dos itens -->
        <table class="w-full border-collapse mt-4">
          <thead>
            <tr class="bg-gray-200">
              <th class="p-2 text-left">Código Produto</th>
              <th class="p-2 text-left">Descrição</th>
              <th class="p-2 text-center">Qtd</th>
              <th class="p-2 text-right">Preço Unitário</th>
              <th class="p-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pedido.itens" :key="item._id" class="border-b">
              <td class="p-2">{{ item.produtoId?._id }}</td>
              <td class="p-2">{{ item.produtoId?.nome }}</td>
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
          <button @click="anteciparPedido(pedido._id)" class="bg-blue-500 text-white px-2 py-1 rounded">
            ⏩ Liberar para produção
          </button>
          <button @click="cancelarPedido(pedido._id)" class="bg-red-600 text-white px-2 py-1 rounded">
            🛑 Cancelar
          </button>
          <button 
            v-if="pedido.status === 'processando'" 
            @click="reporEstoque(pedido, pedido.itens[0])" 
            class="bg-yellow-600 text-white px-2 py-1 rounded"
          >
            🔄 Repor Estoque
          </button>
        </div>
      </div>
    </div>

    <div v-else class="text-gray-600">Nenhum pedido encontrado.</div>
  </div>
</template>

