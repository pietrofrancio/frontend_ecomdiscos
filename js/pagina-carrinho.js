// Carrinho e finalização do pedido (checkout)

const listaCarrinho = document.getElementById('listaCarrinho')
const campoCep = document.getElementById('campoCep')
const campoLogradouro = document.getElementById('campoLogradouro')
const campoBairro = document.getElementById('campoBairro')
const campoCidade = document.getElementById('campoCidade')
const campoUf = document.getElementById('campoUf')
const campoNumero = document.getElementById('campoNumero')
const campoComplemento = document.getElementById('campoComplemento')

// Confere preços e estoque atuais com o servidor
async function sincronizarCarrinho() {
    const itens = lerCarrinho()
    if (itens.length === 0) return

    try {
        const produtos = await apiGet('/produtos')
        const avisos = []
        const atualizados = []

        for (const item of itens) {
            const produto = produtos.find((p) => p.codProduto === item.idProduto)
            if (!produto) {
                avisos.push('"' + item.nome + '" não está mais disponível e saiu do carrinho.')
                continue
            }
            const estoque = estoqueDoProduto(produto)
            if (estoque <= 0) {
                avisos.push('"' + item.nome + '" esgotou e saiu do carrinho.')
                continue
            }
            let quantidade = item.quantidade
            if (quantidade > estoque) {
                quantidade = estoque
                avisos.push('A quantidade de "' + item.nome + '" foi ajustada para ' + estoque + ' (estoque disponível).')
            }
            if (Number(produto.preco) !== item.preco) {
                avisos.push('O preço de "' + item.nome + '" agora é ' + formatarMoeda(produto.preco) + '.')
            }
            atualizados.push({
                idProduto: produto.codProduto,
                nome: produto.nome,
                preco: Number(produto.preco),
                imagem_url: produto.imagem_url,
                quantidade: quantidade,
                estoque: estoque
            })
        }

        salvarCarrinho(atualizados)
        exibirMensagem('mensagemPagina', avisos.join('\n'), 'info')
    } catch (erro) {
        exibirMensagem('mensagemPagina', 'Não foi possível conferir preços e estoque agora: ' + erro.message, 'info')
    }
}

function desenharCarrinho() {
    const itens = lerCarrinho()
    const vazio = itens.length === 0

    document.getElementById('carrinhoVazio').classList.toggle('oculto', !vazio)
    document.getElementById('areaCarrinho').classList.toggle('oculto', vazio)
    if (vazio) return

    listaCarrinho.innerHTML = itens.map((item) =>
        '<div class="item-carrinho">' +
            '<div class="miniatura">' + montarImagem(item.imagem_url, item.nome) + '</div>' +
            '<div>' +
                '<div class="item-nome">' + escaparHtml(item.nome) + '</div>' +
                '<div class="item-preco">' + formatarMoeda(item.preco) + ' cada</div>' +
            '</div>' +
            '<div class="item-acoes">' +
                '<div class="controle-quantidade">' +
                    '<button data-acao="menos" data-id="' + item.idProduto + '" aria-label="Diminuir quantidade">-</button>' +
                    '<span>' + item.quantidade + '</span>' +
                    '<button data-acao="mais" data-id="' + item.idProduto + '" aria-label="Aumentar quantidade">+</button>' +
                '</div>' +
                '<span class="item-subtotal">' + formatarMoeda(item.preco * item.quantidade) + '</span>' +
                '<button class="link-remover" data-acao="remover" data-id="' + item.idProduto + '">Remover</button>' +
            '</div>' +
        '</div>'
    ).join('')

    document.getElementById('resumoQuantidade').textContent = totalDeItensCarrinho()
    document.getElementById('resumoSubtotal').textContent = formatarMoeda(subtotalCarrinho())
    desenharAcaoFinalizar()
}

// Quem não está logado vê "Entrar"; quem está logado vê o endereço e o botão de finalizar
function desenharAcaoFinalizar() {
    const area = document.getElementById('areaFinalizar')
    const painelEntrega = document.getElementById('painelEntrega')

    if (estaLogado()) {
        painelEntrega.classList.remove('oculto')
        area.innerHTML = '<button class="botao botao-bloco" id="botaoFinalizar">Finalizar pedido</button>'
        document.getElementById('botaoFinalizar').onclick = finalizarPedido
    } else {
        painelEntrega.classList.add('oculto')
        area.innerHTML =
            '<p class="texto-pequeno" style="margin-bottom:12px">Para finalizar a compra, entre na sua conta. O carrinho fica guardado.</p>' +
            '<a class="botao botao-bloco" href="login.html?voltar=carrinho.html">Entrar para finalizar</a>' +
            '<p class="texto-centro texto-pequeno" style="margin-top:12px"><a href="cadastro.html">Criar uma conta</a></p>'
    }
}

