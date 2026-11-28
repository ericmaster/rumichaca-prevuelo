# REVIEW-UX — Rumichaca UI v2 (adversarial, solo capturas)

## Ronda 3 (2026-11-28)

Base: `docs/supervision/*.png` (desplegado, flujo real con IA: upload, pdf, foto, trampa, random, jurado, deck), `docs/supervision/expediente-impreso-1.png` (PDF real), `/workspace/ui-v2-shots/v3/*.png` (fixture local), referencia `docs/benchmark/farma-demo-*.png`. No se leyó código.

### ¿Parece generada por IA?

**No.** Ya se lee como producto fintech B2B. Cada pantalla tiene una cifra principal y una sola acción primaria: el pre-vuelo muestra `USD 350,00` con un resumen fijo y `Continuar a decisión`, y la decisión muestra `Descargar expediente (PDF)`. Las rutas son tarjetas seleccionables con una sola etiqueta `Más barata`. El checklist muestra solo lo pendiente y pliega lo listo, y las fuentes están en ⓘ. El estado bloqueado no muestra montos ni compara rutas. El expediente impreso parece un comprobante tipo Siigo (logo, partes, tablas, fuentes, hash corto). La voz es de pyme ("Pagarás USD 350,00 de ISD…"). Quedan restos de plantilla, todos menores y casi todos en el deck: eyebrow en MAYÚSCULAS, badge punteado, contador en mono, píldora roja para un mensaje que no es un error, y el aviso de la exención repetido 3 veces en la decisión. Lo que más resta credibilidad ya no es lo visual. Es que la app puede recomendar una ruta con precio inventado (R3-1).

### Estado N1–N9 (ronda 2)

1. **N1 RESUELTO.** En el desplegado, `Descargar expediente (PDF)` sale verde sólido y `JSON` blanco con borde, los dos juntos a la izquierda, y `Nuevo pre-vuelo` es un enlace a la derecha. El PDF real se genera (`pdf-1440-4-decision`, `pdf-390-4-decision`, `expediente-impreso-1`).
2. **N2 RESUELTO.** En el pre-vuelo desktop ya no está la tarjeta "Ruta más barata" en el héroe, solo hay un `Listo para decidir` y no queda el párrafo bajo el toggle (`pdf/foto/random-1440-3-prevuelo`). La repetición sigue en la decisión (ver R3-6).
3. **N3 RESUELTO.** `Cant.`, `Valor USD` y `Subpartida HS` quedan alineados con sus inputs (`pdf/foto/random-1440-2-revisar`).
4. **N4 RESUELTO.** La ruta en COP muestra `≈ USD 9.836,44 a TRM 3.498,46 (28 nov 2026)` (`pdf-390-3-prevuelo`, `random-1440-3-prevuelo`). Esto destapa R3-3.
5. **N5 RESUELTO.** Solo están abiertos los ⚠, los ✓ van en `▸ 4 listos`, la fuente está en ⓘ y el pre-vuelo desktop mide ≈ 1.516 px.
6. **N6 RESUELTO.** El bloqueado en móvil tiene un solo `Corregir factura` a todo el ancho y el banner ya no lleva botón (`v3/390-3-bloqueado`).
7. **N7 RESUELTO.** Latencias en `1,5 s / 12,9 s` y `p50 6,4 s · p95 13,0 s`, porcentajes como `2,5 %`, contadores sin tarjeta interna, y "Real vs simulado" en móvil sin etiquetas repetidas (`jurado-1440`, `jurado-390`). Queda un detalle en la grilla móvil (R3-9).
8. **N8 RESUELTO.** `Importación de bienes`, descripciones sin pista de tarifa, empresa coherente con el rubro y sin `(SIMULADO)`, y `1 listo` en singular (`random-1440-2-revisar`, `trampa-1440-3-prevuelo`).
9. **N9 RESUELTO (en la app).** `Paso N de 4` en sans, badge del header con borde sólido y `Usar esta` como secundario (`upload-1440/390-1-factura`). El deck sigue con el look viejo (R3-8).

### Problemas nuevos

#### R3-1. ALTO: la app recomienda y preselecciona una ruta con precio SIMULADO
**Captura:** `foto-1440-3-prevuelo.png`. `Fintech internacional (SIMULADA)` sale con el badge `Más barata` (USD 366,00), viene preseleccionada y el resumen dice "Ruta elegida: Fintech internacional (SIMULADA)". Por 1 clic, esa ruta pasa a la decisión y al expediente PDF.
**Qué está mal:** la respuesta principal del pre-vuelo (en móvil, la línea "Ruta más barata: …") sale de una comisión inventada, mientras las reales (Banco Pichincha, tarifario citado; Belo, en vivo) quedan detrás. Va contra "cada cifra con fuente + asOf" y "solo datos simulados para empresas/facturas; precios reales". Es lo primero que preguntará un jurado de Belo ("¿de dónde sale USD 86?"). Además, la recomendación cambia según el monto (con USD 8.000 gana la fintech, con USD 10.000 el banco), así que la demo no es predecible.
**Arreglo:**
- Que el ranking y la preselección solo consideren rutas con precio real y fuente (`source` + `asOf`). Una ruta SIMULADA nunca lleva `Más barata` ni queda preseleccionada.
- La fila simulada va al final, atenuada (`opacity:.7`), con la etiqueta `Precio ilustrativo · no comparable` en lugar del badge y sin tomar parte en la frase "Ruta más barata".
- Si el usuario la elige igual, el resumen y el PDF la marcan como `Ruta ilustrativa (SIMULADA): no usar para pagar`.
- Alternativa más simple: quitar la fintech simulada del comparador y dejarla solo en /jurado como "Simulada".

