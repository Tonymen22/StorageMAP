# Seguridad de StorageMAP

Estas restricciones corporativas siguen vigentes para todos los sprints y colaboradores hasta que el propietario autorice explícitamente modificarlas.

- Trabajar solo en el proyecto autorizado y en las operaciones normales del entorno de desarrollo. Nunca escanear el sistema de archivos anfitrión ni ejecutar diagnósticos o inventarios del equipo.
- No obtener datos reales sobre hardware, discos, usuarios, procesos o aplicaciones instaladas. No acceder a MFT, registro de Windows, WMI ni APIs nativas de almacenamiento.
- No pedir permisos administrativos, cambiar seguridad, firewall o antivirus, ni instalar servicios, drivers o procesos persistentes.
- No instalar Tauri, Rust ni dependencias nativas. Conservar los reemplazos WebAssembly y la exclusión de paquetes opcionales y scripts de instalación. Revisar cambios de dependencias antes de aceptarlos.
- Usar exclusivamente datos ficticios en la aplicación, las pruebas, capturas e informes. No usar datos corporativos. No añadir telemetría, analítica ni transmisión de datos personales.
- Si una operación exige permisos adicionales o una política la bloquea, detenerla e informar al propietario. Nunca eludir controles.

## Revisión

Mantener visible Demo Mode. Comprobar que la aplicación se limita al snapshot sintético en memoria. No incluir secretos en el cliente ni en los artefactos de Pages. Ante un incidente, detener la operación afectada e informar en privado al propietario con una reproducción sintética.
