# FRAME — definición de producto

> **Estado:** prototipo funcional de visita 3D; el estudio de curación y la publicación aún no existen.

FRAME propone convertir una selección de obras de arte en una exposición digital recorrible, no solo en una cuadrícula de miniaturas. Es un proyecto de portafolio fullstack con énfasis en dirección artística, accesibilidad, interacción y datos de museo verificables.

## Usuarios y objetivo

- **Visitante:** descubre obras, recorre una sala sin aprender controles complejos, consulta sus fichas y llega a la fuente original.
- **Curador (futuro):** crea una exposición con título, salas y obras ordenadas, previsualiza el resultado y lo publica como un recorrido compartible.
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
| V08 | Curar y publicar | Planificado: autenticación, borradores, salas, orden, vista previa y enlace público con instantánea validada. No simular guardado ni una cuenta personal. |

## Dirección visual y de interacción

El Atrio es un centro de orientación, no un menú disfrazado. Cada portal debe comunicar su destino antes de cruzarlo; los materiales, el color y la iluminación distinguen los recorridos sin sustituir texto ni controles. Los arcos repetidos crean una perspectiva profunda; una ruta de longitud finita mantiene un recorrido comprensible. No deformar reproducciones ni sacrificar ficha, contraste o control por espectacularidad.

La narrativa visual puede inspirarse en arquitectura editorial y galerías inmersivas. La composición espacial y el código de FRAME deben ser originales, con atribución a fuentes de arte reales.

## Roadmap propuesto

1. **Fundación y motor espacial:** [#1](https://github.com/Almejandro04/FRAME/issues/1) y [#2](https://github.com/Almejandro04/FRAME/issues/2). Integrados en main mediante PR #7; #4 añade diez obras distintas por ambiente y conserva repeticiones únicamente como escenografía no navegable al fondo.
2. **Dirección artística:** [#3](https://github.com/Almejandro04/FRAME/issues/3). Seis ambientes aprobados e integrados en main.
3. **Catálogo remoto [#4](https://github.com/Almejandro04/FRAME/issues/4):** Implementado en rama: Met y Cleveland, 60 obras nuevas, búsqueda paginada, caché, licencias y estados de carga/error/ausencia. Pendiente aprobación e integración.
4. **Estudio real [#5](https://github.com/Almejandro04/FRAME/issues/5):** configurar un proyecto propio de Supabase, revisar y probar la migración, añadir sesión, formularios de borradores, creación/orden de salas y obras.
5. **Publicación [#6](https://github.com/Almejandro04/FRAME/issues/6):** implementar previsualización y lectura pública de la instantánea seleccionada, con validación del contenido, autorización y prueba de separación entre usuarios.
6. **Entrega:** CI reproducible, auditoría visual y funcional, accesibilidad manual, medición de rendimiento, documentación y despliegue de la versión aprobada.

Se prioriza una ruta completa y robusta sobre muchas funcionalidades incompletas. Fuera del MVP: editor espacial libre, colaboración en tiempo real, pagos, contenido generado por IA, galerías o resultados infinitos y reproducción de obras sin verificar permisos.

[Arquitectura](ARCHITECTURE.md) · [Modelo de datos](DATA_MODEL.md) · [Decisiones](DECISIONS.md) · [Inicio del repositorio](../README.md)
