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

function comboRegalo(catalogo, valor){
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

module.exports = { catalogo, comboRegalo }
