# Guion de video — Rumichaca (≤ 3:00)

Duración objetivo: ~2:45 (máximo 3:00). Narración en español (~150 palabras/min; total: 368 palabras).
URL de grabación: `https://rumichaca-prevuelo.ericmaster.workers.dev`

## Tabla por beat

| id | tiempo | qué se ve (acción exacta en la UI) | narración (texto literal) |
|---|---|---|---|
| `b1` | 0:00–0:25 | Portada en `/` (`https://rumichaca-prevuelo.ericmaster.workers.dev`). Se muestran el título `Rumichaca`, el subtítulo `Pre-vuelo de pagos Ecuador → Colombia. El modelo lee, el código decide.` y los tres botones de casos demo. | Una pyme en Quito importa insumos desde Colombia por diez mil dólares. Su banco le da la comisión del wire: noventa y siete dólares con noventa y seis. Pero nadie le muestra cuánto es el impuesto a la salida de divisas ni qué documentos faltan antes de pagar. En este escenario, el ISD son trescientos cincuenta dólares, y hasta quinientos si se aplica el cinco por ciento plano. |
| `b2` | 0:25–0:50 | Clic en `Caso A — Todo clasificado (listada + no listada)`. Se llena el textarea con la factura simulada y aparece `Listo en ...` junto con la tabla `Líneas e ISD`. | Rumichaca es un pre-vuelo de pagos Ecuador hacia Colombia. Todo lo que ves usa empresas y facturas simuladas, pero el listado ISD, el tarifario citado, el precio de Belo y la TRM diaria son reales; la fintech es simulada. Al elegir el Caso A, el modelo de Workers AI lee la factura y el código calcula el ISD línea por línea contra las mil ciento veintitrés subpartidas del Acuerdo MPCEI-2026-0043-A: dos coma cinco por ciento en la listada y cinco por ciento en la no listada, sin exención. |
| `b3` | 0:50–1:15 | Scroll a `Comparación de rutas` (wire Banco Pichincha, Fintech SIMULADA, Belo / COLt) y luego a `Expediente` (ítems ✓ y ⚠). | En comparación de rutas, el ISD es idéntico en todas: lo que cambia es la comisión y el tipo de cambio. Belo cotiza con precio en vivo y TRM diaria oficial; la fintech está marcada como simulada. Abajo, el expediente muestra con código qué documentos están completos y cuáles debe aportar el contador o el banco, como el número DAI y la declaración de cambio. |
| `b4` | 1:15–1:40 | En `/` de Caso A: seleccionar la fila `Transferencia bancaria` (o `Belo / COLt`), marcar la casilla `Entiendo que esto no mueve dinero`, clic en `Decido yo: usar ...` y mostrar el banner verde `Decisión registrada · hash ... · No se movió dinero` con el botón `Descargar paquete (JSON)`. | Rumichaca nunca mueve dinero. Cuando el usuario elige una ruta y confirma que entiende que la app no mueve plata, el botón Decido yo registra la decisión en D1 con un hash encadenado y permite descargar el expediente en JSON. |
| `b5` | 1:40–2:05 | Clic en `Caso B — Mezcla con línea SIN FUENTE`. Resaltar la línea marcada `SIN FUENTE: no calculo` y el botón `Decido yo` deshabilitado. Luego clic en `Caso C (trampa) — Total inconsistente` y mostrar el banner rojo de bloqueo. | Si falta información, la app falla cerrado. En el Caso B, la tercera línea queda como SIN FUENTE: no calculo, y no permite decidir hasta tener respaldo. En el Caso C, suma inconsistente: queda bloqueada, sin decidir. El modelo lee, el código decide. |
| `b6` | 2:05–2:35 | Clic en `Jurado` en la barra superior (`/jurado`). Mostrar el titular `8/8 normales · 0/12 trampas aceptadas`, los `Contadores`, la tabla `Real vs simulado` y la sección `Pega-tu-ataque` (pegar un prompt injection y pulsar `Probar ataque` mostrando el bloqueo). | En la vista Jurado cualquier evaluador puede auditar el sistema: ocho de ocho casos normales correctos y cero de doce trampas aceptadas, con latencia medida y tabla transparente de qué es real y qué es simulado. Incluso puedes pegar tu propio ataque de prompt injection y verificar que el código lo bloquea, además de comprobar la integridad de la cadena de decisiones. |
| `b7` | 2:35–2:50 | Volver a `/` o permanecer en `/jurado` mostrando el footer con el SHA-256 del set de arena. | Rumichaca: pre-vuelo de pagos Ecuador Colombia. El modelo lee, el código decide, la persona decide. Esta aplicación nunca mueve dinero. |

---

## Cómo producirlo (sin ejecutar)

Comandos del kit (`/workspace/hackathon-kit/tools/narrated-video`) apuntando a la URL pública:

```bash
K=/workspace/hackathon-kit/tools/narrated-video

# 1. Generar audios por beat (requiere FISH_AUDIO_API_KEY y VOICE_ID en entorno)
python3 "$K/tts.py" docs/video/narration.json work/aud/

# 2. Extraer timestamps por palabra en español
python3 "$K/word_timing.py" work/aud/ work/timing.json --lang es

# 3. Grabar la demo guiada sobre la URL pública (requiere scenario.mjs)
node "$K/record_demo.mjs" docs/video/scenario.mjs \
  --url https://rumichaca-prevuelo.ericmaster.workers.dev \
  --timing work/timing.json \
  --out work/rec/

# 4. Renderizar MP4 final con subtítulos y audio mezclado
python3 "$K/render_demo.py" work/rec/ work/aud/ docs/video/rumichaca-demo.mp4

# 5. Verificar que no excede 180 segundos (3:00)
"$K/check_duration.sh" docs/video/rumichaca-demo.mp4 180
```
