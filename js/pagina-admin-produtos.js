// Cadastro de Produtos (somente admin): CRUD, importação do MusicBrainz e categorias

let categorias = []
let produtos = []
let albuns = []
let visao = 'cards' // 'cards' ou 'tabela'
let idEditando = null

const listaProdutos = document.getElementById('listaProdutos')
const listaAlbuns = document.getElementById('listaAlbuns')

function opcoesDeCategorias() {
    return categorias.map((c) => '<option value="' + c.codCategoria + '">' + escaparHtml(c.nome) + '</option>').join('')
}

// ======================= CATEGORIAS =======================
async function carregarCategorias() {
    categorias = await apiGet('/categorias')

    document.getElementById('produtoCategoria').innerHTML =
        '<option value="">Selecione a categoria</option>' + opcoesDeCategorias()
    document.getElementById('loteCategoria').innerHTML =
        '<option value="">Selecione a categoria</option>' + opcoesDeCategorias()

    const lista = document.getElementById('listaCategorias')
    if (categorias.length === 0) {
        lista.innerHTML = '<p class="mensagem mensagem-info">Nenhuma categoria cadastrada.</p>'
        return
    }
    lista.innerHTML = '<div class="tabela-rolagem"><table><thead><tr><th>Nome</th><th>Descrição</th><th>Ação</th></tr></thead><tbody>' +
        categorias.map((c) =>
            '<tr><td>' + escaparHtml(c.nome) + '</td><td>' + escaparHtml(c.descricao || '-') + '</td>' +
            '<td><button class="botao botao-pequeno botao-contorno" data-apagar-categoria="' + c.codCategoria + '">Apagar</button></td></tr>'
        ).join('') + '</tbody></table></div>'
}

document.getElementById('formCategoria').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemCategoria', '')
    const nome = document.getElementById('catNome').value.trim()
    const descricao = document.getElementById('catDescricao').value.trim()
    if (nome.length < 2) {
        exibirMensagem('mensagemCategoria', 'Informe o nome da categoria.')
        return
    }
    try {
        await apiPost('/categorias', { nome, descricao }, true)
        document.getElementById('formCategoria').reset()
        mostrarAviso('Categoria cadastrada.')
        await carregarCategorias()
    } catch (erro) {
        exibirMensagem('mensagemCategoria', erro.message)
    }
})

document.getElementById('listaCategorias').addEventListener('click', async (evento) => {
    const botao = evento.target.closest('button[data-apagar-categoria]')
    if (!botao) return
    if (!(await confirmar('Apagar esta categoria?'))) return
    try {
        await apiDelete('/categorias/' + botao.dataset.apagarCategoria, true)
        mostrarAviso('Categoria apagada.')
        await carregarCategorias()
    } catch (erro) {
        mostrarAlerta(erro.message, 'Não foi possível apagar')
    }
})

