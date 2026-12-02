# Rendimiento del motor de analítica

## Alcance y método

El inventario cubre las funciones de analítica usadas por el reporte, las
estrategias de catálogo y ventana, y la composición del reporte v1.0. También
conserva las versiones de fuerza bruta y las instrumentadas para comparación;
el reporte final no llama a la búsqueda cuadrática de clientes recurrentes. Se
excluyen los envoltorios de demostración y cronometraje, que no participan en el
reporte de producción.

Se generó un único conjunto de 10.000 ventas con `generarVentas(10000)`. Se midió
cada función sobre ese conjunto, después de una ejecución de calentamiento; el
valor informado es la mediana de cinco ejecuciones en Node.js v26.13.0. La
generación de datos quedó fuera del cronómetro. Para aislar las funciones que no
están exportadas se ejecutó el código fuente sin modificarlo y se expusieron solo
dentro de la prueba. Se suprimió la salida de consola de `ventasDelDia` durante
la medición. Los tiempos son orientativos y pueden variar según el equipo, la
entrada y la carga del proceso.

Para expresar espacio, `n` es la cantidad de ventas, `m` las coincidencias de
una búsqueda de ciudad/fecha, `u` las ciudades distintas, `p` los productos
distintos y `L` la longitud del texto que se normaliza. La memoria adicional
incluye las colecciones que la función devuelve o crea. Se asumen búsquedas
promedio O(1) en propiedades de objetos JavaScript y textos de longitud acotada
cuando se expresa la complejidad respecto de `n`.

## Funciones del motor

