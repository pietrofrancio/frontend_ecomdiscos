// Tela de login (pública)

const formLogin = document.getElementById('formLogin')

// Só aceita voltar para páginas do próprio site (ex: "carrinho.html")
function destinoDepoisDoLogin() {
    const voltar = new URLSearchParams(location.search).get('voltar')
    return /^[a-z0-9-]+\.html$/i.test(voltar || '') ? voltar : 'index.html'
}

const aviso = sessionStorage.getItem('avisoLogin')
if (aviso) {
    exibirMensagem('mensagemFormulario', aviso, 'info')
    sessionStorage.removeItem('avisoLogin')
}

if (estaLogado()) {
    location.href = destinoDepoisDoLogin()
}

formLogin.addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemFormulario', '')

    const email = document.getElementById('campoEmail').value.trim()
    const senha = document.getElementById('campoSenha').value
    if (!email || !senha) {
        exibirMensagem('mensagemFormulario', 'Informe e-mail e senha.')
        return
    }

    const botao = document.getElementById('botaoEntrar')
    botao.disabled = true
    try {
        const resposta = await apiPost('/login', { email, senha })
        salvarSessao(resposta.token, resposta.usuario)
        location.href = destinoDepoisDoLogin()
    } catch (erro) {
        exibirMensagem('mensagemFormulario', erro.message)
        botao.disabled = false
    }
})
