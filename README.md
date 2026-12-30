# FRAME · Terracota / 001

Primera experiencia editorial 3D para recorrer exposiciones digitales. La arquitectura de Terracota es original, con arcos, arcilla rosada desaturada y luz cálida. Las cuatro obras y sus créditos proceden de The Metropolitan Museum of Art (Open Access); sus fichas enlazan a las fuentes oficiales.

## Ejecutar en Windows

```powershell
npm.cmd ci
npm.cmd run dev
```

Abrir http://localhost:3000. Producción local: `npm.cmd run build` y `npm.cmd run start`.

Scripts disponibles: `dev`, `build`, `start`, `typecheck`. No hay ESLint ni Tailwind instalados; el estilo es CSS propio con variables y CSS Modules.

## Rutas

- `/`: entrada editorial de la exposición.
- `/exhibitions/demo`: recorrido real con React Three Fiber/Three.js: vestíbulo y cuatro estaciones de obra, fichas, teclado, rueda, gesto táctil y controles.
- `/catalog`: catálogo y fuentes de las cuatro obras.
- `/studio`: vista de alcance futuro; aún no permite creación, edición ni persistencia.

Parámetros de `/exhibitions/demo` (se actualizan sin recargar con `history.replaceState`):

- `?vista=3d` fuerza el recorrido 3D; `?vista=lectura` abre la vista de lectura.
- `?obra=1`..`4` abre directamente una estación; `?obra=0` equivale al vestíbulo.

En móvil o pantallas estrechas la vista de lectura es la opción por defecto. Sin WebGL se muestra una alternativa estática en SVG. Con `prefers-reduced-motion: reduce` la cámara salta entre estaciones sin animación.

## Recorrido y escena

- Estación 0: vestíbulo vacío con la primera obra al fondo; estaciones 1–4: cada obra en su crujía.
- Nave de arcos de medio punto repetidos; muros de arcilla, suelo y boceles de piedra clara. Los arcos son extrusiones continuas incrustadas en suelo, techo y muros, con bocel más profundo, para evitar caras coplanares y z-fighting.
- Cada lienzo usa `MeshBasicMaterial` con `toneMapped: false`, `fog: false` y textura sRGB: conserva el color del asset. El tamaño se deriva de la proporción intrínseca de la imagen (`getPaintingSize`), con marco de nogal y junquillo dorado.
- Cámara adaptativa por relación de aspecto (`getStationPose`): en escritorio la obra queda a la izquierda y la ficha a la derecha (desplazamiento óptico `filmOffset`); en retrato la obra queda centrada arriba y la ficha es una hoja inferior desplazable.
- Entradas: rueda (con espera entre pasos), gesto táctil vertical, flechas/PageUp/PageDown/Home/End/Escape, botones del pie, clic sobre una obra y enlace «Entrar en la galería». Los arcos interceptan el puntero para no seleccionar obras ocultas detrás de ellos; la ficha aísla sus propios gestos de desplazamiento.
- El `Canvas` se importa dinámicamente en cliente, usa `frameloop="demand"` (solo renderiza durante el viaje de cámara) y está envuelto en un error boundary. La pérdida de contexto WebGL real deriva al modo estático.

## Obras y créditos

Las imágenes de las cuatro obras se incluyen en `public/art/` como assets Open Access. Metadatos contrastados con la API pública de The Met el 28-12-2026 (`isPublicDomain: true` en las cuatro).