| Función | Qué hace | Complejidad temporal | Complejidad espacial | Justificación | Operaciones o tiempo medido con 10.000 ventas |
|---|---|---|---|---|---|
| `valorVenta` | Multiplica cantidad por precio de una venta. | O(1) | O(1) | Realiza una multiplicación y no recorre colecciones. | 0,001 ms por una venta; auxiliar, no procesa las 10.000. |
| `totalVentas` | Suma el valor de todas las ventas con un ciclo. | O(n) | O(1) | Visita cada registro una vez y conserva un acumulador. | 1,148 ms; 10.000 visitas. |
| `totalVendidoM` | Suma el valor de todas las ventas con `reduce`. | O(n) | O(1) | `reduce` recorre las ventas sin construir otro arreglo. | 1,495 ms; 10.000 llamadas al acumulador. |
| `unidadesVendidas` | Suma las unidades con un ciclo. | O(n) | O(1) | Una visita por venta y un acumulador. | 0,418 ms; 10.000 visitas. |
| `unidadesVendidasM` | Suma las unidades con `reduce`. | O(n) | O(1) | Recorre las ventas y mantiene un único acumulador. | 0,294 ms; 10.000 llamadas al acumulador. |
| `ventaMayor` | Busca la venta de mayor valor. | O(n) | O(1) | Compara los registros en un recorrido y conserva una candidata. | 1,926 ms; un recorrido. |
| `ticketPromedio` | Divide el total vendido entre las ventas válidas. | O(n) | O(1) | Llama a `totalVentas` y luego recorre las ventas válidas; son dos recorridos lineales. | 1,608 ms; aproximadamente 20.000 visitas entre ambos recorridos. |
| `ventaValida` | Cuenta los registros cuya cantidad es positiva. | O(n) | O(1) | Un recorrido y un contador. | 0,265 ms; 10.000 visitas. |
| `normalizarTexto` | Quita espacios sobrantes, tildes y diferencias de mayúsculas. | O(L) | O(L) | Reemplazos y transformaciones recorren y generan texto proporcional a su longitud. | 0,002 ms por una cadena; auxiliar, no procesa las 10.000 ventas por sí sola. |
| `ventasPorCiudad` | Suma los valores de ventas de una ciudad normalizada. | O(n) | O(1) respecto de `n` | Recorre las ventas y normaliza cada ciudad; mantiene solo el total. La normalización usa texto temporal O(L). | 6,918 ms; 10.000 visitas. |
| `ventasPorCiudadM` | Filtra ventas de una ciudad y suma sus valores. | O(n) | O(n) | Filtra las `n` ventas y crea un arreglo con hasta `m` coincidencias; luego las suma. | 10,028 ms; filtro de 10.000 y reducción de las coincidencias. |
| `totalPorCiudad` | Acumula el valor vendido por ciudad. | O(n) | O(u), hasta O(n) | Una visita por venta y una entrada por ciudad distinta. | 9,553 ms; 10.000 visitas, 4 ciudades en esta muestra. |
| `unidadesPorProducto` | Acumula unidades por producto. | O(n) | O(p), hasta O(n) | Una visita por venta y una entrada por producto distinto. | 10,447 ms; 10.000 visitas, 5 productos en esta muestra. |
| `topProductosPorValor` | Agrupa ingresos, ordena los productos y devuelve los primeros `k`. | O(n + p log p) | O(p) | Acumula `n` ventas y ordena las `p` entradas; los arreglos de entradas y resultado crecen con `p`. | 1,236 ms con `k = 3` y 5 productos. |
| `ventasDelDia` | Filtra ventas de una fecha. | O(n) | O(m), hasta O(n) | Revisa todas las ventas y conserva las coincidencias en un arreglo. | 0,228 ms; filtro de 10.000 ventas. |
| `totalVendidoIntrumentado` | Suma valores y cuenta las visitas. | O(n) | O(1) | Un recorrido, un acumulador y un contador de tamaño fijo. | 1,573 ms; 10.000 visitas. |
| `ventaMayorIntrumentado` | Busca la venta mayor y cuenta visitas/comparaciones. | O(n) | O(1) | Recorre `n` ventas; hace hasta `2n - 1` comparaciones instrumentadas. | 2,748 ms; 10.000 visitas y hasta 19.999 comparaciones. |
| `totalPorCiudadInstrumentado` | Agrupa valores por ciudad y cuenta visitas/comparaciones. | O(n) | O(u), hasta O(n) | Una visita por venta; el objeto de totales crece con las ciudades distintas. | 10,134 ms; 10.000 visitas y comparaciones. |
| `primeraVentaInstrumentada` | Valida el arreglo y devuelve su primer elemento. | O(1) | O(1) | No depende de recorrer el tamaño del arreglo; solo valida y accede al índice cero. | 0,001 ms; una validación y, con datos, una visita. |
| `clientesRecurrentes` | Encuentra clientes que aparecen en más de una venta. | O(n³) peor caso; O(n²) en el patrón medido | O(n) | Compara todos los pares y, cuando coinciden, `includes` puede recorrer la lista acumulada de recurrentes. | 581,144 ms; hasta 49.995.000 comparaciones de pares, más las búsquedas de `includes`. |
| `totalCiudadCadena` | Normaliza, filtra y suma ventas de una ciudad mediante métodos encadenados. | O(n) | O(n) | Hace cuatro recorridos de etapas lineales y crea tres arreglos; el primero también copia los objetos de venta. | 9,944 ms; 10.000 ventas y cuatro etapas de recorrido. |
| `totalCiudadUnaPasada` | Suma las ventas de una ciudad durante un único recorrido. | O(n) | O(1) respecto de `n` | Examina cada venta, compara su ciudad normalizada y actualiza un acumulador. | 7,731 ms; 10.000 visitas y ningún arreglo nuevo. |
| `clientesRecurrentesSet` | Devuelve clientes que aparecen más de una vez con dos conjuntos. | O(n) esperado | O(c + r), hasta O(n) | Registra clientes vistos y recurrentes sin comparar pares. | Comprobada con los datos del proyecto y 5.000 ventas generadas. |
| `comprasPorCliente` | Cuenta compras por cliente y devuelve los recurrentes. | O(n + c), esperado O(n) | O(c + r), hasta O(n) | Un mapa acumula los conteos; una segunda pasada por las c claves crea el resultado. | Aproximadamente 17 ms con 100.000 ventas en una muestra previa. |
| `primerClienteUnico` | Encuentra el primer cliente con una sola compra. | O(n + c), esperado O(n) | O(c), hasta O(n) | Cuenta frecuencias en un mapa y recorre las ventas en orden para seleccionar el primero. | Se ejecuta como parte del reporte v1.0. |
| `productoEstrellaPorCiudad` | Busca el producto con más apariciones en cada ciudad. | O(n + q + u), esperado O(n) | O(q + u), hasta O(n) | Cuenta combinaciones ciudad-producto y selecciona el máximo por ciudad. | Se ejecuta como parte del reporte v1.0. |
| `comboRegalo` | Busca dos productos que sumen exactamente el presupuesto con fuerza bruta. | O(p²) | O(1) sin contar el par devuelto | Compara cada par de productos distintos. | Catálogo de 8 productos. |
| `comboRegaloMap` | Busca una pareja de precio exacto mediante complemento en un mapa. | O(p) esperado | O(p) | Hace una búsqueda e inserción por producto, sin ordenar. | Catálogo de 8 productos. |
| `parMasCercano` | Maximiza el precio de dos productos sin superar el presupuesto. | O(p log p) | O(p) | Ordena una copia del catálogo y recorre los extremos con dos punteros. | Probada con presupuestos de 100.000, 140.000 y 40.000. |
| `mejorSemanaBruta` | Suma cada ventana de k días desde cero. | O((d - k + 1)k) | O(1) | Repite la suma de cada bloque consecutivo. | Coincide con la versión deslizante para septiembre y 100.000 días. |
| `mejorSemana` | Busca el máximo total de k días con ventana deslizante. | O(d) | O(1) | Suma la primera ventana y actualiza cada avance con el día que entra y sale. | Coincide con fuerza bruta para septiembre y 100.000 días. |
| `validarVentana` | Verifica que los días sean un arreglo y que k sea válido. | O(1) | O(1) | Comprueba tipo, rango y entero sin recorrer los datos. | Se ejecuta al llamar cada función de semana. |
| `calcularMejorSemana` | Agrega ventas por fecha y selecciona la mejor semana calendario. | O(n + d) | O(d) | Agrupa ingresos por fecha, completa días sin ventas y llama a `mejorSemana`. | Se ejecuta como parte del reporte v1.0. |
| `nombresOriginalesPorCampo` | Conserva nombres de presentación para claves normalizadas. | O(n + v) | O(v) | Agrupa primero los valores originales distintos y luego normaliza cada uno. | Se ejecuta como parte del reporte v1.0. |
| `lineasDiccionario` | Formatea categorías y sus valores para el reporte. | O(v) | O(v) | Recorre las categorías y crea una línea por cada una. | Se ejecuta como parte del reporte v1.0. |
| `formatoPesos` | Formatea un valor monetario para la consola en COP. | O(L) | O(L) | Produce una cadena proporcional a la cantidad de dígitos del valor. | Se usa al renderizar los indicadores. |
| `generarReporte` | Integra los indicadores, recomendaciones y ventanas en una salida textual. | O(n + p log p + d), esperado | O(n + d), incluye agrupaciones, ventas filtradas y salida | Combina recorridos lineales, ordenamiento del ranking y el análisis semanal. | Comparación total v0.1/v1.0 abajo. |
| `obtenerVentas` | Selecciona datos reales o genera n ventas desde la CLI. | O(1) sin argumento; O(n) al generar | O(1) sin argumento; O(n) al generar | Valida el argumento y, si existe, crea el arreglo sintético. | Generación excluida del cronómetro del reporte. |

