const nodes = require('../clp/config/opcuaNodes')
const { STATUS } = require('../clp/constants/status')

const useMock = process.env.USE_MOCK === 'true'
const OpcuaService = useMock
  ? require('../services/opcuaServiceMock')
  : require('../services/opcuaService')

// Função auxiliar para mapear o status numérico para legível
function mapStatus(valor) {
  switch (valor) {
    case 0: return STATUS.PENDENTE
    case 1: return STATUS.LER_APLICAR
    case 2: return STATUS.PRONTO_INICIO
    case 10: return STATUS.EXECUCAO
    case 11: return STATUS.FINALIZACAO   // pode usar também STATUS.FINALIZACAO_1
    case 12: return STATUS.FINALIZACAO   // ou STATUS.FINALIZACAO_2
    case 20: return STATUS.REABASTECER   // pode detalhar como REABASTECER_1
    case 21: return STATUS.REABASTECER   // ou REABASTECER_2
    case 30: return STATUS.FALHA
    default: return STATUS.DESCONHECIDO
  }
}

async function lerStatus(req, res) {
  const opcua = new OpcuaService()
  try {
    await opcua.connect()

    // Lê variáveis em paralelo
    const [
      geral,
      accSinc,
      opAtual,
      falhaAtiva,
      falhaAtivaCod,
      mesProd,
      mesFalt,
      mesPcsBoas,
      mesPcsRuins,
      estoqueProd
    ] = await Promise.all([
      opcua.ler(nodes.status.geral),
      opcua.ler(nodes.status.accSinc),
      opcua.ler(nodes.status.opAtual),
      opcua.ler(nodes.status.falhaAtiva),
      opcua.ler(nodes.status.falhaAtivaCod),
      opcua.ler(nodes.status.mesProd),
      opcua.ler(nodes.status.mesFalt),
      opcua.ler(nodes.status.mesPcsBoas),
      opcua.ler(nodes.status.mesPcsRuins),
      opcua.ler(nodes.status.estoqueProd)
    ])

    // Campos de data/hora
    const mesTempInicio = await opcua.ler(nodes.status.mesTempInicio)
    const mesTempFim = await opcua.ler(nodes.status.mesTempFim)

    // Retorna JSON pronto para o frontend
    res.json({
      geral: mapStatus(geral), // agora retorna status legível
      accSinc,
      opAtual,
      falhaAtiva,
      falhaAtivaCod,
      mesProd,
      mesFalt,
      mesPcsBoas,
      mesPcsRuins,
      estoqueProd,
      mesTempInicio: mesTempInicio ? new Date(mesTempInicio).toISOString() : null,
      mesTempFim: mesTempFim ? new Date(mesTempFim).toISOString() : null
    })
  
  } catch (err) {
    console.error('❌ Erro ao consultar status:', err)
    res.status(500).json({
      error: 'Erro ao consultar status',
      details: err.message
    })
  } finally {
    try { await opcua.disconnect() } catch {}
  }
}

module.exports = { lerStatus }
