// Máscaras, validação de CPF e busca de CEP (ViaCEP, via backend)

function apenasNumeros(valor) {
    return String(valor || '').replace(/\D/g, '')
}

// Validação matemática do CPF (cálculo dos 2 dígitos verificadores)
function validarCpf(cpf) {
    const numeros = apenasNumeros(cpf)
    if (numeros.length !== 11) return false
    if (/^(\d)\1{10}$/.test(numeros)) return false // 111.111.111-11 etc.

    let soma = 0
    for (let i = 0; i < 9; i++) soma += Number(numeros[i]) * (10 - i)
    let digito1 = (soma * 10) % 11
    if (digito1 === 10) digito1 = 0
    if (digito1 !== Number(numeros[9])) return false

    soma = 0
    for (let i = 0; i < 10; i++) soma += Number(numeros[i]) * (11 - i)
    let digito2 = (soma * 10) % 11
    if (digito2 === 10) digito2 = 0

    return digito2 === Number(numeros[10])
}

function mascaraCpf(valor) {
    return apenasNumeros(valor).slice(0, 11)
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

function mascaraTelefone(valor) {
    const n = apenasNumeros(valor).slice(0, 11)
    if (n.length === 0) return ''
    if (n.length <= 2) return '(' + n
    if (n.length <= 6) return '(' + n.slice(0, 2) + ') ' + n.slice(2)
    if (n.length <= 10) return '(' + n.slice(0, 2) + ') ' + n.slice(2, 6) + '-' + n.slice(6)
    return '(' + n.slice(0, 2) + ') ' + n.slice(2, 7) + '-' + n.slice(7)
}

function mascaraCep(valor) {
    const n = apenasNumeros(valor).slice(0, 8)
    return n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n
}

// Aplica uma máscara enquanto a pessoa digita
function aplicarMascara(campo, funcaoMascara) {
    campo.addEventListener('input', () => {
        campo.value = funcaoMascara(campo.value)
    })
}

// Consulta o CEP (o backend consulta o ViaCEP)
function buscarCep(cep) {
    const numeros = apenasNumeros(cep)
    if (numeros.length !== 8) {
        return Promise.reject(new Error('CEP inválido. Digite os 8 números.'))
    }
    return apiGet('/cep/' + numeros)
}

// Liga o campo de CEP: coloca a máscara e, ao completar os 8 números,
// preenche rua, bairro, cidade e UF automaticamente.
// "campos" = { cep, logradouro, bairro, cidade, uf, numero, mensagem } (elementos HTML)
function ligarCampoCep(campos) {
    aplicarMascara(campos.cep, mascaraCep)
    let cepConsultado = ''

    async function consultar() {
        const numeros = apenasNumeros(campos.cep.value)
        if (numeros.length !== 8 || numeros === cepConsultado) return

        campos.mensagem.textContent = 'Buscando endereço...'
        try {
            const endereco = await buscarCep(numeros)
            campos.logradouro.value = endereco.logradouro || ''
            campos.bairro.value = endereco.bairro || ''
            campos.cidade.value = endereco.localidade || ''
            campos.uf.value = endereco.uf || ''
            // Se o CEP não trouxer rua/bairro, deixa a pessoa digitar
            campos.logradouro.readOnly = !!endereco.logradouro
            campos.bairro.readOnly = !!endereco.bairro
            campos.mensagem.textContent = ''
            cepConsultado = numeros
            if (campos.numero) campos.numero.focus()
        } catch (erro) {
            campos.logradouro.value = ''
            campos.bairro.value = ''
            campos.cidade.value = ''
            campos.uf.value = ''
            campos.logradouro.readOnly = true
            campos.bairro.readOnly = true
            campos.mensagem.textContent = erro.message
            cepConsultado = ''
        }
    }

    campos.cep.addEventListener('input', consultar)
    campos.cep.addEventListener('blur', consultar)
}