#### R3-2. MEDIO: en el caso principal de la demo, la ruta Belo sale apagada "Sin cotización"
**Captura:** `pdf-1440-3-prevuelo.png` muestra Belo gris, con `Proveedor recibe —` y `SIN FUENTE: falta bid USDT/COLt…`. En `pdf-390-3-prevuelo` (la misma factura, minutos después) sí hay cotización (`COP 34.412.400`).
**Qué está mal:** fallar cerrado es correcto, pero en un reto patrocinado por Belo, la ruta Belo muerta en el caso estrella resta mucho, y además depende de la suerte (429 por ráfagas). La fila deshabilitada sigue mostrando en ámbar "Cotización de referencia · pago a una S.A.S. no confirmado", que es ruido sobre una fila sin datos.
**Arreglo:**
- Usar la caché ya prevista: si hay precio de ≤ 5 min, mostrarlo con la etiqueta `Cotización de hace 3 min`. Solo sin caché va `SIN FUENTE`.
- En la fila sin cotización, un solo texto `SIN FUENTE: Belo no respondió · Reintentar` (enlace) y ocultar la línea ámbar.
- Antes de la demo, calentar la caché (una llamada a la API pública de precios unos 30 s antes).

#### R3-3. MEDIO: con la ruta Belo, el proveedor recibe menos que la factura y no se avisa
**Captura:** `random-1440-3-prevuelo.png` (`≈ USD 13.771,02` contra una factura de USD 14.000), `foto-1440-3-prevuelo.png` (`≈ USD 7.869,15` contra USD 8.000), `pdf-390-3-prevuelo.png` (`≈ USD 9.836,44` contra USD 10.000).
**Qué está mal:** las dos rutas en USD pagan la factura completa y Belo no, con una diferencia de USD 130 a 229. La pyme puede elegir una ruta que deja la factura impaga sin darse cuenta.
**Arreglo:** cuando `proveedorRecibeUSD < totalFactura`, mostrar debajo, en 13 px ámbar: `No cubre la factura: faltan ≈ USD 228,98`. El código calcula el monto, con la misma TRM/asOf. Mejor todavía, normalizar: `Para que reciba USD 14.000 completos, enviarías ≈ USD 14.232,73` y comparar el costo con esa base. Si no hay TRM: `SIN FUENTE: no comparo en USD`.

#### R3-4. BAJO: cortes de línea feos en cifras y fuentes
**Captura:** `random-1440-3-prevuelo.png` ("pagan 2,5 / % porque…"), `pdf/foto/random-1440-3-prevuelo.png` ("Acuerdo MPCEI-2026-0043- / A").
**Arreglo:** usar espacio de no separación entre número y unidad (`2,5\u00A0%`, `USD\u00A0350,00`) en todos los textos generados. En la columna "Estado y fuente", acortar a `Acuerdo 0043-A` con el nombre completo en ⓘ, o aplicar `white-space:nowrap` al código del acuerdo.

#### R3-5. BAJO: el paso 2 muestra números y fecha crudos
**Captura:** `pdf-1440-2-revisar.png`, `foto-1440-2-revisar.png` (`6000`, `20000`, `10000`, `2026-11-24`).
**Arreglo:** dar formato al salir del campo (`6.000,00`, `20.000`), con el valor crudo solo mientras se edita. Fecha como `24 nov 2026` (o `type=date` con locale es-EC). En `random-1440-2-revisar`, la hoja simulada corta "USD / 5.000,00" en dos líneas: usar `white-space:nowrap` en el monto.

#### R3-6. BAJO: la exención sigue repetida 3 veces en la decisión
**Captura:** `pdf-1440-4-decision.png`, `pdf-390-4-decision.png`
**Arreglo:** la etiqueta `ISD (sin exención, caso conservador)` pasa a `ISD estimado`. Se borra la nota gris dentro de la tarjeta y queda solo la línea del footer. El PDF ya lo dice abajo.

