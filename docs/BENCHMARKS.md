# Mediciones del Sprint 01

Medianas en milisegundos de cinco repeticiones por tamaño, después de un calentamiento de 1.000 entradas. Compilación de producción en Chromium sin interfaz, ventana de 1440 × 940 px, contenedor de 1000 px y altura de referencia de 540 px. Todas las entradas son ficticias.

| Archivos | Generación | Análisis y orden | Lista | Mapa |
| -------: | ---------: | ---------------: | ----: | ---: |
|    1.000 |        0,5 |              4,3 |  51,2 | 27,0 |
|   10.000 |        5,0 |             48,9 |  24,6 | 28,5 |
|  100.000 |      152,8 |            247,4 |  10,6 | 96,1 |

## Cómo repetir la medición

Tras `npm ci`, ejecutar `npm run benchmark` y abrir `http://127.0.0.1:4180/bench/index.html` en primer plano. El informe muestra las medianas y todas las muestras. Detener con Ctrl+C. La compilación aislada en `dist-bench/` queda fuera del artefacto de Pages.

El escenario genera una raíz ancha con el número indicado de archivos, ocho categorías y tamaños deterministas. Se mide con `performance.now()`.

1. Generación incluye los archivos y la suma de la raíz.
2. Análisis incluye índice, agrupación, consulta de la raíz y orden descendente de filas.
3. Lista mide el montaje React y una lectura de geometría sobre las filas ya ordenadas.
4. Mapa incluye selección y agrupación de bloques, cálculo geométrico, montaje y espera hasta observar los botones en un fotograma posterior a ResizeObserver.

La prueba comprueba 40 filas montadas y 150 botones de mapa en cada escenario. Con 100.000 archivos, la lista mantiene el 0,04 % de las filas en el DOM. El mapa agrupa los archivos que siguen a los 149 mayores en un bloque con su peso exacto que abre la lista. No se montó una lista completa de 100.000 filas ni se calculó una aceleración frente a ella.

## Límites de interpretación

Los tiempos de lista y mapa tienen puntos finales distintos. No miden la pintura completa de la aplicación. El orden fijo de las muestras, el calentamiento del motor y la carga del entorno influyen en las cifras. La lista de 100.000 no debe interpretarse como más rápida por tener más archivos. En ese escenario el análisis osciló entre 212,8 y 403,7 ms, suficiente para interrumpir una interacción si se ejecuta en el hilo principal.

No se midieron árboles muy profundos, consumo de memoria, búsquedas sostenidas ni hardware de destino. La virtualización limita el DOM, pero el árbol y el índice permanecen en memoria. Estas cifras describen esta ejecución y no establecen garantías de rendimiento.
