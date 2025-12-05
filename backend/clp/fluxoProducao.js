const OpcuaService = require("./services/OpcuaService")
const nodes = require("./config/opcuaNodes")
const { STATUS } = require("./constants/status")

class FluxoProducao {
  constructor() {
    this.state = STATUS.PENDENTE
    this.pedido = null
    this.opcua = new OpcuaService()
  }

  async connect() { await this.opcua.connect() }
  async disconnect() { await this.opcua.disconnect() }

  // --- Envio de novo pedido ---
  async novoPedido(op, produto, quant) {
    this.pedido = { op, produto, quant }
    console.log("📝 Pedido criado:", this.pedido)

    // escreve dados do pedido (sem pulso duplicado)
    await this.opcua.escreverPedido(this.pedido)

    // ler ACKs imediatamente
    const pedidoACK = await this.opcua.ler(nodes.ack.pedidoACK)
    const aplicaACK = await this.opcua.ler(nodes.ack.aplicaACK)

    if (pedidoACK && aplicaACK) {
      console.log("✅ Pedido reconhecido e aplicado pelo CLP")
      this.setState(STATUS.PENDENTE) // pronto para iniciar
    } else {
      console.log("⚠️ Pedido não reconhecido — aguardando ciclo do CLP")
    }
  }

  // --- Início da produção ---
  async iniciar() {
    if (this.state === STATUS.PENDENTE) {
      console.log("🚀 Iniciando produção...")

      // pulso único via OpcuaService
      const inicioACK = await this.opcua.iniciarProducao()

      if (inicioACK) {
        console.log("✅ Produção reconhecida pelo CLP")
        this.setState(STATUS.EM_PRODUCAO)
      } else {
        console.log("⚠️ CLP não confirmou início ainda")
      }
    } else {
      console.log("⚠️ Não está pronto para iniciar.")
    }
  }

  // --- Loop de acompanhamento ---
  async step() {
    switch (this.state) {
      case STATUS.EM_PRODUCAO:
        console.log("⚙️ Produzindo...")
        const fimACK = await this.opcua.ler(nodes.ack.fimACK)
        const falhaACK = await this.opcua.ler(nodes.ack.falhaACK)

        if (falhaACK) {
          console.log("❌ Falha detectada durante execução")
          this.setState(STATUS.CANCELADO)
        } else if (fimACK) {
          console.log("✅ OP concluída")
          this.setState(STATUS.FINALIZADO)
        }
        break

      case STATUS.FINALIZADO:
        console.log("🔄 Resetando PLC...")
        await this.opcua.resetPLC() // pulso único
        this.setState(STATUS.PENDENTE)
        break

      case STATUS.CANCELADO:
        console.log("❌ Estado de falha — aguardando reset manual")
        break

      default:
        const geral = await this.opcua.ler(nodes.status.geral)
        console.log("📡 Estado atual:", this.state, " | CLP status.geral:", geral)
    }
  }

  setState(novo) {
    console.log(`➡️ Estado mudou para: ${novo}`)
    this.state = novo
  }
}

module.exports = FluxoProducao
