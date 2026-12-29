# Diseño y accesibilidad

Storage Explorer abre el mapa de la unidad ficticia C. En escritorio, la barra lateral reúne las secciones y las unidades con su ocupación. La barra superior muestra la ruta, Demo Mode y el tema. El panel derecho resume la carpeta o muestra el nombre completo, ruta, categoría, tamaños y fecha del archivo seleccionado.

El mapa asigna área según bytes ocupados. El color de una carpeta sigue a su hijo de mayor tamaño conocido. Las subdivisiones tenues anticipan su contenido, omitiendo niveles de hijo único y agrupando la cola cuando hay más de 24 bloques internos. Pulsar la carpeta abre el siguiente nivel real. Las etiquetas se acortan o se ocultan al faltar espacio. El foco y el puntero muestran nombre, ruta, tamaño y porcentaje.

El anillo de Overview usa como denominador la capacidad de la unidad y deja libre el tramo gris. En Categories el denominador es el total asignado del resultado. La leyenda permite filtrar. Los nombres y valores complementan los colores para poder interpretar los datos sin distinguir la paleta.

## Adaptación y teclado

- Los tokens de `src/ui/style.css` definen las superficies, el texto y las ocho categorías en ambos temas. Se prioriza Segoe UI Variable y se utilizan iconos Lucide.
- Hasta 980 px, la navegación se abre en un diálogo. Hasta 760 px, los detalles pasan debajo del contenido y la fecha se consulta en el panel. La ruta admite desplazamiento horizontal.
- Tab y Mayús+Tab recorren los controles. Enter o Espacio activan botones. En la lista, ↑ y ↓ mueven el foco, Inicio y Fin saltan a los extremos y Re Pág o Av Pág avanzan por grupos.
- `/` enfoca la búsqueda fuera de los campos sin modificadores. Escape limpia la búsqueda o cierra la ayuda del mapa. El tema respeta `prefers-reduced-motion`.
- La lista usa posición y tamaño del conjunto para tecnologías de asistencia. Un estado anuncia cambios en resultados y selección. Los botones del mapa exponen ruta, tamaño y porcentaje. Falta validar con lectores de pantalla reales.

## Capturas con datos ficticios

[Mapa claro](explorer.png) · [Mapa oscuro](dark.png) · [Lista y detalles](list.png) · [Categorías](categories.png) · [Resumen](overview.png) · [Móvil](mobile.png)

## Vistas del Sprint 02

La barra lateral agrupa las cuatro vistas de análisis. Cada una muestra la fecha de referencia, el estado del informe y una opción de repetir el análisis. La selección de duplicados vive en memoria y se restablece al cambiar de unidad o instantánea.

- [Insights](insights.png) muestra las reglas y el total único. Cada hallazgo abre la lista filtrada. El panel lateral contextualiza las concentraciones de espacio.
- [Duplicate Finder](duplicates.png) permite comparar rutas y marcar copias. Un aviso accesible aparece al seleccionar todas las de un grupo.
- [File Age](file-age.png) representa la proporción del espacio usado y permite abrir cada intervalo.
- [Snapshots en tema oscuro](snapshots.png) compara ambas capturas y permite intercambiar el JSON por texto, sin selectores de archivos.
- [Sunburst](sunburst.png) usa `partition` de D3. El ángulo representa los bytes conocidos y cada anillo corresponde a un nivel. Se muestran hasta 60 sectores iniciales y un presupuesto de 90 por cada uno de los dos niveles siguientes. Los grupos agregados conservan el peso de la cola y abren la lista. Foco y puntero muestran la ruta, tamaño y porcentaje. Enter y Espacio activan el sector. La lista comparte filtros y selección e incluye los ceros y tamaños desconocidos.
- [Insights en móvil](insights-mobile.png) apila el resumen bajo las reglas. El color se acompaña de texto, recuentos y valores.
