# Arquitectura

El punto de composición en `src/main.tsx` obtiene una única instantánea asíncrona de MockStorageProvider e inyecta el resultado en React. Un fallo de carga muestra un aviso. La aplicación funciona en memoria sin backend, cuentas, persistencia ni llamadas externas de análisis.

| Módulo         | Responsabilidad                                                                |
| -------------- | ------------------------------------------------------------------------------ |
| domain         | Contrato StorageProvider.snapshot() y tipos de la instantánea                  |
| providers      | Generar árboles Windows ficticios con semilla                                  |
| engine         | Sumar bytes, recorrer el árbol, agrupar y ordenar archivos, formatear unidades |
| state          | useWorkspace mantiene unidad, vista, ruta, filtro y tema                       |
| visualizations | Representar el resultado del análisis mediante SVG                             |
| ui             | Navegación y presentación en React                                             |

El estado pertenece a una sola raíz. Si varias ramas necesitan suscripciones independientes se podrá introducir Zustand. El anillo solo necesita arcos proporcionales. Para jerarquías futuras se evaluará d3-hierarchy de forma aislada. Vite utiliza esbuild-wasm y Rollup WASM mediante overrides de npm para evitar binarios nativos.

## Evolución propuesta

- SnapshotStorageProvider validaría instantáneas serializadas con versión de esquema.
- BrowserStorageProvider podría adaptar una selección explícita del navegador.
- NativeStorageProvider podría convertir respuestas de comandos Tauri a Snapshot. En Windows, Rust se ocuparía del acceso autorizado, límites, errores y cancelación. El contrato asíncrono evita exponer IPC a los componentes.

Ninguno de esos tres proveedores existe actualmente. Cualquier acceso real o instalación nativa exige revisar las restricciones con el propietario. Antes de escalar a millones de entradas habrá que medir con árboles sintéticos y evaluar paginación, cálculo incremental y virtualización.
