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

# Sprint 02 · Storage Intelligence

Se repitió el perfil ancho de la sección anterior con la misma ventana, contenedor, compilación de producción en Chromium, calentamiento y cinco muestras. Se mantuvieron los tamaños, nombres, fechas y ordenación del escenario. Ahora la categoría se deriva al construir el índice. Los tiempos de lista y mapa conservan los puntos de medición anteriores. No se hicieron inventarios del equipo.

| Archivos | Generación (ms) | Análisis y orden (ms) | Lista (ms) | Mapa (ms) | Búsqueda (ms) | Heap JS (MiB) |
| -------: | --------------: | --------------------: | ---------: | --------: | ------------: | ------------: |
|    1.000 |             0,4 |                   6,8 |       24,4 |      55,5 |           0,4 |          4,74 |
|   10.000 |             7,4 |                  75,8 |       36,8 |      61,7 |          16,6 |         11,86 |
|  100.000 |            46,5 |                 519,3 |       13,2 |     120,9 |          25,6 |         85,20 |

La búsqueda usa `Sample 99` desde la raíz sobre el índice cargado. La lectura opcional `performance.memory.usedJSHeapSize` después de buscar es una aproximación del heap de JavaScript del contexto de prueba. Si no está disponible se informa −1. Incluye datos retenidos entre repeticiones, no mide el pico ni la memoria del sistema. Con 100.000 entradas osciló entre 32,1 y 112,6 MiB.

El análisis síncrono de 100.000 entradas pasó de 247,4 a 519,3 ms de mediana. El treemap pasó de 96,1 a 120,9 ms y la lista de 10,6 a 13,2 ms. El trabajo de clasificación cambió y las ejecuciones son independientes. La dispersión no permite atribuir toda la diferencia a una sola causa. No se observó una mejora general del explorador síncrono.

## Trabajo fuera del hilo principal

`npm run benchmark` ejecuta además tres muestras por perfil y tamaño con un nuevo worker por muestra. El perfil ancho tiene un nivel. El anidado usa 20 directorios hasta cada lote de archivos, nombres Unicode, duplicados, tamaños sesgados, ceros y fechas desconocidas. Los recuentos indican archivos, sin sumar sus directorios. Medianas en ms salvo la última columna.

| Perfil  | Archivos | Generación | Índice | Hallazgos | Entrega | Retraso | Bytes transferidos en índices |
| ------- | -------: | ---------: | -----: | --------: | ------: | ------: | ----------------------------: |
| Ancho   |    1.000 |        0,9 |   18,4 |       9,4 |     3,8 |     7,4 |                         4.000 |
| Ancho   |   10.000 |       16,1 |   44,1 |      83,3 |     0,5 |     2,6 |                        40.000 |
| Ancho   |  100.000 |       98,2 |  346,0 |     325,1 |     0,8 |     6,0 |                       400.000 |
| Anidado |    1.000 |        4,9 |   12,8 |      25,5 |     0,4 |     5,4 |                        20.064 |
| Anidado |   10.000 |       18,0 |   63,1 |     129,0 |     0,5 |     3,3 |                       200.748 |
| Anidado |  100.000 |      140,3 |  688,6 |   1.109,0 |     1,5 |   110,6 |                     2.007.464 |

- **Índice** mide `analyze` dentro del worker, sin la consulta ni el segundo ordenamiento de la tabla anterior. **Hallazgos** incluye detección de duplicados, edades, reglas y construcción del informe. Se excluye el arranque del worker.
- **Entrega** mide desde el informe listo hasta su recepción con los relojes de rendimiento de ambos contextos. Incluye serialización y espera de eventos. Los bytes indican solo los buffers de índices, sin los pequeños objetos y grupos que viajan por clonación estructurada. En una primera ejecución con listas ordinarias copiadas, la entrega con 100.000 archivos tardó 17,8 ms en el perfil ancho y 142,8 ms en el anidado. Se conservaron los índices transferibles tras medir 0,8 y 1,5 ms respectivamente. Son ejecuciones independientes.
- **Retraso** es la mediana del mayor exceso sobre un intervalo de 10 ms del hilo principal en cada muestra. No es una medición de latencia de entrada. En el caso anidado más grande aún hubo pausas apreciables. No se amplió la carga por encima de 100.000 archivos.
- Los datos son sintéticos. El benchmark no necesita acceso a archivos, fechas del equipo ni métricas de hardware. El informe de las pruebas de carga se mide sin montar en pantalla todos sus grupos.
