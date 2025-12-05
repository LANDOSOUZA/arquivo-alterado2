const Usuario = require('../models/Cliente')

// Criar novo admin ou superadmin
async function criarAdmin(req, res) {
  try {
    const roleAtual = req.user?.role
    if (roleAtual !== 'superadmin') {
      return res.status(403).json({ mensagem: 'Apenas o superadmin pode criar outros admins.' })
    }

    const { nome, email, senha, role, status } = req.body

    // Validação básica
    if (!nome || !email || !senha || !role) {
      return res.status(400).json({ mensagem: 'Nome, email, senha e role são obrigatórios.' })
    }

    // Permitir apenas admin ou superadmin
    const rolesPermitidos = ['admin', 'superadmin']
    if (!rolesPermitidos.includes(role)) {
      return res.status(400).json({ mensagem: 'Role inválido.' })
    }

    // Verifica duplicação de e-mail
    const existente = await Usuario.findOne({ email })
    if (existente) {
      return res.status(400).json({ mensagem: 'Já existe um usuário com esse e-mail.' })
    }

    const novoAdmin = new Usuario({
      nome,
      email,
      senha,   // texto puro, o modelo aplica hash
      role,
      status: status || 'ativo'
    })

    await novoAdmin.save()
    res.status(201).json({ mensagem: `Novo ${role} criado com sucesso`, admin: novoAdmin })
  } catch (err) {
    res.status(500).json({ mensagem: 'Erro ao criar admin', erro: err.message })
  }
}

// Listar todos os admins e superadmins
async function listarAdmins(req, res) {
  try {
    const roleAtual = req.user?.role
    if (roleAtual !== 'admin' && roleAtual !== 'superadmin') {
      return res.status(403).json({ mensagem: 'Apenas administradores podem listar admins.' })
    }

    const admins = await Usuario.find({ role: { $in: ['admin', 'superadmin'] } }).select('-senha')
    res.status(200).json({ admins })
  } catch (err) {
    res.status(500).json({ mensagem: 'Erro ao listar admins', erro: err.message })
  }
}

// Excluir admin
async function excluirAdmin(req, res) {
  try {
    const roleAtual = req.user?.role
    if (roleAtual !== 'superadmin') {
      return res.status(403).json({ mensagem: 'Apenas o superadmin pode excluir admins.' })
    }

    const { id } = req.params
    const admin = await Usuario.findById(id)

    if (!admin) {
      return res.status(404).json({ mensagem: 'Admin não encontrado.' })
    }

    // Impedir exclusão de outro superadmin
    if (admin.role === 'superadmin') {
      return res.status(400).json({ mensagem: 'Não é permitido excluir um superadmin.' })
    }

    await Usuario.findByIdAndDelete(id)
    res.status(200).json({ mensagem: 'Admin excluído com sucesso' })
  } catch (err) {
    res.status(500).json({ mensagem: 'Erro ao excluir admin', erro: err.message })
  }
}

module.exports = {
  criarAdmin,
  listarAdmins,
  excluirAdmin
}
