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



module.exports = { catalogo, comboRegalo, comboRegaloMap }