Los tiempos de `valorVenta`, `normalizarTexto` y `primeraVentaInstrumentada`
corresponden a una llamada auxiliar; no significan que esas funciones por sí
solas procesen las 10.000 ventas. Las mediciones de todas las filas son una
muestra de ejecución, no garantías de rendimiento.

## Proyección

Las siguientes cifras estiman una llamada aislada con un millón de ventas, no
incluyen el tiempo de generar el millón de objetos ni de imprimir sus resultados.
Para funciones O(n) se escala el tiempo medido por 100 (1.000.000 / 10.000).
Para `topProductosPorValor` se distingue el generador actual, que usa cinco
productos, del peor caso de alta cardinalidad. Las proyecciones de
`clientesRecurrentes` suponen el patrón de clientes repetidos observado; su peor
caso puede ser mucho más lento.

| Función o reporte | Base medida | Proyección para 1.000.000 de ventas | Supuesto |
|---|---:|---:|---|
| `valorVenta` | 0,001 ms por venta | Aproximadamente 1 s si se llama una vez por venta. | Un millón de multiplicaciones escala linealmente; cifra muy sensible a la resolución del cronómetro. |
| `totalVentas` | 1,148 ms | 0,115 s | O(n), 100 veces el tamaño. |
| `totalVendidoM` | 1,495 ms | 0,150 s | O(n), 100 veces el tamaño. |
| `unidadesVendidas` | 0,418 ms | 0,042 s | O(n), 100 veces el tamaño. |
| `unidadesVendidasM` | 0,294 ms | 0,029 s | O(n), 100 veces el tamaño. |
| `ventaMayor` | 1,926 ms | 0,193 s | O(n), 100 veces el tamaño. |
| `ticketPromedio` | 1,608 ms | 0,161 s | Dos recorridos lineales; constante de trabajo incluida en la medición. |
| `ventaValida` | 0,265 ms | 0,027 s | O(n), 100 veces el tamaño. |
| `normalizarTexto` | 0,002 ms por cadena | Aproximadamente 2 s si se normaliza una cadena por venta. | Longitud de texto similar a la muestra; no es una llamada que procese el arreglo por sí sola. |
| `ventasPorCiudad` | 6,918 ms | 0,692 s | O(n), longitud de ciudad acotada. |
| `ventasPorCiudadM` | 10,028 ms | 1,003 s | O(n) y arreglo filtrado de coincidencias. |
| `totalPorCiudad` | 9,553 ms | 0,955 s | O(n); el generador mantiene cuatro ciudades. |
| `unidadesPorProducto` | 10,447 ms | 1,045 s | O(n); el generador mantiene cinco productos. |
| `topProductosPorValor` | 1,236 ms | 0,124 s con 5 productos; cerca de 0,185 s si `p` creciera hasta `n`. | O(n + p log p); el segundo cálculo escala también por el ordenamiento. |
| `ventasDelDia` | 0,228 ms | 0,023 s | O(n); excluye imprimir las ventas encontradas. |
| `totalVendidoIntrumentado` | 1,573 ms | 0,157 s | O(n), 100 veces el tamaño. |
| `ventaMayorIntrumentado` | 2,748 ms | 0,275 s | O(n), 100 veces el tamaño. |
| `totalPorCiudadInstrumentado` | 10,134 ms | 1,013 s | O(n); el generador mantiene cuatro ciudades. |
| `primeraVentaInstrumentada` | 0,001 ms | Aproximadamente 0,001 ms. | O(1), el tamaño no cambia su trabajo. |
| `clientesRecurrentes` | 581,144 ms con 10.000; 1 min 27,368 s con 100.000 en la medición del MiniReto 6 | Aproximadamente 1 h 37 min–2 h 26 min si se mantiene el crecimiento cuadrático observado. Una extrapolación cúbica desde 10.000 daría cerca de 6,7 días. | No hay una cota práctica segura con `includes`; el peor caso es O(n³). Las cifras son ilustrativas y dependen mucho del patrón de clientes. |
| `totalCiudadCadena` | 9,944 ms | 0,994 s | O(n), escala lineal; conserva arreglos intermedios O(n). |
| `totalCiudadUnaPasada` | 7,731 ms | 0,773 s | O(n), escala lineal y espacio adicional O(1). |
| Reporte v0.1 completo | 12,65 ms con 10.000; 115,17 ms con 100.000 | No extrapolado | Medición comparable del reporte y formato, sin generación ni salida real a terminal; ver sección v0.1 vs v1.0. |
| Reporte v1.0 completo | 30,20 ms con 10.000; 273,52 ms con 100.000 | No extrapolado | Incluye análisis adicionales de clientes, estrellas, cupón, combo y semana; ver sección v0.1 vs v1.0. |