// ======================= LISTA DE PRODUTOS =======================
async function carregarProdutos() {
    try {
        produtos = await apiGet('/produtos/admin/todos', true)
        desenharProdutos()
    } catch (erro) {
        listaProdutos.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

function campoPreco(produto) {
    return '<div class="linha-preco">' +
        '<input type="number" step="0.01" min="0.01" value="' + Number(produto.preco).toFixed(2) + '" data-preco-id="' + produto.codProduto + '" aria-label="Preço">' +
        '<button class="botao botao-pequeno" data-acao="preco" data-id="' + produto.codProduto + '">Salvar</button>' +
    '</div>'
}

function botoesDoProduto(produto) {
    return '<button class="botao botao-pequeno" data-acao="editar" data-id="' + produto.codProduto + '">Editar</button>' +
        '<button class="botao botao-pequeno botao-contorno" data-acao="ativar" data-id="' + produto.codProduto + '">' + (produto.ativo ? 'Desativar' : 'Ativar') + '</button>' +
        '<button class="botao botao-pequeno botao-contorno" data-acao="apagar" data-id="' + produto.codProduto + '">Apagar</button>'
}

function montarCardAdmin(produto) {
    const categoria = produto.categoriaProduto ? produto.categoriaProduto.nome : ''
    return '<article class="card-produto' + (produto.ativo ? '' : ' card-inativo') + '">' +
        '<div class="card-imagem">' + montarImagem(produto.imagem_url, produto.nome) + '</div>' +
        '<div class="card-corpo">' +
            '<span class="card-categoria">' + escaparHtml(categoria) + (produto.ativo ? '' : ' - INATIVO') + '</span>' +
            '<h3 class="card-nome">' + escaparHtml(produto.nome) + '</h3>' +
            '<span class="card-preco">' + formatarMoeda(produto.preco) + '</span>' +
            '<span class="card-estoque">' + estoqueDoProduto(produto) + ' em estoque</span>' +
            campoPreco(produto) +
            '<div class="acoes-linha" style="padding-top:8px">' + botoesDoProduto(produto) + '</div>' +
        '</div>' +
    '</article>'
}

function montarLinhaAdmin(produto) {
    const categoria = produto.categoriaProduto ? produto.categoriaProduto.nome : ''
    return '<tr>' +
        '<td><div class="celula-produto"><div class="miniatura">' + montarImagem(produto.imagem_url, produto.nome) + '</div>' +
            '<span>' + escaparHtml(produto.nome) + '</span></div></td>' +
        '<td>' + escaparHtml(categoria) + '</td>' +
        '<td>' + campoPreco(produto) + '</td>' +
        '<td>' + estoqueDoProduto(produto) + '</td>' +
        '<td>' + (produto.ativo ? '<span class="selo selo-cheio">Ativo</span>' : '<span class="selo selo-riscado">Inativo</span>') + '</td>' +
        '<td><div class="acoes-linha">' + botoesDoProduto(produto) + '</div></td>' +
    '</tr>'
}

function desenharProdutos() {
    const busca = document.getElementById('buscaProduto').value.trim().toLowerCase()
    const filtrados = produtos.filter((p) => p.nome.toLowerCase().includes(busca))

    if (filtrados.length === 0) {
        listaProdutos.innerHTML = '<p class="mensagem mensagem-info">Nenhum produto encontrado.</p>'
        return
    }

    if (visao === 'cards') {
        listaProdutos.innerHTML = '<div class="grade-produtos">' + filtrados.map(montarCardAdmin).join('') + '</div>'
    } else {
        listaProdutos.innerHTML = '<div class="tabela-rolagem"><table><thead><tr>' +
            '<th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Situação</th><th>Ações</th></tr></thead><tbody>' +
            filtrados.map(montarLinhaAdmin).join('') + '</tbody></table></div>'
    }
}

function mudarVisao(novaVisao) {
    visao = novaVisao
    document.getElementById('botaoVisaoCards').classList.toggle('ativo', visao === 'cards')
    document.getElementById('botaoVisaoTabela').classList.toggle('ativo', visao === 'tabela')
    desenharProdutos()
}
document.getElementById('botaoVisaoCards').addEventListener('click', () => mudarVisao('cards'))
document.getElementById('botaoVisaoTabela').addEventListener('click', () => mudarVisao('tabela'))
document.getElementById('buscaProduto').addEventListener('input', desenharProdutos)

// Ações dos botões (valem para cards e tabela)
listaProdutos.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('button[data-acao]')
    if (!botao) return

    const id = Number(botao.dataset.id)
    const produto = produtos.find((p) => p.codProduto === id)
    if (!produto) return

    try {
        if (botao.dataset.acao === 'editar') {
            iniciarEdicao(produto)
        } else if (botao.dataset.acao === 'preco') {
            // PATCH: muda só o preço
            const campo = listaProdutos.querySelector('input[data-preco-id="' + id + '"]')
            const preco = Number(campo.value)
            if (!(preco > 0)) {
                mostrarAlerta('Informe um preço maior que zero.')
                return
            }
            await apiPatch('/produtos/' + id, { preco }, true)
            mostrarAviso('Preço atualizado.')
            await carregarProdutos()
        } else if (botao.dataset.acao === 'ativar') {
            await apiPatch('/produtos/' + id, { ativo: !produto.ativo }, true)
            mostrarAviso(produto.ativo ? 'Produto desativado.' : 'Produto ativado.')
            await carregarProdutos()
        } else if (botao.dataset.acao === 'apagar') {
            if (!(await confirmar('Apagar "' + produto.nome + '"?\nSe ele já tiver vendas, será apenas desativado.'))) return
            const resposta = await apiDelete('/produtos/' + id, true)
            await mostrarAlerta(resposta.mensagem, 'Pronto')
            await carregarProdutos()
        }
    } catch (erro) {
        mostrarAlerta(erro.message, 'Erro')
    }
})

