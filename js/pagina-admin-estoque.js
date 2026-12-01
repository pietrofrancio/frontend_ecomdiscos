// Controle de estoque (somente admin): entrada, saída e ajuste

const tabelaEstoque = document.getElementById('tabelaEstoque')

async function carregar() {
    try {
        const [estoques, produtos] = await Promise.all([
            apiGet('/estoque', true),
            apiGet('/produtos/admin/todos', true)
        ])

        document.getElementById('movProduto').innerHTML =
            '<option value="">Selecione o produto</option>' +
            produtos.map((p) =>
                '<option value="' + p.codProduto + '">' + escaparHtml(p.nome) + ' (estoque: ' + estoqueDoProduto(p) + ')</option>'
            ).join('')

        if (estoques.length === 0) {
            tabelaEstoque.innerHTML = '<p class="mensagem mensagem-info">Nenhum item em estoque ainda.</p>'
            return
        }

        tabelaEstoque.innerHTML = '<div class="tabela-rolagem"><table><thead><tr>' +
            '<th>Produto</th><th>Atual</th><th>Mínimo</th><th>Situação</th><th>Ação</th></tr></thead><tbody>' +
            estoques.map((e) => {
                const baixo = e.quantidade_atual <= e.quantidade_minima
                const nome = e.produtoEstoque ? e.produtoEstoque.nome : 'Produto #' + e.idProduto
                return '<tr>' +
                    '<td>' + escaparHtml(nome) + '</td>' +
                    '<td><input class="entrada-pequena" type="number" min="0" step="1" value="' + e.quantidade_atual + '" data-campo="atual" data-id="' + e.codEstoque + '" aria-label="Quantidade atual"></td>' +
                    '<td><input class="entrada-pequena" type="number" min="0" step="1" value="' + e.quantidade_minima + '" data-campo="minimo" data-id="' + e.codEstoque + '" aria-label="Quantidade mínima"></td>' +
                    '<td>' + (baixo ? '<span class="selo selo-cheio">Estoque baixo</span>' : '<span class="selo">OK</span>') + '</td>' +
                    '<td><button class="botao botao-pequeno" data-salvar="' + e.codEstoque + '">Salvar</button></td>' +
                '</tr>'
            }).join('') + '</tbody></table></div>'
    } catch (erro) {
        tabelaEstoque.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

// Entrada ou saída de estoque
document.getElementById('formMovimentacao').addEventListener('submit', async (evento) => {
    evento.preventDefault()
    exibirMensagem('mensagemMov', '')

    const idProduto = Number(document.getElementById('movProduto').value)
    const tipo = document.getElementById('movTipo').value
    const quantidade = Number(document.getElementById('movQuantidade').value)

    if (!idProduto) return exibirMensagem('mensagemMov', 'Escolha o produto.')
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
        return exibirMensagem('mensagemMov', 'A quantidade deve ser um número inteiro maior que zero.')
    }

    const botao = document.getElementById('botaoMovimentar')
    botao.disabled = true
    try {
        const resposta = await apiPost('/estoque', { idProduto, tipo, quantidade }, true)
        mostrarAviso(resposta.mensagem)
        document.getElementById('movQuantidade').value = ''
        await carregar()
    } catch (erro) {
        exibirMensagem('mensagemMov', erro.message)
    } finally {
        botao.disabled = false
    }
})

// Ajuste direto dos valores de uma linha (PUT)
tabelaEstoque.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('button[data-salvar]')
    if (!botao) return

    const id = botao.dataset.salvar
    const atual = Number(tabelaEstoque.querySelector('input[data-campo="atual"][data-id="' + id + '"]').value)
    const minimo = Number(tabelaEstoque.querySelector('input[data-campo="minimo"][data-id="' + id + '"]').value)

    if (!Number.isInteger(atual) || atual < 0 || !Number.isInteger(minimo) || minimo < 0) {
        mostrarAlerta('Use números inteiros (0 ou mais).')
        return
    }

    botao.disabled = true
    try {
        await apiPut('/estoque/' + id, { quantidade_atual: atual, quantidade_minima: minimo }, true)
        mostrarAviso('Estoque atualizado.')
        await carregar()
    } catch (erro) {
        mostrarAlerta(erro.message, 'Erro')
        botao.disabled = false
    }
})

if (exigirAdmin()) {
    carregar()
}
