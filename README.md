# Café Origen Analítica

Motor de analítica de ventas para Café Origen. La versión **1.0** genera en un
solo reporte indicadores del negocio, tendencias semanales y recomendaciones
para clientes y catálogo. Está construido con Node.js y no requiere paquetes
externos.

## Ejecución

Desde la carpeta raíz del proyecto:

```powershell
node src/reporte.js
```

Sin argumentos, el reporte usa los datos reales de ventas del Día 1
(`src/datos.js`). Para analizar una cantidad de ventas sintéticas:

```powershell
node src/reporte.js 100000
```

El generador produce registros de ventas con fechas, clientes, productos,
ciudades, cantidades y precios; la generación no se incluye en las mediciones
de tiempo del reporte.

## Qué responde

- ¿Cuántas ventas válidas, unidades e ingresos se registraron y cuál fue el
  ticket promedio y la venta de mayor valor?
- ¿Cómo se distribuyeron los ingresos por ciudad y las unidades por producto?
- ¿Cuáles fueron los tres productos con mayor valor vendido?
- ¿Qué clientes compraron más de una vez y quién puede recibir un cupón por ser
  cliente de compra única?
- ¿Cuál fue el producto más vendido por ciudad?
- ¿Qué combinación de regalo del catálogo se ajusta al presupuesto de
  referencia?
- ¿Cuál fue la mejor ventana de siete días consecutivos y qué ventas hubo en la
  fecha consultada?

El reporte muestra una muestra de clientes recurrentes para mantener la salida
legible cuando se procesan muchos registros. La combinación sugerida usa un
presupuesto de referencia de $61.000.

## Verificación y rendimiento

```powershell
node src/verificar.js
node src/ventana.js
node src/medirReporte.js
```

`verificar.js` ejecuta las comprobaciones del motor, `ventana.js` prueba las
estrategias de ventana deslizante y dos punteros, y `medirReporte.js` compara el
tiempo de ejecución del reporte v0.1 con v1.0 usando los mismos datos generados
de 10.000 y 100.000 ventas. Las mediciones y sus supuestos están en
[`RENDIMIENTO.md`](./RENDIMIENTO.md).

## Estructura del proyecto

| Ruta | Responsabilidad |
|---|---|
| `src/analitica.js` | Cálculos, agrupaciones, normalización, clientes recurrentes y producto estrella por ciudad. |
| `src/catalogo.js` | Catálogo y búsquedas de combos de regalo por fuerza bruta, `Map` y dos punteros. |
| `src/datos.js` | Datos reales de ventas usados en el Día 1. |
| `src/explorar.js` | Inspección rápida de los registros de ventas. |
| `src/generador.js` | Generación de datos sintéticos para pruebas y mediciones. |
| `src/medir.js` | Conteo de operaciones de algunas funciones del motor. |
| `src/medirReporte.js` | Comparación de tiempo total del reporte v0.1 y v1.0. |
| `src/reporte.js` | Punto de entrada del producto: selecciona los datos y presenta el análisis completo. |
| `src/ventana.js` | Algoritmos y demostración de la mejor semana y el par más cercano. |
| `src/verificar.js` | Comprobaciones de equivalencia y regresiones. |
| `bitacora.md` | Registro de los MiniRetos y sus decisiones. |
| `RENDIMIENTO.md` | Complejidades, mediciones y comparación entre versiones. |

## Requisitos

- Node.js 18 o posterior.
- No se necesita instalar dependencias.
