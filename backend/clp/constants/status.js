// 🔖 Status padronizados (ajustados ao CLP LOJA/TIA Portal)
const STATUS = {
  PENDENTE: 'pendente',          // 0
  LER_APLICAR: 'ler_aplicar',    // 1
  PRONTO_INICIO: 'pronto_inicio',// 2
  EXECUCAO: 'execucao',          // 10
  FINALIZACAO: 'finalizacao',    // 11, 12
  REABASTECER: 'reabastecer',    // 20, 21
  FALHA: 'falha',                // 30
  DESCONHECIDO: 'desconhecido'   // default
}

module.exports = { STATUS }