// ======================= FORMULÁRIO (novo / editar) =======================
function iniciarEdicao(produto) {
    idEditando = produto.codProduto
    document.getElementById('tituloFormProduto').textContent = 'Editar produto #' + produto.codProduto
    document.getElementById('produtoCategoria').value = produto.idCategoria
    document.getElementById('produtoNome').value = produto.nome
    document.getElementById('produtoDescricao').value = produto.descricao || ''
    document.getElementById('produtoPreco').value = Number(produto.preco).toFixed(2)
    document.getElementById('produtoImagem').value = produto.imagem_url || ''
    document.getElementById('produtoAtivo').checked = !!produto.ativo

    document.getElementById('camposEstoqueInicial').classList.add('oculto')
    document.getElementById('areaAtivo').classList.remove('oculto')
    document.getElementById('botaoCancelarEdicao').classList.remove('oculto')
    document.getElementById('botaoSalvarProduto').textContent = 'Salvar alterações'
    document.getElementById('formProduto').scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function limparFormulario() {
    idEditando = null
    document.getElementById('formProduto').reset()
    document.getElementById('tituloFormProduto').textContent = 'Novo produto'
    document.getElementById('camposEstoqueInicial').classList.remove('oculto')
    document.getElementById('areaAtivo').classList.add('oculto')
    document.getElementById('botaoCancelarEdicao').classList.add('oculto')
    document.getElementById('botaoSalvarProduto').textContent = 'Cadastrar produto'
    exibirMensagem('mensagemProduto', '')
}
document.getElementById('botaoCancelarEdicao').addEventListener('click', limparFormulario)

document.getElementById('formProduto').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemProduto', '')

    const corpo = {
        idCategoria: Number(document.getElementById('produtoCategoria').value),
        nome: document.getElementById('produtoNome').value.trim(),
        descricao: document.getElementById('produtoDescricao').value.trim(),
        preco: Number(document.getElementById('produtoPreco').value),
        imagem_url: document.getElementById('produtoImagem').value.trim()
    }

    if (!corpo.idCategoria) return exibirMensagem('mensagemProduto', 'Escolha a categoria.')
    if (corpo.nome.length < 2) return exibirMensagem('mensagemProduto', 'Informe o nome do produto.')
    if (!(corpo.preco > 0)) return exibirMensagem('mensagemProduto', 'Informe um preço maior que zero.')

    const botao = document.getElementById('botaoSalvarProduto')
    botao.disabled = true
    try {
        if (idEditando) {
            // PUT: envia o produto completo
            corpo.ativo = document.getElementById('produtoAtivo').checked
            await apiPut('/produtos/' + idEditando, corpo, true)
            mostrarAviso('Produto atualizado.')
        } else {
            corpo.quantidade = Number(document.getElementById('produtoQuantidade').value || 0)
            corpo.quantidade_minima = Number(document.getElementById('produtoMinimo').value || 0)
            if (!Number.isInteger(corpo.quantidade) || corpo.quantidade < 0 || !Number.isInteger(corpo.quantidade_minima) || corpo.quantidade_minima < 0) {
                exibirMensagem('mensagemProduto', 'As quantidades devem ser números inteiros (0 ou mais).')
                return
            }
            await apiPost('/produtos', corpo, true)
            mostrarAviso('Produto cadastrado.')
        }
        limparFormulario()
        await carregarProdutos()
    } catch (erro) {
        exibirMensagem('mensagemProduto', erro.message)
    } finally {
        botao.disabled = false
    }
})

// ======================= IMPORTAR DA API (MUSICBRAINZ) EM LOTE =======================
let importandoLote = false
let cancelarLote = false

const barraLote = document.getElementById('barraLote')

function esperar(milissegundos) {
    return new Promise((resolve) => setTimeout(resolve, milissegundos))
}

function linhaDoAlbum(indice) {
    return listaAlbuns.querySelector('.resultado-album[data-album="' + indice + '"]')
}

// Escreve o resultado ("Importado", "Já cadastrado", "Falhou") na linha do álbum
function marcarLinha(indice, texto, classe, finalizada) {
    const linha = linhaDoAlbum(indice)
    const status = linha.querySelector('[data-status]')
    status.className = 'selo ' + classe
    status.textContent = texto
    if (finalizada) {
        linha.dataset.feito = '1'
        const caixa = linha.querySelector('input[data-selecionar]')
        caixa.checked = false
        caixa.disabled = true
    }
}

