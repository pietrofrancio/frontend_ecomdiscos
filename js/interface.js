// Peças de interface usadas em várias telas: menu, alertas, cards, formatação.

const NOME_LOJA = 'DISCO CLUBE'

// ---------- Texto seguro ----------
// SEMPRE use escaparHtml() antes de colocar texto vindo da API dentro de um innerHTML.
function escaparHtml(texto) {
    return String(texto === null || texto === undefined ? '' : texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

// ---------- Formatação ----------
function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarDataHora(texto) {
    if (!texto) return '-'
    return new Date(texto).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// Recebe "2026-12-10" e devolve "10/12/2026"
function formatarDataSimples(texto) {
    if (!texto) return '-'
    const [ano, mes, dia] = String(texto).slice(0, 10).split('-')
    return dia + '/' + mes + '/' + ano
}

const NOMES_STATUS = {
    PENDENTE_PAGAMENTO: 'Pendente de pagamento',
    PAGO: 'Pago',
    ENVIADO: 'Enviado',
    ENTREGUE: 'Entregue',
    CANCELADO: 'Cancelado',
    EM_TRANSITO: 'Em trânsito',
    SAIU_PARA_ENTREGA: 'Saiu para entrega',
    EXTRAVIADO: 'Extraviado'
}

function montarSelo(status) {
    let classe = 'selo'
    if (status === 'ENTREGUE' || status === 'PAGO') classe += ' selo-cheio'
    if (status === 'CANCELADO') classe += ' selo-riscado'
    return '<span class="' + classe + '">' + escaparHtml(NOMES_STATUS[status] || status) + '</span>'
}

// ---------- Janelas de alerta, confirmação e avisos ----------
function abrirCaixa(titulo, mensagem, textoConfirmar, textoCancelar, ehHtml) {
    return new Promise((resolve) => {
        const fundo = document.createElement('div')
        fundo.className = 'caixa-fundo'
        fundo.innerHTML =
            '<div class="caixa" role="dialog" aria-modal="true">' +
                '<h3>' + escaparHtml(titulo) + '</h3>' +
                '<div class="caixa-texto">' + (ehHtml ? mensagem : escaparHtml(mensagem)) + '</div>' +
                '<div class="caixa-botoes">' +
                    (textoCancelar ? '<button class="botao botao-contorno" data-resposta="0">' + textoCancelar + '</button>' : '') +
                    '<button class="botao" data-resposta="1">' + textoConfirmar + '</button>' +
                '</div>' +
            '</div>'

        function fechar(resposta) {
            document.removeEventListener('keydown', aoApertarTecla)
            fundo.remove()
            resolve(resposta)
        }
        function aoApertarTecla(evento) {
            if (evento.key === 'Escape') fechar(false)
        }

        fundo.addEventListener('click', (evento) => {
            const resposta = evento.target.dataset.resposta
            if (resposta !== undefined) fechar(resposta === '1')
        })
        document.addEventListener('keydown', aoApertarTecla)
        document.body.appendChild(fundo)
        fundo.querySelector('[data-resposta="1"]').focus()
    })
}

function mostrarAlerta(mensagem, titulo = 'Atenção') {
    return abrirCaixa(titulo, mensagem, 'OK', null, false)
}

function confirmar(mensagem) {
    return abrirCaixa('Confirmar', mensagem, 'Sim', 'Cancelar', false)
}

// Janela com conteúdo em HTML (quem chama precisa usar escaparHtml)
function mostrarDetalhes(titulo, html) {
    return abrirCaixa(titulo, html, 'Fechar', null, true)
}

// Aviso rápido que some sozinho
function mostrarAviso(mensagem) {
    const aviso = document.createElement('div')
    aviso.className = 'aviso'
    aviso.setAttribute('role', 'status')
    aviso.textContent = mensagem
    document.body.appendChild(aviso)
    setTimeout(() => aviso.remove(), 3000)
}

// Mostra (ou esconde, se o texto for vazio) uma mensagem dentro de um elemento da página
function exibirMensagem(idElemento, texto, tipo = 'erro') {
    const elemento = document.getElementById(idElemento)
    if (!elemento) return
    if (!texto) {
        elemento.className = 'oculto'
        elemento.textContent = ''
        return
    }
    elemento.className = 'mensagem mensagem-' + tipo
    elemento.textContent = texto
    elemento.scrollIntoView({ block: 'nearest' })
}

// ---------- Produtos ----------
function estoqueDoProduto(produto) {
    return produto.estoqueProduto ? produto.estoqueProduto.quantidade_atual : 0
}

// Se a imagem não carregar, troca por um disco desenhado em CSS
function trocarPorDisco(imagem) {
    const vazio = document.createElement('div')
    vazio.className = 'disco-vazio'
    imagem.replaceWith(vazio)
}

function montarImagem(url, nome) {
    if (!url) return '<div class="disco-vazio"></div>'
    return '<img src="' + escaparHtml(url) + '" alt="Capa de ' + escaparHtml(nome) + '" loading="lazy" onerror="trocarPorDisco(this)">'
}

// Card do catálogo: imagem, nome, categoria e preço
function montarCardProduto(produto) {
    const estoque = estoqueDoProduto(produto)
    const esgotado = estoque <= 0
    const categoria = produto.categoriaProduto ? produto.categoriaProduto.nome : ''

    return '<article class="card-produto">' +
        '<div class="card-imagem">' + montarImagem(produto.imagem_url, produto.nome) + '</div>' +
        '<div class="card-corpo">' +
            '<span class="card-categoria">' + escaparHtml(categoria) + '</span>' +
            '<h3 class="card-nome">' + escaparHtml(produto.nome) + '</h3>' +
            '<span class="card-preco">' + formatarMoeda(produto.preco) + '</span>' +
            '<span class="card-estoque">' + (esgotado ? 'Esgotado' : estoque + ' em estoque') + '</span>' +
            '<div class="card-acoes">' +
                '<button class="botao botao-pequeno' + (esgotado ? ' botao-contorno' : '') + '" data-acao="adicionar" data-id="' + produto.codProduto + '">' +
                    (esgotado ? 'Esgotado' : 'Adicionar ao carrinho') + '</button>' +
                (produto.descricao ? '<button class="botao botao-pequeno botao-contorno" data-acao="detalhes" data-id="' + produto.codProduto + '">Detalhes</button>' : '') +
            '</div>' +
        '</div>' +
    '</article>'
}

// Faz os botões dos cards funcionarem (adicionar ao carrinho / ver detalhes)
function ligarCardsProduto(container, produtos) {
    container.onclick = (evento) => {
        const botao = evento.target.closest('button[data-acao]')
        if (!botao) return

        const produto = produtos.find((p) => p.codProduto === Number(botao.dataset.id))
        if (!produto) return

        if (botao.dataset.acao === 'adicionar') {
            if (adicionarAoCarrinho(produto, 1)) {
                mostrarAviso('"' + produto.nome + '" foi para o carrinho.')
            }
        } else if (botao.dataset.acao === 'detalhes') {
            mostrarAlerta(produto.descricao, produto.nome)
        }
    }
}

// ---------- Pedido (usado no checkout, histórico e administração) ----------
function montarDetalhesPedido(pedido) {
    const linhas = (pedido.itensPedido || []).map((item) => {
        const produto = item.produtoItem || {}
        return '<tr>' +
            '<td><div class="celula-produto"><div class="miniatura">' + montarImagem(produto.imagem_url, produto.nome) + '</div>' +
                '<span>' + escaparHtml(produto.nome || 'Produto removido') + '</span></div></td>' +
            '<td>' + item.quantidade + '</td>' +
            '<td>' + formatarMoeda(item.precoUnitario) + '</td>' +
            '<td>' + formatarMoeda(item.valorTotalItem) + '</td>' +
        '</tr>'
    }).join('')

    const desconto = Number(pedido.valorDesconto || 0)
    const frete = Number(pedido.valorFrete || 0)
    const entrega = pedido.entregaPedido
    let blocoEntrega = ''

    if (entrega) {
        const complemento = entrega.complemento ? ' - ' + escaparHtml(entrega.complemento) : ''
        blocoEntrega =
            '<div class="bloco-entrega">' +
                '<h3>Entrega</h3>' +
                '<div>' + montarSelo(entrega.statusEntrega) + '</div>' +
                '<div><strong>Código de rastreio:</strong> ' + escaparHtml(entrega.codigoRastreio) + '</div>' +
                '<div><strong>Previsão:</strong> ' + formatarDataSimples(entrega.dataEstimada) + '</div>' +
                '<div><strong>Endereço:</strong> ' + escaparHtml(entrega.logradouro) + ', ' + escaparHtml(entrega.numero) + complemento +
                    ' - ' + escaparHtml(entrega.bairro) + ', ' + escaparHtml(entrega.localidade) + '/' + escaparHtml(entrega.uf) +
                    ' - CEP ' + escaparHtml(entrega.cep) + '</div>' +
            '</div>'
    }

    return '<div class="tabela-rolagem"><table>' +
            '<thead><tr><th>Produto</th><th>Qtd</th><th>Preço</th><th>Total</th></tr></thead>' +
            '<tbody>' + linhas + '</tbody></table></div>' +
        '<div class="totais">' +
            '<div><span>Subtotal</span><span>' + formatarMoeda(pedido.valorSubtotal) + '</span></div>' +
            (desconto > 0 ? '<div><span>Desconto</span><span>- ' + formatarMoeda(desconto) + '</span></div>' : '') +
            '<div><span>Frete</span><span>' + (frete === 0 ? 'Grátis' : formatarMoeda(frete)) + '</span></div>' +
            '<div class="total"><span>Total</span><span>' + formatarMoeda(pedido.valorTotal) + '</span></div>' +
        '</div>' +
        blocoEntrega
}

// ---------- Menu superior e rodapé ----------
function montarCabecalho() {
    const alvo = document.getElementById('cabecalho')
    if (!alvo) return

    const pagina = paginaAtual()
    const link = (arquivo, texto) =>
        '<a href="' + arquivo + '"' + (pagina === arquivo ? ' class="ativo"' : '') + '>' + texto + '</a>'

    // Estes dois links ficam sempre visíveis (exigência do enunciado)
    let principais = link('index.html', 'Início') +
        link('vendas.html', 'Movimentação de Vendas') +
        link('admin-produtos.html', 'Cadastro de Produtos')

    // Links só para administradores (faixa separada, abaixo do menu principal)
    let faixaAdmin = ''
    if (ehAdmin()) {
        faixaAdmin = '<div class="menu-grupo menu-admin"><span class="menu-rotulo">Administração</span>' +
            link('admin-estoque.html', 'Estoque') +
            link('admin-pedidos.html', 'Pedidos') +
            link('admin-relatorios.html', 'Relatórios') +
        '</div>'
    }

    let direita = link('carrinho.html', 'Carrinho (<span class="contador-carrinho">0</span>)')
    if (estaLogado()) {
        direita += link('meus-pedidos.html', 'Meus pedidos') +
            link('perfil.html', 'Perfil') +
            '<a href="#" id="linkSair">Sair</a>'
    } else {
        direita += link('login.html', 'Entrar') + link('cadastro.html', 'Cadastrar')
    }

    alvo.className = 'cabecalho'
    alvo.innerHTML =
        '<div class="cabecalho-interno">' +
            '<a class="logo" href="index.html"><span class="logo-disco"></span>' + NOME_LOJA + '</a>' +
            '<button class="botao-menu" id="botaoMenu" aria-expanded="false" aria-controls="menu">Menu</button>' +
            '<nav class="menu" id="menu">' +
                '<div class="menu-grupo">' + principais + '</div>' +
                '<div class="menu-grupo menu-direita">' + direita + '</div>' +
                faixaAdmin +
            '</nav>' +
        '</div>'

    document.getElementById('botaoMenu').onclick = () => {
        const aberto = document.getElementById('menu').classList.toggle('aberto')
        document.getElementById('botaoMenu').setAttribute('aria-expanded', aberto)
    }

    const sair = document.getElementById('linkSair')
    if (sair) {
        sair.onclick = (evento) => {
            evento.preventDefault()
            encerrarSessao()
            location.href = 'index.html'
        }
    }
}

function montarRodape() {
    const alvo = document.getElementById('rodape')
    if (!alvo) return
    alvo.className = 'rodape'
    alvo.innerHTML = '<p>' + NOME_LOJA + ' - discos, CDs e álbuns musicais</p>' +
        '<p>Dados dos álbuns: MusicBrainz | Capas: Cover Art Archive</p>'
}

montarCabecalho()
montarRodape()
atualizarContadorCarrinho()
