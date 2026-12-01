// Pedidos / vendas (somente admin): acompanhar e atualizar status e entrega

const STATUS_PEDIDO = ['PENDENTE_PAGAMENTO', 'PAGO', 'ENVIADO', 'ENTREGUE', 'CANCELADO']
const STATUS_ENTREGA = ['EM_TRANSITO', 'SAIU_PARA_ENTREGA', 'ENTREGUE', 'EXTRAVIADO']

const listaPedidosAdmin = document.getElementById('listaPedidosAdmin')
const filtroStatus = document.getElementById('filtroStatus')
let pedidos = []

function opcoes(lista, selecionado) {
    return lista.map((s) =>
        '<option value="' + s + '"' + (s === selecionado ? ' selected' : '') + '>' + NOMES_STATUS[s] + '</option>'
    ).join('')
}

async function carregar() {
    const caminho = '/pedidos' + (filtroStatus.value ? '?status=' + filtroStatus.value : '')
    listaPedidosAdmin.innerHTML = '<p class="carregando">Carregando pedidos...</p>'
    try {
        pedidos = await apiGet(caminho, true)
        desenhar()
    } catch (erro) {
        listaPedidosAdmin.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

function desenhar() {
    if (pedidos.length === 0) {
        listaPedidosAdmin.innerHTML = '<p class="mensagem mensagem-info">Nenhum pedido encontrado.</p>'
        return
    }

    listaPedidosAdmin.innerHTML = '<div class="tabela-rolagem"><table><thead><tr>' +
        '<th>Pedido</th><th>Data</th><th>Cliente</th><th>Itens</th><th>Total</th><th>Status</th><th>Entrega</th><th></th></tr></thead><tbody>' +
        pedidos.map((p) => {
            const cliente = p.usuarioPedido || {}
            const cancelado = p.status === 'CANCELADO'
            const quantidade = (p.itensPedido || []).reduce((soma, item) => soma + item.quantidade, 0)
            const entrega = p.entregaPedido ? p.entregaPedido.statusEntrega : 'EM_TRANSITO'
            return '<tr>' +
                '<td>#' + p.codPedido + '</td>' +
                '<td>' + formatarDataHora(p.dataPedido) + '</td>' +
                '<td>' + escaparHtml(cliente.nome || '-') + '<br><span class="texto-pequeno">' + escaparHtml(cliente.email || '') + '</span></td>' +
                '<td>' + quantidade + '</td>' +
                '<td>' + formatarMoeda(p.valorTotal) + '</td>' +
                '<td><select class="entrada" data-status-id="' + p.codPedido + '"' + (cancelado ? ' disabled' : '') + '>' + opcoes(STATUS_PEDIDO, p.status) + '</select></td>' +
                '<td><select class="entrada" data-entrega-id="' + p.codPedido + '"' + (cancelado ? ' disabled' : '') + '>' + opcoes(STATUS_ENTREGA, entrega) + '</select></td>' +
                '<td><button class="botao botao-pequeno botao-contorno" data-detalhes="' + p.codPedido + '">Detalhes</button></td>' +
            '</tr>'
        }).join('') + '</tbody></table></div>'
}

// Trocar o status do pedido ou da entrega
listaPedidosAdmin.addEventListener('change', async (evento) => {
    const seletor = evento.target
    try {
        if (seletor.dataset.statusId) {
            if (seletor.value === 'CANCELADO') {
                const ok = await confirmar('Cancelar este pedido? Os discos voltam para o estoque e não dá para desfazer.')
                if (!ok) {
                    desenhar() // volta o seletor ao valor anterior
                    return
                }
            }
            await apiPatch('/pedidos/' + seletor.dataset.statusId + '/status', { status: seletor.value }, true)
            mostrarAviso('Status do pedido atualizado.')
        } else if (seletor.dataset.entregaId) {
            await apiPatch('/pedidos/' + seletor.dataset.entregaId + '/entrega', { statusEntrega: seletor.value }, true)
            mostrarAviso('Status da entrega atualizado.')
        } else {
            return
        }
    } catch (erro) {
        await mostrarAlerta(erro.message, 'Não foi possível atualizar')
    }
    await carregar()
})

listaPedidosAdmin.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-detalhes]')
    if (!botao) return

    const pedido = pedidos.find((p) => p.codPedido === Number(botao.dataset.detalhes))
    if (!pedido) return

    const cliente = pedido.usuarioPedido ? pedido.usuarioPedido.nome : ''
    mostrarDetalhes('Pedido #' + pedido.codPedido + (cliente ? ' - ' + cliente : ''), montarDetalhesPedido(pedido))
})

filtroStatus.addEventListener('change', carregar)

if (exigirAdmin()) {
    carregar()
}
