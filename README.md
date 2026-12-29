# StorageMAP

Prototipo web de un explorador visual de almacenamiento para Windows. Proyecto independiente de rePLAY.

**Demo Mode** usa una instantánea ficticia en memoria. La aplicación no lee discos, escanea rutas, modifica archivos ni transmite datos de análisis. Consultar [seguridad](SECURITY.md) e [instrucciones de colaboración](AGENTS.md).

![Mapa proporcional de Local Disk C con datos sintéticos](docs/explorer.png)

## Inicio local

Usar Node.js 22.13 o posterior de la rama 22 y npm. Conservar `.npmrc` y `package-lock.json` para omitir scripts de instalación y dependencias opcionales, y mantener las sustituciones WebAssembly.

```sh
npm ci
npm run dev
```

Abrir la URL de Vite. Para detenerlo, pulsar Ctrl+C. Al recargar se restablece la sesión.

## Sprint 02 · Storage Intelligence

![Hallazgos del análisis en la unidad sintética C](docs/insights.png)

- **Insights** explica nueve reglas. Abrir una fila filtra el explorador. El resumen cuenta una vez cada archivo candidato y excluye los archivos de sistema. Los tamaños indican ocupación, sin promesa de recuperación.
- **Duplicate Finder** compara rutas, fechas y hashes ficticios por unidad. Marcar copias permite revisarlas y sumar su tamaño. Se avisa al seleccionar todas. Ningún botón elimina archivos.
- **File Age** agrupa por última modificación relativa a la captura. Pulsar un rango abre sus archivos.
- **Snapshots** compara el 1 de enero y el 1 de abril de 2025. Activar una fecha cambia la demo. Usar **Export snapshot** para obtener el JSON en el cuadro de texto, copiarlo y usar **Import demo** para restaurarlo. Solo se admiten las dos capturas del proyecto. No pegar información real.
- **Sunburst** añade una vista radial navegable al explorador. La lista permite consultar también los tamaños desconocidos y los ceros.

[Capturas y navegación](docs/DESIGN.md) · [Reglas y límites](docs/DATA_MODEL.md) · [Rendimiento](docs/BENCHMARKS.md)

## Exploración

1. Elegir una unidad ficticia en la barra lateral. **Overview** resume su capacidad y los cinco archivos mayores. **Largest Files** lista todos los archivos de esa unidad.
2. En **Storage Explorer**, abrir una carpeta del mapa y volver con la ruta superior. Alternar **Treemap**, **List**, **Sunburst** y **Categories** conserva la carpeta y los filtros.
3. Buscar en la carpeta actual y sus descendientes. Probar `Orbit` o `日本語`. Categoría y extensión restringen la búsqueda a archivos. Elegir un orden de tamaño o fecha abre la lista.
4. Seleccionar un archivo para consultar los detalles. **Show in folder** abre su ubicación y lo resalta. Entrar a una carpeta o cambiar de unidad limpia la búsqueda y los filtros.
5. Usar **List** para consultar también entradas sin área, incluidos los archivos de cero bytes. **Settings** cambia el tema de la sesión. **About** explica los atajos.

`/` enfoca la búsqueda fuera de los campos. Escape la limpia o cierra la ayuda emergente. Tab y Mayús+Tab recorren los controles. Enter o Espacio los activan. En la lista, usar ↑, ↓, Inicio, Fin, Re Pág y Av Pág.

## Verificación y publicación

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Vite genera `dist/` con rutas relativas para GitHub Pages. Mantener **Settings → Pages → Source → GitHub Actions** para servir la compilación y evitar que la raíz de la rama publique TypeScript sin transformar. El [flujo de GitHub Actions](.github/workflows/pages.yml) verifica los PR. Solo publica desde `main` tras una actualización o ejecución manual satisfactoria en esa rama. Los [benchmarks](docs/BENCHMARKS.md) tienen una compilación independiente.

## Licencia y marca pendientes

El repositorio es público y carece de licencia aplicada. MIT es una propuesta pendiente de identificar al titular y obtener su aprobación. La visibilidad pública por sí sola no concede una licencia de reutilización. [Documentación de GitHub sobre licencias](https://docs.github.com/es/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).

**StorageMAP** es un nombre de trabajo. Antes de promocionarlo, revisar los nombres similares y la identidad visual según la [hoja de ruta](docs/ROADMAP.md). La aprobación de este sprint deja ambas decisiones abiertas.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Modelo de datos](docs/DATA_MODEL.md)
- [Diseño, accesibilidad y capturas](docs/DESIGN.md)
- [Mediciones y límites](docs/BENCHMARKS.md)
- [Hoja de ruta](docs/ROADMAP.md)
