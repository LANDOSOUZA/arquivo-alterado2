// middleware/verificarAdmin.js
function verificarAdmin(req, res, next) {
  const role = req.user?.role
  const permitidos = ['admin', 'superadmin']

  if (!permitidos.includes(role)) {
    console.warn(`Acesso negado: usuário ${req.user?.email || 'desconhecido'} tentou acessar rota de admin`)
    return res.status(403).json({ mensagem: 'Acesso restrito a administradores' })
  }

  next()
}

module.exports = verificarAdmin

