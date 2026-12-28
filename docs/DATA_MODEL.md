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
