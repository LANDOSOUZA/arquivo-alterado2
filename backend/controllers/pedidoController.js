// 📂 src/controllers/pedidoController.js
const Pedido = require('../models/Pedido')
const Cliente = require('../models/Cliente')
const Counter = require('../models/Counter')
const pedidoService = require('../services/pedidoService')
const relatorioService = require('../services/relatorioService')
const mesService = require('../services/mesService')
const OpcuaService = require('../services/opcuaService')
const Produto = require('../models/Produto')


// 🔖 Status padronizados
const STATUS = {
  INICIADO: 'iniciado',
  EM_PROCESSAMENTO: 'em_processamento',
  PRONTO: 'pronto',
  CANCELADO: 'cancelado',
  PROCESSANDO: 'processando'
}
const STATUS_PERMITIDOS = Object.values(STATUS)

// 🔢 Gerar ordem sequencial usando Counter
async function gerarOrdemPedido() {
  const counter = await Counter.findOneAndUpdate(
    { nome: 'pedido' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  )
  return counter.seq
}

// 📦 Cadastrar pedido (cliente logado)
const cadastrarPedido = async (req, res) => {
  try {
    // [LOG 1] Logo no início: ver o body recebido
    console.log("REQ BODY recebido:", JSON.stringify(req.body, null, 2));

    const { itens } = req.body
    if (!itens || !Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({ mensagem: 'O pedido deve conter pelo menos 1 item' })
    }

    if (!req.user?.codigo) {
      return res.status(401).json({ mensagem: 'Usuário não autenticado' })
    }

    const cliente = await Cliente.findOne({ codigo: req.user.codigo })
    if (!cliente) {
      return res.status(404).json({ mensagem: 'Cliente não encontrado' })
    }

    // [LOG 2] Quantos pedidos ativos o cliente já tem
    // Limite de 3 pedidos ativos por cliente
    const pedidosAtivos = await Pedido.countDocuments({
      clienteId: cliente._id,
      status: { $in: [STATUS.INICIADO, STATUS.EM_PROCESSAMENTO] }
    })
    console.log("Pedidos ativos do cliente:", pedidosAtivos);

    if (pedidosAtivos >= 3) {
      return res.status(400).json({ mensagem: 'Limite de 3 pedidos ativos atingido' })
    }

    // [LOG 3] Total de itens calculado    
    // Validação de quantidade total
    const total = itens.reduce((acc, item) => acc + (Number(item.quantidade) || 0), 0)
    console.log("Total de itens no pedido:", total);
    if (total < 1 || total > 3) {
      return res.status(400).json({ mensagem: 'O pedido deve ter entre 1 e 3 sucos' })
    }

    // [LOG 4] Contagem de combinações
    // Validação de combinações
    const contagem = {}
    for (const item of itens) {
      const q = Number(item.quantidade) || 0
      if (q < 1) {
        return res.status(400).json({ mensagem: 'Quantidade inválida' })
      }
      contagem[item.produtoId] = (contagem[item.produtoId] || 0) + q
    }
    console.log("Contagem de combinações:", contagem);

    if (!pedidoService.validarCombinacao(contagem)) {
      return res.status(400).json({ mensagem: 'Combinação de sucos inválida' })
    }

    console.log('REQ BODY:', req.body)

    // [LOG 5] Itens convertidos (só IDs)
    // 🔄 Converter itens para garantir que só o _id seja salvo
    const itensConvertidos = itens.map(i => ({
      produtoId: i.produtoId?._id || i.produtoId, // só o ID
      quantidade: i.quantidade
    }))
    console.log("Itens convertidos:", itensConvertidos);

    // [LOG 6] Produtos encontrados no banco
    // 🔎 Buscar preços dos produtos e calcular valores
    const produtos = await Produto.find({ _id: { $in: itensConvertidos.map(i => i.produtoId) } })
    console.log("Produtos encontrados:", produtos);

    // [LOG 7] Itens com valores calculados
    const itensComValores = itensConvertidos.map(i => {
      const produto = produtos.find(p => p._id.equals(i.produtoId))
      const precoUnitario = produto ? Number(produto.preco) : 0
      const subtotal = precoUnitario * Number(i.quantidade)
      return { ...i, precoUnitario, subtotal }
    })
    console.log("Itens com valores:", itensComValores)

    const valorTotal = itensComValores.reduce((acc, i) => acc + i.subtotal, 0)
    console.log("Valor total calculado:", valorTotal)

    const ordem = await gerarOrdemPedido()
    console.log("Ordem gerada:", ordem)

    console.log("-> itensComValores:", itensComValores)
    console.log("-> valorTotal:", valorTotal)

    // [LOG 8] Pedido antes de salvar
    const novoPedido = new Pedido({
      clienteId: cliente._id,
      codigoCliente: cliente.codigo,
      itens: itensComValores,
      total: valorTotal,        // <-- agora sempre número correto
      status: STATUS.INICIADO,
      data: new Date(),
      ordem
    })
    console.log("Novo pedido montado:", novoPedido)

    await novoPedido.save()
    console.log("Pedido salvo:", novoPedido)

    // [LOG 9] Pedido populado com cliente e produtos
    const pedidoPopulado = await novoPedido.populate([
      { path: "clienteId", select: "codigo nome email status" },
      { path: "itens.produtoId", select: "codigo nome preco status" }
    ])
    console.log("Pedido populado:", JSON.stringify(pedidoPopulado, null, 2))

    res.status(201).json({
      mensagem: "Pedido cadastrado com sucesso",
      pedido: pedidoPopulado.toObject()
    })
    } catch (err) {
      // [LOG 10] Erro geral
      console.error("❌ Erro ao cadastrar pedido:", err)
      res.status(500).json({ mensagem: "Erro ao cadastrar pedido", erro: err.message })
    }
  }

// ⏩ Antecipar pedido na fila (Admin)
const anteciparPedido = async (req, res) => {
  try {
    const { passos = 1 } = req.body
    const pedido = await Pedido.findById(req.params.id)
    if (!pedido) return res.status(404).json({ mensagem: 'Pedido não encontrado' })

    if ([STATUS.CANCELADO, STATUS.PRONTO].includes(pedido.status)) {
      return res.status(400).json({ mensagem: 'Não é possível antecipar este pedido' })
    }

    pedido.ordem = Math.max(1, pedido.ordem - passos)
    await pedido.save()

    res.status(200).json({ mensagem: `Pedido antecipado ${passos} posição(ões) na fila`, pedido: pedido.toObject() })
  } catch (err) {
    console.error('❌ Erro ao antecipar pedido:', err)
    res.status(500).json({ mensagem: 'Erro ao antecipar pedido', erro: err.message })
  }
}

const atualizarStatusPedido = async (req, res) => {
  try {
    console.log("➡️ Atualizar status pedido:", req.params.id, req.body.status)

    const { id } = req.params
    const novoStatus = req.body.status

    // valida se o status enviado é permitido
    if (!STATUS_PERMITIDOS.includes(novoStatus)) {
      return res.status(400).json({ mensagem: 'Status inválido', permitidos: STATUS_PERMITIDOS })
    }

    // busca o pedido
    let pedido = await Pedido.findById(id)
    if (!pedido) {
      return res.status(404).json({ mensagem: 'Pedido não encontrado' })
    }

    console.log("✅ Pedido encontrado:", pedido._id, pedido.status)

    // bloqueia alteração se já finalizado/cancelado
    if ([STATUS.PRONTO, STATUS.CANCELADO].includes(pedido.status)) {
      return res.status(400).json({ mensagem: 'Não é possível alterar um pedido já finalizado ou cancelado' })
    }

    // 🔹 Caso especial: admin retoma produção (processando → em_processamento)
    if (pedido.status === STATUS.PROCESSANDO && novoStatus === STATUS.EM_PROCESSAMENTO) {
      const produtoId = pedido.itens[0]?.produtoId
      if (!produtoId) {
        return res.status(404).json({ mensagem: 'Produto não encontrado para reposição' })
      }

      const produto = await Produto.findById(produtoId)
      if (!produto) {
        return res.status(404).json({ mensagem: 'Produto não encontrado para reposição' })
      }

      // repõe 3 unidades
      produto.quantidade += 3
      await produto.save()
      console.log(`📦 Estoque do produto ${produto.nome} incrementado em 3 unidades`)

      // muda status de volta para em_processamento
      pedido.status = STATUS.EM_PROCESSAMENTO
      await pedido.save()

      // integração com CLP
      if (process.env.USE_MOCK === 'true') {
        console.log("⚙️ Mock CLP ativado — não enviando comando real")
      } else {
        const opcua = new OpcuaService()
        await opcua.connect()

        const op = Number(pedido.ordem)
        const produtoNum = Number(pedido.itens[0]?.produtoId?.id)
        const quant = Number(pedido.itens[0]?.quantidade)

        if (isNaN(op) || isNaN(produtoNum) || isNaN(quant)) {
          throw new Error(`Valores inválidos recebidos: op=${op}, produto=${produtoNum}, quant=${quant}`)
        }

        await opcua.escreverPedido({ op, produto: produtoNum, quant })
        await opcua.disconnect()
      }

      return res.status(200).json({ mensagem: 'Pedido retomado: status alterado para em_processamento', pedido })
    }

    // 🔹 Caso genérico: apenas atualizar status
    pedido.status = novoStatus
    await pedido.save()

    res.status(200).json({ mensagem: 'Status atualizado com sucesso', pedido })
  } catch (err) {
    console.error('❌ Erro ao atualizar status do pedido:', err)
    res.status(500).json({ mensagem: 'Erro ao atualizar status', erro: err.message })
  }
}


// 📋 Listar pedidos (cliente/admin)
const listarPedidos = async (req, res) => {
  try {
    const isAdmin = req.user?.status === 'admin' || req.user?.status === 'superadmin'
    const filtro = isAdmin ? {} : { codigoCliente: req.user?.codigo }

    // hook pre(/^find/) já popula clienteId e itens.produtoId
    const pedidos = await Pedido.find(filtro)
    .sort({ ordem: 1 })
    .populate([
      { path: 'clienteId', select: 'codigo nome email status' },
      { path: 'itens.produtoId', select: 'codigo nome preco status' }
    ])


    res.status(200).json({
      mensagem: 'Pedidos listados com sucesso',
      pedidos: pedidos.map(p => p.toObject())
    })
  } catch (err) {
    console.error('❌ Erro ao listar pedidos:', err)
    res.status(500).json({ mensagem: 'Erro ao listar pedidos', erro: err.message })
  }
}

// 📋 Listar pedidos (admin)
const listarPedidosAdmin = async (req, res) => {
  try {
    const pedidos = await Pedido.find()
      .sort({ ordem: 1 })
      .populate([
        { path: 'clienteId', select: 'codigo nome email status' },
        { path: 'itens.produtoId', select: 'codigo nome preco status' }
      ])

    res.status(200).json({ pedidos: pedidos.map(p => p.toObject()) })
  } catch (err) {
    res.status(500).json({ mensagem: 'Erro ao listar pedidos admin', erro: err.message })
  }
}

// 📋 Listar pedidos (superadmin)
const listarPedidosSuperadmin = async (req, res) => {
  try {
    const pedidos = await Pedido.find()
      .sort({ ordem: 1 })
      .populate([
        { path: 'clienteId', select: 'codigo nome email status' },
        { path: 'itens.produtoId', select: 'codigo nome preco status' }
      ])

    res.status(200).json({ pedidos: pedidos.map(p => p.toObject()) })
  } catch (err) {
    res.status(500).json({ mensagem: 'Erro ao listar pedidos superadmin', erro: err.message })
  }
}

// 📜 Histórico de pedidos (cliente)
const historicoPedidos = async (req, res) => {
  try {
    if (!req.user?.codigo) return res.status(401).json({ mensagem: 'Usuário não autenticado' })

    const cliente = await Cliente.findOne({ codigo: req.user.codigo })
    if (!cliente) return res.status(404).json({ mensagem: 'Cliente não encontrado' })

    const pedidos = await Pedido.find({ clienteId: cliente._id })
      .sort({ data: -1 })
      .populate([
        { path: 'clienteId', select: 'codigo nome email status' },
        { path: 'itens.produtoId', select: 'codigo nome preco status' }
      ])

    res.status(200).json({ mensagem: 'Histórico de pedidos recuperado com sucesso', pedidos: pedidos.map(p => p.toObject()) })
  } catch (err) {
    console.error('❌ Erro ao buscar histórico de pedidos:', err)
    res.status(500).json({ mensagem: 'Erro ao buscar histórico de pedidos', erro: err.message })
  }
}

// ❌ Cancelar pedido (cliente)
const cancelarPedido = async (req, res) => {
  try {
    const pedidoPopulado = await pedidoService.atualizarStatusPedido(
      req.params.id,
      STATUS.CANCELADO,
      [
        (pedido) => {
          if (pedido.status === STATUS.PRONTO) throw new Error('Não é possível cancelar um pedido já finalizado')
          if (pedido.status === STATUS.CANCELADO) throw new Error('O pedido já está cancelado')
          if (pedido.status === STATUS.EM_PROCESSAMENTO) throw new Error('Não é possível cancelar um pedido em produção')
        }
      ]
    )
    res.status(200).json({ mensagem: 'Pedido cancelado com sucesso', pedido: pedidoPopulado.toObject() })
  } catch (err) {
    res.status(400).json({ mensagem: err.message })
  }
}

// ✅ Finalizar pedido (cliente)
const finalizarPedido = async (req, res) => {
  try {
    const pedidoPopulado = await pedidoService.atualizarStatusPedido(
      req.params.id,
      STATUS.PRONTO,
      [
        (pedido) => {
          if (pedido.status === STATUS.CANCELADO) throw new Error('Não é possível finalizar um pedido cancelado')
          if (pedido.status === STATUS.PRONTO) throw new Error('O pedido já está finalizado')
        }
      ]
    )
    res.status(200).json({ mensagem: 'Pedido finalizado com sucesso', pedido: pedidoPopulado.toObject() })
  } catch (err) {
    res.status(400).json({ mensagem: err.message })
  }
}

// 📋 Listar todos os pedidos (admin) — opcional
const listarTodosPedidosAdmin = async (req, res) => {
  try {
    const pedidos = await Pedido.find()
      .populate('clienteId', 'codigo nome email status')
      .populate('itens.produtoId', 'nome quantidade preco status')
      .sort({ data: -1 })

    res.status(200).json({ pedidos })
  } catch (err) {
    console.error('❌ Erro ao buscar todos os pedidos:', err)
    res.status(500).json({ mensagem: 'Erro ao buscar todos os pedidos', erro: err.message })
  }
}

// 📋 Listar todos os pedidos (superadmin)
const listarTodosPedidosSuperadmin = async (req, res) => {
  try {
    const pedidos = await Pedido.find()
      .populate('clienteId', 'codigo nome email status')
      .populate('itens.produtoId', 'codigo nome preco status')
      .sort({ data: -1 })

    res.status(200).json({ pedidos })
  } catch (err) {
    console.error('❌ Erro ao buscar todos os pedidos (superadmin):', err)
    res.status(500).json({ mensagem: 'Erro ao buscar todos os pedidos (superadmin)', erro: err.message })
  }
}

// 🗑️ Excluir todos os pedidos de um cliente (admin)
const excluirPedidosClienteAdmin = async (req, res) => {
  try {
    const codigoCliente = req.params.codigoCliente
    const cliente = await Cliente.findOne({ codigo: codigoCliente })
    if (!cliente) return res.status(404).json({ mensagem: 'Cliente não encontrado' })

    const resultado = await Pedido.deleteMany({ clienteId: cliente._id })
    res.status(200).json({ mensagem: 'Pedidos do cliente excluídos com sucesso', resultado })
  } catch (err) {
    console.error('❌ Erro ao excluir pedidos do cliente:', err)
    res.status(500).json({ mensagem: 'Erro ao excluir pedidos do cliente', erro: err.message })
  }
}

// 🧹 Limpar todos os pedidos (admin)
const limparPedidos = async (req, res) => {
  try {
    const resultado = await Pedido.deleteMany({})
    res.status(200).json({ mensagem: 'Todos os pedidos foram removidos', resultado })
  } catch (err) {
    console.error('❌ Erro ao limpar pedidos:', err)
    res.status(500).json({ mensagem: 'Erro ao limpar pedidos', erro: err.message })
  }
}

// 🧹 Limpar todos os pedidos do cliente logado
const limparPedidosCliente = async (req, res) => {
  try {
    if (!req.user?.codigo) {
      return res.status(401).json({ mensagem: 'Usuário não autenticado' })
    }

    const cliente = await Cliente.findOne({ codigo: req.user.codigo })
    if (!cliente) {
      return res.status(404).json({ mensagem: 'Cliente não encontrado' })
    }

    await Pedido.deleteMany({ clienteId: cliente._id })
    res.status(200).json({ mensagem: 'Todos os pedidos do cliente foram removidos com sucesso' })
  } catch (err) {
    console.error('❌ Erro ao limpar pedidos do cliente:', err)
    res.status(500).json({ mensagem: 'Erro ao limpar pedidos do cliente', erro: err.message })
  }
}

// 📊 Gerar balancete (admin)
const gerarBalancete = async (req, res) => {
  try {
    const { periodo } = req.query
    const resultado = await relatorioService.gerarBalancete(periodo)
    res.status(200).json(resultado)
  } catch (err) {
    console.error('❌ Erro ao gerar balancete:', err)
    res.status(400).json({ mensagem: err.message })
  }
}

// 🔄 Reordenação MES
const reordenarFilaMES = async (req, res) => {
  try {
    const { pedidoId } = req.params
    const fila = await mesService.reordenarFilaMES(pedidoId)
    res.status(200).json({ mensagem: 'Fila reordenada pelo MES com sucesso', fila })
  } catch (err) {
    console.error('❌ Erro ao reordenar fila MES:', err)
    res.status(500).json({ mensagem: 'Erro ao reordenar fila MES', erro: err.message })
  }
}

// ✅ Exportações organizadas
module.exports = {
  // Cliente
  cadastrarPedido,
  listarPedidos,
  historicoPedidos,
  cancelarPedido,
  finalizarPedido,
  limparPedidosCliente,

  // Admin
  listarPedidosAdmin,
  listarPedidosSuperadmin,
  listarTodosPedidosAdmin,
  listarTodosPedidosSuperadmin,
  anteciparPedido,
  atualizarStatusPedido,
  excluirPedidosClienteAdmin,
  limparPedidos,
  gerarBalancete,

  // MES
  reordenarFilaMES
}
