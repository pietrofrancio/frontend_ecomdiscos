// Carrinho de compras guardado no LocalStorage.
// Cada item: { idProduto, nome, preco, imagem_url, quantidade, estoque }

const CHAVE_CARRINHO = 'carrinho'

function lerCarrinho() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_CARRINHO)) || []
    } catch (erro) {
        return []
    }
}

function salvarCarrinho(itens) {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens))
    atualizarContadorCarrinho()
    document.dispatchEvent(new Event('carrinhoAtualizado'))
}

function limparCarrinho() {
    salvarCarrinho([])
}

function totalDeItensCarrinho() {
    return lerCarrinho().reduce((soma, item) => soma + item.quantidade, 0)
}

function subtotalCarrinho() {
    return lerCarrinho().reduce((soma, item) => soma + item.preco * item.quantidade, 0)
}

function atualizarContadorCarrinho() {
    const total = totalDeItensCarrinho()
    document.querySelectorAll('.contador-carrinho').forEach((elemento) => {
        elemento.textContent = total
    })
}

// Adiciona um produto (objeto vindo da API). Retorna true se adicionou.
// REGRA: sem estoque, bloqueia com um alerta.
function adicionarAoCarrinho(produto, quantidade = 1) {
    const estoque = estoqueDoProduto(produto)

    if (estoque <= 0) {
        mostrarAlerta('"' + produto.nome + '" está esgotado. Não é possível adicionar ao carrinho.', 'Sem estoque')
        return false
    }

    const itens = lerCarrinho()
    const item = itens.find((i) => i.idProduto === produto.codProduto)
    const novaQuantidade = (item ? item.quantidade : 0) + quantidade

    if (novaQuantidade > estoque) {
        mostrarAlerta('Só há ' + estoque + ' unidade(s) de "' + produto.nome + '" em estoque.', 'Estoque insuficiente')
        return false
    }

    if (item) {
        item.quantidade = novaQuantidade
        item.estoque = estoque
    } else {
        itens.push({
            idProduto: produto.codProduto,
            nome: produto.nome,
            preco: Number(produto.preco),
            imagem_url: produto.imagem_url,
            quantidade: quantidade,
            estoque: estoque
        })
    }

    salvarCarrinho(itens)
    return true
}

// Troca a quantidade de um item. Quantidade 0 remove o item.
function alterarQuantidade(idProduto, novaQuantidade) {
    const itens = lerCarrinho()
    const item = itens.find((i) => i.idProduto === idProduto)
    if (!item) return false

    if (novaQuantidade <= 0) {
        return removerDoCarrinho(idProduto)
    }
    if (novaQuantidade > item.estoque) {
        mostrarAlerta('Só há ' + item.estoque + ' unidade(s) de "' + item.nome + '" em estoque.', 'Estoque insuficiente')
        return false
    }

    item.quantidade = novaQuantidade
    salvarCarrinho(itens)
    return true
}

function removerDoCarrinho(idProduto) {
    salvarCarrinho(lerCarrinho().filter((i) => i.idProduto !== idProduto))
    return true
}
