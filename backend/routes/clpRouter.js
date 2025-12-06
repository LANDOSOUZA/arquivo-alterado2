import express from 'express'
import clpController from '../controllers/clpController.js'

// Recebe o serviço já instanciado no server.js
export default function createClpRouter(opcua) {
  const router = express.Router()

  // Iniciar produção
  router.post('/iniciar', async (req, res) => {
    try {
      await opcua.iniciarProducao()
      res.json({ message: 'Produção iniciada 🚀' })
    } catch (err) {
      res.status(500).json({ error: 'Erro ao iniciar produção', details: err.message })
    }
  })

  // Resetar PLC
  router.post('/reset', async (req, res) => {
    try {
      await opcua.resetPLC()
      res.json({ message: 'PLC resetado 🔄' })
    } catch (err) {
      res.status(500).json({ error: 'Erro ao resetar PLC', details: err.message })
    }
  })

  // Abortar pedido
  router.post('/abortar', async (req, res) => {
    try {
      await opcua.abortarPedido()
      res.json({ message: 'Pedido abortado 🛑' })
    } catch (err) {
      res.status(500).json({ error: 'Erro ao abortar pedido', details: err.message })
    }
  })

  // Enviar pedido ao CLP
  router.post('/pedido', async (req, res) => {
    try {
      const { op, itens } = req.body   // agora recebemos um array de itens
      console.log("📦 Pedido recebido do frontend:", { op, itens })

      // Passamos op e itens para o serviço OPC UA
      await opcua.escreverPedido({ op, itens })

      res.json({ message: '📤 Pedido enviado ao CLP', pedido: { op, itens } })
    } catch (err) {
      res.status(500).json({ error: 'Erro ao enviar pedido', details: err.message })
    }
  })

  // Atualizar status de pedido (estoque + status vindo do frontend)
  router.post('/pedido/status', clpController.atualizarStatusCLP)

// Consultar status geral do CLP
router.get('/status', clpController.statusCLP)

  return router
}
