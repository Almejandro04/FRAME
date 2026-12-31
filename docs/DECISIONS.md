# Decisiones de arquitectura (ADR)

Registro breve de criterios que sostienen el prototipo y su evolución. Las decisiones futuras son propuestas, no funcionalidades actuales.

## ADR-001 — Ruta espacial guiada, no navegación libre

**Estado:** adoptado.  
**Contexto:** una exposición concreta necesita foco y orientación; los controles de videojuego introducen fricción, especialmente con ratón, teclado y pantalla táctil.  
**Decisión:** navegación por posiciones de cámara definidas, orientación cardinal del Atrio y transiciones entre estados. Controles textuales y fallback deben conservar el destino.  
**Consecuencia:** menos libertad de movimiento, pero encuadres y estados reproducibles; facilita comprobar la obra visible y el espacio reservado a su ficha. Se evita prometer movimiento libre.

## ADR-002 — Corpus finito y verificable

**Estado:** adoptado.  
**Contexto:** la demostración necesita obras reales, no una repetición infinita de imágenes ni resultados generados.  
**Decisión:** cuatro pinturas locales documentadas del Met (Open Access). Los descubrimientos usan selecciones reproducibles y la búsqueda solo devuelve coincidencias sobre el corpus.  
**Consecuencia:** variedad limitada y sin persistencia, pero funcionamiento offline, créditos comprobables y resultados honestos. La API remota será una ampliación explícita con validación de licencias y origen.

## ADR-003 — Profundidad espacial mediante tramos repetidos

**Estado:** adoptado para la arquitectura visual.  
**Contexto:** la sensación de recorrido debe venir del espacio, no del estiramiento de los cuadros o de simular longitud infinita.  
**Decisión:** utilizar geometría 3D procedural con arcos, nervaduras y tramos finitos, perspectiva de cámara, luz y ritmo de repetición. Los cuadros conservan proporción y color del asset.  
**Consecuencia:** profundidad aparente sin recurrir a modelos externos inventados, arquitectura legible y carga controlada. El tramo repetido no representa obras adicionales ni un recorrido infinito.

## ADR-004 — Navegación por crujías

**Estado:** implementado en `feature/corridor-bays`; pendiente de aprobación visual e integración.  
**Contexto:** una cámara que viaja directamente al fondo de un pasaje limita la experiencia de visitar obras sucesivas.  
**Decisión:** conservar cuatro crujías con centros 11,35; 15,75; 20,15 y 24,55 unidades, una obra por crujía alternando muro izquierdo/derecho. Entrar hasta el umbral y mantener la vista axial con el nombre del pasaje; numerar estaciones y solapar el giro de salida, desplazamiento y giro de llegada sin detenerse artificialmente entre fases. La extensión con nervaduras, niebla y hasta 16 repeticiones escenográficas de obras existentes aporta continuidad visual decorativa, no estaciones adicionales. Ofrecer avance, retroceso y regreso al Atrio; no inventar obras ni contabilizar las copias.
**Criterio:** estaciones válidas, retorno coherente, sin atravesar paredes ni ocultar fichas; comportamiento equivalente en navegación estática, teclado, móvil y movimiento reducido.  
**Consecuencia:** cambia el modelo espacial y obliga a actualizar pruebas de trayectoria, encuadre y estados. Las pruebas offline y la comprobación en navegador validan el encuadre y la navegación base; sigue pendiente la evaluación completa en dispositivos físicos.

## ADR-005 — Publicación mediante snapshot y autorización por usuario

**Estado:** diseñado; pendiente de implementación y prueba en PostgreSQL.  
**Contexto:** los visitantes necesitan una edición estable y los curadores deben controlar sus borradores.  
**Decisión propuesta:** usar PostgreSQL/Supabase, RLS y snapshots en JSON ordenado con operaciones controladas por RPC. No permitir escritura directa de instantáneas al cliente.  
**Consecuencia:** el servicio debe validar la fuente de obra, identidad, estado y reglas de publicación. Revisar visibilidad de versiones y simultaneidad antes de conectar el estudio. Véase [modelo de datos](DATA_MODEL.md).

## ADR-006 — Alternativas de visita y accesibilidad

**Estado:** adoptado; validación física y auditoría completa pendientes.  
**Decisión:** el contenido y las fichas deben tener representación HTML; la visita dispone de lectura o respaldo estático, y la cámara no debe imponer movimiento si el usuario prefiere reducirlo.  
**Consecuencia:** probar versiones con WebGL disponible, desactivado y perdido, teclado, tacto, reducción de movimiento y cambio de tamaño. No presentar las pruebas matemáticas como certificación de accesibilidad.

[Producto](PRODUCT.md) · [Arquitectura](ARCHITECTURE.md)
