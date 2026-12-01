// Perfil do usuário (privado): consulta, PUT (dados) e PATCH (senha)

const campoCpf = document.getElementById('campoCpf')
const avisoCpf = document.getElementById('avisoCpf')
let usuarioAtual = null

aplicarMascara(campoCpf, mascaraCpf)
aplicarMascara(document.getElementById('campoTelefone'), mascaraTelefone)

campoCpf.addEventListener('input', () => {
    if (apenasNumeros(campoCpf.value).length < 11) {
        avisoCpf.textContent = ''
    } else {
        avisoCpf.textContent = validarCpf(campoCpf.value) ? 'CPF válido' : 'CPF inválido'
    }
})

async function carregarPerfil() {
    try {
        usuarioAtual = await apiGet('/usuarios/perfil', true)
        document.getElementById('campoNome').value = usuarioAtual.nome || ''
        document.getElementById('campoEmail').value = usuarioAtual.email || ''
        document.getElementById('campoTelefone').value = usuarioAtual.telefone || ''
        campoCpf.value = usuarioAtual.cpf || ''
        document.getElementById('campoIdentidade').value = usuarioAtual.identidade || ''
        document.getElementById('tipoUsuario').textContent = usuarioAtual.tipo_usuario
    } catch (erro) {
        exibirMensagem('mensagemPerfil', erro.message)
    }
}

// PUT: envia todos os dados cadastrais
document.getElementById('formPerfil').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemPerfil', '')
    if (!usuarioAtual) return

    const dados = {
        nome: document.getElementById('campoNome').value.trim(),
        email: document.getElementById('campoEmail').value.trim(),
        telefone: document.getElementById('campoTelefone').value.trim(),
        cpf: campoCpf.value.trim(),
        identidade: document.getElementById('campoIdentidade').value.trim()
    }

    let erro = ''
    if (dados.nome.length < 3) erro = 'Informe seu nome completo.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) erro = 'Informe um e-mail válido.'
    else if (apenasNumeros(dados.telefone).length < 10) erro = 'Informe o telefone com DDD.'
    else if (!validarCpf(dados.cpf)) erro = 'CPF inválido.'
    if (erro) {
        exibirMensagem('mensagemPerfil', erro)
        return
    }

    const botao = document.getElementById('botaoSalvarPerfil')
    botao.disabled = true
    try {
        const resposta = await apiPut('/usuarios/' + usuarioAtual.codUsuario, dados, true)
        usuarioAtual = resposta.usuario
        salvarSessao(lerToken(), { ...lerUsuario(), nome: usuarioAtual.nome, email: usuarioAtual.email })
        exibirMensagem('mensagemPerfil', 'Dados atualizados com sucesso!', 'info')
    } catch (falha) {
        exibirMensagem('mensagemPerfil', falha.message)
    } finally {
        botao.disabled = false
    }
})

// PATCH: só a senha
document.getElementById('formSenha').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemSenha', '')
    if (!usuarioAtual) return

    const novaSenha = document.getElementById('campoNovaSenha').value
    if (novaSenha.length < 6) {
        exibirMensagem('mensagemSenha', 'A nova senha deve ter no mínimo 6 caracteres.')
        return
    }
    if (novaSenha !== document.getElementById('campoConfirmarNovaSenha').value) {
        exibirMensagem('mensagemSenha', 'As senhas não conferem.')
        return
    }

    const botao = document.getElementById('botaoSalvarSenha')
    botao.disabled = true
    try {
        await apiPatch('/usuarios/' + usuarioAtual.codUsuario, { senha: novaSenha }, true)
        document.getElementById('formSenha').reset()
        exibirMensagem('mensagemSenha', 'Senha alterada com sucesso!', 'info')
    } catch (falha) {
        exibirMensagem('mensagemSenha', falha.message)
    } finally {
        botao.disabled = false
    }
})

if (exigirLogin()) {
    carregarPerfil()
}
