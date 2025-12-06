<template>
  <div class="clp-painel">
    <h2>Controle do CLP</h2>

    <!-- Loader e erros -->
    <div v-if="store.loading">⏳ Carregando...</div>
    <div v-if="store.error" class="error">❌ {{ store.error }}</div>

    <!-- Status -->
    <div class="status">
      <h3>Status Atual</h3>
      <pre>{{ store.status }}</pre>
    </div>

    <!-- Botões de ação -->
    <div class="actions">
      <button @click="store.iniciarProducao">🚀 Iniciar Produção</button>
      <button @click="store.resetPLC">🔄 Resetar PLC</button>
      <button @click="store.abortarPedido">🛑 Abortar Pedido</button>
    </div>

    <!-- Envio de pedido -->
    <div class="pedido">
      <h3>Enviar Pedido</h3>
      <input v-model="op" placeholder="OP" />
      <input v-model="produto" placeholder="Produto" />
      <input v-model="quant" type="number" placeholder="Quantidade" />
      <button @click="enviarPedido">📤 Enviar</button>
    </div>

    <!-- Informações formatadas -->
    <div class="info">
      <h3>Produção</h3>
      <p>✅ Peças boas: {{ store.producaoInfo.boas }}</p>
      <p>❌ Peças ruins: {{ store.producaoInfo.ruins }}</p>
      <p>⏱ Último ciclo: {{ store.producaoInfo.ciclo }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useClpStore } from '../stores/clp'

const store = useClpStore()

const op = ref('')
const produto = ref('')
const quant = ref(0)

function enviarPedido() {
  store.enviarPedido(op.value, produto.value, quant.value)
}

onMounted(() => {
  store.lerStatus()
})
</script>

<style scoped>
.clp-painel {
  padding: 1rem;
  border: 1px solid #ccc;
  border-radius: 8px;
}
.actions button,
.pedido button {
  margin: 0.5rem;
}
.error {
  color: red;
  font-weight: bold;
}
.status, .info {
  margin-top: 1rem;
}
</style>
