# Catálogo FRAME (#4)

## Fuentes y alcance
- The Met: [API de colección](https://metmuseum.github.io/), búsqueda paginada v1.1 y objetos v1; solo `isPublicDomain=true`, `objectName=Painting`, imagen Open Access y ficha original.
- [Cleveland Open Access](https://openaccess-api.clevelandart.org/): `share_license_status=CC0`, `type=Painting`, imagen web y ficha de museo.
- [Chicago](https://api.artic.edu/docs/): respuesta de metadatos verificada; host IIIF respondió HTTP 403 a HEAD y GET desde ASUS, por lo que no se usa en esta versión. [Rijksmuseum](https://data.rijksmuseum.nl/docs/search/) responde con identificadores Linked Art; probada la resolución del registro 200105887 (Public Domain Mark y JPEG IIIF HTTP 200). Queda un adaptador independiente para incluirlo, no se asume CC0. Smithsonian requiere una clave. No hay claves ni credenciales.

## Colección local
60 obras nuevas: 21 The Met y 39 Cleveland, repartidas en seis conjuntos de 10 (distintas globalmente), más las cuatro originales. `scripts/catalog-selection.json` fija los identificadores. `node scripts/refresh-catalog.mjs` verifica los hashes existentes y completa los archivos faltantes; `--refresh` reconsulta metadatos/licencias y genera nuevos JPEG. No ejecutar en CI: la colección congelada se comprueba de forma offline. `node scripts/verify-catalog-rights.mjs` vuelve a contrastar las 60 fichas/identificadores/licencias/URLs con su proveedor y guarda evidencia en [catalog-rights.json](catalog-rights.json). JPEG de hasta 800 px por lado sin recorte, proporción conservada, dimensiones reales, hash, color dominante, créditos y fuente individual. La primera galería personal usa las cuatro originales más una por tema como muestra.

## Rutas
`GET /api/catalog?q=...&provider=all|met|cleveland&page=1..20`: q hasta 80 caracteres, 12 candidatos por página (6 por proveedor cuando se consultan ambos), filtrado de derechos y disponibilidad. Puede devolver menos obras que el máximo si no todas son aptas. `hasMore` se basa en la fuente. Algunos términos españoles frecuentes se traducen a inglés. Si ambos proveedores fallan, responde con la colección local; si falla uno, conserva el otro y avisa. Una búsqueda vacía devuelve el catálogo local paginado. Los resultados dinámicos no se persisten en el repo.

`GET /api/artwork-image?provider=met|cleveland&id=...`: proveedor e ID validados; verifica licencia/metadatos, allowlist HTTPS de tres hosts, redirecciones verificadas, máximo 10 MB de entrada y 45 MP de imagen, conversión JPEG a 800 px, caché acotada. No acepta URL aportada por visitante. Sin claves. Límite de 24 imágenes pendientes, 4 búsquedas simultáneas, 12 s por proveedor, respuestas JSON de hasta 6 MB, caché en memoria por proceso; falta un limitador distribuido antes de un despliegue público con tráfico alto.

## Motor
Máximo 12 estaciones por pasillo/página, 10 en ambientes curados. Después de la última estación se repiten hasta 16 obras como escenografía, alternando muros y compartiendo las texturas originales. Las copias no se añaden al catálogo, al contador ni al recorrido navegable; desaparecen en la niebla. Fallback SVG muestra las primeras cuatro obras como vista general y todas pueden consultarse individualmente. Las texturas se cargan separadamente y se liberan al desmontar o cambiar de tema; si una imagen deja de estar disponible se mantiene su marco.

Las fichas completas aparecen como cartelas HTML debajo de la obra seleccionada al concluir el movimiento de cámara. El índice lateral conserva miniatura, título y artista; en móvil se puede desplegar u ocultar. La ficha preserva el enlace al museo, técnica, número de acceso y licencia. Se prueba la posición de la cartela en función de la proyección del marco.

## QA
`npm run typecheck`, `node scripts/test-camera.cjs`, `node scripts/test-hub.cjs`, `node scripts/test-catalog.cjs`, `npm run build`. Pruebas de hashes, dimensiones reales, licencias, IDs únicos, respuestas simuladas (fallo total/parcial de fuentes), límites y proyección de 480 estaciones expandidas. Búsqueda en vivo y render WebGL se verifican aparte. No se afirma disponibilidad perpetua de servicios externos, ni publicación, sesión o estudio funcional.