La salida a terminal y la generación de ventas no se incluyen en estas
mediciones. El tiempo real de una ejecución depende también del equipo y de la
terminal.

## Comparación total del reporte v0.1 y v1.0

`src/medirReporte.js` reproduce las operaciones del reporte v0.1 registrado en
el historial del repositorio y las compara con `generarReporte` de v1.0. Para
cada tamaño se genera un solo conjunto de datos y ambas versiones procesan
exactamente las mismas ventas. Se excluye la generación; se incluyen los cálculos
y el formato en memoria, pero no la escritura a la terminal. Se realizan dos
calentamientos y se informa la mediana de siete ejecuciones con Node.js
v26.13.0.

| Ventas | v0.1 | v1.0 | Relación v1.0 / v0.1 |
|---:|---:|---:|---:|
| 10.000 | 12,65 ms | 30,20 ms | 2,39x |
| 100.000 | 115,17 ms | 273,52 ms | 2,38x |

El reporte v1.0 ejecuta más análisis que v0.1, por lo que su tiempo total es
mayor; la medición no representa una regresión al hacer el mismo trabajo. Aun
con las secciones nuevas, el reporte analizó 100.000 ventas en menos de 0,3 s
en esta muestra. La mejora algorítmica se ve en las operaciones añadidas: los
clientes recurrentes se obtienen con mapa/conteos en O(n), el combo exacto con
`Map` en O(p) y la mejor semana con ventana deslizante en O(d), en lugar de
comparar todos los pares o volver a sumar cada ventana. Ejecuta
`node src/medirReporte.js` para repetir la comparación; los tiempos son
orientativos.

