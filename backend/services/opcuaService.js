// 📂 backend/services/opcuaService.js
const {
  OPCUAClient,
  MessageSecurityMode,
  SecurityPolicy,
  AttributeIds,
  ClientSubscription,
  TimestampsToReturn,
  DataType
} = require("node-opcua")

const opcuaNodes = require("../clp/config/opcuaNodes")

const useMock = process.env.USE_MOCK === "true"

class OpcuaService {
  constructor() {
    this.endpointUrl = process.env.OPCUA_ENDPOINT || "opc.tcp://192.168.0.1:4840"
    this.clientOptions = {
      securityMode: MessageSecurityMode.None,
      securityPolicy: SecurityPolicy.None,
      endpointMustExist: false,
      connectionStrategy: { initialDelay: 1000, maxRetry: 10 },
      requestedSessionTimeout: 30 * 60 * 1000
    }

    if (!useMock) {
      this.client = OPCUAClient.create(this.clientOptions)
      // Eventos globais do cliente
      this.client.on("connection_lost", () => {
        console.warn("❌ Conexão perdida — agendando reconexão...")
        this.tentarReconectar()
      })
      this.client.on("backoff", (count, delay) => {
        console.log(`⏳ Tentativa ${count}, aguardando ${delay}ms para reconectar...`)
      })
    }

    this.session = null
    this.subscription = null
    this.reconectando = false
  }

  async connect() {
    if (useMock) {
      console.log("⚡ Modo MOCK ativo — não conecta ao CLP.")
      return
    }
    if (this.session) {
      console.log("⚡ Já conectado ao CLP OPC UA (sessão existente).")
      return
    }
    console.log("🚀 Conectando ao CLP OPC UA...")
    try {
      await this.client.connect(this.endpointUrl)
      this.session = await this.client.createSession()
      console.log("✅ Sessão OPC UA criada.")

      this.subscription = ClientSubscription.create(this.session, {
        requestedPublishingInterval: 1000,
        requestedLifetimeCount: 600,
        requestedMaxKeepAliveCount: 20,
        maxNotificationsPerPublish: 100,
        publishingEnabled: true,
        priority: 10
      })

      this.subscription.on("started", () => console.log("📡 Subscription iniciada"))
      this.subscription.on("keepalive", () => console.log("💓 KeepAlive recebido"))
      this.subscription.on("terminated", () => {
        console.log("❌ Subscription encerrada — agendando reconexão...")
        this.subscription = null
        this.session = null
        this.tentarReconectar()
      })

      await this.monitorarNode(opcuaNodes.status.geral, "Status Geral")
      await this.monitorarNode(opcuaNodes.cmd.inicio, "Cmd Início")
      await this.monitorarNode(opcuaNodes.ack.inicioACK, "ACK Início")
    } catch (err) {
      console.error("❌ Erro ao conectar OPC UA:", err.message)
      await this.disconnect()
      throw err
    }
  }

  async disconnect() {
    if (useMock) {
      console.log("🔒 Modo MOCK — nada para desconectar.")
      return
    }
    try {
      if (this.subscription) {
        await this.subscription.terminate()
        this.subscription = null
      }
      if (this.session) {
        await this.session.close()
        this.session = null
      }
      if (this.client) {
        await this.client.disconnect()
      }
      console.log("🔒 Sessão encerrada.")
    } catch (err) {
      console.error("❌ Erro ao desconectar:", err.message)
    }
  }

  async reconectar() {
    if (useMock) return
    try {
      console.log("🔌 Reconectando ao CLP OPC UA...")
      // Garante teardown limpo
      if (this.subscription) {
        await this.subscription.terminate()
        this.subscription = null
      }
      if (this.session) {
        await this.session.close()
        this.session = null
      }
      if (this.client) {
        await this.client.disconnect()
      }

      // Recria client e eventos
      this.client = OPCUAClient.create(this.clientOptions)
      this.client.on("connection_lost", () => {
        console.warn("❌ Conexão perdida — agendando reconexão...")
        this.tentarReconectar()
      })
      this.client.on("backoff", (count, delay) => {
        console.log(`⏳ Tentativa ${count}, aguardando ${delay}ms para reconectar...`)
      })

      await this.client.connect(this.endpointUrl)
      this.session = await this.client.createSession()
      console.log("✅ Sessão OPC UA recriada.")

      // Recria subscription e monitores
      this.subscription = ClientSubscription.create(this.session, {
        requestedPublishingInterval: 1000,
        requestedLifetimeCount: 600,
        requestedMaxKeepAliveCount: 20,
        maxNotificationsPerPublish: 100,
        publishingEnabled: true,
        priority: 10
      })

      this.subscription.on("started", () => console.log("📡 Subscription iniciada"))
      this.subscription.on("keepalive", () => console.log("💓 KeepAlive recebido"))
      this.subscription.on("terminated", () => {
        console.log("❌ Subscription encerrada — agendando reconexão...")
        this.subscription = null
        this.session = null
        this.tentarReconectar()
      })

      await this.monitorarNode(opcuaNodes.status.geral, "Status Geral")
      await this.monitorarNode(opcuaNodes.cmd.inicio, "Cmd Início")
      await this.monitorarNode(opcuaNodes.ack.inicioACK, "ACK Início")
    } catch (err) {
      console.error("❌ Falha ao reconectar:", err.message)
    }
  }