#### R3-7. BAJO: el expediente PDF pide un último pulido de comprobante
**Captura:** `expediente-impreso-1.png`
- `Valor USD` alineado a la izquierda e `ISD` a la derecha: los montos van todos a la derecha con `tabular-nums`.
- HS en mono con mucho tracking (`3902.10.00.00`): usar la misma sans tabular o mono sin `letter-spacing`.
- Agregar una fila `Total` en "Líneas de factura e ISD" (USD 10.000,00 · ISD USD 350,00).
- `2 línea(s)` → `2 líneas`. En el checklist, quitar la palabra "Pendiente:" del detalle, porque la columna Estado ya lo dice.
- La columna `Lado` (EC/CO/General) no coincide con la app, que agrupa por Ecuador/Colombia/General: usar los mismos nombres.

#### R3-8. BAJO: el deck conserva el look de consola que la app ya dejó
**Captura:** `deck-1440.png`, `deck-390.png`
- Eyebrow `30X HACKATHON · RETO…` en MAYÚSCULAS con tracking → sentence case, 14 px.
- Badge `DEMO · DATOS SIMULADOS` punteado → borde sólido, igual que la app.
- `1 / 10` en mono → sans tabular.
- `Esta aplicación nunca mueve dinero.` en una píldora roja: el rojo es para bloqueos. Usar neutro o verde.
- La cita repite el subtítulo ("Rumichaca es el pre-vuelo de pagos Ecuador → Colombia…") → empezar en "El modelo lee la factura, el código decide el ISD…".

#### R3-9. BAJO: detalles de /jurado y del paso 1
**Captura:** `jurado-1440.png`, `jurado-390.png`, `upload-1440-1-factura.png`
- Título `Evaluación /jurado` (se cuela la ruta) → `Evaluación para el jurado`.
- En 390, la grilla de contadores 2×2 deja "Latencia" huérfana y con bordes desiguales → latencia a todo el ancho con su separador, o una lista de 5 filas con el valor a la derecha.
- Tarjeta de ejemplo: "+ inyección" suena a moldeo o a medicina → `+ intento de inyección de instrucciones`.
- Checklist: "Motivo de envío… (opcional elegirlo arriba)" con el selector a la derecha → `Opcional · elígelo aquí`. Si es opcional, no debería contar en "pendientes".

---

## Ronda 2 (2026-11-28)

Base: `docs/supervision/*.png` (desplegado, flujo real con IA), `/workspace/ui-v2-shots/v3/*.png` (fixture local), referencia `docs/benchmark/farma-demo-*.png`. No se leyó código.

### ¿Parece generada por IA?

**No, en su mayoría.** El salto es real. Ahora hay una cifra principal por pantalla (`USD 350,00`) y una línea-respuesta en voz de pyme ("Pagarás USD 350,00 de ISD. 1 línea paga 2,5 % porque está en el listado oficial…"). La ruta viene preseleccionada en una tarjeta clicable, hay un resumen fijo a la derecha y los números usan sans tabular con un solo formato. En móvil hay una columna real con CTA fijo, y el estado bloqueado ya no muestra montos. Se parece más a Mercury/Alegra que a una plantilla.
Quedan tres rastros de plantilla: (1) el mismo dato repetido 3 veces en desktop (ISD y ruta en el héroe, en la tarjeta destacada y en el resumen; `Listo para decidir` ×2); (2) el descargo de la exención en 3–4 lugares por pantalla; (3) un checklist de 9 ítems idénticos, cada uno con 2 líneas grises de 12 px, en el pre-vuelo desktop.

### Estado de los 10 problemas de la ronda 1

1. **RESUELTO.** Bloqueado sin montos: ISD `—` por línea, rutas "no comparadas", resumen `—`, "Subpartida por línea" ✓ y el resto atenuado (`trampa-1440-3-prevuelo`, `v3/390-3-bloqueado`).
2. **RESUELTO.** Cant. muestra `4000` / `20000` completos, la descripción se ajusta en 2 líneas, hay ícono 🗑 y el encabezado dice `Subpartida HS` (`pdf-1440-2-revisar`). Queda un desalineado nuevo de encabezados (ver N3).
3. **RESUELTO.** Línea-respuesta "Ruta más barata…", la ruta más barata viene preseleccionada con badge único `Más barata`, las tarjetas son clicables, el resumen es sticky con CTA habilitado y el orden va por costo (`pdf/foto/random-1440-3-prevuelo`).
4. **RESUELTO.** Pre-vuelo en 390 ≈ 1.750 px: línea en 2 filas, ruta compacta, notas y checklist plegados, CTA fijo (`pdf-390-3-prevuelo`).
5. **RESUELTO.** La miniatura de la página 1 se ve en 390, sin bloque negro, y hay botón `Abrir PDF` (`pdf-390-2-revisar`).
6. **PARCIAL.** El flujo ya es consistente (`USD 10.000,00`, `2,5 %`, HS con puntos). En /jurado sigue `2,5%` / `0%` sin espacio y la latencia sale como `4.596 ms / 12.898 ms` (`jurado-1440`).
7. **PARCIAL.** Encabezados sin MAYÚSCULAS, mono solo en HS/NIT/RUC y badges sólidos. Siguen el badge punteado del header (`Demo · datos simulados`), `Paso 3 de 4` en mono (390) y la tarjeta dentro de tarjeta en los contadores de /jurado.
8. **PARCIAL.** El ID del modelo pasó a ⓘ, hay una fuente por fila y el checklist se agrupa por Ecuador/Colombia/General. Pero la exención sigue apareciendo en héroe + footer + checklist ("sin exención, caso conservador") + decisión (texto y etiqueta `ISD (sin exención, caso conservador)`).
9. **PARCIAL.** Decisión: título "Expediente listo para tu banco", PDF como primario, fecha legible y hash en `Trazabilidad`. /jurado: arranca con una corrida real y `Cargar ejemplo de ataque`. Pero en el flujo desplegado el botón PDF sale apagado (ver N1).
10. **RESUELTO.** `Generar factura de ejemplo` ya no está en la zona de arrastre, el stepper es suave, en 390 la nav va a `Menú`, el deck está centrado y dice `2 líneas`.

