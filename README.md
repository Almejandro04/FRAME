# FRAME

**Una galería digital para recorrer el arte.** Prototipo de una plataforma de exposiciones con arquitectura espacial original, pinturas reales y una futura experiencia de curación.

![Arquitectura actual y prevista de FRAME](docs/architecture.svg)

## Estado actual

La portada de esta rama es **El Atrio**, una sala central 3D con lucernario y cuatro portales cardinales: Mi galería (Terracota de demostración), Descubrimiento I y II (selecciones reproducibles de obras locales), y Buscar (catálogo local). La apertura comienza por decisión explícita del visitante; el recorrido dispone de controles de giro, entrada y vuelta al Atrio, con alternativa estática si WebGL no está disponible.

Terracota / 001, *El silencio de la luz*, conserva su visita guiada original con arcos, tonos de arcilla, cuatro obras y fichas. La aplicación no crea exposiciones ni cuentas todavía: [El estudio](src/app/studio/page.tsx) explica el alcance previsto sin simular guardado. Las cuatro obras originales del Met se conservan; el catálogo incorpora 60 imágenes CC0 de The Met y Cleveland (10 por ambiente).

## Ejecutar localmente

Requiere Node.js 20.9 o posterior y npm. CI fija Node.js 22 para reproducir la verificación.

