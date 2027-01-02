# Arquitectura de FRAME

Esta página distingue lo que ejecuta el prototipo de lo que está diseñado para una fase posterior. La presencia de una migración o una variable de entorno no implica que el servicio esté conectado.

![Diagrama de arquitectura: prototipo local y servicios previstos](architecture.svg)

## Prototipo ejecutable hoy

Next.js App Router + TypeScript y React; React Three Fiber (R3F) coordina Three.js dentro del navegador. Los archivos CSS Modules y las variables globales definen el sistema visual. La colección inicial de 64 obras está incluida en el repositorio; la búsqueda de museos usa rutas de servidor con respaldo local.

| Capa | Responsabilidad | Implementación |
| --- | --- | --- |
| Rutas | Entrada Atrio, portada original, visita, catálogo, explicación del futuro estudio | [src/app](../src/app) |
| Orquestación | Fases del Atrio, selección de puerta, navegación e interacción de visita | [HubShell.tsx](../src/components/hub/HubShell.tsx), [ExhibitionShell.tsx](../src/components/exhibition/ExhibitionShell.tsx) |
| Modelo puro | Direcciones cardinales, geometría, temas, encuadres de cámara y estado | [hubSpace.ts](../src/data/hubSpace.ts), [hubCamera.ts](../src/data/hubCamera.ts), [hubBays.ts](../src/data/hubBays.ts), [hubThemes.ts](../src/data/hubThemes.ts), [hubState.ts](../src/data/hubState.ts), [terracotta.ts](../src/data/terracotta.ts) |
| Render 3D | Arquitectura procedural, cámara, materiales, texturas y cuadros | [hub/scene](../src/components/hub/scene), [exhibition/scene](../src/components/exhibition/scene) |
| Alternativas HTML/SVG | Catálogo, fichas, vista de lectura y respaldo espacial | [HubFallback.tsx](../src/components/hub/HubFallback.tsx), [FallbackScene.tsx](../src/components/exhibition/FallbackScene.tsx), [ReadingView.tsx](../src/components/exhibition/ReadingView.tsx) |
| Datos estáticos | 64 obras del Met y Cleveland con ficha, dimensiones, selección y orden | [works.ts](../src/data/works.ts), [exhibitions.ts](../src/data/exhibitions.ts), [public/art](../public/art) |

El Atrio no utiliza navegación libre de videojuego. Un modelo común de estado controla apertura, habitación, giros y viaje por pasaje. El motor presenta posiciones permitidas de cámara y evita entregar el control a un giro arbitrario. Las selecciones de descubrimiento se construyen de forma determinista sobre datos locales; las fichas y los enlaces de origen son HTML, no texto inaccesible dibujado dentro del canvas. En los pasajes, una estación 0 ofrece la perspectiva axial; las estaciones 1 a N corresponden a obras reales. La cámara combina el giro y desplazamiento en una línea temporal continua, desde la pose actual y con un encuadre que reserva espacio para la ficha. Si cambia el tamaño de pantalla durante el viaje, recalcula el destino desde la pose real. 27 nervaduras de cola y niebla extienden visualmente el corredor más allá de las diez obras únicas. El recorrido Terracota es una experiencia independiente con estaciones y parámetros de URL.

Las cámaras y geometría comparten utilidades puras para pruebas sin navegador. El lienzo 3D de la visita se carga en cliente y tiene alternativa al perder WebGL; no significa que todo dispositivo soporte 3D ni que el fallback sea una réplica visual exacta.

## Arquitectura de servicios

El adaptador de catálogo y proxy de imágenes están implementados; la sesión, persistencia y publicación siguen previstos.

Mantener una única aplicación Next.js, separando el dominio espacial de los futuros adaptadores de catálogo y persistencia:

- **Route Handlers de servidor:** buscar/normalizar metadatos de proveedor; validar peticiones de edición/publicación; controlar paginación, tiempos de espera, caché y errores.
- **Met Collection API y Cleveland Open Access:** fuentes implementadas; licencia explícita, dimensiones reales, créditos, caché con límites y respaldo local. Art Institute y Rijksmuseum se evaluaron; no se habilitan hasta comprobar disponibilidad de imágenes.
- **Supabase Auth + PostgreSQL:** establecer sesión del curador, aplicar RLS a sus borradores y resolver la lectura pública desde snapshots. Usar roles de usuario para operaciones normales; no publicar secretos. El SQL es todavía una propuesta.
- **Deploy:** compilación estática y futura ejecución de rutas de servidor en un hosting compatible con Next.js, por ejemplo Vercel. No se ha configurado ni publicado un entorno productivo.
- **CI:** instalación reproducible con npm ci, TypeScript, suites offline de cámara y Atrio, y build. Esta verificación no mide fluidez ni equivale a una auditoría UX.

### Flujo de datos cuando exista persistencia

1. Un visitante solicita una exposición pública y el servidor obtiene la instantánea publicada seleccionada.
2. Un curador autenticado busca una obra permitida; el servidor normaliza metadatos del museo y valida el permiso antes de confirmar la selección.
3. El curador modifica únicamente su borrador (titular, salas, orden), previsualiza con el mismo motor y solicita la publicación.
4. La publicación crea una copia JSON de contenido ordenado y actualiza el estado transaccionalmente; la visita se genera con ese contenido.

No se incorporan claves o credenciales de servicios. La autorización real debe probarse con usuarios diferentes, roles anónimos, peticiones manipuladas y escenarios de concurrencia antes de conectar la UI.

## Verificación

La [CI](../.github/workflows/ci.yml) ejecuta las suites de cámara, Atrio y catálogo y las comprobaciones de compilación. Los scripts [test-camera.cjs](../scripts/test-camera.cjs) y [test-hub.cjs](../scripts/test-hub.cjs) no consultan redes remotas ni requieren credenciales. La comprobación de Chrome/WebGL, móvil, tacto, pérdida de contexto, reducción de movimiento y teclado sigue siendo una etapa separada.

[Producto](PRODUCT.md) · [Modelo de datos](DATA_MODEL.md) · [Decisiones](DECISIONS.md)