### Problemas nuevos

#### N1. ALTO: en el flujo desplegado, "Descargar expediente (PDF)" se ve deshabilitado
**Captura:** `pdf-1440-4-decision.png`, `pdf-390-4-decision.png`. En el fixture `v3/1440-4-decision.png` sí sale verde sólido.
**Qué está mal:** el entregable principal (la "foto" de la demo) aparece gris-verde lavado, como deshabilitado. A la vez, `JSON` sale relleno verde oscuro con texto oscuro: queda más fuerte que el primario y no pasa contraste (~2:1). `Nuevo pre-vuelo` también se ve apagado. Pasa en dos capturas independientes del desplegado, así que no es casualidad. El jurado verá un botón principal muerto.
**Arreglo:**
- Si el PDF se genera en el cliente o en el servidor y está "cargando": `disabled` solo mientras dura, con texto `Generando PDF…` y spinner de 16 px. Al terminar, vuelve a `background:var(--green-900); color:#fff`. Si falla: mensaje en línea `No se pudo generar el PDF · Reintentar` y dejar el JSON disponible.
- Si está deshabilitado porque al desplegado le falta algo, arreglarlo y verificarlo en producción antes de la demo (abrir el PDF descargado).
- `JSON` siempre secundario: `background:#fff; border:1px solid var(--line); color:var(--ink)`, sin estado `:focus`/`:active` relleno que persista tras el click (`:focus-visible` con outline, no fondo).
- Disposición: `display:flex; gap:12px` con PDF y JSON juntos a la izquierda, y `Nuevo pre-vuelo` como enlace de texto a la derecha (`margin-left:auto`). Hoy `space-between` deja `JSON` flotando en el centro.

#### N2. MEDIO: el pre-vuelo desktop repite el mismo dato 3 veces
**Captura:** `pdf-1440-3-prevuelo.png`, `foto-1440-3-prevuelo.png`, `random-1440-3-prevuelo.png`
**Qué está mal:** `USD 350,00` aparece en el héroe y en el resumen. La ruta y `USD 447,96` aparecen en la tarjeta destacada del héroe, en la tarjeta seleccionada y en el resumen. `Listo para decidir` aparece junto al H1 y en el resumen. La exención, en héroe + checklist + footer. El ojo no sabe cuál es "la" respuesta.
**Arreglo:**
- En ≥1024 px (cuando el resumen sticky está visible), ocultar la tarjeta verde "Ruta más barata…" del héroe; en móvil se queda (ahí no hay resumen).
- Quitar el badge `Listo para decidir` del resumen y dejar solo el del H1.
- Exención: solo el toggle + `NO VERIFICADO` en el héroe y la línea del footer. Borrar el párrafo gris bajo el toggle y el "(sin exención, caso conservador)" del ítem "Cálculo ISD con fuente" del checklist.

#### N3. MEDIO: encabezados de la grilla de líneas desalineados con los inputs
**Captura:** `pdf-1440-2-revisar.png`, `trampa-1440-2-revisar.png`, `foto-1440-2-revisar.png`
**Qué está mal:** `Cant.` queda encima del hueco entre Cant. y Valor, `Valor USD` encima del borde derecho de su input y `Subpartida HS` corrido a la derecha. En una pantalla de "verifica los datos", parece que cada número va con otra columna.
**Arreglo:** el encabezado y las filas deben compartir la misma grilla: `.lines-head,.lines-row{display:grid;grid-template-columns:minmax(0,1fr) 12ch 14ch 17ch 40px;column-gap:8px;}`. Encabezados numéricos con `text-align:right; padding-right:12px` (igual al padding del input) y `Subpartida HS` con `text-align:left; padding-left:12px`.

