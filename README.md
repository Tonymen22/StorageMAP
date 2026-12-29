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

## Recorrido del Sprint 01

1. Elegir una unidad ficticia en la barra lateral. **Overview** resume su capacidad y los cinco archivos mayores. **Largest Files** lista todos los archivos de esa unidad.
2. En **Storage Explorer**, abrir una carpeta del mapa y volver con la ruta superior. Alternar **Treemap**, **List** y **Categories** conserva la carpeta y los filtros.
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

Vite genera `dist/` con rutas relativas para GitHub Pages. El [flujo de GitHub Actions](.github/workflows/pages.yml) verifica los PR. Solo publica desde `main` tras una actualización o ejecución manual satisfactoria en esa rama. Los [benchmarks](docs/BENCHMARKS.md) tienen una compilación independiente.

## Licencia y marca pendientes

El repositorio es público y carece de licencia aplicada. MIT es una propuesta pendiente de identificar al titular y obtener su aprobación. La visibilidad pública por sí sola no concede una licencia de reutilización. [Documentación de GitHub sobre licencias](https://docs.github.com/es/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).

**StorageMAP** es un nombre de trabajo. Antes de promocionarlo, revisar los nombres similares y la identidad visual según la [hoja de ruta](docs/ROADMAP.md). La aprobación de este sprint deja ambas decisiones abiertas.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Modelo de datos](docs/DATA_MODEL.md)
- [Diseño, accesibilidad y capturas](docs/DESIGN.md)
- [Mediciones y límites](docs/BENCHMARKS.md)
- [Hoja de ruta](docs/ROADMAP.md)
