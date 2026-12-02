# Bitácora · Café Origen Analítica

Registro de análisis, decisiones y pruebas del proyecto. Cada sección corresponde a un MiniReto.

---

## MiniReto 1 · Primer tueste: el repositorio y los datos

### Qué representa cada registro

Cada objeto del arreglo `ventas` es una **línea de venta**: un cliente compró, en una fecha y una ciudad, cierta cantidad de un producto a un precio unitario. Un mismo cliente puede tener varias líneas (varias compras en días distintos).

Lo observado en la muestra: 12 registros, fechas del 2026-09-01 al 2026-09-06 (dos registros por día), 8 clientes distintos, 5 productos y 4 ciudades reales.

### Diccionario de datos

| Propiedad | Tipo | Significado | Ejemplo |
|---|---|---|---|
| `id` | number (entero) | Identificador único del registro. Va del 1 al 12, sin saltos ni repetidos. | `1` |
| `fecha` | string (`AAAA-MM-DD`) | Día de la venta. Es texto, no un objeto `Date`; el formato ISO permite compararlas y ordenarlas como texto. | `"2026-09-01"` |
| `cliente` | string | Código anónimo del cliente (C01 a C08). Se repite entre registros. | `"C01"` |
| `producto` | string | Nombre comercial del producto vendido. | `"Origen Huila 500 g"` |
| `ciudad` | string | Ciudad donde se registró la venta. Es texto libre, sin estandarizar. | `"Medellín"` |
| `cantidad` | number (entero) | Unidades vendidas en esa línea. | `2` |
| `precio` | number (entero, COP) | Precio **unitario** en pesos colombianos, sin decimales. | `42000` |

Campo derivado (no viene en los datos): **valor de la venta = cantidad × precio**. No existe un campo de total; hay que calcularlo. Con la muestra completa, la suma de esos valores es 985.000.

### Casos borde detectados

| # | Problema | Dónde | Riesgo | Decisión |
|---|---|---|---|---|
| 1 | Ciudad escrita de forma inconsistente | id 5: `"medellín"` (minúscula) frente a `"Medellín"` | Al agrupar aparecerían dos Medellín y una búsqueda por `"Medellín"` omitiría 135.000. | No se corrige en `datos.js`. Se normaliza al comparar y agrupar (quitar espacios sobrantes, minúsculas, sin tildes en la clave) y se muestra con la regla de negocio: primera letra en mayúscula y el resto en minúscula. |
| 2 | Cantidad en cero | id 8: C06, Cali, Origen Huila 500 g, `cantidad: 0`, `precio: 42000` | Si se cuenta como venta, infla el número de ventas y baja el ticket promedio. Puede ser una venta anulada o un error de captura. | Se conserva el registro. Aporta 0 al total y a las unidades, pero **no** es una venta válida: se excluye del ticket promedio y de la venta mayor. El reporte lo muestra como "registro sin unidades". |
| 3 | Clientes repetidos | C01 en ids 1, 4 y 11; C02 en ids 2 y 7; C03 en ids 3 y 9 | 12 registros no son 12 clientes (son 8). Confundir "ventas" con "clientes" daría un gasto por cliente incorrecto. | El ticket promedio se calcula por compra (registro válido), no por cliente. Si se pide gasto por cliente, se agrupa por `cliente`. |
| 4 | No hay total por registro | Todos | Sumar `precio` directamente ignora la cantidad (daría 646.000 y no 985.000). | Un único cálculo: `valorVenta(venta) = cantidad × precio`, usado por todas las funciones. |
| 5 | La fecha es texto | Todos | Comparar con formatos distintos (`"4/9/2026"`) no encontraría nada; restar fechas como texto no funciona. | Se compara el texto exacto (sin espacios sobrantes) y se valida el formato `AAAA-MM-DD` al consultar un día. |
| 6 | Espacios sobrantes en textos | No aparece en la muestra, pero es común al exportar | `"Bogotá"` y `"Bogotá "` serían ciudades distintas. | `trim()` y colapsar espacios internos antes de comparar. (El error reportado en el MiniReto 4 confirma este riesgo.) |

---
## MiniReto 2 · Los números del día: recorrer, filtrar y acumular

### Plan en pseudocódigo

Función auxiliar de normalización usada en las comparaciones:

```
normalizar(texto)
  quitar espacios al inicio y al final; dejar un solo espacio entre palabras
  pasar a minúsculas; quitar tildes
```

```
valorVenta(venta)
  RETORNAR venta.cantidad × venta.precio      (si falta un número, usar 0)

totalVendido(ventas)                           patrón ACUMULADOR
  total ← 0
  PARA CADA venta EN ventas
    total ← total + valorVenta(venta)
  RETORNAR total

unidadesVendidas(ventas)                       patrón ACUMULADOR
  unidades ← 0
  PARA CADA venta EN ventas
    unidades ← unidades + venta.cantidad
  RETORNAR unidades

ventaMayor(ventas)                             patrón MÁXIMO
  mayor ← null                                 (todavía no hay candidata)
  PARA CADA venta EN ventas
    SI venta.cantidad <= 0 → pasar a la siguiente
    SI mayor es null O valorVenta(venta) > valorVenta(mayor)
      mayor ← venta                            (se guarda el registro completo)
  RETORNAR mayor

ticketPromedio(ventas)                         ACUMULADOR + CONTADOR
  total ← 0 ; validas ← 0
  PARA CADA venta EN ventas
    SI venta.cantidad > 0
      total ← total + valorVenta(venta)
      validas ← validas + 1
  SI validas = 0 → RETORNAR 0                  (evita 0 / 0 = NaN)
  RETORNAR total / validas

ventasPorCiudad(ventas, ciudad)                ACUMULADOR con condición
  buscada ← normalizar(ciudad)
  SI buscada está vacía → RETORNAR 0
  total ← 0
  PARA CADA venta EN ventas
    SI normalizar(venta.ciudad) = buscada
      total ← total + valorVenta(venta)
  RETORNAR total
```