#### N4. MEDIO: "Proveedor recibe" compara monedas distintas
**Captura:** `pdf-1440-3-prevuelo.png`, `random-1440-3-prevuelo.png`, `pdf-390-3-prevuelo.png`
**Qué está mal:** dos rutas dicen `Proveedor recibe USD 10.000,00` y Belo dice `COP 34.412.400`. La pyme no puede saber si el proveedor recibe lo mismo, más o menos. Es justo la pregunta que la tabla debería responder.
**Arreglo:** en la ruta en COP, añadir debajo del monto `≈ USD 9.837,xx a TRM 3.498,46 (28 nov 2026)` en 13 px gris, con el valor calculado por el código y fuente/asOf visibles. Si no hay TRM, `SIN FUENTE: no comparo en USD`.

#### N5. MEDIO: el checklist del pre-vuelo desktop sigue siendo un muro
**Captura:** `pdf-1440-3-prevuelo.png` (≈ 830 px de checklist), `trampa-1440-3-prevuelo.png`
**Qué está mal:** 9 ítems iguales, cada uno con título + motivo + fuente en 12 px gris. En móvil ya se pliega (`4 listos · 5 pendientes`); en desktop no.
**Arreglo:** mismo patrón que en móvil. Mostrar abiertos solo los pendientes (⚠/✗); los ✓ van en `<details><summary>4 listos</summary>`. La fuente de cada ítem va en un ⓘ con tooltip y no como tercera línea. Objetivo: pre-vuelo desktop ≤ 1.500 px.

#### N6. BAJO: CTAs redundantes en el bloqueado móvil
**Captura:** `v3/390-3-bloqueado.png`
**Qué está mal:** `Volver a revisar datos` (banner), `Editar` y `Corregir factura` (barra fija) llevan al mismo sitio.
**Arreglo:** en bloqueado, la barra fija muestra un único botón a todo el ancho, `Corregir factura`. Quitar `Editar` y quitar el botón del banner (el banner se queda solo con el texto).

#### N7. BAJO: /jurado, pulido de formato y móvil
**Captura:** `jurado-1440.png`, `jurado-390.png`
- Latencia `4.596 ms / 12.898 ms` (hace salto de línea) → `4,6 s / 12,9 s`. Mismo cambio en "Set ciego" (`p50 6,4 s · p95 13,0 s`).
- `2,5%` / `0%` → `2,5 %` / `0 %`.
- Contadores: quitar el borde y el fondo de cada mini-tarjeta (son tarjetas dentro de una tarjeta). Bastan una fila de 5 columnas con separador de 1 px y valores a 24 px.
- 390: "Real vs simulado" repite `Componente:/Estado:/Detalle:` en cada fila → fila 1 nombre + badge a la derecha, fila 2 detalle en 13 px, sin etiquetas.

#### N8. BAJO: textos crudos y datos de ejemplo incoherentes
**Captura:** `random-1440-3-prevuelo.png`
- `Motivo seleccionado: importacion` (enum crudo, sin tilde) → mostrar la etiqueta del catálogo: `Importación de bienes`.
- La factura aleatoria trae `Medicamentos… (0% sector farmacéutico)`: la descripción le dicta la respuesta a la IA. Quitar el paréntesis de la descripción generada.
- La empresa (`Textiles y Fibras de Antioquia S.A.S. (SIMULADO)`) no cuadra con los ítems (medicamentos, vajilla). Usar nombres coherentes con el rubro y quitar el sufijo `(SIMULADO)`, porque el header ya lo dice.
- `1 listos · 8 pendientes` (`trampa-1440-3-prevuelo`) → pluralizar: `1 listo`.

#### N9. BAJO: restos del look consola
**Captura:** `pdf-390-3-prevuelo.png`, `upload-1440-1-factura.png`
- `Paso 3 de 4` en mono → fuente de interfaz (`font-family:inherit`).
- Badge del header `Demo · datos simulados` con borde punteado → `border-style:solid`.
- Paso 1: cuatro botones verdes sólidos compiten (`Elegir archivo…` + 3× `Usar esta`) → `Usar esta` en estilo secundario (borde verde, fondo blanco), así el único primario es la subida.

---

## Ronda 1

Fecha: 2026-11-28 · Revisor: diseño de producto fintech B2B · Base: capturas de `docs/benchmark/`, `docs/supervision/` y `/workspace/ui-v2-shots/v2/`. No se leyó código.

---

## 1. ¿Parece generada por IA?

**Parcialmente. Pasos 1–2: No. Paso 3, paso 4 y /jurado: Sí.**

Gran salto frente a `rumi-old-*` (Tailwind por defecto, botón índigo, chips "Caso A/B/C", textarea vacío: plantilla pura). La v2 tiene marca propia (fondo cálido, un solo verde, logo), tarjetas de ejemplo con miniatura real de la factura y un stepper claro. Eso ya no huele a IA.

Donde sí se nota la plantilla:

- **Monoespaciada en todo número** (`USD 350,00`, `NO MEDIDO`, hashes, cantidades). Parece consola de dev, no producto financiero.
- **Micro-etiquetas en MAYÚSCULAS por todas partes** (`ISD TOTAL ESTIMADO POR CÓDIGO`, `DESCRIPCIÓN`, `RUTA`, `COSTO TOTAL`…). En 390 se repiten una vez por celda.
- **Badges repetidos y con borde punteado**: `Demo · datos simulados`, `leído de la factura` (×2 en la misma pantalla), `SIMULADA` (×2 en la misma fila), `NO VERIFICADO`, `LISTO PARA DECIDIR`, `LISTADA 2.5%`. Cuando todo es badge, nada destaca.
- **El mismo patrón de bloque copiado**: "Título a la izquierda + subtítulo gris a la derecha + tabla con borde dentro de tarjeta con borde" en Líneas, Rutas, Expediente, Contadores, Real vs simulado, Pega-tu-ataque, Verificar cadena, Set ciego. Tarjeta dentro de tarjeta.
- **Copy de cumplimiento repetido**: "sin exención de $1.446/quincena (no verificado con contador)" aparece 3–4 veces por pantalla; "nunca mueve dinero" 3 veces en Decisión.
- **Texto de sistema expuesto**: `modelo @cf/mistralai/mistral-small-3.1-24b-instruct`, `Hash de registro: 9c4b…9c4b · Anterior: 0000…0000`, `2026-11-28T03:35:00-05:00`, `(R4)`, `orden 674`.
- **Densidad sin jerarquía** en paso 3: notas de 11–12 px gris, 9 ítems de checklist con la misma forma, ninguna respuesta destacada.
- **Inconsistencia de formato** (síntoma típico de piezas generadas por separado): `USD 350,00` vs `USD 350.00` vs `10000.00` vs `(8500)`; `2,5%` (Jurado) vs `2.5%` (badge); HS `3902.10.00.00` vs `3902100000`.

## 2. Comparada con Farmaenlace

**Igual de bien**
- Fondo cálido + un solo color de acento + banda de demo en el header (`IA y servicios simulados` ↔ `Demo · datos simulados`).
- Bordes redondeados, botones primarios sólidos, contraste correcto.
- Paso 1 tiene la claridad de Farma: una zona de acción, un CTA primario, alternativas obvias.
- Footer con descargos cortos (equivalente a "No diagnostica · No reemplaza…").

**Le falta**
- **Un momento focal.** Farma tiene el cupón (color, tamaño, borde): se ve en 1 s. Rumichaca no tiene el equivalente en el resultado: el "USD 350,00" compite con 4 tarjetas de igual peso.
- **Una pregunta por pantalla.** Farma pide una cosa (cédula). El paso 3 pide leer ISD + líneas + rutas + 9 documentos + elegir ruta.
- **Tamaño de texto.** Farma usa ~18 px de cuerpo; el paso 3 de Rumi usa 12–13 px en notas y fuentes.
- **Diseño pensado primero para móvil.** Farma es una columna nativa; Rumi en 390 es la tabla de escritorio apilada (5.190 px de alto en pre-vuelo).
- **Voz.** Farma habla a la persona ("¿me ayudas con tu número de cédula?"). Rumi habla como un log ("Coherencia descripción-HS verificada", "Tarifas fijadas por código sobre 2 línea(s)").
- **Objetivos táctiles.** Farma: botones de 56 px. Rumi: radios de ~13 px para elegir ruta, que es la acción clave.

## 3. Top 10 problemas

### 1. ALTO — Pantalla bloqueada sigue mostrando montos
**Captura:** `trampa-1440-3-prevuelo.png`
**Qué está mal:** el titular dice `SIN FUENTE: no calculo`, pero justo debajo: `Conocido: USD 350,00 · Máximo si sin resolver: USD 350,00`, la tabla Líneas muestra `USD 150,00` / `USD 200,00`, Rutas muestra `Comisión USD 91,00 + ISD pendiente` y `Proveedor recibe USD 8.500,00` (usa el total declarado, que es justo el dato inconsistente). En el checklist, "Subpartida por línea" falla con el motivo del total. Contradice "falla cerrado" frente al jurado.
**Arreglo:**
- Si `estado=BLOQUEADO`: la columna ISD de Líneas muestra `—` (gris, `aria-label="bloqueado"`); ocultar la línea `Conocido/Máximo`.
- Tabla Rutas: reemplazar con una sola fila vacía: "Rutas no comparadas: corrige el total para continuar." Sin cifras.
- Checklist: "Subpartida por línea" debe quedar ✓ (las subpartidas sí están bien); solo "Factura comercial" queda ✗.
- Banner rojo: mantener; atenuar el resto con `opacity:.5; pointer-events:none` en las tarjetas siguientes.