| # | Obra | Artista | Fecha | N.º de inventario | Ficha |
|---|---|---|---|---|---|
| 01 | Wheat Field with Cypresses | Vincent van Gogh | 1889 | 1993.132 | [436535](https://www.metmuseum.org/art/collection/search/436535) |
| 02 | Bouquet of Flowers in a Vase | Vincent van Gogh | 1890 | 1993.400.4 | [436525](https://www.metmuseum.org/art/collection/search/436525) |
| 03 | Still Life with Apples and a Pot of Primroses | Paul Cézanne | ca. 1890 | 51.112.1 | [435882](https://www.metmuseum.org/art/collection/search/435882) |
| 04 | L'Arlésienne: Madame Joseph-Michel Ginoux (Marie Julien, 1848–1911) | Vincent van Gogh | 1888–89 | 51.112.3 | [436529](https://www.metmuseum.org/art/collection/search/436529) |

Crédito de las imágenes: The Metropolitan Museum of Art · Open Access (dominio público).

## Verificación

- `npm.cmd run typecheck` (`tsc --noEmit`).
- `node scripts/test-camera.cjs`: 36 casos de proyección real con Three.js (4 obras × 9 tamaños de viewport); comprueba que cada lienzo queda dentro del encuadre y separado de la ficha.
- `npm.cmd run build`: compilación de producción con rutas estáticas `/`, `/catalog`, `/exhibitions/demo`, `/studio`, `/_not-found` e `/icon.svg`.
- QA automatizada con Chrome headless (CDP) sobre el build de producción, con WebGL2 por GPU: escritorio 1440×900 y 1280×720; móvil táctil 390×844 y 360×800; `prefers-reduced-motion: reduce` (corte directo y fotograma estable); sin WebGL (modo estático sin canvas).
  - Comprobado: carga del recorrido, clic en obra visible, clic en arco que no selecciona obra oculta, teclado, rueda dentro y fuera de la ficha, ida y vuelta entre recorrido y lectura conservando estación y WebGL, URL `?vista`/`?obra`, hoja inferior móvil, gestos táctiles (avance, retroceso y aislamiento dentro de la ficha), obra 1 y obra 4 en móvil, página 404, catálogo con carga diferida y enlaces al Met, estudio sin formularios.

Estas pruebas no son una certificación de accesibilidad ni sustituyen la comprobación en dispositivos reales.

## Supabase: documentado, no aplicado

- `.env.example` enumera las variables previstas (URL y claves de Supabase, URL pública, endpoints de Met y Art Institute) sin credenciales reales. No se ha creado `.env.local`.
- `supabase/migrations/0001_initial_schema.sql` es una propuesta revisable: tablas `exhibitions`, `rooms`, `exhibition_artworks` y `exhibition_snapshots`; RLS donde el dueño solo edita/borra borradores; lectura pública únicamente de instantáneas de exposiciones publicadas; RPC `frame_publish_exhibition` y `frame_reopen_exhibition`; privilegios explícitos por tabla y función. No se ha aplicado ni validado contra una instancia real de PostgreSQL/Supabase.
- No hay login, cuentas, editor ni persistencia remota; la aplicación no se conecta a ningún servicio externo.

## Arquitectura

Next.js App Router + TypeScript + React Three Fiber/Three.js. Datos y parámetros de sala en `src/data` (`works.ts`, `exhibitions.ts`, `terracotta.ts`), separados de la presentación, la arquitectura espacial (`src/components/exhibition/scene/`) y la navegación (`ExhibitionShell.tsx`). Las texturas y materiales de la sala son procedurales y deterministas; no hay assets externos adicionales.

Alcance no incluido en este prototipo: pagos, autenticación, edición de exposiciones, publicación real, múltiples exposiciones simultáneas, internacionalización y despliegue. Las referencias de diseño locales no son necesarias para ejecutar el proyecto.


Hallazgos de revisión integrados: cámara frontal adaptativa, ficha móvil desplazable, selección ocluida por arcos, aislamiento de gestos de lectura y conservación explícita del modo de vista. No es una aplicación final ni una certificación de accesibilidad.

## El Atrio · prototipo de navegación

La portada de esta rama es una sala central 3D con cuatro portales cardinales. Norte: Mi galería (demostración Terracota); este y sur: dos exposiciones de descubrimiento distintas y reproducibles con una semilla; oeste: búsqueda en el catálogo local con ambiente temático. La cámara se incorpora desde el lucernario, permite giros de 90°, entrada y retorno. Se ofrecen controles de teclado/táctiles y respaldo estático para WebGL no disponible o perdido. La portada anterior se conserva en `/terracota` y el recorrido original en `/exhibitions/demo`.

Este prototipo sigue utilizando las cuatro pinturas verificadas del Met; no incluye todavía catálogo remoto, autenticación, persistencia ni galería personal editable. El catálogo y el estudio conservan sus funciones actuales.

Comprobaciones locales: `npm run typecheck`, `node scripts/test-camera.cjs`, `node scripts/test-hub.cjs`, `npm run build`. La revisión visual/fluidez en dispositivos físicos sigue siendo necesaria antes de publicar la aplicación.