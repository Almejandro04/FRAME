# Dirección artística: pasajes que responden al arte

Issue #3. El motor de visita y sus límites espaciales no cambian. Los ambientes son módulos, no una asignación fija de las puertas. Seis referencias visuales privadas se conservaron en el proyecto FRAME de ChatGPT; no se incorporaron los originales a este repositorio público.

## Primera iteración

- **Jardín azul:** paisaje y flores, ventanas cian repetidas, vegetación baja, profundidad azul.
- **Poolrooms:** relación cromática entre bodegón turquesa y retrato cálido, mosaico pastel, arcos y agua sugerida fuera del recorrido seco. No se atribuyen motivos acuáticos a pinturas sin agua.
- Los otros cuatro temas de descubrimiento anteriores siguen disponibles como prototipos; su desarrollo dreamcore detallado (Sol dorado, Jardín de sueños, Prisma nocturno y Entre nubes) se reserva para siguientes iteraciones visuales.
- La búsqueda emplea la temática real de los resultados; no transforma una consulta sin resultados en obras inventadas.

## Selección diaria

El día se calcula en el navegador después del montaje. Tres parejas de temas disjuntas se eligen de forma pseudoaleatoria por fecha: los días ancla sortean un tema y los intermedios excluyen ambas parejas vecinas, garantizando que dos días consecutivos no repitan. La distribución a Este/Sur también depende de la fecha. Con cuatro obras locales no se fuerza variedad inventada. Los cambios se congelan durante una visita y se revalidan en el Atrio. Una URL explícita `?semilla=N` es una vista de prueba reproducible, no modifica la selección normal.

## Galería personal

La estructura base es blanca. Los cuatro colores de muestra se extraen de los JPG locales, con muestreo 32 × 32, cuantización RGB y exclusión de píxeles neutros y extremos. La combinación ordenada de obras e identidad de galería genera una paleta de acentos y un motivo deterministas. La pared permanece blanca para no competir con los cuadros. Una colección vacía conserva blanco neutral. No se afirma ausencia matemática de colisiones de color y todavía no se ofrece edición ni persistencia. El constructor de tema está preparado para el estudio de #5; la ampliación del catálogo y sus colores se hará en #4.

## Restricciones

No añadir dependencias. No descargar imágenes de referencia ni obras adicionales; conservar derechos y proporciones. Mantener espacios de cámara libres, límites de estación, fallback y movimiento reducido. Preferir texturas procedurales y geometría instanciada a reflejos en tiempo real. La validación remota del motor sigue pendiente de GitHub Actions.
## Evidencia de la iteración (30-12-2026)

- 36 casos de encuadre Terracota + 658 casos del Atrio (694 en total), incluyendo 120 jornadas consecutivas, orden e identidad de galería. Compilación de producción y TypeScript correctos.
- Prueba del build en Chrome/WebGL: dos puertas diarias, Poolrooms con navegación a Cézanne, retorno al Atrio, Jardín azul y obra en viewport 390 × 844, galería personal blanca y recarga con la misma pareja. Sin errores de consola observados durante esas pruebas.
- Las ventanas, sus marcos, vigas y la vegetación se construyen como geometría instanciada; agua visual con textura de caústicas, no simulación o reflejo fotométrico en tiempo real. El recorrido de cámara no fue modificado. No se midió FPS sostenido en teléfono físico.
- Contraste de diseño Gemini y revisión de código Codex: se verificó congelación de fecha durante la visita, selección estable, límites de crujías y optimización de geometría. La última revisión de fuente no detectó nuevos bloqueos. Se requiere aprobación visual del usuario antes de integración.

### Profundidad visual
Pasajes de 143.2 m, sin portal luminoso terminal; niebla y fondo continuos, ritmo de nervaduras y ventanas prolongado. Cada ambiente contiene diez obras diferentes y navegables. Tras la última estación, hasta 16 copias escenográficas de la misma selección continúan el ritmo de las crujías y se desvanecen en la niebla, sin aumentar el contador de obras.

### Biblioteca de seis ambientes y modo demo
- Poolrooms y Jardín azul conservan la versión aprobada. Sol dorado: columnas, pradera cálida y luz ámbar. Jardín de sueños: portales repetidos, flores y follaje violeta. Prisma nocturno: porcelana azul, cristales prismáticos, estrellas. Entre nubes: techo reticulado, cielo, bancos pastel y nubes simuladas mediante geometría y texturas originales.
- Modo demo desde el atrio (o URL ?demo=1). El selector permite escoger un ambiente y confirmar con Visitar para abrirlo por la puerta este. Salir de demo devuelve la selección del día. Las obras y sus metadatos se mantienen en el catálogo local; no se afirma que todas representen literalmente el tema.
- Sin descarga de las referencias ni librerías nuevas; geometría instanciada para reducir llamadas de dibujo. Mantener versión estática de cada tema y animación reducida.

- QA: 36 casos de cámara + 658 del atrio + 5 tamaños de catálogo y 7 casos de selector; TypeScript y build. Visita WebGL de los seis ambientes, marco de Sol dorado, selector móvil 390x844, retorno a selección diaria (primera iteración) y consola sin errores observados. Revisión independiente de fuente Codex: corregidos control explícito Visitar y disposición de instancias GPU; sin bloqueos finales. Pendiente aprobación visual y prueba en móvil físico.

### Pulido de interfaz

La cabecera del atrio mantiene solo la marca, Catálogo y Estudio. El catálogo documenta las obras locales; Estudio describe la siguiente fase y no promete crear ni guardar galerías todavía. Las rutas originales de Terracota permanecen accesibles, pero no dominan la navegación del atrio. La presentación del pasaje en el umbral comparte el eje horizontal del visitante; la introducción del atrio conserva su composición original hacia la izquierda para despejar el lucernario. El panel de obras adopta papel, tinta, controles y marcos de cada ambiente, con una variante oscura para Prisma nocturno y una base clara adaptativa para búsquedas y galería personal. La iluminación nocturna evita que la sombra solar del atrio aparezca sobre el suelo prismático.