### 2. ALTO — Inputs de líneas truncan cifras (riesgo de error de dato)
**Captura:** `pdf-1440-2-revisar.png`, `trampa-1440-2-revisar.png` (CANT. muestra `2000`; en `pdf-390-2-revisar.png` la misma línea dice `20000`). Descripción cortada: `…grado inyecció`, `…gránulo:`, `…250 r`.
**Qué está mal:** en una pantalla de "verifica los datos", el usuario ve un número distinto al real. Inaceptable en fintech.
**Arreglo:**
```css
.lines-grid{grid-template-columns:minmax(0,1fr) 10ch 12ch 15ch 40px;}
.lines-grid input[inputmode=numeric]{min-width:10ch;text-align:right;font-variant-numeric:tabular-nums;}
.lines-grid .desc{white-space:normal;} /* textarea autosize de 1–2 líneas */
```
"Quitar" → botón ícono 🗑 de 32×32 con `aria-label="Quitar línea"`. Encabezado `SUBPARTIDA HS (10 DÍGITOS)` → `Subpartida HS`, con el formato en placeholder `0000.00.00.00`.

### 3. ALTO — El pre-vuelo no da una respuesta ni una acción obvia
**Captura:** `pdf-1440-3-prevuelo.png`, `foto-1440-3-prevuelo.png`, `random-1440-3-prevuelo.png`
**Qué está mal:** no hay ruta preseleccionada ni destacada. El CTA `Continuar a decisión` está deshabilitado, con la pista `Elige una ruta disponible en la tabla` en 11 px debajo, a ~1.700 px del lugar donde está la tabla. Los radios miden ~13 px. El orden de las rutas cambia entre corridas sin explicación.
**Arreglo:**
- Debajo del ISD, una línea-respuesta de 20 px: **"Ruta más barata: Transferencia bancaria — USD 447,96 en total (comisión + ISD)."**
- Preseleccionar la más barata. Cada fila es una `label` clicable completa (`min-height:64px; border:2px solid transparent;` y `border-color:var(--green)` cuando está seleccionada); radio de 20 px.
- Un solo badge `Más barata` en la fila ganadora. Quitar el segundo `SIMULADA` (queda solo en el nombre).
- CTA habilitado por defecto. En desktop, resumen fijo a la derecha (`position:sticky; top:24px`) con ISD, ruta elegida y botón.

### 4. ALTO — Móvil 390: el pre-vuelo es una tabla apilada de 5.190 px
**Captura:** `pdf-390-3-prevuelo.png`
**Qué está mal:** cada celda lleva su propia etiqueta en MAYÚSCULAS (`VALOR USD`, `CÓDIGO HS`, `ESTADO Y FUENTE`, `ISD`…). Cada ruta ocupa ~450 px; 9 ítems de checklist completos. El CTA queda al final, deshabilitado.
**Arreglo:**
- Línea en móvil (2 filas): `Resina de polipropileno…` / `3902.10.00.00 · 2,5% · USD 150,00`. Fuente en `<details>Fuente</details>`.
- Ruta en móvil: fila 1 `Transferencia bancaria` + `USD 447,96` a la derecha (16 px, bold); fila 2 `Proveedor recibe USD 10.000,00`; las notas van en `<details>Ver 3 notas</details>`.
- Checklist: resumen `4 listos · 5 pendientes` y expandir.
- CTA fijo abajo: `position:sticky; bottom:0; padding:12px 16px env(safe-area-inset-bottom)`.
- Objetivo: ≤ 2.000 px de alto.

### 5. ALTO — Móvil 390: vista previa del PDF negra y vacía
**Captura:** `pdf-390-2-revisar.png` (bloque negro de ~300 px; en 1440 sí renderiza).
**Qué está mal:** parece roto, en la pantalla donde se pide confiar en la lectura de la IA.
**Arreglo:** renderizar la página 1 como imagen (canvas pdf.js o la miniatura que ya existe en las tarjetas del paso 1). En ≤480 px: miniatura de `max-height:220px; object-fit:contain; background:#fff` + botón `Abrir PDF`. Quitar el fondo `#222` del contenedor (también sobra en 1440 bajo la hoja).

### 6. MEDIO — Formato de números y códigos inconsistente
**Captura:** `pdf-1440-3-prevuelo.png` (checklist: `USD 10000.00`, `USD 350.00`), `trampa-1440-3-prevuelo.png` (`(8500)`, `(10000)`), badges `LISTADA 2.5%` vs `2,5%` en Jurado, HS `3902100000` en paso 3 vs `3902.10.00.00` en paso 2.
**Arreglo:** un solo formateador `new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'})` (o `USD 1.234,56` fijo) en tablas, checklist y textos dinámicos; porcentajes `2,5 %`; HS siempre con puntos `3902.10.00.00`. COP: `COP 34.412.400`, coherente.

### 7. MEDIO — Look de consola: monoespaciada, MAYÚSCULAS, badges punteados
**Captura:** todas las de paso 3, `1440-4-decision.png`, `1440-jurado.png`
**Arreglo:**
```css
.amount{font-family:inherit;font-variant-numeric:tabular-nums;font-feature-settings:"tnum";}
.mono{/* solo NIT, RUC, HS, hash */}
th,.eyebrow{text-transform:none;letter-spacing:0;font-size:13px;color:var(--muted);font-weight:500;}
.badge{border:1px solid transparent;border-style:solid;} /* adiós dashed */
```
Máximo 1 badge por tarjeta. Borrar el `leído de la factura` repetido (dejar el de la tarjeta, quitar el del subtítulo). El badge `SIMULADA` del título del paso 2 (random) y el `datos generados (SIMULADA)` sobran: el header ya lo dice. Quitar el borde interno de las tablas dentro de tarjetas (una sola caja).

