# Diseño de StorageMAP

La vista de escritorio mantiene navegación y unidades a la izquierda. El selector superior sigue disponible en pantallas pequeñas. Por debajo de 941 px la navegación pasa arriba y hasta 700 px la lista apila ubicación y nombre.

Los tokens de src/ui/style.css controlan fondo, superficie, texto, borde, selección y acento. La clase dark cambia la paleta durante la sesión. La fuente prioriza Segoe UI Variable, Segoe UI y system-ui. Los iconos provienen de Lucide.

El anillo muestra la fracción de la capacidad asignada a cada categoría y reserva el gris claro para el espacio libre. Aplicaciones usa azul, juegos violeta, sistema rosa, vídeos naranja, imágenes amarillo, documentos verde, descargas turquesa y otros gris azulado. La leyenda incluye texto y tamaño, permite filtrar y comparte el orden de colores con la lista.

Usar Tab y Mayús+Tab para mover el foco, Enter o Espacio para activar botones y flechas en el selector. Mantener contornos visibles y respetar la preferencia de movimiento reducido. Revisar [tema claro](overview.png), [oscuro](dark.png) y [móvil](mobile.png).
