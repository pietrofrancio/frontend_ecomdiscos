// Relatórios gerenciais com gráficos (somente admin) - Chart.js

function ligarEstiloDosGraficos() {
    Chart.defaults.font.family = "'Inter', Arial, sans-serif"
    Chart.defaults.color = '#000'
    Chart.defaults.borderColor = '#cfcfcf'
}

function mostrarSemDados(idCanvas, texto) {
    const area = document.getElementById(idCanvas).parentElement
    area.innerHTML = '<p class="mensagem mensagem-info">' + texto + '</p>'
}

// "2026-11" vira "11/2026"
function formatarMes(mes) {
    return mes.slice(5) + '/' + mes.slice(0, 4)
}

function desenharIndicadores(vendas, estoque) {
    const faturamento = vendas.faturamentoMensal.reduce((soma, m) => soma + m.faturamento, 0)
    const pedidos = vendas.faturamentoMensal.reduce((soma, m) => soma + m.quantidadePedidos, 0)
    const discos = vendas.vendasPorCategoria.reduce((soma, c) => soma + c.quantidadeVendida, 0)
    const baixos = estoque.estoquePorProduto.filter((p) => p.estoqueBaixo).length

    document.getElementById('indicadores').innerHTML =
        '<div class="indicador"><span>Faturamento total</span><strong>' + formatarMoeda(faturamento) + '</strong></div>' +
        '<div class="indicador"><span>Pedidos</span><strong>' + pedidos + '</strong></div>' +
        '<div class="indicador"><span>Unidades vendidas</span><strong>' + discos + '</strong></div>' +
        '<div class="indicador"><span>Produtos com estoque baixo</span><strong>' + baixos + '</strong></div>'
}

function graficoVendasPorCategoria(dados) {
    if (dados.length === 0) return mostrarSemDados('graficoCategorias', 'Ainda não há vendas.')

    new Chart(document.getElementById('graficoCategorias'), {
        type: 'bar',
        data: {
            labels: dados.map((d) => d.categoria),
            datasets: [{ label: 'Total vendido', data: dados.map((d) => d.totalVendido), backgroundColor: '#000', borderColor: '#000', borderWidth: 2 }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (item) => formatarMoeda(item.parsed.y) } }
            },
            scales: { y: { beginAtZero: true, ticks: { callback: (valor) => formatarMoeda(valor) } } }
        }
    })
}

function graficoFaturamentoMensal(dados) {
    if (dados.length === 0) return mostrarSemDados('graficoMensal', 'Ainda não há vendas.')

    new Chart(document.getElementById('graficoMensal'), {
        type: 'line',
        data: {
            labels: dados.map((d) => formatarMes(d.mes)),
            datasets: [{
                label: 'Faturamento',
                data: dados.map((d) => d.faturamento),
                borderColor: '#000',
                backgroundColor: 'rgba(0, 0, 0, 0.1)',
                borderWidth: 3,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#000',
                pointBorderWidth: 2,
                pointRadius: 5,
                fill: true,
                tension: 0.25
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (item) => formatarMoeda(item.parsed.y) } }
            },
            scales: { y: { beginAtZero: true, ticks: { callback: (valor) => formatarMoeda(valor) } } }
        }
    })
}

function graficoEstoque(dados) {
    if (dados.length === 0) return mostrarSemDados('graficoEstoque', 'Nenhum produto ativo.')

    // Altura cresce com a quantidade de produtos
    document.getElementById('areaGraficoEstoque').style.height = Math.max(320, dados.length * 34 + 80) + 'px'

    const cortar = (texto) => (texto.length > 32 ? texto.slice(0, 31) + '...' : texto)
    new Chart(document.getElementById('graficoEstoque'), {
        type: 'bar',
        data: {
            labels: dados.map((d) => cortar(d.produto)),
            datasets: [
                { label: 'Quantidade atual', data: dados.map((d) => d.quantidadeAtual), backgroundColor: '#000', borderColor: '#000', borderWidth: 2 },
                { label: 'Quantidade mínima', data: dados.map((d) => d.quantidadeMinima), backgroundColor: '#fff', borderColor: '#000', borderWidth: 2 }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    })
}

async function carregar() {
    if (typeof Chart === 'undefined') {
        exibirMensagem('mensagemRelatorios', 'Não foi possível carregar o Chart.js. Verifique a conexão com a internet.')
        return
    }
    try {
        const [vendas, estoque] = await Promise.all([
            apiGet('/relatorios/vendas', true),
            apiGet('/relatorios/estoque', true)
        ])
        ligarEstiloDosGraficos()
        desenharIndicadores(vendas, estoque)
        graficoVendasPorCategoria(vendas.vendasPorCategoria)
        graficoFaturamentoMensal(vendas.faturamentoMensal)
        graficoEstoque(estoque.estoquePorProduto)
    } catch (erro) {
        exibirMensagem('mensagemRelatorios', erro.message)
    }
}

if (exigirAdmin()) {
    carregar()
}