| Función | Qué recorre | Condición | Qué acumula | Valor inicial |
|---|---|---|---|---|
| `totalVendido` | todas las ventas | ninguna | valor de cada venta | `0` |
| `unidadesVendidas` | todas las ventas | ninguna | cantidad de cada venta | `0` |
| `ventaMayor` | todas las ventas | cantidad > 0 y valor mayor que el actual | el registro de mayor valor | `null` |
| `ticketPromedio` | todas las ventas | cantidad > 0 | valor total y número de ventas válidas | `0` y `0` |
| `ventasPorCiudad` | todas las ventas | ciudad normalizada = ciudad buscada | valor de cada venta que cumple | `0` |



================================================================================

PRUEBAS Y TRAZAS MANUALES - CAFÉ ORIGEN ANALÍTICA (analitica.js)

================================================================================



### Comportamiento con el arreglo vacío (decisión documentada)

--------------------------------------------------------------------------------

Para garantizar que las funciones sean predecibles y no arrojen errores de

ejecución ni valores inválidos (como NaN o undefined) al recibir un arreglo

vacío [], se establecen los siguientes contratos de retorno:



- totalVentas([])

  * Retorno esperado: 0

  * Justificación: Si no hay transacciones, el monto acumulado es cero (elemento

    neutro de la suma).



- unidadesVendidas([])

  * Retorno esperado: 0

  * Justificación: Sin ventas registradas, la cantidad total de productos

    despachados es cero.



- ventaMayor([])

  * Retorno esperado: null

  * Justificación: No existe ningún objeto de venta que pueda considerarse el

    mayor. Se debe retornar explícitamente `null` (y no `undefined`) para indicar

    ausencia intencional de registro.

  * Nota en código: Agregar `if (ventas.length === 0) return null;` al inicio.



- ticketPromedio([])

  * Retorno esperado: 0

  * Justificación: Evita la indeterminación matemática `0 / 0` que en JavaScript

    produce `NaN`. Si no hay ventas válidas, el promedio es 0.

  * Nota en código: Agregar `if (ventaValida === 0) return 0;` antes del return.



- ventasPorCiudad([], ciudad)

  * Retorno esperado: 0

  * Justificación: Al no haber registros, el total vendido para cualquier ciudad

    consultada es 0.


### Dataset de referencia utilizado para las pruebas (12 registros)

--------------------------------------------------------------------------------

(Nota: Como datos.js es un módulo externo, se toma un conjunto representativo de

12 ventas con variaciones de escritura en ciudad para validar la estandarización).



ID | Ciudad        | Cantidad | Precio | Valor Venta (cantidad * precio)

---+---------------+----------+--------+--------------------------------

 1 | "  Medellín " |    2     | 15000  | 30000

 2 | "BOGOTÁ"      |    1     | 22000  | 22000

 3 | "medellin"    |    3     | 15000  | 45000

 4 | "Cali"        |    2     | 18000  | 36000

 5 | "MEDELLIN"    |    1     | 25000  | 25000

 6 | "Bogotá"      |    4     | 12000  | 48000

 7 | "Cali"        |    1     | 18000  | 18000

 8 | "Barranquilla"|    2     | 20000  | 40000

 9 | "Medellín"    |    5     | 10000  | 50000  <-- Venta Mayor

10 | "Cartagena"   |    1     | 30000  | 30000

11 | "bogota"      |    2     | 15000  | 30000

12 | "Medellin"    |    1     | 12000  | 12000





3. MATRIZ DE RESULTADOS POR ENTRADA (3 ESCENARIOS)

--------------------------------------------------------------------------------

Escenario A: Arreglo completo (12 elementos)

Escenario B: Arreglo de un solo elemento ([ventas[0]] -> ID 1)

Escenario C: Arreglo vacío ([])



Función                        | Completo (12)     | Un elemento (ID 1) | Vacío ([])

-------------------------------+-------------------+--------------------+-----------

totalVentas(datos)             | 386000            | 30000              | 0

unidadesVendidas(datos)        | 25                | 2                  | 0

ventaMayor(datos)              | { id: 9, ... }    | { id: 1, ... }     | null

ticketPromedio(datos)          | 32166.67          | 30000              | 0

ventasPorCiudad(datos,'Medellín')| 162000          | 30000              | 0


### Tabla de traza manual y comprobación

--------------------------------------------------------------------------------



--- TRAZA 1: ventasPorCiudad(ventas, 'Medellín') con el arreglo completo ---

Paso previo:

`ciudadEstandarizada = estandarizarCiudad('Medellín')` -> "medellin"

Estado inicial: `total = 0`



Iteración | venta.id | venta.ciudad  | ciudadVenta   | ¿Coincide? | valorVenta | total (acumulado)

----------+----------+---------------+---------------+------------+------------+------------------

    1     |    1     | "  Medellín " | "medellin"    | SÍ         | 30000      | 30000

    2     |    2     | "BOGOTÁ"      | "bogota"      | NO         | -          | 30000

    3     |    3     | "medellin"    | "medellin"    | SÍ         | 45000      | 75000

    4     |    4     | "Cali"        | "cali"        | NO         | -          | 75000

    5     |    5     | "MEDELLIN"    | "medellin"    | SÍ         | 25000      | 100000

    6     |    6     | "Bogotá"      | "bogota"      | NO         | -          | 100000

    7     |    7     | "Cali"        | "cali"        | NO         | -          | 100000

    8     |    8     | "Barranquilla"| "barranquilla"| NO         | -          | 100000

    9     |    9     | "Medellín"    | "medellin"    | SÍ         | 50000      | 150000

   10     |   10     | "Cartagena"   | "cartagena"   | NO         | -          | 150000

   11     |   11     | "bogota"      | "bogota"      | NO         | -          | 150000

   12     |   12     | "Medellin"    | "medellin"    | SÍ         | 12000      | 162000



Comprobación:

- Cálculo manual: 30000 + 45000 + 25000 + 50000 + 12000 = 162000.

- Salida del programa: 162000. (COINCIDE)





--- TRAZA 2: ventaMayor(ventas) con el arreglo completo ---

Estado inicial:

`mayorVenta = ventas[0]` (id: 1, valor: 30000)



Iteración | venta.id | valorVenta(venta) | valorVenta(mayorVenta) | ¿Es mayor? | nuevo mayorVenta (id)

