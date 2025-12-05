class OpcuaServiceMock {
  constructor() {
    this.producaoAtiva = false
    this.pcsBoas = 0
    this.pcsRuins = 0
    this.falhaAtiva = false
    this.estoque = { sucoLaranja: 10, sucoUva: 8, sucoManga: 5 }
  }

  async connect() {
    console.log("🔌 Mock conectado (sem CLP)")
  }

  async disconnect() {
    console.log("❌ Mock desconectado")
  }

  // Estado geral da planta
  async lerStatus() {
    console.log("📊 Mock: lendo status geral")
    return {
      geral: this.falhaAtiva ? "Falha" : "OK",
      producao: this.producaoAtiva ? "Produzindo" : "Parada"
    }
  }

  async ler(nodeId) {
    console.log("📊 Mock: leitura de", nodeId)
    // Simula valores diferentes dependendo do nodeId
    if (nodeId.includes("estoque")) {
      return this.estoque
    }
    return Math.floor(Math.random() * 100)
  }

  // Falhas
  async lerFalhaAtiva() {
    // Alterna falha aleatoriamente
    this.falhaAtiva = Math.random() < 0.1
    return this.falhaAtiva
  }

  async lerFalhaAtivaCod() {
    return this.falhaAtiva ? 101 : 0
  }

  // Disponibilidade das peças
  async lerDisponibilidade(sabor) {
    console.log(`📦 Mock: disponibilidade para sabor ${sabor}`)
    return this.estoque[sabor] > 0
  }

  // KPIs de produção
  async lerMesProd() {
    this.pcsBoas += Math.floor(Math.random() * 5)
    return this.pcsBoas
  }

  async lerMesFalt() {
    return Math.floor(Math.random() * 3)
  }

  async lerMesUltimoCiclo() {
    return (Math.random() * 3).toFixed(2)
  }

  async lerMesTempInicio() {
    return new Date(Date.now() - Math.floor(Math.random() * 600000))
  }

  async lerMesTempFim() {
    return new Date()
  }

  async lerMesPcsBoas() {
    return this.pcsBoas
  }

  async lerMesPcsRuins() {
    this.pcsRuins += Math.random() < 0.05 ? 1 : 0
    return this.pcsRuins
  }

  // Escrita genérica
  async escrever(nodeId, dataType, value) {
    console.log(`✍️ Mock: escrita em ${nodeId} (${dataType}) =`, value)
  }

  async escreverPulso(nodeId, ms = 200) {
    console.log(`⚡ Mock: pulso em ${nodeId} por ${ms}ms`)
  }

  async monitorarNode(nodeId, nome) {
    console.log(`👀 Mock: monitorando ${nome} (${nodeId})`)
  }

  // Envio de pedido
  async escreverPedido({ op, produto, quant }) {
    console.log("📤 Mock: pedido enviado ao PLC:", { op, produto, quant })
    // Simula consumo de estoque
    if (this.estoque[produto] !== undefined) {
      this.estoque[produto] += quant
    }
    return true
  }

  // Controle de produção
  async iniciarProducao() {
    this.producaoAtiva = true
    console.log("▶️ Mock: produção iniciada")
  }

  async resetPLC() {
    this.producaoAtiva = false
    this.pcsBoas = 0
    this.pcsRuins = 0
    console.log("🔄 Mock: PLC resetado")
  }

  async abortarPedido() {
    this.producaoAtiva = false
    console.log("⏹️ Mock: pedido abortado")
  }
}

module.exports = OpcuaServiceMock