```bash
npm ci
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000). En Windows con PowerShell puede utilizarse `npm.cmd` en lugar de `npm`.

Para producción local:

```bash
npm run build
npm run start
```

No se requieren cuentas, credenciales de Supabase o consultas HTTP al museo para ejecutar este prototipo. El estilo es CSS propio con variables y CSS Modules; no hay ESLint ni Tailwind instalados.

## Explorar

| Ruta | Función |
| --- | --- |
| `/` | El Atrio: navegación espacial y búsqueda local. |
| `/terracota` | Portada editorial original. |
| `/exhibitions/demo` | Recorrido 3D independiente: vestíbulo y cuatro estaciones de obra; fichas y vista de lectura. |
| `/catalog` | Catálogo de 64 obras verificadas y búsqueda de museos con fuentes. |
| `/studio` | Descripción de la futura curación, no editor funcional. |

Parámetros del recorrido `/exhibitions/demo`: `?vista=3d` fuerza el modo 3D; `?vista=lectura` muestra la lectura; `?obra=1`…`4` selecciona una estación (0: vestíbulo). Los parámetros se actualizan sin recargar usando `history.replaceState`.

En pantallas estrechas la visita Terracota inicia en modo lectura. La reducción de movimiento evita las transiciones animadas de cámara; el fallback estático conserva acceso a las obras. La visita respeta la proporción intrínseca del lienzo, ajusta la cámara al viewport y mantiene la ficha al lado o como hoja inferior. Los arcos interceptan el puntero para impedir seleccionar obras ocluidas.

En El Atrio se gira con los botones visibles o con las flechas izquierda/derecha (90°), se entra con flecha arriba, Intro o pulsando el portal. En cada pasaje, la vista axial da paso a cuatro estaciones como máximo: una obra por crujía, alternando lados. Avanza con los botones, la rueda, flechas o gesto sobre la escena; Esc o «Volver al atrio» regresa al centro. Ocho crujías decorativas, arcos repetidos y niebla prolongan visualmente el pasillo sin inventar obras. La intro espera a «Entrar ahora» y termina mirando a Mi galería; con movimiento reducido las transiciones se aplican al instante. La selección de descubrimiento se mantiene durante el día local y rota a otro emparejamiento al día siguiente (o al regresar al Atrio si se cruza medianoche dentro de un pasaje). `?semilla=<entero>` fija una vista de prueba y permite barajar sin cambiar la selección cotidiana; `?q=<texto>` comparte la búsqueda local. Sin WebGL, la vista estática ofrece el mismo recorrido por estaciones, búsqueda y enlaces. También se puede elegir explícitamente con `/?vista=estatica`, sin inicializar el lienzo 3D.

## Documentación

- [Producto y roadmap](docs/PRODUCT.md): objetivos, requisitos, alcance y fases.
- [Arquitectura](docs/ARCHITECTURE.md): componentes, flujo actual y servicios previstos.
- [Modelo de datos](docs/DATA_MODEL.md): ER, restricciones, RLS y validaciones pendientes.
- [Decisiones técnicas (ADR)](docs/DECISIONS.md): ruta guiada, corpus finito, profundidad espacial y evolución.

**Stack actual:** Next.js App Router, TypeScript, React, React Three Fiber y Three.js. Datos y geometría en `src/data`, escenas en `src/components/hub/scene` y `src/components/exhibition/scene`. Materiales y texturas procedurales; imágenes locales del museo.

**Futuro, no conectado:** API de búsqueda/curación, Supabase Auth, PostgreSQL y RLS, publicación por snapshots y hosting. La [migración inicial](supabase/migrations/0001_initial_schema.sql) y [.env.example](.env.example) son propuestas sin secretos; no se ha aplicado ni probado el esquema en una base real.

## Verificación

```bash
npm exec -- next typegen
npm run typecheck
node scripts/test-camera.cjs
node scripts/test-hub.cjs
npm run build
```

La [CI](.github/workflows/ci.yml) ejecuta los comandos anteriores después de `npm ci`. Las dos suites son offline: la primera proyecta el encuadre de cuatro obras con Three.js en nueve viewports; la segunda comprueba geometría, navegación, selección/temas, estaciones y encuadre del Atrio en módulos puros.

En revisiones anteriores de Terracota se comprobó con Chrome headless un build de producción a 1440×900, 1280×720, 390×844 y 360×800: carga, selección visible y oclusión por arcos, rueda, teclado, tacto, aislamiento de la ficha, URL y conservación del modo de vista, reducción de movimiento, fallback sin WebGL, catálogo y página 404. No se extrapolan estos resultados automáticamente a cada cambio del Atrio.

La CI y las pruebas matemáticas no sustituyen una revisión visual ni una auditoría completa de accesibilidad. Antes de publicar: prueba en navegador, teclado y tacto real, pérdida de contexto, movimiento reducido y distintas relaciones de aspecto, y medición de rendimiento.

**Roadmap y criterios de aceptación:** [issues del proyecto](https://github.com/Almejandro04/FRAME/issues).

## Obras y créditos

Las imágenes de las cuatro obras están en [public/art](public/art) como assets Open Access. Los metadatos se contrastaron con la API pública de The Met el 28-12-2026 (`isPublicDomain: true` en las cuatro).

| # | Obra | Artista | Fecha | Inventario | Ficha oficial |
| --- | --- | --- | --- | --- | --- |
| 01 | Wheat Field with Cypresses | Vincent van Gogh | 1889 | 1993.132 | [436535](https://www.metmuseum.org/art/collection/search/436535) |
| 02 | Bouquet of Flowers in a Vase | Vincent van Gogh | 1890 | 1993.400.4 | [436525](https://www.metmuseum.org/art/collection/search/436525) |
| 03 | Still Life with Apples and a Pot of Primroses | Paul Cézanne | ca. 1890 | 51.112.1 | [435882](https://www.metmuseum.org/art/collection/search/435882) |
| 04 | L'Arlésienne: Madame Joseph-Michel Ginoux (Marie Julien, 1848–1911) | Vincent van Gogh | 1888–89 | 51.112.3 | [436529](https://www.metmuseum.org/art/collection/search/436529) |

Crédito de las imágenes: The Metropolitan Museum of Art · Open Access (dominio público). Detalles y créditos de adquisición en [works.ts](src/data/works.ts).

El producto es un prototipo de portafolio y no está afiliado al Met. No se incorporan obras sin verificar sus permisos.

### Catálogo real (#4)

El catálogo inicial funciona sin red: 64 obras verificadas, 60 nuevas (21 del Met y 39 del Cleveland Museum of Art). Cada uno de los seis pasillos tiene diez cuadros distintos y navegables. Una búsqueda consulta los dos museos en vivo mediante `/api/catalog`, páginas de hasta 12 resultados; los fallos conservan una colección local. Las imágenes remotas se validan y optimizan en el servidor mediante `/api/artwork-image`. [Fuentes y contrato](docs/CATALOG.md).
