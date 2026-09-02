URDM MINAS - SISTEMA SEPARADO MOBILE FIRST

Estructura:
- login.html / login.js / login.css
- menu.html / menu.js / menu.css
- personal.html / personal.js / personal.css
- numerica.html / numerica.js / numerica.css
- dependencia.html / dependencia.js / dependencia.css
- administrativo.html / administrativo.js / administrativo.css
- flota.html / flota.js / flota.css
- estadistica.html / estadistica.js / estadistica.css
- auth.js / common.css
- assets/
- pordependencia.gs

NUMERICA:
El archivo numerica.js se conserva sin modificar respecto de la versión base entregada.
No se modificaron sus URLs ni su lógica.

PERSONAL:
El módulo Personal por Dependencia utiliza el GS PERSONAL indicado en dependencia.js.
El GS lee la hoja GENERAL y la hoja ORDEN_DEPENDENCIAS.

ORDEN_DEPENDENCIAS:
Columna A = ORDEN
Columna B = DEPENDENCIA
Las dependencias no configuradas aparecen al final automáticamente.

Exportación:
- Excel: exporta la selección actual; GENERAL exporta todo agrupado.
- PDF: abre la vista de impresión del listado actual para guardar como PDF.

Mobile First:
Todos los módulos fueron dimensionados primero para pantalla móvil y luego adaptados a tablet/escritorio.

V4: ajustes visuales Mobile First; cards Personal/Principal unificadas, navegación Volver visible, usuario sin recorte y Numérica reajustada solo mediante CSS.
