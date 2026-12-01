// Histórico de pedidos do cliente logado (privado)

async function carregarPedidos() {
    const lista = document.getElementById('listaPedidos')
    try {
        const pedidos = await apiGet('/pedidos/meus-pedidos', true)

        if (pedidos.length === 0) {
            lista.innerHTML =
                '<div class="painel texto-centro">' +
                    '<h2>Nenhum pedido ainda</h2>' +
                    '<p style="margin:12px 0 20px">Quando você comprar, seus pedidos aparecem aqui.</p>' +
                    '<a class="botao" href="vendas.html">Ir às compras</a>' +
                '</div>'
            return
        }

        lista.innerHTML = pedidos.map((pedido) =>
            '<article class="pedido">' +
                '<header class="pedido-topo">' +
                    '<div><strong>Pedido #' + pedido.codPedido + '</strong> - ' + formatarDataHora(pedido.dataPedido) + '</div>' +
                    '<div>' + montarSelo(pedido.status) + '</div>' +
                '</header>' +
                '<div class="pedido-corpo">' + montarDetalhesPedido(pedido) + '</div>' +
            '</article>'
        ).join('')
    } catch (erro) {
        lista.innerHTML = '<p class="mensagem mensagem-erro">' + escaparHtml(erro.message) + '</p>'
    }
}

if (exigirLogin()) {
    carregarPedidos()
}
