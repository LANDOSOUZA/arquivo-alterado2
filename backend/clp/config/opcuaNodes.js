const NS = Number(process.env.OPCUA_NAMESPACE_INDEX ?? 3)

function s(...path) {
  // Ajuste este prefixo se o servidor expuser DB/UDT (ex.: `DB1.${path.join('.')}`)
  return `ns=${NS};s=${path.join('.')}`
}

const opcuaNodes = {
  status: {
    geral: s("status", "geral"),
    falhaAtiva: s("status", "falhaAtiva"),
    falhaAtivaCod: s("status", "falhaAtivaCod"),
    accSinc: s("status", "accSinc"),
    opAtual: s("status", "opAtual"),
    estoqueProd: s("status", "estoqueProd"),
    mesProd: s("status", "mesProd"),
    mesFalt: s("status", "mesFalt"),
    mesPcsBoas: s("status", "mesPcsBoas"),
    mesPcsRuins: s("status", "mesPcsRuins"),
    // Se o servidor expuser DateTime único, use apenas mesTempInicio/mesTempFim
    mesTempInicio: s("status", "mesTempInicio"),
    mesTempFim: s("status", "mesTempFim")
  },
  pedido: {
    op: s("pedido", "op"),
    produto: s("pedido", "produto"),
    quant: s("pedido", "quant")
  },
  cmd: {
    novoPed: s("cmd", "novoPed"),
    inicio: s("cmd", "inicio"),
    abortar: s("cmd", "abortar"),
    reset: s("cmd", "reset")
  },
  ack: {
    pedidoACK: s("ack", "pedidoACK"),
    aplicaACK: s("ack", "aplicaACK"),
    inicioACK: s("ack", "inicioACK"),
    execACK: s("ack", "execACK"),
    fimACK: s("ack", "fimACK"),
    falhaACK: s("ack", "falhaACK")
  },
  ihm: {
    contaPc: s("ihm", "contaPc")
  }
}

module.exports = opcuaNodes