listaCarrinho.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]')
    if (!botao) return

    const idProduto = Number(botao.dataset.id)
    const item = lerCarrinho().find((i) => i.idProduto === idProduto)
    if (!item) return

    if (botao.dataset.acao === 'mais') alterarQuantidade(idProduto, item.quantidade + 1)
    if (botao.dataset.acao === 'menos') alterarQuantidade(idProduto, item.quantidade - 1)
    if (botao.dataset.acao === 'remover') removerDoCarrinho(idProduto)
    desenharCarrinho()
})

// ---------- Endereço de entrega ----------
function preencherEnderecoSalvo() {
    const salvo = lerEnderecoLocal()
    if (!salvo) return

    campoCep.value = salvo.cep || ''
    campoLogradouro.value = salvo.logradouro || ''
    campoBairro.value = salvo.bairro || ''
    campoCidade.value = salvo.cidade || ''
    campoUf.value = salvo.uf || ''
    campoNumero.value = salvo.numero || ''
    campoComplemento.value = salvo.complemento || ''
    campoLogradouro.readOnly = !!salvo.logradouro
    campoBairro.readOnly = !!salvo.bairro
}

// ---------- Finalizar pedido ----------
async function finalizarPedido() {
    exibirMensagem('mensagemEntrega', '')

    const endereco = {
        cep: campoCep.value.trim(),
        logradouro: campoLogradouro.value.trim(),
        bairro: campoBairro.value.trim(),
        cidade: campoCidade.value.trim(),
        uf: campoUf.value.trim(),
        numero: campoNumero.value.trim(),
        complemento: campoComplemento.value.trim()
    }

    if (apenasNumeros(endereco.cep).length !== 8 || !endereco.logradouro || !endereco.bairro) {
        exibirMensagem('mensagemEntrega', 'Digite o CEP para preencher o endereço de entrega.')
        return
    }
    if (!endereco.numero) {
        exibirMensagem('mensagemEntrega', 'Informe o número do endereço.')
        return
    }

    const botao = document.getElementById('botaoFinalizar')
    botao.disabled = true
    try {
        const corpo = {
            itens: lerCarrinho().map((i) => ({ idProduto: i.idProduto, quantidade: i.quantidade })),
            endereco: endereco
        }
        const resposta = await apiPost('/pedidos', corpo, true)

        salvarEnderecoLocal(endereco)
        limparCarrinho()
        mostrarConfirmacao(resposta.pedido)
    } catch (erro) {
        await mostrarAlerta(erro.message, 'Não foi possível finalizar')
        await sincronizarCarrinho()
        desenharCarrinho()
    } finally {
        const novoBotao = document.getElementById('botaoFinalizar')
        if (novoBotao) novoBotao.disabled = false
    }
}

function mostrarConfirmacao(pedido) {
    document.getElementById('areaCarrinho').classList.add('oculto')
    document.getElementById('carrinhoVazio').classList.add('oculto')
    exibirMensagem('mensagemPagina', '')

    const area = document.getElementById('areaConfirmacao')
    area.classList.remove('oculto')
    area.innerHTML =
        '<div class="painel">' +
            '<h2>Pedido #' + pedido.codPedido + ' realizado!</h2>' +
            '<p style="margin-bottom:16px">Obrigado pela compra. Acompanhe a entrega em "Meus pedidos".</p>' +
            montarDetalhesPedido(pedido) +
            '<div class="acoes-linha" style="margin-top:20px">' +
                '<a class="botao" href="meus-pedidos.html">Ver meus pedidos</a>' +
                '<a class="botao botao-contorno" href="vendas.html">Continuar comprando</a>' +
            '</div>' +
        '</div>'
    window.scrollTo({ top: 0, behavior: 'smooth' })
}

ligarCampoCep({
    cep: campoCep,
    logradouro: campoLogradouro,
    bairro: campoBairro,
    cidade: campoCidade,
    uf: campoUf,
    numero: campoNumero,
    mensagem: document.getElementById('avisoCep')
})

async function iniciar() {
    await sincronizarCarrinho()
    preencherEnderecoSalvo()
    desenharCarrinho()
}
iniciar()