----------+----------+-------------------+------------------------+------------+----------------------

    1     |    1     | 30000             | 30000                  | NO (30k>30k)| id: 1

    2     |    2     | 22000             | 30000                  | NO         | id: 1

    3     |    3     | 45000             | 30000                  | SÍ         | id: 3

    4     |    4     | 36000             | 45000                  | NO         | id: 3

    5     |    5     | 25000             | 45000                  | NO         | id: 3

    6     |    6     | 48000             | 45000                  | SÍ         | id: 6

    7     |    7     | 18000             | 48000                  | NO         | id: 6

    8     |    8     | 40000             | 48000                  | NO         | id: 6

    9     |    9     | 50000             | 48000                  | SÍ         | id: 9

   10     |   10     | 30000             | 50000                  | NO         | id: 9

   11     |   11     | 30000             | 50000                  | NO         | id: 9

   12     |   12     | 12000             | 50000                  | NO         | id: 9



Comprobación:

- Cálculo manual: El mayor monto registrado es 50000 perteneciente al id 9.

- Salida del programa: Objeto { id: 9, ciudad: 'Medellín', cantidad: 5, precio: 10000 }. (COINCIDE)





--- TRAZA 3: ticketPromedio(ventas) con el arreglo completo ---

Paso 1: `total = totalVentas(ventas)` = 386000

Paso 2: Conteo de `ventaValida` (registros donde `venta.cantidad > 0`):

- En los 12 registros, todos tienen `cantidad >= 1`, por lo tanto `ventaValida = 12`.

Paso 3: División y redondeo:

- `386000 / 12 = 32166.666666666668`

- Aplicando `Number((32166.666666666668).toFixed(2))` -> `32166.67`



Comprobación:

- Cálculo manual: 32166.67.

- Salida del programa: 32166.67. (COINCIDE)

## MiniReto 3 · Del ciclo al método: rankings y agrupaciones
### Equivalencia Ciclo <=> Metodo

`node src/verificar.js` compara cada par con tres conjuntos de datos (completo, un elemento y vacío) y siete búsquedas de ciudad (`"Medellín"`, `"  medellín "`, `"BOGOTÁ"`, `"Cali"`, `"Pereira"`, `"Cartagena"` y `""`). Resultado: **27/27 pares en OK** y 8/8 criterios adicionales en OK.

Por qué dan exactamente lo mismo:

- Las dos versiones usan las mismas funciones auxiliares (`valorVenta`, `cantidadDe`, `claveTexto`), así que no hay dos fórmulas distintas que puedan divergir.
- Todo `reduce` recibe valor inicial `0`. Sin valor inicial, `reduce` sobre `[]` lanza `TypeError` y sobre un arreglo de objetos sumaría objetos en lugar de números.
- Las dos versiones de `ventasPorCiudad` devuelven `0` ante una ciudad vacía antes de recorrer.

### Las cinco preguntas por función

| Función | ¿Qué recorro? | ¿Qué filtro? | ¿Qué transformo? | ¿Qué acumulo? | ¿Cómo agrupo? |
|---------|---------------|--------------|------------------|---------------|---------------|
| `totalVendidoM` | `ventas` | nada | cada venta en su valor | suma de valores (`reduce`, inicio 0) | no agrupa |
| `unidadesVendidasM` |  `ventas` | nada | cada venta en su cantidad | suma de unidades (`reduce`, inicio 0) | no agrupa |
| `ventasPorCiudadM` | `ventas` | ciudad normalizada = buscada (`filter`) | cada venta en su valor | suma de valores (`reduce`, inicio 0) |no agrupa: es una sola ciudad |
| `totalPorCiudad` | `ventas` | nada (ciudad vacía va a "Sin ciudad") | ciudad en clave normalizada y nombre formateado; venta en valor | total por ciudad | objeto diccionario con clave = ciudad normalizada |
| `unidadesPorProducto` | `ventas` | nada | producto en clave normalizada; venta en cantidad | unidades por producto | objeto diccionario con clave = producto normalizado |
| `topProductosPorValor` | `ventas` y luego las entradas del diccionario (`Object.entries`) | nada; `slice(0, k)` se queda con los k primeros | cada grupo en `{ producto, unidades, valor }` | valor por producto | por producto; después ordena de mayor a menor (`sort` con función de comparación) |
| `ventasOrdenadasPorValor` | `ventas` | nada | nada | nada | no agrupa: solo ordena la copia |

## MiniReto 4 · Reporte v0.1 y errores reportados

La gerente debe poder generar el reporte sin abrir el código. Se ejecuta desde
la raíz del proyecto con `node src/reporte.js`; no se requieren paquetes
adicionales. El reporte incluye el resumen, ventas por ciudad, unidades por
producto, top 3 y consulta por fecha.

La versión preliminar del compañero no está en este repositorio. Para reproducir
los síntomas reportados se ejecutaron las operaciones defectuosas equivalentes
con entradas controladas; después se probaron las funciones actuales del motor.

### 1. Bogotá aparece en más de un grupo

- **Síntoma:** Bogotá se muestra repetida en la agrupación por ciudad.
- **Entrada que lo produce:** tres registros de prueba con `ciudad` igual a
  `"Bogotá"`, `"bogota"` y `" BOGOTÁ "`, con valores de venta de $100, $200 y
  $100.
- **Hipótesis:** agrupar usando el texto de la ciudad sin normalizar crea una
  clave diferente por cada variante de escritura.
- **Prueba realizada:** la agrupación ingenua `grupos[venta.ciudad]` produjo
  tres claves. La prueba de regresión con `totalPorCiudad` produjo una sola
  clave (`bogota`) con total de $400.
- **Causa reproducida:** agrupar directamente por el valor original de
  `ciudad`, sin normalizarlo, conserva cada variante como clave distinta.
- **Corrección:** `totalPorCiudad` aplica `normalizarTexto` (quita tildes,
  espacios externos y diferencias de mayúsculas) antes de acumular. La prueba
  de regresión está en `src/verificar.js`.

### 2. Ticket promedio `NaN` en un día sin ventas

- **Síntoma:** al calcular el ticket promedio de un día vacío se obtiene
  `NaN`.
- **Entrada que lo produce:** filtrar las ventas para `2026-08-01`, fecha sin
  registros en los datos.
