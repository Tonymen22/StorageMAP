# StorageMAP

Explorador visual de almacenamiento para Windows en fase de prototipo web. Proyecto independiente de rePLAY.

**Demo Mode** trabaja exclusivamente con datos sintéticos. No lee discos, escanea rutas ni modifica archivos. Ver [restricciones de seguridad](SECURITY.md) e [instrucciones de colaboración](AGENTS.md).

![Overview de la unidad ficticia C](docs/overview.png)

## Inicio local

Usar Node.js 22.13 o posterior de la rama 22 y npm. Desde la raíz del proyecto, ejecutar

```sh
npm ci
npm run dev
```

Abrir la URL local indicada por Vite. Detener con Ctrl+C. Seleccionar Local Disk C (512 GB), Data D (1 TB) o USB Drive E (64 GB). Overview muestra el reparto y los cinco archivos mayores. Storage Explorer permite recorrer directorios. Elegir una categoría filtra File Categories. Largest Files reúne el listado completo. Settings controla el tema y About describe el alcance.

La semilla predeterminada se configura en el constructor de MockStorageProvider en src/main.tsx. Al recargar se restablece la sesión.

## Verificación

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

La compilación genera dist con rutas relativas. Para aplicar Prettier usar `npm run format`. Conservar package-lock.json y .npmrc para reproducir el entorno sin binarios nativos opcionales.

## Publicación en GitHub Pages

Crear o seleccionar el repositorio vacío autorizado StorageMAP. En Settings → Pages → Build and deployment elegir GitHub Actions. Con la URL autorizada, desde este repositorio local ejecutar

```sh
git remote add origin https://github.com/PROPIETARIO/StorageMAP.git
git push -u origin main
```

Sustituir PROPIETARIO por la cuenta correspondiente. El [flujo](.github/workflows/pages.yml) verifica las solicitudes de cambio y publica dist desde main tras superar las comprobaciones. También admite ejecución manual en main. Consultar la URL resultante en el entorno github-pages. Revisar visibilidad y licencia antes de publicar.

## Documentación

- [Arquitectura y transición nativa](docs/ARCHITECTURE.md)
- [Modelo de datos](docs/DATA_MODEL.md)
- [Diseño, temas y capturas](docs/DESIGN.md)
- [Hoja de ruta](docs/ROADMAP.md)

## Licencia

Se propone MIT para revisión del propietario. Pendiente de aprobación y de identificar al titular antes de publicar. No se otorga una licencia por esta propuesta.
