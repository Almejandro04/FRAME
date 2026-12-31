# Criterios de aceptación — motor de visita (issue #2)

## Verificación offline

- `node scripts/test-camera.cjs`: 36 casos de proyección de Terracota.
- `node scripts/test-hub.cjs`: 531 casos de navegación, estaciones, temas, geometría, encuadre, respaldo y foco.
- `npm run typecheck` y `npm run build`: correctos.

## Recorrido manual de regresión

1. Abre `/`. La cámara permanece mirando al techo hasta pulsar **Entrar ahora**. Al terminar mira a Mi galería.
2. Entra en Mi galería. La cámara se detiene en el umbral; hay un título del pasaje, cuatro obras y controles anterior/siguiente.
3. Sin mover el foco, pulsa flecha derecha: debe navegar a la primera obra. Usa siguiente, anterior y luego volver al atrio. El orden y las fichas deben coincidir con la estación.
4. Durante un desplazamiento, cambia el viewport de escritorio a 390 × 844. Comprueba el encuadre final de la obra y la ausencia de recorte por la ficha inferior.
5. Desde el atrio, gira al Oeste. Buscar y entrar no debe aceptar otra acción mientras gira; al terminar, prueba `cielo` y después una consulta sin coincidencias. La búsqueda lleva a la estación 0.
6. Abre `/?vista=estatica`, a 390 × 844. En Mi galería se ven las cuatro obras separadas, la navegación por teclado funciona y puedes regresar al atrio sin inicializar WebGL.

Comprobado en Chrome con el build de producción local del 30-12-2026; las comprobaciones de móvil usaron viewport emulado. El contexto WebGL perdido y la preferencia de movimiento reducido tienen pruebas del modelo de fase; aún corresponde comprobar la pérdida de contexto física y el tacto en dispositivo real antes de publicar (#6). No es una auditoría completa de rendimiento o accesibilidad.

El catálogo sigue limitado a cuatro obras verificadas. La ampliación corresponde al #4; los cambios de dirección artística al #3. La integración en main requiere confirmar CI.
