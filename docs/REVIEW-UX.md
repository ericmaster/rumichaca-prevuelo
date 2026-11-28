# REVIEW-UX — Rumichaca UI v2 (adversarial, solo capturas)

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