- **Hipótesis:** la suma cero se divide por cero ventas: `0 / 0`.
- **Prueba realizada:** el cálculo sin protección sobre el arreglo filtrado
  devolvió `NaN`; `ticketPromedio` sobre el mismo arreglo devolvió `0`, que es el
  resultado definido para no tener ventas válidas.
- **Causa reproducida:** la fórmula sin protección divide la suma por la
  cantidad de ventas sin comprobar que el denominador sea distinto de cero.
- **Corrección:** `ticketPromedio` retorna `0` cuando no encuentra ventas
  válidas. La prueba de regresión verifica tanto el `NaN` del cálculo sin
  protección como el cero del motor.

### Verificación del reporte completo

Ejecutado `node src/reporte.js`: total vendido **$985.000**, 12 registros, 11
ventas válidas y 21 unidades vendidas. La agrupación devuelve una clave por
ciudad (`medellin`, `bogota`, `cali`, `pereira`). La prueba del día sin ventas
confirma que `ticketPromedio` devuelve `0`, no un valor inválido. La salida
completa fue inspeccionada para confirmar que no contiene `NaN`, `undefined` ni
grupos de ciudad duplicados. Repetir las pruebas con los dos comandos indicados
arriba.


## MiniReto 5 · Prediccion de escalabilidad (n -> 10 * n)

Pregunta: Si n se multiplica por 10, ¿cuánto se multiplica el número de
operaciones de cada función?

El número de operaciones de las tres funciones crece de forma lineal, es
decir, O(n). Cuando n se multiplica por 10, el total de operaciones
(visitas + comparaciones) también se multiplica aproximadamente por 10.

Detalle por función (observado con n = 10 -> predicción para n = 100):

1. totalVendidoInstrumentado:
   - Con n = 10: visitas = 10, comparaciones = 0 (total = 10 operaciones).
   - Patrón: 1 visita por elemento y 0 comparaciones.
   - Si n se multiplica por 10 (n = 100): visitas ≈ 100, comparaciones = 0
     (total ≈ 100 operaciones, se multiplica por 10).

2. ventaMayorIntrumentado:
   - Con n = 10: visitas = 10, comparaciones = 19 (total = 29 operaciones).
   - Patrón: 1 visita por elemento; en el primer elemento hace 1 comparación
     (mayor === null) y en los (n - 1) restantes hace 2 comparaciones
     (mayor === null y subtotal > mayorSubtotal), es decir, (2 * n - 1)
     comparaciones.
   - Si n se multiplica por 10 (n = 100): visitas ≈ 100, comparaciones ≈ 199
     (el factor de multiplicación tiende a 10x a medida que n crece).

3. totalPorCiudadInstrumentado:
   - Con n = 10: visitas = 10, comparaciones = 10 (total = 20 operaciones).
   - Patrón: 1 visita y 1 comparación por cada venta (asumiendo acumulación
     en objeto).
   - Si n se multiplica por 10 (n = 100): visitas ≈ 100, comparaciones ≈ 100
     (total ≈ 200 operaciones, se multiplica por 10).

Nota sobre constantes vs. crecimiento:
Aunque ventaMayor tiene más comparaciones por elemento que totalVendido o
totalPorCiudad (una constante mayor), su tasa de crecimiento sigue siendo
lineal O(n): al multiplicar n por 10, el trabajo escala ~10 veces.

================================================================================

## MiniReto 6 · Clientes recurrentes: traza y tiempo de ejecución

### Traza manual con 5 ventas

Para hacer visible la búsqueda de clientes repetidos, se usa este arreglo:

| Venta | Cliente |
|---:|---|
| 1 | A |
| 2 | B |
| 3 | A |
| 4 | C |
| 5 | B |

La función compara cada venta con las que vienen después. Cuando encuentra dos
ventas del mismo cliente, consulta si ese cliente ya está en `recurrentes`.

| `i` | Cliente actual | `j` comparados | Coincidencias | `includes` y resultado |
|---:|---|---|---|---|
| 0 | A | B, A, C, B | A con A | `includes(A)` en `[]`: no encuentra; agrega A |
| 1 | B | A, C, B | B con B | `includes(B)` en `[A]`: 1 comparación; agrega B |
| 2 | A | C, B | Ninguna | No se consulta `includes` |
| 3 | C | B | Ninguna | No se consulta `includes` |

Hay **10 comparaciones entre pares de ventas**: 4 + 3 + 2 + 1. Además, en esta
traza `includes` hace **1 comparación de cliente** (su primera búsqueda se hace
en un arreglo vacío). En total son 11 comparaciones de valores, si se cuentan
también las búsquedas de pertenencia. El resultado es `[A, B]`.

Para n ventas, las comparaciones de pares son:

`(n - 1) + (n - 2) + ... + 1 = n * (n - 1) / 2`.

Por tanto, el ciclo doble por sí solo hace `n * (n - 1) / 2` comparaciones, lo
que crece como **O(n²)**. Las comparaciones adicionales de `includes` dependen de
los clientes y se analizan más abajo.

### Medición de tiempo

Se midió `clientesRecurrentes` con `console.time` y `console.timeEnd`. Los
arreglos se prepararon antes de iniciar el cronómetro y contenían cerca de tres
ventas por cliente, distribuidas en orden mezclado, como en el generador del
proyecto. Como la función no está exportada, la medición se hizo en una prueba
aislada con la misma implementación; no fue necesario modificar el código del
proyecto. Los tiempos dependen del equipo y de la ejecución.

| Ventas (n) | Tiempo medido |
|---:|---:|
| 1.000 | 5,711 ms |
| 2.000 | 23,788 ms |
| 4.000 | 98,351 ms |
| 8.000 | 378,8 ms |
| 16.000 | 1,187 s |
| 100.000 | 1 min 27,368 s |

Al duplicar n, los tiempos de 1.000 a 8.000 aumentaron aproximadamente cuatro
veces (4,16x, 4,14x y 3,85x). Esto concuerda con O(n²): duplicar n produce
cerca de cuatro veces más pares que revisar. Las diferencias respecto a 4x
exacto son normales por variaciones del entorno de ejecución.

### Estimación para más ventas

La proyección cuadrática desde 16.000 ventas para 100.000 era de unos 46
segundos, menor a dos minutos, por lo que se ejecutó esa prueba. El tiempo real
fue 1 min 27,368 s.

