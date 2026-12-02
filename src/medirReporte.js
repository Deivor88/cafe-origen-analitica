const { performance } = require("node:perf_hooks");
const { format } = require("node:util");
const analitica = require("./analitica");
const { generarVentas } = require("./generador");
const { generarReporte } = require("./reporte");

function formatoPesosV01(valor) {
    return "$" + valor.toLocaleString("es-CO", { maximumFractionDigits: 2 });
}

function renderizarV01(ventas) {
    const lineas = [];
    const registrar = (...argumentos) => lineas.push(format(...argumentos));
    const totalesCiudad = analitica.totalPorCiudad(ventas, 3);
    const ciudadesFormateadas = {};
    for (const [ciudad, total] of Object.entries(totalesCiudad)) {
        ciudadesFormateadas[ciudad] = formatoPesosV01(total);
    }

    const topProductos = analitica
        .topProductosPorValor(ventas, 3)
        .map(([producto, total]) => [producto, formatoPesosV01(total)]);
    const ventasPrimerDia = analitica.ventasDelDia(ventas, "2026-09-01");
    const ventasDiaVacio = analitica.ventasDelDia(ventas, "2026-08-01");

    registrar("=======================================");
    registrar("Café Origen - Reporte General - v0.1");
    registrar("=======================================");
    registrar("1.Resúmen General:");
    registrar("=======================================");
    registrar("Ventas: ", ventas.length);
    registrar("Ventas Validas (cantidad > 0): ", analitica.ventaValida(ventas));
    registrar(
        "Registros sin Unidades: ",
        ventas.length - analitica.ventaValida(ventas)
    );
    registrar("Unidades Vendidas: ", analitica.unidadesVendidas(ventas));
    registrar("Total Vendido: ", formatoPesosV01(analitica.totalVentas(ventas)));
    registrar("Ticket Promedio: ", formatoPesosV01(analitica.ticketPromedio(ventas)));
    registrar("Venta más Grande: ", analitica.ventaMayor(ventas));
    registrar("Sección 1: Ventas Por Ciudad");
    registrar("=======================================");
    registrar(ciudadesFormateadas);
    registrar("Sección 2: Unidades por Producto");
    registrar("=======================================");
    registrar(analitica.unidadesPorProducto(ventas));
    registrar("Sección 3: Top 3 Productos más Vendidos");
    registrar("=======================================");
    registrar(topProductos);
    registrar("Sección 4: Ventas Del Día");
    registrar("=======================================");
    if (Array.isArray(ventasPrimerDia) && ventasPrimerDia.length > 0) {
        registrar("Ventas de la fecha: ", "2026-09-01");
    }
    registrar(ventasPrimerDia);
    registrar(ventasDiaVacio);
    return lineas.join("\n");
}

function medianaTiempos(funcion, ventas, repeticiones = 7) {
    for (let calentamiento = 0; calentamiento < 2; calentamiento += 1) {
        format("%s", funcion(ventas));
    }

    const tiempos = [];
    for (let repeticion = 0; repeticion < repeticiones; repeticion += 1) {
        const inicio = performance.now();
        format("%s", funcion(ventas));
        tiempos.push(performance.now() - inicio);
    }

    tiempos.sort((a, b) => a - b);
    return tiempos[Math.floor(tiempos.length / 2)];
}

function medirComparacion() {
    const filas = [];
    for (const cantidad of [10_000, 100_000]) {
        const ventas = generarVentas(cantidad);
        const tiempoV01 = medianaTiempos(renderizarV01, ventas);
        const tiempoV10 = medianaTiempos(generarReporte, ventas);

        filas.push({
            ventas: cantidad,
            v01Ms: Number(tiempoV01.toFixed(2)),
            v10Ms: Number(tiempoV10.toFixed(2)),
            relacionV1V01: `${(tiempoV10 / tiempoV01).toFixed(2)}x`,
        });
    }
    console.table(filas);
}

if (require.main === module) {
    medirComparacion();
}

module.exports = { renderizarV01, medianaTiempos, medirComparacion };