  async tentarReconectar() {
    if (useMock) return
    if (this.reconectando) return
    this.reconectando = true
    setTimeout(async () => {
      try {
        await this.reconectar()
      } finally {
        this.reconectando = false
      }
    }, 2000) // espera 2s para evitar loops e estados inválidos
  }

  async ler(nodeId) {
    if (useMock) {
      console.log("📊 Valor simulado para", nodeId)
      return "SIMULADO"
    }
    if (!nodeId) {
      throw new Error(`NodeId inválido ou não configurado: ${nodeId}`)
    }
    if (!this.session) {
      throw new Error("Sessão OPC UA não está ativa")
    }
    console.log("📡 Lendo NodeId:", nodeId)
    const dataValue = await this.session.readVariableValue(nodeId)
    return dataValue.value.value
  }

  async lerStatus() {
    if (useMock) {
      console.log("📊 Retornando status simulado do CLP.")
      return { geral: "OK", opAtual: 0 }
    }
    const geral = await this.ler(opcuaNodes.status.geral)
    const opAtual = await this.ler(opcuaNodes.status.opAtual)
    return { geral, opAtual }
  }

  async escrever(nodeId, value, dataType = DataType.Boolean) {
    if (useMock) {
      console.log(`✍️ Simulando escrita em ${nodeId}:`, value)
      return
    }
    if (!this.session) {
      throw new Error("Sessão OPC UA não está ativa")
    }
    await this.session.write({
      nodeId,
      attributeId: AttributeIds.Value,
      value: { value: { dataType, value } }
    })
  }

  async escreverPulso(nodeId, ms = 200) {
  await this.escrever(nodeId, true, DataType.Boolean)
  await new Promise(r => setTimeout(r, ms))
  await this.escrever(nodeId, false, DataType.Boolean)
  }

  async monitorarNode(nodeId, nome) {
    if (useMock) {
      console.log(`👀 Modo MOCK — não monitora ${nome}`)
      return
    }
    if (!this.session) {
      throw new Error("Sessão OPC UA não está ativa")
    }
    if (!nodeId) {
      console.warn(`⚠️ NodeId ausente para monitorar ${nome} — ignorando`)
      return
    }
    const itemToMonitor = { nodeId, attributeId: AttributeIds.Value }
    const parameters = { samplingInterval: 1000, discardOldest: true, queueSize: 10 }
    const monitoredItem = await this.subscription.monitor(itemToMonitor, parameters, TimestampsToReturn.Both)
    monitoredItem.on("changed", (dataValue) => {
      console.log(`🔎 ${nome}:`, dataValue.value.value)
    })
  }

  async escreverPedido(pedido) {
    try {
      const { op, itens } = pedido
      const opNum = Number(op)

      if (isNaN(opNum)) {
        throw new Error(`Valor inválido para OP: ${op}`)
      }

      // Para cada item do pedido
      for (const item of itens) {
        const produtoNum = Number(item.produtoId)
        const quantNum = Number(item.quantidade)

        if (isNaN(produtoNum) || isNaN(quantNum)) {
          throw new Error(`Valores inválidos recebidos: produto=${item.produtoId}, quant=${item.quantidade}`)
        }

        console.log(`📤 Enviando ao PLC: { op: ${opNum}, produto: ${produtoNum}, quant: ${quantNum} }`)

        // Escreve os campos do pedido
        await this.escrever(opcuaNodes.pedido.op, opNum, DataType.Int32)
        await this.escrever(opcuaNodes.pedido.produto, produtoNum, DataType.Int16)
        await this.escrever(opcuaNodes.pedido.quant, quantNum, DataType.Int16)

        // Pulso de comando (sobe e desce)
        await this.escrever(opcuaNodes.cmd.novoPed, true, DataType.Boolean)
        await new Promise(r => setTimeout(r, 500))
        await this.escrever(opcuaNodes.cmd.novoPed, false, DataType.Boolean)

        // Delay para o CLP responder
        await new Promise(r => setTimeout(r, 500))

        // Leitura do ACK
        const ack = await this.ler(opcuaNodes.ack.pedidoACK)
        console.log("📥 PedidoACK:", ack)
      }

      return true
    } catch (err) {
      console.error("❌ Erro ao enviar pedido:", err.message)
      throw err
    }
  }
  
  async iniciarProducao() {
    await this.escreverPulso(opcuaNodes.cmd.inicio)
    const ack = await this.ler(opcuaNodes.ack.inicioACK)
    console.log("📥 InicioACK:", ack)
    return ack
  }

    async resetPLC() {
    await this.escreverPulso(opcuaNodes.cmd.reset)
  }

  async abortarPedido() {
    await this.escreverPulso(opcuaNodes.cmd.abortar)
  }
}

module.exports = OpcuaService
