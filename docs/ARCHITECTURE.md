# Arquitectura de FRAME

Esta página distingue lo que ejecuta el prototipo de lo que está diseñado para una fase posterior. La presencia de una migración o una variable de entorno no implica que el servicio esté conectado.

![Diagrama de arquitectura: prototipo local y servicios previstos](architecture.svg)

## Prototipo ejecutable hoy

Next.js App Router + TypeScript y React; React Three Fiber (R3F) coordina Three.js dentro del navegador. Los archivos CSS Modules y las variables globales definen el sistema visual. La colección inicial de 64 obras está incluida en el repositorio; la búsqueda de museos usa rutas de servidor con respaldo local.

| Capa | Responsabilidad | Implementación |
| --- | --- | --- |
| Rutas | Entrada Atrio, portada original, visita, catálogo y taller local del Estudio | [src/app](../src/app) |
| Orquestación | Fases del Atrio, selección de puerta, navegación e interacción de visita; editor local del Estudio | [HubShell.tsx](../src/components/hub/HubShell.tsx), [ExhibitionShell.tsx](../src/components/exhibition/ExhibitionShell.tsx), [StudioShell.tsx](../src/components/studio/StudioShell.tsx) |
| Modelo puro | Direcciones cardinales, geometría, temas, encuadres de cámara, estado y borrador local versionado | [hubSpace.ts](../src/data/hubSpace.ts), [hubCamera.ts](../src/data/hubCamera.ts), [hubBays.ts](../src/data/hubBays.ts), [hubThemes.ts](../src/data/hubThemes.ts), [hubState.ts](../src/data/hubState.ts), [studioDraft.ts](../src/data/studioDraft.ts), [terracotta.ts](../src/data/terracotta.ts) |
| Render 3D | Arquitectura procedural, cámara, materiales, texturas y cuadros | [hub/scene](../src/components/hub/scene), [exhibition/scene](../src/components/exhibition/scene) |
| Alternativas HTML/SVG | Catálogo, fichas, vista de lectura y respaldo espacial | [HubFallback.tsx](../src/components/hub/HubFallback.tsx), [FallbackScene.tsx](../src/components/exhibition/FallbackScene.tsx), [ReadingView.tsx](../src/components/exhibition/ReadingView.tsx) |
| Datos estáticos | 64 obras del Met y Cleveland con ficha, dimensiones, selección y orden | [works.ts](../src/data/works.ts), [exhibitions.ts](../src/data/exhibitions.ts), [public/art](../public/art) |

El Atrio no utiliza navegación libre de videojuego. Un modelo común de estado controla apertura, habitación, giros y viaje por pasaje. El motor presenta posiciones permitidas de cámara y evita entregar el control a un giro arbitrario. Las selecciones de descubrimiento se construyen de forma determinista sobre datos locales; las fichas y los enlaces de origen son HTML, no texto inaccesible dibujado dentro del canvas. En los pasajes, una estación 0 ofrece la perspectiva axial; las estaciones 1 a N corresponden a obras reales. La cámara combina el giro y desplazamiento en una línea temporal continua, desde la pose actual y con un encuadre que reserva espacio para la ficha. Si cambia el tamaño de pantalla durante el viaje, recalcula el destino desde la pose real. 27 nervaduras de cola y niebla extienden visualmente el corredor más allá de las diez obras únicas. El recorrido Terracota es una experiencia independiente con estaciones y parámetros de URL.

Las cámaras y geometría comparten utilidades puras para pruebas sin navegador. El lienzo 3D de la visita se carga en cliente y tiene alternativa al perder WebGL; no significa que todo dispositivo soporte 3D ni que el fallback sea una réplica visual exacta.

