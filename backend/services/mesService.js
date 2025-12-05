const Pedido = require('../models/Pedido')
const OpcuaService = require('./opcuaService')

async function reordenarFilaMES(pedidoId) {
  // Busca pedidos em processamento
  const pedidos = await Pedido.find({ status: 'em_processamento' }).populate('itens.produtoId')

  if (pedidos.length <= 2) {
    throw new Error('MES: não há pedidos suficientes para reordenação')
  }

  // Sabores dos dois primeiros pedidos
  const saboresPrimeiros = new Set()
  pedidos.slice(0, 2).forEach(p => {
    p.itens.forEach(i => saboresPrimeiros.add(i.produtoId.nome))
  })

  // Índice do pedido alvo
  const pedidoIndex = pedidos.findIndex(p => p._id.toString() === pedidoId)
  if (pedidoIndex === -1) {
    throw new Error('MES: pedido não encontrado na fila')
  }
  if (pedidoIndex <= 1) {
    throw new Error('MES: não é permitido alterar os dois primeiros pedidos')
  }

  // Verifica “novo sabor”
  const saboresPedido = new Set()
  pedidos[pedidoIndex].itens.forEach(i => saboresPedido.add(i.produtoId.nome))
  const contemNovoSabor = [...saboresPedido].some(sabor => !saboresPrimeiros.has(sabor))

  if (!contemNovoSabor) {
    throw new Error('MES: pedido não contém novos sabores, não pode ser antecipado')
  }

  // Move para a 2ª posição
  const [pedidoMovido] = pedidos.splice(pedidoIndex, 1)
  pedidos.splice(1, 0, pedidoMovido)

  // Atualiza posições e salva todos em paralelo
  await Promise.all(
    pedidos.map((p, i) => {
      p.posicaoFila = i + 1
      return p.save()
    })
  )

  // 🔗 Integração com CLP via OPC UA
  const opcua = new OpcuaService()
  await opcua.connect()
  try {
    for (const pedido of pedidos) {
      for (const item of pedido.itens) {
        await opcua.escreverPedido({
          op: pedido.numero, // agora usa número sequencial do pedido
          produto: item.produtoId.codigo, // código do produto
          quant: item.quantidade
        })
      }
    }
  } finally {
    await opcua.disconnect()
  }

  return pedidos
}

module.exports = { reordenarFilaMES }
