# Arquitectura del explorador

`src/main.tsx` carga una instantánea inicial asíncrona de `MockStorageProvider` y la entrega a React. Un error de carga muestra un aviso. La aplicación funciona en memoria sin backend, cuentas, persistencia ni telemetría.

| Módulo         | Responsabilidad                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| domain         | Contrato de lectura `StorageProvider.snapshot(options?): Promise<Snapshot>`, tipos discriminados e identidad |
| providers      | Generación determinista de árboles ficticios y del escenario sintético de carga                              |
| engine/analyze | Validación de capacidad, agregación, índice en preorden y contrato de salida `Analysis`                      |
| engine/explore | Consulta del subárbol, eliminación de solapamientos para los gráficos y comparación de filas                 |
| engine/layout  | Agrupación por peso y cálculo de rectángulos con `d3-hierarchy`                                              |
| state          | `useWorkspace` comparte unidad, carpeta, selección, filtros, orden, modo y tema                              |
| visualizations | Treemap, sunburst y anillo SVG                                                                               |
| ui             | Controles, detalles, alternativa textual y ventana de filas                                                  |

## Coste y ciclo de vida

La identidad de la unidad controla la memoización de `analyze`. Cada nodo conoce su padre y los límites del subárbol, por lo que buscar en una carpeta recorre solo su intervalo. El resultado se memoriza por carpeta, filtros y alcance. Cambiar de tema o seleccionar un archivo conserva el análisis y los resultados. La lista se ordena cuando resulta necesaria. Largest Files sin filtros reutiliza el orden descendente ya calculado.

La consulta y agrupación recorren como máximo el subárbol completo. Ordenar los archivos o seleccionar los bloques mayores mediante ordenación cuesta O(n log n). El índice conserva las rutas en memoria. El índice del explorador interactivo sigue siendo síncrono y puede bloquear la interfaz en escenarios grandes. [Mediciones y límites](BENCHMARKS.md).

Se reutiliza `d3-hierarchy` del Sprint 01. `treemapBinary` reparte el área sin redondear ni imponer dimensiones mínimas. `ResizeObserver` actualiza la geometría al cambiar el contenedor. La interfaz monta hasta 150 botones de treemap y 40 filas de lista. Vitest usa jsdom solo en desarrollo para verificar las interacciones. Vite mantiene esbuild y Rollup en WebAssembly.

## Procesamiento del Sprint 02

- `engine/classify` asigna una sola categoría primaria al indexar. `engine/intelligence` calcula conjuntos de índices en preorden para hallazgos y edades. Las entradas conservan su categoría al recibir varias etiquetas. `explore` acepta un conjunto como filtro adicional y lo intersecta con nombre, extensión y categoría.
- Al entrar en Análisis, `useReport` inicia un worker de módulo de Vite. El mensaje contiene el identificador de demo (fecha y letra). El worker regenera las dos capturas deterministas, indexa la unidad, agrupa duplicados, calcula las reglas y compara el crecimiento. El orden de generación coincide con el del explorador porque solo se admiten las dos demos originales de semilla 42. Un proveedor distinto requeriría otro contrato de transporte.
- Se transfieren los buffers de índices `Uint32Array` de los conjuntos. Los metadatos, las diferencias y los grupos de duplicados se copian por clonación estructurada. No se transmite el árbol ni el grafo con referencias al padre. La prueba de carga también genera el árbol dentro del worker a partir del perfil y el número de archivos.
- El estado pasa de preparación a procesamiento con progreso por etapas, después a finalización o error. Cancelar, cambiar de unidad o fecha, o salir de las vistas de análisis termina el worker. Los mensajes tardíos se descartan. El usuario puede reintentar. El informe se reutiliza entre las cuatro vistas mientras sigan montadas.
- La interfaz sigue indexando la pequeña instantánea sintética para poder navegar sin esperar al informe. Las búsquedas, la validación acotada de JSON y la geometría permanecen en el hilo principal. Las pruebas de carga no habilitan la importación de árboles grandes.

## Proveedores

`StorageProvider` admite un `AbortSignal`, notificación de progreso y un contrato opcional `batches` basado en `AsyncIterable`. No existe un lector incremental nativo. `SnapshotStorageProvider` solo valida texto JSON en memoria contra las dos [demostraciones permitidas](DATA_MODEL.md). No hay acceso a discos ni carpetas del equipo. Se mantienen las [restricciones de seguridad](../SECURITY.md).
