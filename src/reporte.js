const { ventas: ventasReales } = require("./datos");
const analitica = require("./analitica");
const { generarVentas } = require("./generador");
const { catalogo, comboRegaloMap } = require("./catalogo");
const { mejorSemana } = require("./ventana");

const PRESUPUESTO_COMBO = 61_000;
const FECHA_POR_DEFECTO = "2026-09-01";
const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

function formatoPesos(valor) {
    return `$${valor.toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
}

function nombresOriginalesPorCampo(ventas, campo) {
    const nombres = new Map();
    const valoresOriginales = new Set();
    for (const venta of ventas) {
        const valor = venta[campo];
        if (typeof valor === "string" && valor.trim()) {
            valoresOriginales.add(valor);
        }
    }
    for (const valor of valoresOriginales) {
        const clave = analitica.normalizarTexto(valor);
        if (clave && !nombres.has(clave)) {
            nombres.set(clave, valor.trim());
        }
    }
    return nombres;
}

function lineasDiccionario(datos, nombres, formato = formatoPesos) {
    const filas = Object.entries(datos);
    if (filas.length === 0) {
        return ["  Sin datos"];
    }
    return filas.map(
        ([clave, valor]) => `  ${nombres.get(clave) ?? clave}: ${formato(valor)}`
    );
}

function calcularMejorSemana(ventas) {
    const totalesPorDia = new Map();
    let primeraFecha = null;
    let ultimaFecha = null;

    for (const venta of ventas) {
        const fecha = venta.fecha;
        if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            continue;
        }
        if (primeraFecha === null || fecha < primeraFecha) {
            primeraFecha = fecha;
        }
        if (ultimaFecha === null || fecha > ultimaFecha) {
            ultimaFecha = fecha;
        }
        totalesPorDia.set(
            fecha,
            (totalesPorDia.get(fecha) ?? 0) + analitica.valorVenta(venta)
        );
    }

    if (primeraFecha === null || ultimaFecha === null) {
        return null;
    }

    const primerDia = Date.parse(`${primeraFecha}T00:00:00Z`);
    const ultimoDia = Date.parse(`${ultimaFecha}T00:00:00Z`);
    const cantidadDias = Math.max(
        7,
        Math.floor((ultimoDia - primerDia) / MILISEGUNDOS_POR_DIA) + 1
    );
    const totalesDiarios = Array.from(
        { length: cantidadDias },
        (_, indice) => {
            const fecha = new Date(
                primerDia + indice * MILISEGUNDOS_POR_DIA
            ).toISOString().slice(0, 10);
            return totalesPorDia.get(fecha) ?? 0;
        }
    );
    const resultado = mejorSemana(totalesDiarios, 7);
    const fechaInicio = new Date(
        primerDia + (resultado.diaInicio - 1) * MILISEGUNDOS_POR_DIA
    );
    const fechaFin = new Date(
        primerDia + (resultado.diaInicio + 5) * MILISEGUNDOS_POR_DIA
    );

    return {
        ...resultado,
        fechaInicio: fechaInicio.toISOString().slice(0, 10),
        fechaFin: fechaFin.toISOString().slice(0, 10),
    };
}

function generarReporte(ventas) {
    if (!Array.isArray(ventas)) {
        throw new TypeError("ventas debe ser un arreglo.");
    }

    const validas = analitica.ventaValida(ventas);
    const total = analitica.totalVendidoM(ventas);
    const unidades = analitica.unidadesVendidasM(ventas);
    const promedio = validas === 0 ? 0 : total / validas;
    const mayor = analitica.ventaMayor(ventas);
    const totalesPorCiudad = analitica.totalPorCiudad(ventas);
    const unidadesPorProducto = analitica.unidadesPorProducto(ventas);
    const topProductos = analitica.topProductosPorValor(ventas, 3);
    const recurrentes = analitica.comprasPorCliente(ventas).recurrentes;
    const estrellasPorCiudad = analitica.productoEstrellaPorCiudad(ventas);
    const clienteParaCupon = analitica.primerClienteUnico(ventas);
    const comboSugerido = comboRegaloMap(catalogo, PRESUPUESTO_COMBO);
    const mejorSemana = calcularMejorSemana(ventas);
    const nombresCiudad = nombresOriginalesPorCampo(ventas, "ciudad");
    const nombresProducto = nombresOriginalesPorCampo(ventas, "producto");
    const fechaConsulta = ventas[0]?.fecha ?? FECHA_POR_DEFECTO;
    const ventasFecha = analitica.ventasDelDia(ventas, fechaConsulta);
    const registrosFecha = Array.isArray(ventasFecha) ? ventasFecha : [];
    const totalFecha = registrosFecha.reduce(
        (suma, venta) => suma + analitica.valorVenta(venta),
        0
    );

    const lineas = [
        "==============================================",
        "CAFÉ ORIGEN | REPORTE DE ANALÍTICA v1.0",
        "==============================================",
        `Fuente: ${ventas.length === ventasReales.length && ventas === ventasReales
            ? "datos reales del Día 1"
            : `${ventas.length.toLocaleString("es-CO")} ventas generadas`}`,
        "",
        "RESUMEN GENERAL",
        `Ventas: ${ventas.length.toLocaleString("es-CO")}`,
        `Ventas válidas (cantidad > 0): ${validas.toLocaleString("es-CO")}`,
        `Registros sin unidades: ${(ventas.length - validas).toLocaleString("es-CO")}`,
        `Unidades vendidas: ${unidades.toLocaleString("es-CO")}`,
        `Total vendido: ${formatoPesos(total)}`,
        `Ticket promedio: ${formatoPesos(promedio)}`,
        `Venta de mayor valor: ${mayor
            ? `#${mayor.id} | ${mayor.producto} | ${formatoPesos(mayor.valor)}`
            : "Sin ventas"}`,
        "",
        "VENTAS POR CIUDAD",
        ...lineasDiccionario(totalesPorCiudad, nombresCiudad),
        "",
        "UNIDADES POR PRODUCTO",
        ...lineasDiccionario(
            unidadesPorProducto,
            nombresProducto,
            (unidades) => unidades.toLocaleString("es-CO")
        ),
        "",
        "TOP 3 PRODUCTOS POR VALOR VENDIDO",
        ...(topProductos.length
            ? topProductos.map(
                ([producto, valor], indice) =>
                    `  ${indice + 1}. ${nombresProducto.get(analitica.normalizarTexto(producto)) ?? producto}: ${formatoPesos(valor)}`
            )
            : ["  Sin datos"]),
        "",
        "CLIENTES RECURRENTES",
        `Cantidad: ${recurrentes.length.toLocaleString("es-CO")}`,
        `Muestra: ${recurrentes.slice(0, 10).join(", ") || "Ninguno"}`,
        "",
        "PRODUCTO ESTRELLA POR CIUDAD (más apariciones)",
        ...Object.entries(estrellasPorCiudad).map(
            ([ciudad, estrella]) =>
                `  ${nombresCiudad.get(ciudad) ?? ciudad}: ${nombresProducto.get(estrella.producto) ?? estrella.producto} (${estrella.apariciones} ${estrella.apariciones === 1 ? "venta" : "ventas"})`
        ),
        "",
        "COMBO DE REGALO SUGERIDO",
        `Presupuesto de referencia: ${formatoPesos(PRESUPUESTO_COMBO)}`,
        comboSugerido
            ? `  ${comboSugerido.map(({ producto, precio }) => `${producto} (${formatoPesos(precio)})`).join(" + ")}`
            : "  No hay una combinación exacta en el catálogo.",
        "",
        "CLIENTE PARA CUPÓN",
        clienteParaCupon?.toUpperCase() ?? "No hay un cliente con una sola compra.",
        "",
        "MEJOR SEMANA (7 DÍAS CONSECUTIVOS)",
        mejorSemana
            ? `  ${mejorSemana.fechaInicio} a ${mejorSemana.fechaFin}: ${formatoPesos(mejorSemana.total)}`
            : "  No hay fechas válidas para calcular la ventana.",
        "",
        `VENTAS DEL DÍA ${fechaConsulta}`,
        `  Registros: ${registrosFecha.length.toLocaleString("es-CO")}`,
        `  Total: ${formatoPesos(totalFecha)}`,
        "==============================================",
    ];

    return lineas.join("\n");
}

function obtenerVentas(argumentos) {
    if (argumentos.length > 1) {
        throw new Error("Uso: node src/reporte.js [cantidad-de-ventas]");
    }
    if (argumentos.length === 0) {
        return ventasReales;
    }

    const textoCantidad = argumentos[0];
    if (!/^\d+$/.test(textoCantidad)) {
        throw new Error("La cantidad debe ser un entero no negativo.");
    }
    const cantidad = Number(textoCantidad);
    if (!Number.isSafeInteger(cantidad)) {
        throw new RangeError("La cantidad excede el límite de enteros seguros.");
    }
    return generarVentas(cantidad);
}

if (require.main === module) {
    console.log(generarReporte(obtenerVentas(process.argv.slice(2))));
}

module.exports = { generarReporte, calcularMejorSemana, obtenerVentas };
