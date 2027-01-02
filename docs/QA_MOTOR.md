# Criterios de aceptación — motor de visita (issue #2)

## Verificación offline

- `node scripts/test-camera.cjs`: 36 casos de proyección de Terracota.
- `node scripts/test-hub.cjs`: casos de navegación, estaciones, temas, geometría, encuadre, respaldo y foco (ampliado con catálogo y ambientes).
- `node scripts/test-catalog.cjs`, `node scripts/test-studio.cjs` y `node scripts/test-studio-api.cjs`: catálogo verificado, borrador del Estudio y validación offline de su API/cuenta (sin credenciales).
- `npm run typecheck` y `npm run build`: correctos.

> Nota de estado: esta página conserva el recorrido de regresión histórico del motor (#2). En la rama actual, Mi galería parte vacía sin borrador guardado y muestra las obras del borrador guardado (local de invitado o remoto verificado si hay cuenta configurada) cuando existe; el catálogo ya no se limita a cuatro obras. La vista previa directa se abre con `/?mi-galeria=1` (o `/?mi-galeria=1&vista=estatica`).

## Recorrido manual de regresión

1. Abre `/`. La cámara permanece mirando al techo hasta pulsar **Entrar ahora**. Al terminar mira a Mi galería.
2. Entra en Mi galería. La cámara se detiene en el umbral; hay un título del pasaje, cuatro obras y controles anterior/siguiente.
3. Sin mover el foco, pulsa flecha derecha: debe navegar a la primera obra. Usa siguiente, anterior y luego volver al atrio. El orden y las fichas deben coincidir con la estación.
4. Durante un desplazamiento, cambia el viewport de escritorio a 390 × 844. Comprueba el encuadre final de la obra y la ausencia de recorte por la ficha inferior.
5. Desde el atrio, gira al Oeste. Buscar y entrar no debe aceptar otra acción mientras gira; al terminar, prueba `cielo` y después una consulta sin coincidencias. La búsqueda lleva a la estación 0.
6. Abre `/?vista=estatica`, a 390 × 844. En Mi galería se ven las cuatro obras separadas, la navegación por teclado funciona y puedes regresar al atrio sin inicializar WebGL.

Comprobado en Chrome con el build de producción local del 30-12-2026; las comprobaciones de móvil usaron viewport emulado. El contexto WebGL perdido y la preferencia de movimiento reducido tienen pruebas del modelo de fase; aún corresponde comprobar la pérdida de contexto física y el tacto en dispositivo real antes de publicar (#6). No es una auditoría completa de rendimiento o accesibilidad.

El catálogo sigue limitado a cuatro obras verificadas. La ampliación corresponde al #4; los cambios de dirección artística al #3. La integración en main requiere confirmar CI.

## Estudio #5 — validación del 1 de enero de 2027

- Sin cuenta, Chrome 1440 × 900 y 390 × 844: selección, orden, guardado y recarga, previsualización estática y Canvas 3D (sin errores JS); el ensayo de 360 × 800 comprobó ausencia de desbordamiento.
- PostgreSQL 18 aislado: migraciones 0001 y 0002 desde cero; 64 metadatos canónicos exactos, A/B/anon, límite, identidad, entradas manipuladas, escritura directa denegada y conflicto. Dos conexiones reales a esa instancia intentaron guardar la misma revisión: un éxito, un conflicto; no se publicó nada.
- Las rutas de sesión y borrador se probaron sin configuración de Supabase (200 modo invitado, 503 en servicios no configurados, 403 en origen incorrecto); las pruebas de cuenta remota de interfaz usan respuestas simuladas y no sustituyen cuenta/token/PostgREST real.
- Pendiente: crear/conectar un proyecto Supabase, verificar registro, confirmación, renovación, aislamiento A/B real y resolución de conflictos en navegador autenticado. Validación en teléfono físico y publicación corresponden a #6.