function albunsMarcados() {
    return Array.from(listaAlbuns.querySelectorAll('input[data-selecionar]:checked:not(:disabled)'))
        .map((caixa) => Number(caixa.dataset.selecionar))
}

function atualizarBotaoLote() {
    const total = albunsMarcados().length
    const botao = document.getElementById('botaoImportarLote')
    botao.textContent = 'Importar selecionados (' + total + ')'
    botao.disabled = importandoLote || total === 0
}

// Trava a tela enquanto importa (e libera de novo no fim)
function travarTelaDoLote(travar) {
    ['botaoImportarLote', 'marcarTodos', 'loteCategoria', 'lotePreco', 'loteQuantidade', 'botaoBuscarMb'].forEach((id) => {
        document.getElementById(id).disabled = travar
    })
    listaAlbuns.querySelectorAll('.resultado-album').forEach((linha) => {
        linha.querySelector('input[data-selecionar]').disabled = travar || linha.dataset.feito === '1'
    })
    document.getElementById('botaoCancelarLote').classList.toggle('oculto', !travar)
    document.getElementById('progressoLote').classList.toggle('oculto', !travar)
    if (!travar) {
        document.getElementById('marcarTodos').checked = false
        atualizarBotaoLote()
    }
}

function atualizarProgresso(feitos, total, album) {
    document.getElementById('textoProgresso').textContent =
        'Importando ' + (feitos + 1) + ' de ' + total + ': ' + album.titulo
    document.getElementById('preenchimentoProgresso').style.width = Math.round((feitos / total) * 100) + '%'
}

// ----- Busca -----
document.getElementById('formMusicBrainz').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemMb', '')
    if (importandoLote) return

    const titulo = document.getElementById('mbTitulo').value.trim()
    const artista = document.getElementById('mbArtista').value.trim()
    if (!titulo && !artista) {
        exibirMensagem('mensagemMb', 'Informe o título e/ou o artista.')
        return
    }

    const parametros = new URLSearchParams()
    if (titulo) parametros.set('titulo', titulo)
    if (artista) parametros.set('artista', artista)
    parametros.set('limite', document.getElementById('mbLimite').value)

    const botao = document.getElementById('botaoBuscarMb')
    botao.disabled = true
    barraLote.classList.add('oculto')
    exibirMensagem('resumoLote', '')
    listaAlbuns.innerHTML = '<p class="carregando">Buscando no MusicBrainz...</p>'
    try {
        albuns = await apiGet('/musicbrainz/buscar?' + parametros.toString(), true)
        if (albuns.length === 0) {
            listaAlbuns.innerHTML = '<p class="mensagem mensagem-info">Nenhum álbum encontrado.</p>'
            return
        }

        listaAlbuns.innerHTML = '<div class="lista-albuns">' + albuns.map((album, i) =>
            '<div class="resultado-album" data-album="' + i + '">' +
                '<input type="checkbox" data-selecionar="' + i + '" aria-label="Selecionar ' + escaparHtml(album.titulo) + '">' +
                '<div class="miniatura miniatura-grande">' + montarImagem(album.capaUrl, album.titulo) + '</div>' +
                '<div>' +
                    '<strong>' + escaparHtml(album.titulo) + '</strong> <span data-status></span><br>' +
                    '<span>' + escaparHtml(album.artista) + '</span><br>' +
                    '<small class="texto-pequeno">' + escaparHtml(album.ano || 'sem ano') + (album.tipo ? ' - ' + escaparHtml(album.tipo) : '') + '</small>' +
                    '<input class="preco-do-album" type="number" step="0.01" min="0.01" placeholder="Preço (vazio = padrão)" data-preco-album="' + i + '" aria-label="Preço de ' + escaparHtml(album.titulo) + '">' +
                '</div>' +
            '</div>'
        ).join('') + '</div>'

        document.getElementById('marcarTodos').checked = false
        barraLote.classList.remove('oculto')
        atualizarBotaoLote()
    } catch (erro) {
        listaAlbuns.innerHTML = ''
        exibirMensagem('mensagemMb', erro.message)
    } finally {
        botao.disabled = false
    }
})

// ----- Marcar álbuns -----
listaAlbuns.addEventListener('change', (evento) => {
    if (evento.target.matches('input[data-selecionar]')) atualizarBotaoLote()
})