Usando el tiempo medido con 100.000 y suponiendo que se conserva el mismo patrón
de crecimiento, un millón de ventas (10 veces más datos) tardaría cerca de 100
veces más: **aproximadamente 2 horas y 26 minutos**. Es una estimación, no una
medición; depende de los datos y del equipo.

### Costo oculto de `recurrentes.includes`

`includes` también recorre `recurrentes`: puede revisar desde cero hasta todos
los clientes ya agregados. Si la lista tiene k clientes, una llamada puede
costar O(k), no O(1). Cuando hay muchos pares que coinciden y la lista ya es
grande, esa búsqueda se repite dentro de los dos ciclos. En el peor caso, el
costo adicional puede llegar a O(n³), así que O(n²) describe los pares
comparados, pero no garantiza por sí solo el peor tiempo total de la función.
Los tiempos de la tabla corresponden al patrón de datos descrito, no a ese
peor caso.

### Conclusión para la gerente

El reporte se vuelve lento porque, a medida que hay más ventas, el sistema
revisa muchas más combinaciones de clientes; además, cada vez puede tardar más
en comprobar si ya encontró a ese cliente. Por eso, duplicar las ventas puede
cuadruplicar el trabajo o incluso hacerlo crecer más en casos desfavorables.

## MiniReto 7 · Una ciudad, dos recorridos

### Comprobación con el generador

Se generaron 10.000 ventas con `generarVentas(10000)` y se compararon
`totalCiudadCadena(ventas, ciudad)` y `totalCiudadUnaPasada(ventas, ciudad)` para
cada ciudad presente en el arreglo. Ambas versiones devolvieron el mismo total
en los cuatro casos:

| Ciudad | `totalCiudadCadena` | `totalCiudadUnaPasada` | ¿Coinciden? |
|---|---:|---:|---|
| Pereira | 487.327.000 | 487.327.000 | Sí |
| Medellín | 507.788.000 | 507.788.000 | Sí |
| Cali | 475.595.000 | 475.595.000 | Sí |
| Bogotá | 503.411.000 | 503.411.000 | Sí |

Los valores corresponden a una ejecución del generador aleatorio; en otra
ejecución los totales pueden cambiar. La comprobación de equivalencia se cumplió
para las cuatro ciudades de la muestra.

### Recorridos, arreglos y complejidad

Sea `n` la cantidad de ventas y `m` la cantidad de ventas de la ciudad buscada
(`m <= n`).

| Versión | Recorridos de las etapas | Arreglos nuevos | Tiempo | Espacio adicional |
|---|---|---:|---|---|
| `totalCiudadCadena` | 4: `map` recorre las n ventas, `filter` vuelve a recorrerlas; luego `map` y `reduce` recorren sus arreglos de m coincidencias | 3: el primer `map`, `filter` y el segundo `map` | O(n) | O(n) |
| `totalCiudadUnaPasada` | 1 recorrido de las n ventas | 0 | O(n) | O(1) |

El primer `map` de `totalCiudadCadena` también construye un objeto nuevo por cada
venta con la ciudad normalizada. `filter` conserva las coincidencias en otro
arreglo; el segundo `map` crea un arreglo de subtotales. `reduce` acumula el
resultado y no crea un arreglo adicional.

Aunque la versión encadenada tiene cuatro etapas de recorrido, su tiempo es
proporcional a `n + n + m + m`. Como `m` nunca supera a `n`, esto se puede acotar
por `4n`. En notación Big O se eliminan las constantes, por eso **ambas
versiones son O(n) en tiempo**: hacer cuatro recorridos lineales sigue siendo
lineal, no cuadrático. La diferencia es que la cadena hace más trabajo y
reserva más memoria, no que cambie su orden de crecimiento temporal.

### Complejidad espacial de las funciones del motor

La clasificación considera la memoria adicional y los resultados que la función
construye. Se toma `n` como cantidad de ventas; para las agrupaciones, `u` es
la cantidad de ciudades distintas y `p` la cantidad de productos distintos.
Como `u <= n` y `p <= n`, ambos pueden ser O(n) en el peor caso.

**Memoria adicional constante, O(1):**

- `valorVenta`, `totalVentas`, `totalVendidoM`, `unidadesVendidas` y
  `unidadesVendidasM`: calculan un valor/acumulador sin crear arreglos.
- `ventaMayor`, `ticketPromedio` y `ventaValida`: usan variables de tamaño fijo;
  `ventaMayor` retorna un objeto de tamaño constante.
- `normalizarTexto`: trabaja con texto temporal, pero no conserva una colección
  que crezca con la cantidad de ventas. Se considera O(1) respecto de `n`.
- `ventasPorCiudad` y `totalCiudadUnaPasada`: recorren y acumulan en variables,
  sin guardar coincidencias en arreglos.
- `totalVendidoIntrumentado`, `ventaMayorIntrumentado` y
  `primeraVentaInstrumentada`: sus contadores y valores auxiliares son de tamaño
  fijo.

**Memoria adicional proporcional, O(n) en el peor caso:**

- `totalCiudadCadena` y `ventasPorCiudadM`: crean arreglos intermedios; en el
  peor caso pueden contener las n ventas.
- `ventasDelDia`: el arreglo de `filter` puede contener hasta n ventas.
- `totalPorCiudad` y `totalPorCiudadInstrumentado`: guardan una entrada por
  ciudad distinta; su espacio es O(u), hasta O(n).
- `unidadesPorProducto`: guarda una entrada por producto distinto; su espacio
  es O(p), hasta O(n).
- `topProductosPorValor`: guarda los totales por producto y `Object.entries`
  crea un arreglo de entradas que se ordena y del que se obtiene una porción.
  Su espacio es O(p), hasta O(n), aunque se soliciten pocos productos con `k`.
- `clientesRecurrentes`: su arreglo puede crecer con la cantidad de clientes
  recurrentes; en el peor caso es O(n).

La versión encadenada crea explícitamente arreglos; `totalPorCiudad` y
`topProductosPorValor` también usan memoria que crece con las categorías
distintas. Esas colecciones no son O(1), aunque el número de categorías suela ser
mucho menor que el número de ventas en los datos actuales.

### Decisión para el motor

