// Cadastro de cliente (público): validação de CPF e endereço pelo ViaCEP

const campoCpf = document.getElementById('campoCpf')
const avisoCpf = document.getElementById('avisoCpf')

aplicarMascara(campoCpf, mascaraCpf)
aplicarMascara(document.getElementById('campoTelefone'), mascaraTelefone)

ligarCampoCep({
    cep: document.getElementById('campoCep'),
    logradouro: document.getElementById('campoLogradouro'),
    bairro: document.getElementById('campoBairro'),
    cidade: document.getElementById('campoCidade'),
    uf: document.getElementById('campoUf'),
    numero: document.getElementById('campoNumero'),
    mensagem: document.getElementById('avisoCep')
})

// Avisa na hora se o CPF for inválido
campoCpf.addEventListener('input', () => {
    if (apenasNumeros(campoCpf.value).length < 11) {
        avisoCpf.textContent = ''
    } else {
        avisoCpf.textContent = validarCpf(campoCpf.value) ? 'CPF válido' : 'CPF inválido'
    }
})

document.getElementById('formCadastro').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemFormulario', '')

    const dados = {
        nome: document.getElementById('campoNome').value.trim(),
        email: document.getElementById('campoEmail').value.trim(),
        senha: document.getElementById('campoSenha').value,
        telefone: document.getElementById('campoTelefone').value.trim(),
        cpf: campoCpf.value.trim(),
        identidade: document.getElementById('campoIdentidade').value.trim()
    }
    const endereco = {
        cep: document.getElementById('campoCep').value.trim(),
        logradouro: document.getElementById('campoLogradouro').value.trim(),
        bairro: document.getElementById('campoBairro').value.trim(),
        cidade: document.getElementById('campoCidade').value.trim(),
        uf: document.getElementById('campoUf').value.trim(),
        numero: document.getElementById('campoNumero').value.trim(),
        complemento: document.getElementById('campoComplemento').value.trim()
    }

    // ----- Validações no navegador (o backend valida tudo de novo) -----
    let erro = ''
    if (dados.nome.length < 3) erro = 'Informe seu nome completo.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) erro = 'Informe um e-mail válido.'
    else if (dados.senha.length < 6) erro = 'A senha deve ter no mínimo 6 caracteres.'
    else if (dados.senha !== document.getElementById('campoConfirmarSenha').value) erro = 'As senhas não conferem.'
    else if (apenasNumeros(dados.telefone).length < 10) erro = 'Informe o telefone com DDD.'
    else if (!validarCpf(dados.cpf)) erro = 'CPF inválido.'
    else if (apenasNumeros(endereco.cep).length !== 8 || !endereco.logradouro || !endereco.bairro || !endereco.cidade) {
        erro = 'Informe um CEP válido para preencher o endereço.'
    } else if (!endereco.numero) erro = 'Informe o número do endereço.'

    if (erro) {
        exibirMensagem('mensagemFormulario', erro)
        return
    }
    if (!dados.identidade) delete dados.identidade

    const botao = document.getElementById('botaoCadastrar')
    botao.disabled = true
    try {
        await apiPost('/usuarios', dados)
        salvarEnderecoLocal(endereco)

        // Já entra na conta logo depois de cadastrar
        const resposta = await apiPost('/login', { email: dados.email, senha: dados.senha })
        salvarSessao(resposta.token, resposta.usuario)
        await mostrarAlerta('Cadastro realizado com sucesso! Bem-vindo(a), ' + resposta.usuario.nome + '.', 'Pronto')
        location.href = 'index.html'
    } catch (falha) {
        exibirMensagem('mensagemFormulario', falha.message)
        botao.disabled = false
    }
})
