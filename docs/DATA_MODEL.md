# Modelo de datos

Snapshot agrupa la fecha de captura y varias unidades. Cada Drive tiene letra, nombre, capacidad y un directorio raíz. Directory contiene entradas discriminadas por kind. FileEntry añade una de ocho categorías mutuamente excluyentes. Las fechas son cadenas ISO 8601 UTC. Un valor null indica un dato desconocido, distinto del cero conocido.

| Campo          | Significado                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------- |
| logicalBytes   | Longitud del contenido                                                                       |
| allocatedBytes | Espacio ocupado en almacenamiento. Puede variar por bloques, compresión o archivos dispersos |
| capacityBytes  | Capacidad total de la unidad, independiente de su contenido                                  |

Los bytes son enteros no negativos dentro del rango seguro de JavaScript. La demo iguala tamaño lógico y asignado por archivo. Cada directorio suma por separado los dos campos de sus hijos. Si falta un sumando, el agregado correspondiente es desconocido. El uso es la asignación de la raíz. El espacio disponible se obtiene restando el uso a la capacidad. Un resultado negativo genera un error. La demo omite metadatos del volumen y enlaces físicos compartidos.

La presentación usa unidades decimales (1 GB equivale a 10⁹ bytes) y redondea a una décima como máximo. Los porcentajes se calculan antes del redondeo.

MockStorageProvider(42) usa una secuencia congruencial de 32 bits, fechas ancladas en marzo de 2025 y presupuestos fijos por categoría. La semilla cambia fechas y reparto entre archivos. El último archivo recibe el resto exacto. El segundo argumento true genera unidades vacías. Las pruebas cubren también una ruta anidada con nombre Unicode largo y longitud cero.

## Identidad y consultas del Sprint 01

- Cada entrada tiene un `id` de solo lectura. En la demo, los directorios usan la unidad y su ruta jerárquica. Los archivos usan la unidad, el índice de categoría y el ordinal de generación. Son estables al cambiar de vista, ordenar, filtrar o repetir la instantánea. No representan una identidad persistente entre movimientos reales.
- La fecha de una carpeta simulada es la fecha conocida más reciente de sus descendientes, o `null` si ninguna está disponible. Los valores desconocidos se ordenan al final en ambos sentidos. Los empates conservan el orden de recorrido.
- Para mostrar ocho categorías desde el primer nivel, Videos, Pictures y Downloads cuelgan de la raíz ficticia. El ejemplo Unicode sigue en `C:\Users\Demo\Documents\`.
- `NodeInfo` referencia la entrada, su padre, la ruta contenedora, sus hijos y el intervalo semiabierto `[start, end)` del índice en preorden. Las referencias al padre pertenecen al análisis, fuera del contrato serializable de la instantánea.
- La consulta normaliza a Unicode NFC y minúsculas. La extensión es el sufijo después del último punto, salvo un punto inicial sin sufijo adicional. Los filtros se combinan por intersección. La lista conserva todas las coincidencias. Si una carpeta y su contenido coinciden, los gráficos cuentan una sola vez el subárbol.
- El mapa calcula el porcentaje respecto de la suma de las entradas representadas con asignación positiva conocida. Los ceros y los valores desconocidos siguen en la lista. Las categorías suman archivos según su tipo. Una categoría con datos incompletos conserva el valor desconocido y el anillo evita calcular porcentajes sobre un total incierto.
