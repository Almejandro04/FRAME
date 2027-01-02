# FRAME — definición de producto

> **Estado:** prototipo funcional de visita 3D y taller de curación en el navegador; el Estudio es de invitado local por defecto y solo usa cuenta/persistencia remota si el servidor está configurado con Supabase (pendiente de prueba en vivo). La publicación aún no existe.

FRAME propone convertir una selección de obras de arte en una exposición digital recorrible, no solo en una cuadrícula de miniaturas. Es un proyecto de portafolio fullstack con énfasis en dirección artística, accesibilidad, interacción y datos de museo verificables.

## Usuarios y objetivo

- **Visitante:** descubre obras, recorre una sala sin aprender controles complejos, consulta sus fichas y llega a la fuente original.
- **Curador local:** compone en su navegador una galería con título y hasta 12 obras verificadas en orden, la previsualiza en el pasillo y conserva el borrador localmente como invitado. Con cuenta configurada puede guardar el mismo taller en su cuenta; salas múltiples y publicación siguen planificadas.
- **Evaluador del portafolio:** puede probar la experiencia pública sin registro, comparar la vista espacial con la alternativa de lectura y verificar código, pruebas y alcance.

## Alcance del prototipo

| ID | Requisito | Estado y criterio observable |
| --- | --- | --- |
| V01 | Entrar al Atrio | Disponible: entrada explícita; la secuencia cinematográfica no comienza sin intención del visitante. |
| V02 | Orientarse | Disponible: cuatro portales cardinales, controles visibles y giro discreto de 90°. |
| V03 | Recorrer una exposición | Disponible: entrada y regreso al Atrio, navegación por estaciones con una obra por crujía y vista axial de profundidad; Terracota conserva el recorrido guiado original. |
| V04 | Descubrir sin resultados ficticios | Disponible: dos selecciones distintas y reproducibles por semilla sobre seis colecciones de diez obras verificadas. |
| V05 | Buscar | Disponible: búsqueda paginada del Met y Cleveland con respaldo local y ambiente temático. Si ninguna obra coincide, no inventar resultados. |
| V06 | Consultar las obras | Disponible: ficha, autor, fecha, técnica, dimensiones, crédito y enlace oficial al museo; proporción de imagen conservada. |
| V07 | Accesibilidad progresiva | Disponible como base: controles de teclado y táctiles, alternativa sin WebGL, vista de lectura y atención a la reducción de movimiento. Falta auditoría completa de lector de pantalla y dispositivos físicos. |
| V08 | Curar en local | Disponible como invitado: `/studio` parte vacío, permite título de 1–80 caracteres, hasta 12 obras locales verificadas con buscador y miniaturas, quitar y reordenar arriba/abajo; guardado explícito y versionado en `localStorage` con estado real y recuperación de datos corruptos; Mi galería del Atrio usa el borrador o queda en blanco; vista previa en el mismo motor 3D con respaldo estático. Los resultados remotos sin ficha local solo se consultan, no se guardan. |
| V08b | Curar en cuenta (si está configurada) | Implementado en rama, inactivo sin configuración: solo si `GET /api/studio/session` reporta `configured:true` aparece acceso compacto; el borrador remoto se guarda con revisión optimista y sin copiarse a `localStorage`, nunca se sube solo y el de invitado guardado solo se importa con botón explícito cuando la cuenta no tiene galería. El SQL se probó en PostgreSQL independiente con stub de auth; el acceso real en Supabase requiere URL/clave publicable propias y prueba en vivo. |
| V09 | Publicación | Planificado: salas múltiples, publicación con instantánea validada y enlace público. |

## Dirección visual y de interacción

El Atrio es un centro de orientación, no un menú disfrazado. Cada portal debe comunicar su destino antes de cruzarlo; los materiales, el color y la iluminación distinguen los recorridos sin sustituir texto ni controles. Los arcos repetidos crean una perspectiva profunda; una ruta de longitud finita mantiene un recorrido comprensible. No deformar reproducciones ni sacrificar ficha, contraste o control por espectacularidad.

La narrativa visual puede inspirarse en arquitectura editorial y galerías inmersivas. La composición espacial y el código de FRAME deben ser originales, con atribución a fuentes de arte reales.

## Roadmap propuesto

1. **Fundación y motor espacial:** [#1](https://github.com/Almejandro04/FRAME/issues/1) y [#2](https://github.com/Almejandro04/FRAME/issues/2). Integrados en main mediante PR #7; #4 añade diez obras distintas por ambiente y conserva repeticiones únicamente como escenografía no navegable al fondo.
2. **Dirección artística:** [#3](https://github.com/Almejandro04/FRAME/issues/3). Seis ambientes aprobados e integrados en main.
3. **Catálogo remoto [#4](https://github.com/Almejandro04/FRAME/issues/4):** Integrado en main mediante PR #8: Met y Cleveland, 60 obras nuevas, búsqueda paginada, caché, licencias y estados de carga/error/ausencia.
4. **Estudio real [#5](https://github.com/Almejandro04/FRAME/issues/5):** taller local implementado: borrador versionado en `localStorage`, búsqueda y selección de catálogo local, orden, vista previa y Mi galería conectada. La integración remota (sesión y borrador en cuenta) está implementada en rama e inactiva sin configuración; su SQL se probó en PostgreSQL independiente con stub de auth. Queda configurar un proyecto propio de Supabase, aplicar allí la migración y probar en vivo el acceso real; salas múltiples y publicación siguen pendientes.
5. **Publicación [#6](https://github.com/Almejandro04/FRAME/issues/6):** lectura pública e instantánea inmutable del contenido seleccionado, con validación, autorización y prueba de separación entre usuarios. La vista previa local existente no publica nada ni comparte datos entre navegadores.
6. **Entrega:** CI reproducible, auditoría visual y funcional, accesibilidad manual, medición de rendimiento, documentación y despliegue de la versión aprobada.

Se prioriza una ruta completa y robusta sobre muchas funcionalidades incompletas. Fuera del MVP: editor espacial libre, colaboración en tiempo real, pagos, contenido generado por IA, galerías o resultados infinitos y reproducción de obras sin verificar permisos.

[Arquitectura](ARCHITECTURE.md) · [Modelo de datos](DATA_MODEL.md) · [Decisiones](DECISIONS.md) · [Inicio del repositorio](../README.md)
