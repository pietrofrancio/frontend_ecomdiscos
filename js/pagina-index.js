// Página inicial (vitrine): banner, categorias e destaques

// ---------- Banner que troca sozinho ----------
function iniciarBanner() {
    const slides = document.querySelectorAll('.banner-slide')
    const pontos = document.getElementById('bannerPontos')
    let atual = 0

    function mostrar(indice) {
        atual = indice
        slides.forEach((slide, i) => slide.classList.toggle('ativo', i === indice))
        Array.from(pontos.children).forEach((ponto, i) => ponto.classList.toggle('ativo', i === indice))
    }

    slides.forEach((slide, i) => {
        const ponto = document.createElement('button')
        ponto.setAttribute('aria-label', 'Ver banner ' + (i + 1))
        ponto.onclick = () => mostrar(i)
        pontos.appendChild(ponto)
    })

    mostrar(0)
    setInterval(() => mostrar((atual + 1) % slides.length), 6000)
}

// ---------- Categorias ----------
async function carregarCategorias() {
    const grade = document.getElementById('gradeCategorias')
    try {
        const categorias = await apiGet('/categorias')
        if (categorias.length === 0) {
            grade.innerHTML = '<p class="mensagem mensagem-info">Nenhuma categoria cadastrada ainda.</p>'
            return
        }
        grade.innerHTML = categorias.map((categoria) =>
            '<a class="bloco-categoria" href="vendas.html?idCategoria=' + categoria.codCategoria + '">' +
                escaparHtml(categoria.nome) +
                (categoria.descricao ? '<small>' + escaparHtml(categoria.descricao) + '</small>' : '') +
            '</a>'
        ).join('')
    } catch (erro) {
        grade.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

// ---------- Destaques (carregam sozinhos ao abrir a página) ----------
async function carregarDestaques() {
    const grade = document.getElementById('gradeDestaques')
    try {
        const produtos = await apiGet('/produtos')
        if (produtos.length === 0) {
            grade.innerHTML = '<p class="mensagem mensagem-info">Ainda não há produtos na vitrine.</p>'
            return
        }
        const emEstoque = produtos.filter((p) => estoqueDoProduto(p) > 0)
        const destaques = (emEstoque.length > 0 ? emEstoque : produtos).slice(0, 4)

        grade.innerHTML = destaques.map(montarCardProduto).join('')
        ligarCardsProduto(grade, destaques)
    } catch (erro) {
        grade.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

iniciarBanner()
carregarCategorias()
carregarDestaques()
