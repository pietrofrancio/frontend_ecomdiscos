// Guarda o login (token JWT + dados do usuário) no localStorage do navegador

const CHAVE_TOKEN = 'token'
const CHAVE_USUARIO = 'usuario'
const CHAVE_ENDERECO = 'enderecoEntrega'

function salvarSessao(token, usuario) {
    localStorage.setItem(CHAVE_TOKEN, token)
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario))
}

function lerToken() {
    return localStorage.getItem(CHAVE_TOKEN)
}

function lerUsuario() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_USUARIO))
    } catch (erro) {
        return null
    }
}

function estaLogado() {
    return !!lerToken() && !!lerUsuario()
}

function ehAdmin() {
    const usuario = lerUsuario()
    return !!usuario && usuario.tipo_usuario === 'ADMIN'
}

function encerrarSessao() {
    localStorage.removeItem(CHAVE_TOKEN)
    localStorage.removeItem(CHAVE_USUARIO)
}

// Nome do arquivo da página atual (ex: "carrinho.html")
function paginaAtual() {
    return location.pathname.split('/').pop() || 'index.html'
}

// Manda para o login e, depois de entrar, volta para a página de origem
function irParaLogin(mensagem) {
    if (mensagem) sessionStorage.setItem('avisoLogin', mensagem)
    location.href = 'login.html?voltar=' + encodeURIComponent(paginaAtual())
}

// ---------- Controle de rotas privadas ----------

// Use no começo das páginas que exigem login. Retorna true se pode continuar.
function exigirLogin() {
    if (estaLogado()) return true
    irParaLogin('Faça login para acessar esta página.')
    return false
}

// Use nas páginas só para administradores
function exigirAdmin() {
    if (!exigirLogin()) return false
    if (ehAdmin()) return true

    const principal = document.querySelector('main')
    if (principal) principal.innerHTML = ''
    mostrarAlerta('Esta área é restrita a administradores.', 'Acesso restrito').then(() => {
        location.href = 'index.html'
    })
    return false
}

// ---------- Endereço de entrega salvo no navegador ----------
// A tabela de usuários não guarda endereço (ele fica na entrega do pedido),
// então lembramos o último endereço usado só neste navegador.

function salvarEnderecoLocal(endereco) {
    localStorage.setItem(CHAVE_ENDERECO, JSON.stringify(endereco))
}

function lerEnderecoLocal() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_ENDERECO))
    } catch (erro) {
        return null
    }
}