### 8. MEDIO — Copy redundante y texto de sistema
**Captura:** `pdf-1440-3-prevuelo.png`, `1440-4-decision.png`
**Qué está mal:** la exención aparece en el texto marrón del hero, en el toggle, en el checklist y en el footer. La fuente se duplica (`SRI: tarifa general ISD 2026 5% (no figura en el listado)` + `5% general por no figurar en el listado`). El subtítulo muestra el ID del modelo. Los títulos del checklist terminan en `(EC)`/`(CO)`.
**Arreglo:**
- Subtítulo: `El modelo leyó la factura; el código fijó el ISD con el listado oficial · 1,5 s`. El ID del modelo va en un tooltip ⓘ o en /jurado.
- Exención: solo junto al toggle (`Exención $1.446/quincena · NO VERIFICADO`) y en el footer; borrar el texto marrón.
- Una línea de fuente por fila.
- Agrupar el checklist en dos subtítulos, `Ecuador` y `Colombia`, en vez del sufijo.

### 9. MEDIO — Decisión y /jurado se ven de backoffice técnico, no de producto
**Captura:** `1440-4-decision.png`, `390-4-decision.png`, `1440-jurado.png`, `390-jurado.png`
**Qué está mal:**
- Decisión: el héroe es un hash verde en mono (`9c4b…9c4b · Anterior: 0000…0000`, parece de relleno). La fecha va en ISO crudo. El primario es `Descargar paquete (JSON)` (una pyme no abre JSON).
- /jurado: abre con `NO MEDIDO` gigante y 4 contadores en `0`. `Probar ataque` aparece deshabilitado sin explicación. Parece roto en la demo.

**Arreglo:**
- Decisión: título `Expediente listo para tu banco`; primario `Descargar expediente (PDF)`, secundario `JSON`. Fecha `28 nov 2026, 03:35`. Hash a 12 px en `<details>Trazabilidad</details>`.
- /jurado: correr la arena antes de la demo, o mostrar un estado vacío como héroe: "Aún no se corre la arena — `Correr 20 casos (~20 s)`". Ocultar contadores en 0. Agregar `Cargar ejemplo de ataque` junto al textarea.

### 10. BAJO — Ruido menor de layout
**Captura:** `upload-1440-1-factura.png`, `1440-deck.png`, `390-deck.png`, `pdf-1440-2-revisar.png`
- `Generar factura de ejemplo` duplica las 3 tarjetas de abajo → quitarlo de la zona de arrastre.
- Stepper: paso activo con relleno verde oscuro completo pesa más que el H1 → `background:var(--green-50); color:var(--green-900); border:1px solid var(--green-300)`.
- Nav `Pre-vuelo` activo + stepper = doble indicador; en 390 la nav ocupa 50 px extra → mover Jurado/Deck a un menú o al footer en móvil.
- Deck 1440: 40 % inferior vacío → centrar verticalmente (`min-height:100dvh; display:grid; place-content:center`).
- `Líneas de la factura (2/12)`: el "/12" no explica nada → `2 líneas`.

## 4. Qué la haría ver profesional (Stripe / Mercury / Alegra / Siigo)

1. **Una cifra héroe por pantalla, una acción primaria.** Mercury: el saldo y un botón. Aquí: "ISD USD 350,00 · Ruta más barata USD 447,96 · [Continuar]".
2. **Sans con numerales tabulares** (Inter / IBM Plex Sans + `tnum`), números alineados a la derecha. Mono solo para identificadores.
3. **Escala tipográfica corta**: 13 / 15 / 18 / 24 / 36. Cuerpo ≥ 15 px. Nada de 11 px gris para datos que importan.
4. **Divulgación progresiva** (Stripe): las fuentes y notas viven en ⓘ / `details`, no en la tabla. La trazabilidad existe, pero no grita.
5. **Estados con punto + texto** (`● Listada 2,5 %`), no pastillas con borde. Rojo solo para bloqueo.
6. **Resumen fijo a la derecha en desktop** y CTA fijo abajo en móvil.
7. **Un solo contenedor por sección** (sin tarjeta dentro de tarjeta); filas de tabla de 48 px, separadores de 1 px.
8. **Voz de pyme, al estilo Alegra/Siigo**: "Pagarás USD 350 de ISD. 1 línea paga 2,5 % porque está en el listado oficial." en vez de "Tarifas fijadas por código sobre 2 línea(s)".
9. **Entregable reconocible**: expediente en PDF con logo, tabla y fuentes, como un comprobante de Siigo. Esa es la "foto" de la demo.
10. **Formato consistente** en todo: moneda, fecha y HS, con un solo formateador.

---

Veredicto: AJUSTAR — 2026-11-28
