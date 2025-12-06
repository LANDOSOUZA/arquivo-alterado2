function verificarSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'superadmin') {
    console.warn(`Acesso negado: usuário ${req.user?.email || 'desconhecido'} tentou acessar rota de superadmin`)
    return res.status(403).json({ error: 'Acesso restrito ao superadmin' })
  }
  next()
}

module.exports = verificarSuperAdmin
