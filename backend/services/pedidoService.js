const Pedido = require('../models/Pedido')
const Produto = require('../models/Produto')
const Cliente = require('../models/Cliente')
const OpcuaService = require('./opcuaService')

function validarCombinacao(contagem) {
  const total = Object.values(contagem).reduce((acc, q) => acc + q, 0)
  return total >= 1 && total <= 3
}

async function converterItens(itens) {
  const ids = itens.map(i => i.produtoId)
  const produtos = await Produto.find({ _id: { $in: ids } })
  const mapa = new Map(produtos.map(p => [String(p._id), p]))

  return itens.map(i => {
    const produto = mapa.get(String(i.produtoId))
    if (!produto) {
      throw new Error(`Produto ${i.produtoId} não encontrado`)
    }
    if (typeof i.quantidade !== 'number' || i.quantidade <= 0) {
      throw new Error(`Quantidade inválida para produto ${i.produtoId}`)
    }
    return { produtoId: produto._id, quantidade: i.quantidade }
  })
}

async function atualizarStatusPedido(id, novoStatus, validacoes = []) {
  const pedido = await Pedido.findById(id)
  if (!pedido) {
    throw new Error(`PedidoService: Pedido ${id} não encontrado`)
  }

  for (const validar of validacoes) {
    await validar(pedido)
  }

  pedido.status = novoStatus
  await pedido.save()

  const opcua = new OpcuaService()
  await opcua.connect()
  try {
    if (novoStatus === 'cancelado') await opcua.abortarPedido()
    if (novoStatus === 'pronto') await opcua.resetPLC()
    if (novoStatus === 'em_processamento') await opcua.iniciarProducao()
  } finally {
    await opcua.disconnect()
  }

  return await pedido.populate([
    { path: 'clienteId', select: 'codigo nome email perfil' },
    { path: 'itens.produtoId', select: 'codigo nome preco status' }
  ])
}

async function buscarClientePorCodigo(codigo) {
  const cliente = await Cliente.findOne({ codigo })
  if (!cliente) {
    throw new Error(`PedidoService: Cliente ${codigo} não encontrado`)
  }
  return cliente
}

module.exports = {
  validarCombinacao,
  converterItens,
  atualizarStatusPedido,
  buscarClientePorCodigo
}
