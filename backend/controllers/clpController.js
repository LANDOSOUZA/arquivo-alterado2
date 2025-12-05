const Pedido = require('../models/Pedido')
const Produto = require('../models/Produto')
const OpcuaService = require('../services/opcuaService')

async function atualizarStatusCLP(req, res) {
  try {
    const { pedidoId, status, itens } = req.body   // agora recebemos um array de itens

    // Busca o pedido
    let pedido = await Pedido.findById(pedidoId)
    if (!pedido) {
      return res.status(404).json({ error: 'Pedido não encontrado' })
    }

    // Atualiza status do pedido
    console.log("🔔 AtualizarStatusCLP chamado para pedido:", pedidoId)
    pedido.status = status || 'em_processamento'
    await pedido.save()
    pedido = await Pedido.findById(pedido._id)
    console.log("📝 Pedido após reload:", pedido._id, pedido.status)

    // Atualiza estoque para cada item
    const produtosAtualizados = []
    for (const item of itens) {
      const produto = await Produto.findById(item.produtoId)
      if (!produto) {
        return res.status(404).json({ error: `Produto ${item.produtoId} não encontrado` })
      }

      // Reposição fixa de 3 unidades
      produto.quantidade += 3
      await produto.save()
      produtosAtualizados.push(produto)
    }

    res.json({
      mensagem: `Pedido ${pedidoId} atualizado para ${pedido.status}. Estoque reposto (+3 unidades por produto).`,
      pedido,
      produtos: produtosAtualizados
    })
  } catch (err) {
    console.error('❌ Erro ao atualizar status do CLP:', err)
    res.status(500).json({ error: 'Erro ao atualizar status do CLP', detalhe: err.message })
  }
}

async function iniciarCLP(req, res) {
  try {
    const opcua = new OpcuaService()
    await opcua.connect()
    await opcua.iniciarProducao()
    await opcua.disconnect()

    res.json({ message: 'CLP iniciado com sucesso!' })
  } catch (err) {
    console.error('❌ Erro ao iniciar CLP:', err)
    res.status(500).json({ error: 'Erro ao iniciar CLP', detalhe: err.message })
  }
}

async function pararCLP(req, res) {
  try {
    const opcua = new OpcuaService()
    await opcua.connect()
    await opcua.abortarPedido()
    await opcua.disconnect()

    res.json({ message: 'CLP parado com sucesso!' })
  } catch (err) {
    console.error('❌ Erro ao parar CLP:', err)
    res.status(500).json({ error: 'Erro ao parar CLP', detalhe: err.message })
  }
}

async function statusCLP(req, res) {
  try {
    if (process.env.USE_MOCK === 'true') {
      // 🔧 Retorno simulado para evitar erro 500
      return res.json({ status: 'ok', mensagem: 'Mock ativo: CLP funcionando' })
    }

    const opcua = new OpcuaService()
    await opcua.connect()
    const status = await opcua.lerStatus()
    await opcua.disconnect()

    res.json({ status })
  } catch (err) {
    console.error('❌ Erro ao consultar status do CLP:', err)
    res.status(500).json({ error: 'Erro ao consultar status do CLP', detalhe: err.message })
  }
}

module.exports = { atualizarStatusCLP, iniciarCLP, pararCLP, statusCLP }