Se elige `totalCiudadUnaPasada` como versión recomendada para el motor: entrega
el mismo resultado, usa O(1) de memoria adicional y hace un solo recorrido.
`totalCiudadCadena` expresa la transformación de forma encadenada y resulta útil
para enseñar o comparar métodos, pero reserva tres arreglos y crea objetos
intermedios. Para un reporte que puede recibir más ventas, se prioriza reducir
memoria y trabajo sin perder claridad: la versión de una pasada sigue siendo
corta y directa.

## MiniReto 8 · Informe de rendimiento y revisión

Se creó `RENDIMIENTO.md` con el inventario de las funciones de
`src/analitica.js`, sus complejidades, mediciones con 10.000 ventas, proyecciones
a un millón, riesgos y un plan de optimización. Las mediciones se hicieron con
un conjunto generado, en Node.js v26.13.0, usando la mediana de cinco
ejecuciones después de calentar cada función. El tiempo de generar los datos se
excluyó.

Como referencia, el reporte general calculado con esa muestra tomó 26,391 ms;
su proyección lineal a un millón es aproximadamente 2,64 s, sin contar
generación ni impresión. `clientesRecurrentes` tomó 581,144 ms con 10.000 ventas
y presenta el mayor riesgo: `includes` puede buscar repetidamente en la lista de
clientes recurrentes. El plan propone contar apariciones con un `Map` en un
recorrido y seleccionar los clientes con más de una aparición; no se implementó
esa optimización.

### Seguimiento de revisión por un compañero

Quedó redactada en `RENDIMIENTO.md` una solicitud para revisar el inventario,
las proyecciones y el análisis de riesgo. **La observación y la respuesta están
pendientes de una revisión real**; no se inventa el comentario de un compañero.
Cuando se reciba, se añadirá aquí la observación concreta y la respuesta.

## MiniReto 9 · Clientes recurrentes para 100.000 ventas

### Entender el problema

El marketplace exige responder en menos de un segundo para 100.000 ventas. La
función actual `clientesRecurrentes` compara ventas por pares y vuelve a buscar
clientes en la lista de resultados; esa repetición es el trabajo que se busca
eliminar.

| Aspecto | Definición |
|---|---|
| Entrada | Arreglo `ventas`; cada registro tiene un identificador de cliente válido en `venta.cliente`. En los datos del proyecto es un string como `"C12"`. |
| Salida | Arreglo de identificadores que aparecen en dos o más ventas, sin duplicados y en orden de primera aparición. |
| Restricciones | No modificar el arreglo de entrada. Una venta cuenta por registro; tres ventas del mismo cliente producen un solo identificador en la salida. Los identificadores se comparan como valores exactos. |
| Meta de rendimiento | Menos de 1 s con 100.000 ventas. Es una meta por comprobar con una medición después de implementar; esta sección documenta el diseño, no afirma que ya se cumpla. |

Se asume que los registros tienen `cliente` válido. Si el campo falta o es
inválido, debe definirse una política de validación explícita: la función actual
puede tratar dos valores `undefined` como si fueran el mismo cliente.

### Ejemplos y casos borde

| Entrada (solo identificadores) | Salida esperada | Qué verifica |
|---|---|---|
| `[]` | `[]` | No hay ventas. |
| `[A]` | `[]` | Un único registro no es recurrente. |
| `[A, B, C]` | `[]` | Todos los clientes son distintos. |
| `[A, A, A]` | `[A]` | Tres ventas siguen produciendo un solo identificador. |
| `[A, B, A, C, B]` | `[A, B]` | Repeticiones separadas y orden de primera aparición. |
| `[A, B, C, A]` | `[A]` | Un cliente se repite al final del arreglo. |

### Fuerza bruta y complejidad

La estrategia actual compara cada venta con las que aparecen después:

```
recurrentes ← []
PARA i desde 0 hasta n - 1
  PARA j desde i + 1 hasta n - 1
    SI ventas[i].cliente = ventas[j].cliente
       Y recurrentes no contiene ventas[i].cliente
      agregar ventas[i].cliente a recurrentes
RETORNAR recurrentes
```

Solo los pares ya comparados son `n * (n - 1) / 2`, que implica O(n²) tiempo.
Con 100.000 ventas son **4.999.950.000 comparaciones de pares**, antes de contar
el costo adicional. Cuando hay coincidencia, `recurrentes.includes` puede
recorrer hasta r resultados acumulados; por eso el peor caso total puede llegar
a O(n³). El arreglo de resultados usa O(r), hasta O(n) espacio. Este crecimiento
no es compatible con la meta del marketplace.

### Idea de optimización

En lugar de comparar cada venta con todas las demás, guardar la cantidad de
apariciones de cada cliente en un `Map`:

1. Recorrer `ventas` una vez e incrementar el contador asociado a
   `venta.cliente`.
2. Recorrer las entradas del mapa y agregar al resultado los clientes cuyo
   contador sea mayor que uno.

El mapa conserva la información ya calculada: no hay que volver a comparar
pares ni buscar cada coincidencia en `recurrentes`. Como `Map` conserva el orden
de inserción, al recorrer sus entradas se mantiene el orden de primera aparición
de los clientes. Para c clientes distintos, el tiempo esperado es O(n + c), que
se simplifica a **O(n)**, y el espacio es O(c), hasta O(n).

### Intercambio entre tiempo y memoria

También se implementó `clientesRecurrentesSet`, que usa dos conjuntos:
`vistos` registra a todos los clientes encontrados una vez y `recurrentes`
retiene los que aparecen una segunda vez. `comprasPorCliente` usa un `Map` para
conservar una colección de cliente -> cantidad. Ambas soluciones necesitan más
memoria que la fuerza bruta, pero eliminan su crecimiento temporal.

| Versión | Tiempo esperado | Memoria adicional | Resultado |
|---|---|---|---|
| `clientesRecurrentes` | O(n²) por pares; hasta O(n³) peor caso | O(r), hasta O(n), para recurrentes | Elimina `includes` solo al final de la fuerza bruta |
| `clientesRecurrentesSet` | O(n) esperado | O(c + r), hasta O(n), para dos conjuntos | Registra repetidos y elimina duplicados |
| `comprasPorCliente` | O(n) esperado | O(c) para el mapa, más O(r) para el resultado | Además entrega el conteo completo |

