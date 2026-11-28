# Auditoría móvil (360–390 px) — `/` y `/jurado`

Revisión de [`docs/mobile-shots/m-home.png`](mobile-shots/m-home.png) y [`docs/mobile-shots/m-jurado.png`](mobile-shots/m-jurado.png) junto con `web/src/**` y `web/src/styles.css`. Solo lista de hallazgos (sin editar `web/`).

## Prioridad ALTO

1. **Tablas anchas con scroll horizontal forzado y columnas comprimidas**
   - Evidencia: [`m-jurado.png`](mobile-shots/m-jurado.png) (tabla `Real vs simulado` comprime `Detalle` y exige scroll horizontal); `web/src/styles.css:137-141`; `web/src/pages/PreflightPage.tsx:383-449` (`Líneas e ISD`, 5 columnas) y `483-572` (`Comparación de rutas`, 5 columnas); `web/src/pages/JuradoPage.tsx:255-285` (`Arena`, 4 columnas).
   - Arreglo: Convertir `table` en tarjetas apiladas (`display: block` con etiquetas `data-label`) dentro de `@media (max-width: 640px)`.

2. **Objetivos táctiles menores a 44 px en navegación, botones, select y checkboxes**
   - Evidencia: [`m-home.png`](mobile-shots/m-home.png); `web/src/styles.css:43` (`.nav a` `padding: 0.2rem 0.4rem`), `58` (`button` `padding: 0.45rem 0.85rem`), `64` (`button.small` `padding: 0.25rem 0.55rem`), `74` (`select` `padding: 0.35rem 0.55rem`); `web/src/pages/PreflightPage.tsx:352,516,602` (`checkbox` y `radio` en tamaño nativo).
   - Arreglo: Aplicar `min-height: 44px` en `button`, `.nav a`, `select` y `.toggle` (y `min-width: 44px` en `.nav a` y `button.small`) bajo `@media (max-width: 640px)`.

3. **Botones de casos demo largos ocupan todo el primer pantallazo en 390 px**
   - Evidencia: [`m-home.png`](mobile-shots/m-home.png) (los 3 botones `Caso A...`, `Caso B...`, `Caso C...` empujan el `textarea` y el botón `Analizar` hacia la mitad inferior); `web/src/styles.css:49` y `web/src/pages/PreflightPage.tsx:281-293`.
   - Arreglo: Usar texto más corto o carrusel horizontal (`flex-wrap: nowrap; overflow-x: auto`) en `.btn-row` de casos demo manteniendo `min-height: 44px`.

## Prioridad MEDIO

4. **Controles de análisis (`Analizar`, `Motivo del envío`, `Exención`) desalineados en filas irregulares**
   - Evidencia: [`m-home.png`](mobile-shots/m-home.png) (`Analizar` queda solo arriba, `Motivo` y `select` en segunda fila, checkbox abajo); `web/src/styles.css:106-113` y `web/src/pages/PreflightPage.tsx:318-360`.
   - Arreglo: Cambiar `.controls` a `flex-direction: column; align-items: stretch` y `width: 100%` en `button.primary` y `select` bajo `@media (max-width: 640px)`.

5. **Grid de contadores en `/jurado` con tarjetas de altura desigual**
   - Evidencia: [`m-jurado.png`](mobile-shots/m-jurado.png) (`Latencia p50 / p95` y `Costo por consulta` saltan a 2 líneas mientras las otras 4 tarjetas quedan en 1); `web/src/styles.css:176-183` y `web/src/pages/JuradoPage.tsx:291-324`.
   - Arreglo: Fijar `grid-template-columns: repeat(2, 1fr)` y `.stat-val { font-size: 1rem }` en `@media (max-width: 640px)`.

6. **Titular de `/jurado` ocupa 4 líneas en 390 px**
   - Evidencia: [`m-jurado.png`](mobile-shots/m-jurado.png) (`8/8 normales · 0/12 trampas aceptadas · 27 nov 2026 20:55 (UTC-5)`); `web/src/styles.css:174,196` y `web/src/pages/JuradoPage.tsx:209-213`.
   - Arreglo: Ajustar `.headline` a `font-size: 1.05rem; line-height: 1.3` en `@media (max-width: 640px)`.

7. **Textarea con fuente < 16 px (dispara zoom automático en iOS Safari)**
   - Evidencia: [`m-home.png`](mobile-shots/m-home.png); `web/src/styles.css:97` (`textarea` `font: 0.92rem/1.45 ...` ≈ 14.7 px); `web/src/pages/PreflightPage.tsx:300` (`rows={7}`) y `web/src/pages/JuradoPage.tsx:383` (`rows={5}`).
   - Arreglo: Fijar `font-size: 1rem` en `textarea`, `input` y `select` bajo `@media (max-width: 640px)` para evitar zoom en iOS.

8. **Banners de error/éxito sin `overflow-wrap` para hashes o razones largas**
   - Evidencia: `web/src/styles.css:118-135` (`.banner-error` y `.banner-ok` carecen de `overflow-wrap: anywhere`).
   - Arreglo: Añadir `overflow-wrap: anywhere` a `.banner-error`, `.banner-ok` y `.cite`.

## Prioridad BAJO

9. **Contraste ajustado de `--muted` (`#4b5563`) en texto pequeño (`.cite`, `th`)**
   - Evidencia: [`m-jurado.png`](mobile-shots/m-jurado.png); `web/src/styles.css:5,141,147` (`0.8rem` en `.cite` y `0.85rem` en `th` sobre `#f9fafb`).
   - Arreglo: Oscurecer `--muted` a `#374151` y subir `.cite` a `0.85rem`.

10. **Footer en `/jurado` usa `word-break: break-all` y parte palabras normales**
    - Evidencia: `web/src/styles.css:191` y `web/src/pages/JuradoPage.tsx:448-451`.
    - Arreglo: Reemplazar `word-break: break-all` por `overflow-wrap: anywhere` en `.foot`.

11. **Badge `SIMULADA` pegado verticalmente al radio de la ruta en celdas estrechas**
    - Evidencia: `web/src/pages/PreflightPage.tsx:508-525` y `web/src/styles.css:149-158`.
    - Arreglo: Añadir `margin-top: 0.25rem` a `td .badge` para separarlo del `<label>`.
