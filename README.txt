URDM — SISTEMA LIMPIO V1 FINAL

Esta versión se reconstruyó desde cero. No utiliza el código de las versiones anteriores.

REQUISITOS:
- Mobile first.
- Pantalla inicial con 3 cards.
- Recurso Humano.
- Parte Administrativo.
- Personal por Dependencia.
- Conexión con Google Sheets.
- Total oficial = Servicio Efectivo + Pasiva + Disponibilidad.
- Situaciones administrativas detectadas automáticamente.
- Dependencias detectadas automáticamente.
- Pistola, Chaleco y Byrna.
- Placa PNG 1920x1080 (16:9).
- Vista previa flotante.
- Cerrar vista previa con X, clic fuera o ESC.
- Descargar PNG.
- Compartir PNG.

CONEXIÓN:
1. Abrir Apps Script.
2. Reemplazar el código por Codigo.gs.
3. Guardar.
4. Implementar como aplicación web.
5. Crear una NUEVA versión de la implementación.
6. Ejecutar como tu cuenta.
7. Dar acceso según corresponda.
8. La URL de la implementación está en app.js.

IMPORTANTE:
El total no se obtiene contando filas de la hoja. Se obtiene exclusivamente de:
SERVICIO EFECTIVO + PASIVA + DISPONIBILIDAD.
Esto evita que registros adicionales de la planilla inflen el total.

V2 - BOTONES FUNCIONALES
- Navegación de módulos mediante enlaces hash: funciona aunque el evento JS todavía no se haya inicializado.
- Vista previa, cerrar, descargar y compartir están expuestos como funciones globales y asignados mediante onclick.
- Los iconos usados por la placa están embebidos en app.js, evitando fallos por rutas locales.
- PNG de placa: 1920x1080 (16:9).
- Conteo oficial: Servicio Efectivo + Pasiva + Disponibilidad.

V3 — AZUL Y BLANCO + ESCUDO + BOTONES VISIBLES
- Sistema general en azul y blanco.
- Verde/rojo/dorado se conservan únicamente como resaltado de información.
- Se incorpora el escudo de Policía de la Provincia de Córdoba proporcionado por el usuario.
- El escudo queda integrado en la placa, sin iconos decorativos adicionales.
- La vista previa tiene barra inferior sticky con DESCARGAR PNG y COMPARTIR siempre visibles.
- La placa se genera en 1920x1080 (16:9).
- Tarea no operativa usa "EFECTIVOS", no "PERSONAL".

V4
- Usa el archivo exacto del escudo proporcionado por el usuario.
- Escudo visible en la cabecera del sistema y en la placa 16:9.
- Números de Situación Administrativa y Personal por Dependencia reducidos.
- Se mantiene azul/blanco y colores de acento solo para resaltar información.