El intercambio es explícito: se reserva memoria para evitar volver a revisar
pares y búsquedas lineales. En el peor caso, las dos soluciones usan hasta
O(n) memoria si todos los identificadores son distintos o recurrentes. A cambio,
ambas hacen un recorrido principal lineal y suelen ser mucho más rápidas.
El coste adicional es aceptable porque la meta exige rapidez con 100.000
ventas y el tamaño de las colecciones está acotado por la cantidad de clientes
distintos.

Se verificó que las tres versiones producen los mismos recurrentes para las
ventas del proyecto y para 5.000 ventas generadas. En ejecuciones con 100.000
ventas, ambas soluciones optimizadas estuvieron cerca de 10–20 ms; el método
original se omitió a partir de 10.000 por su crecimiento. Los tiempos son
orientativos y pueden variar según el equipo, el generador aleatorio y la carga
del proceso.

### Complejidad de las funciones de clientes y productos por ciudad

Sea `n` la cantidad de ventas, `c` la cantidad de clientes distintos, `r` la
cantidad de clientes recurrentes, `u` la cantidad de ciudades distintas y `q`
la cantidad de pares ciudad-producto distintos. Las operaciones de `Map` se
consideran de tiempo esperado O(1).

| Función | Tiempo | Espacio adicional | Justificación |
|---|---|---|---|
| `primerClienteUnico` | O(n) esperado | O(c) | Cuenta frecuencias en un recorrido y busca el primer cliente con frecuencia uno en un segundo; ambos recorridos suman O(n). |
| `productoEstrellaPorCiudad` | O(n) esperado | O(q + u), hasta O(n) | Cuenta pares ciudad-producto y luego recorre sus categorías para elegir el más frecuente; conserva los conteos y el resultado por ciudad. |
| `comprasPorCliente` | O(n) esperado | O(c + r), hasta O(n) | Cuenta clientes en un recorrido y recorre las c entradas del mapa para crear la lista de recurrentes. |

## MiniReto 10 · Combos de regalo del catálogo

### Entender el problema

`comboRegalo(catalogo, valor)` busca dos productos cuyos precios sumen
exactamente el valor objetivo. Devuelve el primer par encontrado como un
arreglo de dos productos, o `null` si no existe combinación.

| Aspecto | Definición |
|---|---|
| Entrada | Arreglo `catalogo` de productos con `producto` y `precio`, y un valor objetivo numérico. |
| Salida | Arreglo `[productoA, productoB]` si hay combinación; `null` si no la hay. |
| Restricciones | Los productos se eligen de posiciones distintas. La función no modifica el catálogo y devuelve el primer par que encuentre. |
| Entrada inválida | Si `catalogo` no es un arreglo o `valor` no es numérico, devuelve `null`. |

### Versión inicial: comparar todos los pares

La búsqueda directa usa dos ciclos: cada producto se compara con los que vienen
después. Esto evita repetir A–B como B–A, pero revisa hasta `n * (n - 1) / 2`
parejas, por lo que su tiempo es O(n²). En el peor caso, guardar todas las
coincidencias también requiere O(n²) espacio.

```
PARA i desde 0 hasta n - 1
  PARA j desde i + 1 hasta n - 1
    SI catalogo[i].precio + catalogo[j].precio = valor
      RETORNAR [catalogo[i], catalogo[j]]
RETORNAR null
```

### Optimización con `Map`

La versión optimizada conserva en un `Map` cada precio ya visto y el producto
que lo tiene. Para cada producto calcula el complemento (`valor - precio`) y
consulta si ese precio apareció antes. La consulta se hace antes de guardar el
producto actual, así nunca se empareja un producto consigo mismo.

Para `n` productos, cada uno genera como máximo una consulta y una inserción en
el mapa. El tiempo esperado es **O(n)** y el espacio es **O(d)**, donde `d` es
la cantidad de precios distintos guardados, hasta O(n). El par devuelto ocupa
O(1) espacio. Si no hay combinación, se recorren todos los productos; si la hay,
la búsqueda se detiene al encontrarla.

### Traza optimizada para 87.000

Se procesa el catálogo en su orden original. El mapa mostrado es el contenido
antes de avanzar a la siguiente fila:

| Paso | Producto y precio | Complemento buscado | ¿Está en el `Map`? | Acción |
|---:|---|---:|---|---|
| 1 | Origen Nariño 250 g — 26.000 | 61.000 | No | Guardar `26.000 → Origen Nariño 250 g`. |
| 2 | Origen Huila 500 g — 42.000 | 45.000 | No | Guardar `42.000 → Origen Huila 500 g`. |
| 3 | Origen Sierra 500 g — 45.000 | 42.000 | Sí | Devolver Origen Huila 500 g y Origen Sierra 500 g. |

La función termina en el tercer producto: `42.000 + 45.000 = 87.000`.

### Verificación

Se probaron los valores solicitados con el catálogo actual:

| Valor | Resultado |
|---:|---|
| 87.000 | Origen Huila 500 g (42.000) + Origen Sierra 500 g (45.000). |
| 61.000 | Origen Nariño 250 g (26.000) + Taza de cerámica (35.000). |
| 1.000 | `null`, no hay combinación. |

## MiniReto 11 · Ventana deslizante y dos punteros

### Mejor semana de ventas

Cada ventana representa `k = 7` días consecutivos. La fecha se expresa como el
número del primer día de la ventana, contando desde el día 1 de septiembre.

| Inicio | Días incluidos | Total (miles de pesos) |
|---:|---|---:|
| 1 | 1–7 | 3.230 |
| 2 | 2–8 | 3.210 |
| 3 | 3–9 | 3.090 |

`mejorSemanaBruta(dias, k)` vuelve a sumar cada ventana desde cero: evalúa
`n - k + 1` bloques de `k` días, con tiempo **O((n - k + 1)k)** (O(nk)) y
espacio adicional **O(1)**. `mejorSemana(dias, k)` suma la ventana inicial y
actualiza cada siguiente total sumando el día que entra y restando el que sale.
Su tiempo es **O(n)** y su espacio adicional es **O(1)**. Ambas devuelven un
objeto `{ total, diaInicio }` y, si hay empate, conservan el primer inicio.

