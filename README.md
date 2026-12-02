# Café Origen Analítica

Motor de análisis de ventas de Café Origen, versión 0.1. Usa los registros de
`src/datos.js` para calcular indicadores y generar un reporte en la terminal.
No requiere dependencias externas; necesita Node.js.

## Ejecución

Desde la carpeta raíz del proyecto:

```powershell
node src/reporte.js
```

Para comprobar equivalencias y las regresiones de ciudades duplicadas y ticket
promedio en días sin ventas:

```powershell
node src/verificar.js
```

Para ejecutar el MiniReto 11 (ventana deslizante, medición y pares del catálogo):

```powershell
node src/ventana.js
```

## Preguntas que responde

- ¿Cuántas ventas y unidades se registraron, y cuánto se vendió en total?
- ¿Cuál es el ticket promedio y cuál fue la venta de mayor valor?
- ¿Cuánto se vendió en cada ciudad?
- ¿Cuántas unidades se vendieron por producto y cuáles son los tres productos
  con mayor valor vendido?
- ¿Qué ventas hubo en una fecha consultada?
