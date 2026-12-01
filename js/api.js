// Comunicação com o backend (fetch). Todas as telas usam estas funções.
// O parâmetro "privada" = true envia o token JWT no cabeçalho Authorization.

async function enviar(metodo, caminho, corpo, privada) {
    const cabecalhos = {}
    if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'

    if (privada) {
        const token = lerToken()
        if (!token) {
            irParaLogin('Faça login para continuar.')
            throw new Error('Você precisa estar logado.')
        }
        cabecalhos['Authorization'] = 'Bearer ' + token
    }

    let resposta
    try {
        resposta = await fetch(API_URL + caminho, {
            method: metodo,
            headers: cabecalhos,
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined
        })
    } catch (erro) {
        throw new Error('Não foi possível conectar ao servidor. Verifique sua conexão.')
    }

    let dados = null
    try {
        dados = await resposta.json()
    } catch (erro) {
        // resposta sem corpo JSON
    }

    if (!resposta.ok) {
        // Token inválido ou expirado: volta para o login
        if (resposta.status === 401 && privada) {
            encerrarSessao()
            irParaLogin('Sua sessão expirou. Entre novamente.')
        }
        const erro = new Error((dados && dados.erro) || 'Erro ' + resposta.status + ' ao falar com o servidor.')
        erro.status = resposta.status // permite à tela tratar casos como 409 (já existe)
        throw erro
    }

    return dados
}

function apiGet(caminho, privada = false) { return enviar('GET', caminho, undefined, privada) }
function apiPost(caminho, corpo, privada = false) { return enviar('POST', caminho, corpo, privada) }
function apiPut(caminho, corpo, privada = false) { return enviar('PUT', caminho, corpo, privada) }
function apiPatch(caminho, corpo, privada = false) { return enviar('PATCH', caminho, corpo, privada) }
function apiDelete(caminho, privada = false) { return enviar('DELETE', caminho, undefined, privada) }
