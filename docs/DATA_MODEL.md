# Modelo de datos

Snapshot agrupa la fecha de captura y varias unidades. Cada Drive tiene letra, nombre, capacidad y un directorio raíz. Directory contiene entradas discriminadas por kind. El clasificador deriva para cada archivo una de ocho categorías mutuamente excluyentes. Las fechas son cadenas ISO 8601 UTC. Un valor null indica un dato desconocido, distinto del cero conocido.

| Campo          | Significado                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------- |
| logicalBytes   | Longitud del contenido                                                                       |
| allocatedBytes | Espacio ocupado en almacenamiento. Puede variar por bloques, compresión o archivos dispersos |
| capacityBytes  | Capacidad total de la unidad, independiente de su contenido                                  |

Los bytes son enteros no negativos dentro del rango seguro de JavaScript. La demo iguala tamaño lógico y asignado por archivo. Cada directorio suma por separado los dos campos de sus hijos. Si falta un sumando, el agregado correspondiente es desconocido. El uso es la asignación de la raíz. El espacio disponible se obtiene restando el uso a la capacidad. Un resultado negativo genera un error. La demo omite metadatos del volumen y enlaces físicos compartidos.

La presentación usa unidades decimales (1 GB equivale a 10⁹ bytes) y redondea a una décima como máximo. Los porcentajes se calculan antes del redondeo.

MockStorageProvider(42) usa una secuencia congruencial de 32 bits, fechas relativas a cada captura y presupuestos por carpeta. La semilla cambia fechas y reparto entre archivos. El último archivo recibe el resto exacto. El segundo argumento true genera unidades vacías. Las pruebas cubren también una ruta anidada con nombre Unicode largo y longitud cero.

## Identidad y consultas del Sprint 01

- Cada entrada tiene un `id` de solo lectura. En la demo, los directorios usan la unidad y su ruta jerárquica. Los archivos usan la unidad, el índice de carpeta y el ordinal de generación. Son estables al cambiar de vista, ordenar, filtrar o repetir la instantánea. No representan una identidad persistente entre movimientos reales.
- La fecha de una carpeta simulada es la fecha conocida más reciente de sus descendientes, o `null` si ninguna está disponible. Los valores desconocidos se ordenan al final en ambos sentidos. Los empates conservan el orden de recorrido.
- Para mostrar ocho categorías desde el primer nivel, Videos, Pictures y Downloads cuelgan de la raíz ficticia. El ejemplo Unicode sigue en `C:\Users\Demo\Documents\`.
- `NodeInfo` referencia la entrada, su padre, la ruta contenedora, sus hijos y el intervalo semiabierto `[start, end)` del índice en preorden. Las referencias al padre pertenecen al análisis, fuera del contrato serializable de la instantánea.
- La consulta normaliza a Unicode NFC y minúsculas. La extensión es el sufijo después del último punto, salvo un punto inicial sin sufijo adicional. Los filtros se combinan por intersección. La lista conserva todas las coincidencias. Si una carpeta y su contenido coinciden, los gráficos cuentan una sola vez el subárbol.
- El mapa calcula el porcentaje respecto de la suma de las entradas representadas con asignación positiva conocida. Los ceros y los valores desconocidos siguen en la lista. Las categorías suman archivos según su tipo. Una categoría con datos incompletos conserva el valor desconocido y el anillo evita calcular porcentajes sobre un total incierto.

## Clasificación y etiquetas del Sprint 02

En `engine/classify.ts` gana la primera coincidencia. Se normalizan la ruta y la extensión a minúsculas.

1. **System** por indicador de sistema, carpeta Windows o extensión SYS.
2. **Downloads** por carpeta Downloads.
3. **Games** por carpeta Games o extensión PAK.
4. **Applications** por carpeta Program Files o extensiones EXE, MSI, DLL o BUNDLE.
5. **Images** por MIME de imagen o PNG, JPG, JPEG, TIFF o WEBP.
6. **Videos** por MIME de vídeo o MP4, MOV o MKV.
7. **Documents** por nombre README con o sin extensión o por TXT, PDF, DOCX o XLSX.
8. **Other** como respaldo.

La clasificación ordenada permite añadir reglas en un único módulo. Los campos opcionales `system` y `mime` pertenecen al contrato de análisis. La exportación v1 solo admite los campos que emiten las dos demos.

| Hallazgo           | Criterio                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Duplicados         | Mismo hash sintético explícito no vacío y mismo tamaño lógico conocido dentro de la unidad |
| Descargas antiguas | Categoría Downloads y más de 90 días                                                       |
| Temporales         | Extensiones TMP, TEMP o prefijo `~$`                                                       |
| Instaladores       | MSI, MSIX o ejecutable con setup o install en el nombre                                    |
| Imágenes de disco  | ISO                                                                                        |
| Comprimidos        | ZIP, 7Z, RAR, GZ o TAR                                                                     |
| Grandes            | Al menos 5 GB decimales asignados                                                          |
| Antiguos           | Más de 365 días                                                                            |
| Concentración      | Carpetas de primer nivel con al menos el 20 % de los bytes usados de la unidad             |

Los ocho primeros conjuntos excluyen System. Su unión por índice determina el total de revisión sin repeticiones. Las concentraciones son contexto y no se suman. Un temporal de más de 30 días se señala como candidato de menor riesgo solo tras comprobar su uso. No se ofrecen operaciones de eliminación.

El buscador compara grupos mediante hashes inventados. Por ejemplo, `Portrait.jpg` aparece con el mismo nombre y tamaño pero hashes distintos, mientras que `Coastline.mp4` y su copia sí comparten contenido sintético. Marcar copias para revisión suma sus bytes asignados. En Windows, varios enlaces físicos pueden compartir la misma asignación y borrar una referencia podría no liberar nada. Las cifras no predicen espacio recuperable.

La antigüedad usa días completos de 86.400 segundos entre modificación y captura UTC. Los intervalos son 0–30, 31–90, 91–180, 181–365, 366–730 y más de 730 días. Las fechas ausentes, inválidas o posteriores a la referencia se agrupan como desconocidas. La modificación no informa del último acceso.

## Instantáneas de demostración

El [esquema JSON v1](snapshot-v1.schema.json) describe el sobre con `schemaVersion`, `source` y `snapshot`. Antes de analizar el JSON se admiten hasta 512.000 bytes UTF-8. El proveedor comprueba como máximo 24 niveles de estructura y 3.000 identificadores únicos. Compara recursivamente tipos, campos, tamaños enteros seguros, sumas, fechas, rutas, orden de entradas y hashes con el ejemplar generado para esa fecha. Un documento que solo cumpla el esquema no basta. Se devuelve el objeto regenerado y se descartan los objetos importados. Un error conserva la demo activa.

Las dos fechas son 2025-01-01 y 2025-04-01. El crecimiento por carpeta raíz y por categoría resta enero de abril en la misma unidad, antes del redondeo. Una clave ausente aporta cero. Un tamaño desconocido produce una diferencia desconocida. La comparación por nombre de carpeta no identifica renombrados.
