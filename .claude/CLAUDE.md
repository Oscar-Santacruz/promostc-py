# promosTC

Reglas de datos y cómo actualizar una promo: `README.md`.

## Causa de raíz y rendimiento

Regla de Oscar para todos sus sistemas (01/01/2027), con sus palabras:

> Haz lo difícil y correcto. Rechaza las soluciones provisionales, acepta el dolor y corrige las causas de raíz. El almacenamiento en caché, los tiempos de espera, los límites y los topes son muletas hasta que el código sea rápido.
>
> Lleva las cosas al límite de lo físicamente posible. En las rutas críticas y a escala, nunca aceptes el primer resultado que funcione. Calcula los límites del hardware en ancho de banda, ciclos, núcleos o tiempo por fotograma, itera intensamente hasta acercarte a ellos y conserva solo las mejoras medidas. Mantén sencillas las correcciones de errores que no afectan al rendimiento.

Aclaración (la agregó Claude, no la dijo Oscar): «muletas» son las que tapan código lento. Los límites de seguridad, de gasto y de tasa y los timeouts contra servicios de afuera no se sacan por esta regla. Medir e iterar a fondo va solo en rutas críticas y a escala.