El Estudio es de invitado local por defecto: `studioDraft.ts` valida un esquema versionado (`version: 1`, título de texto plano de 1–80 caracteres, hasta 12 claves `provider:id` únicas presentes en el catálogo local verificado), rechaza HTML, caracteres de control y claves remotas o arbitrarias, y ofrece lectura/escritura defensiva en `localStorage` (clave `frame:studio:draft:v1`; la identidad de paleta de invitado es un UUID por navegador en su clave separada). Un borrador corrupto o de versión desconocida se descarta y se comunica. El catálogo lateral puede consultar `/api/catalog`, pero solo las obras con ficha local verificada se añaden al borrador. Solo si `GET /api/studio/session` reporta `configured:true`, el Estudio muestra acceso y usa `/api/studio`: el borrador remoto se guarda con `expectedRevision` más la guarda de alcance `expectedUserId` (verificada contra `getUser()`, nunca usada para autenticar), no se copia a `localStorage`, y el borrador de invitado guardado solo se importa con botón explícito cuando la cuenta aún no tiene galería. Sin sesión o sin configuración se vuelve al invitado local; ante errores de cuenta/remoto se falla cerrado sin mostrar otro borrador. `HubShell` resuelve la cuenta antes de aplicar estado de invitado: sin borrador, Mi galería usa la arquitectura neutra y cero obras; con borrador remoto o local, deriva el orden y la paleta mediante `buildPersonalTheme`, `personalIdentityHash` y `derivePersonalPalette`, usando el UUID de galería remota o el UUID de invitado como identidad. La vista previa usa la URL controlada `/?mi-galeria=1` (y `vista=estatica` para el respaldo) y entra en el mismo motor de pasillo sin duplicar escenas; si hay cambios, «Guardar y recorrer» guarda antes de navegar.

## Arquitectura de servicios

El adaptador de catálogo y proxy de imágenes están implementados. La sesión y el borrador remoto del Estudio están implementados pero inactivos hasta configurar Supabase (URL y clave publicable/anon); sin configuración el único borrador es el de invitado en `localStorage`. La publicación sigue prevista.

Mantener una única aplicación Next.js, separando el dominio espacial de los futuros adaptadores de catálogo y persistencia:

- **Route Handlers de servidor:** buscar/normalizar metadatos de proveedor; validar peticiones de edición/publicación; controlar paginación, tiempos de espera, caché y errores.
- **Met Collection API y Cleveland Open Access:** fuentes implementadas; licencia explícita, dimensiones reales, créditos, caché con límites y respaldo local. Art Institute y Rijksmuseum se evaluaron; no se habilitan hasta comprobar disponibilidad de imágenes.
- **Supabase Auth + PostgreSQL:** sesión del curador (`/api/studio/session`, validada con `getUser()`) y borrador personal (`/api/studio`, RPC con `auth.uid()` y RLS) implementados con clave publicable/anon únicamente; el servidor rechaza claves secret/service-role en ese slot y URLs HTTP no-loopback. La migración se probó en PostgreSQL independiente con stub de auth; el backend real sigue requiriendo un proyecto Supabase propio y prueba en vivo. La lectura pública desde snapshots queda para publicación.
- **Deploy:** compilación estática y futura ejecución de rutas de servidor en un hosting compatible con Next.js, por ejemplo Vercel. No se ha configurado ni publicado un entorno productivo.
- **CI:** instalación reproducible con npm ci, TypeScript, suites offline de cámara, Atrio, catálogo, Estudio y API del Estudio, y build. Esta verificación no mide fluidez ni equivale a una auditoría UX.

### Flujo de datos cuando exista persistencia

1. Un visitante solicita una exposición pública y el servidor obtiene la instantánea publicada seleccionada.
2. Un curador autenticado busca una obra permitida; el servidor normaliza metadatos del museo y valida el permiso antes de confirmar la selección.
3. El curador modifica únicamente su borrador (titular, salas, orden), previsualiza con el mismo motor y solicita la publicación.
4. La publicación crea una copia JSON de contenido ordenado y actualiza el estado transaccionalmente; la visita se genera con ese contenido.

No se incorporan claves o credenciales de servicios. La prueba PostgreSQL local con identidades simuladas verificó usuarios A/B, anónimo, escritura directa denegada, entradas inválidas y dos guardados concurrentes (un éxito y un conflicto); falta repetir mediante Supabase Auth/PostgREST real. La UI invalida otras pestañas cuando cambia la cuenta sin compartir datos privados.

## Verificación

La [CI](../.github/workflows/ci.yml) ejecuta las suites de cámara, Atrio, catálogo, Estudio y API del Estudio y las comprobaciones de compilación. Los scripts [test-camera.cjs](../scripts/test-camera.cjs), [test-hub.cjs](../scripts/test-hub.cjs), [test-catalog.cjs](../scripts/test-catalog.cjs), [test-studio.cjs](../scripts/test-studio.cjs) y [test-studio-api.cjs](../scripts/test-studio-api.cjs) no consultan redes remotas ni requieren credenciales. La comprobación de Chrome/WebGL, móvil, tacto, pérdida de contexto, reducción de movimiento y teclado sigue siendo una etapa separada, igual que la prueba en vivo de Supabase.

[Producto](PRODUCT.md) · [Modelo de datos](DATA_MODEL.md) · [Decisiones](DECISIONS.md)