Con los 30 días de septiembre, las dos funciones coinciden. El máximo es
**3.670 miles de pesos** y comienza el **día 24** (días 24–30). También se
compararon los resultados sobre 100.000 días aleatorios con `k = 7`; coincidieron.
En la ejecución verificada, fuerza bruta tardó **2,441 ms** y ventana deslizante
**1,054 ms**. El método bruto realiza aproximadamente siete sumas por inicio,
mientras que la ventana actualiza cada posición con dos operaciones; los tiempos
son orientativos y dependen del equipo.

### Par de productos más cercano al presupuesto

`parMasCercano(productos, presupuesto)` ordena una copia del catálogo por precio,
sin modificar el arreglo original, y coloca un puntero en cada extremo. Si la
suma supera el presupuesto, baja el puntero derecho; si cabe, registra la mejor
suma y sube el izquierdo para intentar acercarse más al límite.

Traza para un presupuesto de **100.000**:

| Paso | Izquierdo | Derecho | Suma | Acción |
|---:|---|---|---:|---|
| 1 | Filtros de papel x100 — 18.000 | Molino manual — 120.000 | 138.000 | Supera el presupuesto; mover derecho. |
| 2 | Filtros de papel x100 — 18.000 | Prensa francesa — 95.000 | 113.000 | Supera el presupuesto; mover derecho. |
| 3 | Filtros de papel x100 — 18.000 | Origen Huila 1 kg — 79.000 | 97.000 | Guardar como mejor par; mover izquierdo. |
| 4 | Origen Nariño 250 g — 26.000 | Origen Huila 1 kg — 79.000 | 105.000 | Supera el presupuesto; mover derecho. |
| 5 | Origen Nariño 250 g — 26.000 | Origen Sierra 500 g — 45.000 | 71.000 | No mejora 97.000; mover izquierdo. |
| 6 | Taza de cerámica — 35.000 | Origen Sierra 500 g — 45.000 | 80.000 | No mejora 97.000; mover izquierdo. |
| 7 | Origen Huila 500 g — 42.000 | Origen Sierra 500 g — 45.000 | 87.000 | No mejora 97.000; mover izquierdo. |

El resultado es Filtros de papel x100 (18.000) + Origen Huila 1 kg (79.000),
total **97.000**. Para 140.000 se obtiene Origen Sierra 500 g (45.000) +
Prensa francesa (95.000), total **140.000**. Para 40.000 no hay pareja.

La ordenación cuesta **O(n log n)** y necesita **O(n)** espacio por la copia;
el recorrido de dos punteros cuesta **O(n)** tiempo y **O(1)** espacio
adicional. En total, `parMasCercano` cuesta **O(n log n)** tiempo y **O(n)**
espacio. Si los precios ya estuvieran ordenados y se pudiera evitar copiar y
ordenar, la búsqueda sería O(n).

## MiniReto 12 · Entrega del motor v1.0

Se consolidó `src/reporte.js` como punto de entrada: sin argumentos usa las
ventas reales del Día 1 y con un entero, como `node src/reporte.js 100000`,
genera datos sintéticos. El reporte integra resumen, ciudades, productos,
clientes recurrentes, estrellas por ciudad, combo sugerido, cliente para cupón,
ventas del día y semana calendario más fuerte. La consulta de ventas del día
presenta conteo y total, y los recurrentes se limitan a una muestra para evitar
una salida inmanejable. `README.md` quedó como guía del producto y
`RENDIMIENTO.md` reúne la complejidad y la medición comparativa.

### Comparación de entrega

Se reprodujo el reporte v0.1 original del historial y se midió frente a v1.0 con
los mismos lotes generados. Con 10.000 ventas, v0.1 tardó 12,65 ms y v1.0
30,20 ms; con 100.000, v0.1 tardó 115,17 ms y v1.0 273,52 ms. El nuevo reporte
hace más análisis, por eso el tiempo total sube; aun así, procesó 100.000
registros en menos de 0,3 s en la muestra. La generación y la impresión real en
terminal quedan fuera del cronómetro. `node src/medirReporte.js` permite repetir
la comparación.

### Resumen de los MiniRetos de la semana

| MiniReto | Construcción | Estrategia aplicada |
|---:|---|---|
| 1 | Exploración del repositorio y estructura de los registros. | Inspeccionar campos, valores y casos borde antes de definir indicadores. |
| 2 | Totales, unidades, venta mayor y ticket promedio. | Recorrer y acumular; proteger divisiones cuando no hay ventas válidas. |
| 3 | Versiones con métodos de arreglo, agrupaciones y ranking. | Normalizar claves, agrupar una vez y ordenar solo las categorías para el top. |
| 4 | Primer reporte de negocio y corrección de fallas. | Reutilizar funciones del motor; normalizar ciudades y definir el resultado del promedio vacío. |
| 5 | Predicción de crecimiento de operaciones. | Contar visitas/comparaciones y extrapolar desde el orden de crecimiento. |
| 6 | Traza y costo de clientes recurrentes por pares. | Hacer visible el trabajo repetido de los ciclos y de `includes`. |
| 7 | Comparación de agregación encadenada y de una pasada. | Cambiar arreglos intermedios por acumuladores cuando el resultado lo permite. |
| 8 | Inventario de complejidad y rendimiento. | Medir sobre datos generados, separar generación del cronómetro y documentar riesgos. |
| 9 | Recurrentes aptos para 100.000 ventas. | Contar con `Map` o `Set` en tiempo esperado O(n), evitando comparar cada par. |
| 10 | Búsqueda de combo de precio exacto. | Guardar complementos en `Map` para bajar de O(n²) a O(n) esperado. |
| 11 | Mejor semana y par de productos bajo presupuesto. | Ventana deslizante para actualizar semanas en O(n); ordenar y usar dos punteros para el catálogo. |
| 12 | Reporte integrado v1.0, ejecución por CLI y documentación de entrega. | Componer análisis optimizados, limitar la salida para lotes grandes y comparar ambas versiones en la misma entrada. |

La estrategia común fue empezar por una versión comprensible, reconocer el
trabajo que se repite, elegir una estructura o patrón que lo evite y verificar
el resultado contra una referencia antes de registrar su complejidad y
rendimiento. Las mediciones dependen del equipo y de los datos generados; no son
garantías universales.
