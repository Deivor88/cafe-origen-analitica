const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const { catalogo, parMasCercano } = require("./catalogo");

const ventasDiarias = [
    320, 410, 280, 390, 510, 620, 700, 300, 290, 450,
    480, 530, 610, 680, 350, 330, 420, 470, 560, 640,
    710, 380, 360, 440, 500, 590, 650, 720, 400, 370,
];

function validarVentana(dias, k) {
    if (!Array.isArray(dias)) {
        throw new TypeError("dias debe ser un arreglo.");
    }
    if (!Number.isInteger(k) || k < 1 || k > dias.length) {
        throw new RangeError("k debe ser un entero entre 1 y la cantidad de días.");
    }
}

function mejorSemanaBruta(dias, k) {
    validarVentana(dias, k);
    let mejor = { total: -Infinity, diaInicio: 0 };

    for (let inicio = 0; inicio <= dias.length - k; inicio += 1) {
        let total = 0;
        for (let dia = inicio; dia < inicio + k; dia += 1) {
            total += dias[dia];
        }
        if (total > mejor.total) {
            mejor = { total, diaInicio: inicio + 1 };
        }
    }

    return mejor;
}

function mejorSemana(dias, k) {
    validarVentana(dias, k);
    let total = 0;
    for (let dia = 0; dia < k; dia += 1) {
        total += dias[dia];
    }

    let mejor = { total, diaInicio: 1 };
    for (let inicio = 1; inicio <= dias.length - k; inicio += 1) {
        total += dias[inicio + k - 1] - dias[inicio - 1];
        if (total > mejor.total) {
            mejor = { total, diaInicio: inicio + 1 };
        }
    }

    return mejor;
}

function medirTiempo(funcion, ...argumentos) {
    const inicio = performance.now();
    const resultado = funcion(...argumentos);
    return {
        resultado,
        tiempoMs: Number((performance.now() - inicio).toFixed(3)),
    };
}

function ejecutarMinireto() {
    const k = 7;
    const traza = [];
    for (let inicio = 0; inicio < 3; inicio += 1) {
        const total = ventasDiarias
            .slice(inicio, inicio + k)
            .reduce((suma, dia) => suma + dia, 0);
        traza.push({ ventana: `${inicio + 1}-${inicio + k}`, total });
    }
    console.log("Primeras tres ventanas de septiembre:");
    console.table(traza);

    const semanaBruta = mejorSemanaBruta(ventasDiarias, k);
    const semanaVentana = mejorSemana(ventasDiarias, k);
    assert.deepStrictEqual(semanaBruta, semanaVentana);
    console.log("Mejor semana de septiembre:", semanaVentana);
    console.log("Septiembre: ambas versiones coinciden.");

    const diasAleatorios = Array.from(
        { length: 100_000 },
        () => Math.floor(Math.random() * 1_001)
    );
    const medicionBruta = medirTiempo(mejorSemanaBruta, diasAleatorios, k);
    const medicionVentana = medirTiempo(mejorSemana, diasAleatorios, k);
    assert.deepStrictEqual(medicionBruta.resultado, medicionVentana.resultado);
    console.log("100.000 días: ambas versiones coinciden.");
    console.table([
        { version: "Fuerza bruta", tiempoMs: medicionBruta.tiempoMs },
        { version: "Ventana deslizante", tiempoMs: medicionVentana.tiempoMs },
    ]);

    const resultadosPares = [
        { presupuesto: 100_000, pareja: parMasCercano(catalogo, 100_000) },
        { presupuesto: 140_000, pareja: parMasCercano(catalogo, 140_000) },
        { presupuesto: 40_000, pareja: parMasCercano(catalogo, 40_000) },
    ];
    assert.deepStrictEqual(
        resultadosPares.map(({ pareja }) =>
            pareja?.map(({ producto }) => producto) ?? null
        ),
        [
            ["Filtros de papel x100", "Origen Huila 1 kg"],
            ["Origen Sierra 500 g", "Prensa francesa"],
            null,
        ]
    );

    for (const { presupuesto, pareja } of resultadosPares) {
        console.log(
            `${presupuesto.toLocaleString("es-CO")}:`,
            pareja
                ? pareja.map(({ producto, precio }) => `${producto} (${precio})`).join(" + ")
                : "sin solución"
        );
    }
    console.log("Resultados de parMasCercano: OK.");
}

if (require.main === module) {
    ejecutarMinireto();
}

module.exports = { ventasDiarias, mejorSemanaBruta, mejorSemana };
