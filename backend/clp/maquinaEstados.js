const OpcuaService = require("./services/OpcuaService")
const nodes = require("./config/opcuaNodes")
const { STATUS } = require("./constants/status")

class MaquinaEstados {
  constructor() {
    this.state = STATUS.PENDENTE
    this.opcua = new OpcuaService()
  }

  async start() {
    await this.opcua.connect()
    console.log("🚀 Máquina de estados iniciada")
    this.loop()
  }

  async loop() {
    switch (this.state) {
      case STATUS.PENDENTE:
        console.log("📡 Estado: Pendente")
        // ✅ Agora usamos o ACK do CLP para avançar
        const pedidoACK = await this.opcua.ler(nodes.ack.pedidoACK)
        if (pedidoACK) this.setState(STATUS.EM_PRODUCAO)
        break

      case STATUS.EM_PRODUCAO:
        console.log("⚙️ Estado: Em Produção")
        const fimACK = await this.opcua.ler(nodes.ack.fimACK)
        const falhaACK = await this.opcua.ler(nodes.ack.falhaACK)

        if (falhaACK) {
          this.setState(STATUS.FALHA)
        } else if (fimACK) {
          this.setState(STATUS.FINALIZADO)
        }
        break

      case STATUS.FINALIZADO:
        console.log("✅ Estado: Finalizado")
        break

      case STATUS.FALHA:
        console.log("❌ Estado: falha")
        const codFalha = await this.opcua.ler(nodes.status.falhaAtivaCod)
        console.log("Código da falha:", codFalha)

        // Aqui não resetamos automaticamente.
        // O frontend ou operador deve chamar resetPLC() quando for o momento certo.
        break
    }

    setTimeout(() => this.loop(), 1000)
  }

  setState(novo) {
    console.log(`➡️ Mudando para estado ${novo}`)
    this.state = novo
  }
}

const maquina = new MaquinaEstados()
maquina.start()