## Riesgos

Ordenados de mayor a menor riesgo al aumentar los datos:

1. **`clientesRecurrentes` heredado — riesgo muy alto si se invoca.** El doble
   ciclo compara O(n²) pares y cada `includes` puede revisar hasta O(n) clientes.
   El peor caso es O(n³). Se conserva para la comparación didáctica, pero v1.0
   utiliza `comprasPorCliente` y no llama esta implementación.
2. **`topProductosPorValor` — alto si aumenta la variedad de productos.** Debe
   ordenar `p` productos distintos, O(n + p log p), y guardar sus acumulados y
   entradas, O(p). El generador actual solo produce cinco productos, pero el
   coste cambia si la fuente de datos tiene muchos productos distintos.
3. **`totalCiudadCadena`, `ventasPorCiudadM` y `ventasDelDia` — riesgo medio.**
   Su tiempo es lineal, pero crean arreglos y retienen resultados que pueden
   crecer hasta O(n). La versión encadenada también copia cada venta al inicio.
4. **`totalPorCiudad`, `totalPorCiudadInstrumentado` y
   `unidadesPorProducto` — riesgo medio-bajo.** Recorren en O(n), pero guardan
   una entrada por categoría distinta. Su espacio crece si aumentan las
   ciudades o los productos.
5. **Recorridos lineales sin colecciones crecientes**, como `totalVentas`,
   `ticketPromedio`, `ventasPorCiudad` y `totalCiudadUnaPasada`. Su trabajo
   aumenta proporcionalmente a las ventas y usan espacio O(1) respecto de n.
6. **Ayudantes de trabajo constante por registro**, como `valorVenta` y
   `primeraVentaInstrumentada`. Su coste aislado no crece con el arreglo.

El criterio combina el orden de crecimiento temporal, el almacenamiento
adicional y el comportamiento medido. Un tiempo corto con 10.000 registros no
quita riesgo a una función cuyo peor caso crece cúbicamente.

## Decisiones de optimización

La fuerza bruta de clientes recurrentes se reemplazó en el reporte por conteos
con `Map` (`comprasPorCliente`), con tiempo esperado O(n) y espacio O(c). Para
la semana se eligió ventana deslizante, que evita recalcular k días por cada
posición. Para el par de catálogo se ordena una copia y se ajustan dos punteros;
la ordenación cuesta O(p log p), pero evita evaluar todos los pares. Las
versiones de fuerza bruta permanecen disponibles para contrastar resultados y
complejidad.

## Revisión por un compañero

Solicitud sugerida para enviar junto con este informe:

> ¿Puedes revisar `RENDIMIENTO.md`? En particular, valida que estén incluidas
> todas las funciones del motor, que las proyecciones distingan los supuestos
> del generador y que el riesgo de `clientesRecurrentes` esté bien explicado.
> Compárteme una observación concreta para responderla en la bitácora.

La revisión debe confirmarse antes de registrar una observación o su respuesta;
no se atribuye una revisión a un compañero que todavía no haya ocurrido.
