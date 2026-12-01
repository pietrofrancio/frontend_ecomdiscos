// Movimentação de Vendas: catálogo com busca, filtro por categoria e carrinho (público)

const formBusca = document.getElementById('formBusca')
const campoBusca = document.getElementById('campoBusca')
const filtroCategoria = document.getElementById('filtroCategoria')
const gradeProdutos = document.getElementById('gradeProdutos')
const contadorResultados = document.getElementById('contadorResultados')

let numeroDaBusca = 0 // evita que uma resposta antiga sobrescreva uma mais nova
let esperaDigitacao = null

async function carregarCategorias() {
    try {
        const categorias = await apiGet('/categorias')
        filtroCategoria.innerHTML = '<option value="">Todas as categorias</option>' +
            categorias.map((c) => '<option value="' + c.codCategoria + '">' + escaparHtml(c.nome) + '</option>').join('')

        // Veio da página inicial com uma categoria escolhida?
        const idCategoria = new URLSearchParams(location.search).get('idCategoria')
        if (idCategoria) filtroCategoria.value = idCategoria
    } catch (erro) {
        mostrarAviso('Não foi possível carregar as categorias.')
    }
}

async function carregarProdutos() {
    const minhaBusca = ++numeroDaBusca
    const parametros = new URLSearchParams()
    if (campoBusca.value.trim()) parametros.set('nome', campoBusca.value.trim())
    if (filtroCategoria.value) parametros.set('idCategoria', filtroCategoria.value)

    const texto = parametros.toString()
    const caminho = texto ? '/produtos/buscar?' + texto : '/produtos'

    gradeProdutos.innerHTML = '<p class="carregando">Carregando discos...</p>'
    try {
        const produtos = await apiGet(caminho)
        if (minhaBusca !== numeroDaBusca) return

        contadorResultados.textContent = produtos.length + ' resultado(s)'
        if (produtos.length === 0) {
            gradeProdutos.innerHTML = '<p class="mensagem mensagem-info">Nenhum produto encontrado.</p>'
            return
        }
        gradeProdutos.innerHTML = produtos.map(montarCardProduto).join('')
        ligarCardsProduto(gradeProdutos, produtos)
    } catch (erro) {
        if (minhaBusca !== numeroDaBusca) return
        gradeProdutos.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

// Barra fixa embaixo com o resumo do carrinho
function atualizarBarraCarrinho() {
    const barra = document.getElementById('barraCarrinho')
    const total = totalDeItensCarrinho()
    barra.classList.toggle('oculto', total === 0)
    document.body.style.paddingBottom = total === 0 ? '' : '64px' // não deixa a barra cobrir o rodapé
    document.getElementById('resumoCarrinho').textContent =
        total + ' item(ns) - ' + formatarMoeda(subtotalCarrinho())
}

formBusca.addEventListener('submit', (evento) => {
    evento.preventDefault()
    carregarProdutos()
})
campoBusca.addEventListener('input', () => {
    clearTimeout(esperaDigitacao)
    esperaDigitacao = setTimeout(carregarProdutos, 300)
})
filtroCategoria.addEventListener('change', carregarProdutos)
document.getElementById('botaoLimpar').addEventListener('click', () => {
    campoBusca.value = ''
    filtroCategoria.value = ''
    carregarProdutos()
})
document.addEventListener('carrinhoAtualizado', atualizarBarraCarrinho)

async function iniciar() {
    await carregarCategorias()
    await carregarProdutos()
    atualizarBarraCarrinho()
}
iniciar()
