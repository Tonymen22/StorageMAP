# Arquitectura del explorador

`src/main.tsx` carga una única instantánea asíncrona de `MockStorageProvider` y la entrega a React. Un error de carga muestra un aviso. La aplicación funciona en memoria sin backend, cuentas, persistencia ni telemetría.

| Módulo         | Responsabilidad                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| domain         | Contrato de lectura `StorageProvider.snapshot(): Promise<Snapshot>`, tipos discriminados e identidad |
| providers      | Generación determinista de árboles ficticios y del escenario sintético de carga                      |
| engine/analyze | Validación de capacidad, agregación, índice en preorden y contrato de salida `Analysis`              |
| engine/explore | Consulta del subárbol, eliminación de solapamientos para los gráficos y comparación de filas         |
| engine/layout  | Agrupación por peso y cálculo de rectángulos con `d3-hierarchy`                                      |
| state          | `useWorkspace` comparte unidad, carpeta, selección, filtros, orden, modo y tema                      |
| visualizations | Mapa adaptable y anillo SVG                                                                          |
| ui             | Controles, detalles, alternativa textual y ventana de filas                                          |

## Coste y ciclo de vida

La identidad de la unidad controla la memoización de `analyze`. Cada nodo conoce su padre y los límites del subárbol, por lo que buscar en una carpeta recorre solo su intervalo. El resultado se memoriza por carpeta, filtros y alcance. Cambiar de tema o seleccionar un archivo conserva el análisis y los resultados. La lista se ordena cuando resulta necesaria. Largest Files sin filtros reutiliza el orden descendente ya calculado.

La consulta y agrupación recorren como máximo el subárbol completo. Ordenar los archivos o seleccionar los bloques mayores mediante ordenación cuesta O(n log n). El índice conserva las rutas en memoria. El cálculo es síncrono y puede bloquear la interfaz en escenarios grandes. [Mediciones y límites](BENCHMARKS.md).

`d3-hierarchy` es la única nueva dependencia de ejecución. `treemapBinary` reparte el área sin redondear ni imponer dimensiones mínimas. `ResizeObserver` actualiza la geometría al cambiar el contenedor. La interfaz monta hasta 150 botones de mapa y 40 filas de lista. Vitest usa jsdom solo en desarrollo para verificar las interacciones. Vite mantiene esbuild y Rollup en WebAssembly.

## Evolución

Los proveedores futuros podrían devolver instantáneas versionadas y el motor podría construir `Analysis` de forma incremental. Antes de admitir otras fuentes habrá que definir límites, errores y cancelación. No hay proveedor de archivos locales, puente nativo ni escaneo. Cualquier cambio de ese alcance requiere autorización del propietario según [SECURITY.md](../SECURITY.md).