document.getElementById('marcarTodos').addEventListener('change', (evento) => {
    listaAlbuns.querySelectorAll('input[data-selecionar]:not(:disabled)').forEach((caixa) => {
        caixa.checked = evento.target.checked
    })
    atualizarBotaoLote()
})

// ----- Importação -----
async function importarUmAlbum(album, dados) {
    const corpo = { mbid: album.mbid, idCategoria: dados.idCategoria, preco: dados.preco, quantidade: dados.quantidade }
    try {
        return await apiPost('/musicbrainz/importar', corpo, true)
    } catch (erro) {
        // MusicBrainz ocupado ou fora do ar: espera um pouco e tenta mais uma vez
        if (erro.status === 502 || erro.status === 503) {
            await esperar(3000)
            return apiPost('/musicbrainz/importar', corpo, true)
        }
        throw erro
    }
}

async function importarSelecionados() {
    exibirMensagem('mensagemMb', '')
    exibirMensagem('resumoLote', '')

    const idCategoria = Number(document.getElementById('loteCategoria').value)
    const precoPadrao = Number(document.getElementById('lotePreco').value)
    const quantidade = Number(document.getElementById('loteQuantidade').value || 0)
    const marcados = albunsMarcados()

    if (marcados.length === 0) return mostrarAlerta('Marque pelo menos um álbum.')
    if (!idCategoria) return mostrarAlerta('Escolha a categoria dos álbuns.')
    if (!Number.isInteger(quantidade) || quantidade < 0) {
        return mostrarAlerta('O estoque deve ser um número inteiro (0 ou mais).')
    }

    // Preço de cada álbum: o digitado na linha ou o padrão
    const fila = []
    for (const indice of marcados) {
        const campo = linhaDoAlbum(indice).querySelector('[data-preco-album]')
        const preco = campo.value ? Number(campo.value) : precoPadrao
        if (!(preco > 0)) {
            return mostrarAlerta('Informe o preço padrão ou o preço de "' + albuns[indice].titulo + '".')
        }
        fila.push({ indice, preco })
    }

    const segundos = Math.ceil(fila.length * 1.2)
    if (!(await confirmar('Importar ' + fila.length + ' álbum(ns)? Isso leva cerca de ' + segundos + ' segundo(s), porque o MusicBrainz limita as consultas.'))) return

    importandoLote = true
    cancelarLote = false
    travarTelaDoLote(true)

    const resumo = { importados: 0, jaCadastrados: 0, falhas: [] }
    let feitos = 0

    for (const item of fila) {
        if (cancelarLote) break
        const album = albuns[item.indice]
        atualizarProgresso(feitos, fila.length, album)

        try {
            await importarUmAlbum(album, { idCategoria, preco: item.preco, quantidade })
            marcarLinha(item.indice, 'Importado', 'selo-cheio', true)
            resumo.importados++
        } catch (erro) {
            if (erro.status === 409) {
                marcarLinha(item.indice, 'Já cadastrado', '', true)
                resumo.jaCadastrados++
            } else {
                marcarLinha(item.indice, 'Falhou', 'selo-riscado', false)
                resumo.falhas.push(album.titulo + ': ' + erro.message)
                if (erro.status === 401) break // sessão expirou
            }
        }
        feitos++
    }

    importandoLote = false
    travarTelaDoLote(false)

    const linhas = []
    if (cancelarLote) linhas.push('Importação interrompida.')
    linhas.push('Importados: ' + resumo.importados)
    linhas.push('Já cadastrados (pulados): ' + resumo.jaCadastrados)
    linhas.push('Falhas: ' + resumo.falhas.length)
    if (resumo.falhas.length > 0) linhas.push('', ...resumo.falhas)
    exibirMensagem('resumoLote', linhas.join('\n'), resumo.falhas.length > 0 ? 'erro' : 'info')

    if (resumo.importados > 0) await carregarProdutos()
}

document.getElementById('botaoImportarLote').addEventListener('click', importarSelecionados)
document.getElementById('botaoCancelarLote').addEventListener('click', () => {
    cancelarLote = true
    document.getElementById('botaoCancelarLote').textContent = 'Parando...'
    document.getElementById('botaoCancelarLote').disabled = true
})

async function iniciar() {
    try {
        await carregarCategorias()
    } catch (erro) {
        mostrarAlerta(erro.message, 'Erro ao carregar categorias')
    }
    await carregarProdutos()
}

if (exigirAdmin()) {
    iniciar()
}
