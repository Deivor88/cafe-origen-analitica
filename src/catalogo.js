const catalogo = [
    { producto: "Origen Nariño 250 g", precio: 26000 },
    { producto: "Origen Huila 500 g", precio: 42000 },
    { producto: "Origen Sierra 500 g", precio: 45000 },
    { producto: "Filtros de papel x100", precio: 18000 },
    { producto: "Taza de cerámica", precio: 35000 },
    { producto: "Origen Huila 1 kg", precio: 79000 },
    { producto: "Prensa francesa", precio: 95000 },
    { producto: "Molino manual", precio: 120000 },
]

function comboRegalo(catalogo, valor) {
    if (!Array.isArray(catalogo) || typeof valor !== "number") {
        return null;
    }

    for (let i = 0; i < catalogo.length; i++) {
        for (let j = i + 1; j < catalogo.length; j++) {
            const a = catalogo[i];
            const b = catalogo[j];

            if ((a?.precio ?? 0) + (b?.precio ?? 0) === valor) {
                return [a, b];
            }
        }
    }
    return null;
}

//26.000 + 35.000 = 61.000
//console.log(comboRegalo(catalogo, 61000));

function comboRegaloMap(catalogo, valor){
    if(!Array.isArray(catalogo) || typeof valor !== "number" ){
        return null
    }

    const preciosVistos = new Map()
    for(const producto of catalogo){
        const complemento = valor - (producto.precio ?? 0)
        if(preciosVistos.has(complemento)){
            return [preciosVistos.get(complemento), producto]
        }
        preciosVistos.set(producto.precio ?? 0, producto)
    }
    return null
}

function parMasCercano(productos, presupuesto) {
    if (!Array.isArray(productos) || !Number.isFinite(presupuesto)) {
        return null;
    }

    const ordenados = [...productos].sort((a, b) => a.precio - b.precio);
    let izquierda = 0;
    let derecha = ordenados.length - 1;
    let mejorPar = null;
    let mejorTotal = -Infinity;

    while (izquierda < derecha) {
        const suma = ordenados[izquierda].precio + ordenados[derecha].precio;
        if (suma <= presupuesto) {
            if (suma > mejorTotal) {
                mejorTotal = suma;
                mejorPar = [ordenados[izquierda], ordenados[derecha]];
            }
            izquierda += 1;
        } else {
            derecha -= 1;
        }
    }

    return mejorPar;
}

module.exports = { catalogo, comboRegalo, comboRegaloMap, parMasCercano }


