# Guion de video — Rumichaca (≤ 3:00)

Duración objetivo: **~2:00** (máximo 3:00 / 180 s).
Narración en español: 9 beats (`b1`–`b5`, `b6a`, `b6b`, `b7`, `b8`), suma de locución medida en `timing.json`: **107,16 s** (≈107 s); total con pausas y title card (con esperas de carga recortadas por `trim_rec.py`): **~120 s** (≤ 180 s).
Formato de video v2: captura de app **1920×940** (`--zoom 1.5`) + banda inferior **140 px** (`#111827`) para subtítulos sin tapar la UI → salida final **1920×1080**.
URL de grabación: `https://rumichaca-prevuelo.ericmaster.workers.dev`
Cifras medidas el **28 nov 2026 (UTC-5)**:
- Arena (20 casos): **8/8 normales · 0/12 trampas aceptadas**, **p50 6.151 ms** (p95 7.836 ms), corrida `02:19 UTC-5` (`docs/arena-results/arena-20261128-0219.json`).
- Set ciego (10 facturas): **10/10 correctas**, **p50 6.621 ms** (p95 10.212 ms), corrida `02:20 UTC-5` (`docs/blind-results/blind-20261128-0220.json`).
- Hash raíz SHA-256 (`blind/ROOT.sha256`): `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99` (`290aa154…773f99`).
- Costo de IA por consulta: **NO MEDIDO**.

## Tabla por beat

| id | tiempo estimado | qué se ve (acción exacta en la UI) | narración (texto literal de `docs/video/narration.json`) |
|---|---|---|---|
| `b1` | 0:00–0:20 (audio 18,89 s) | Deck en `/deck/#s2` (Problema). Resaltado y zoom en la tarjeta de wire `$97,96`, luego en `$350 vs $500` y en el titular de los papeles antes de pagar. | Una pyme de Quito le paga diez mil dólares a un proveedor en Colombia. Su banco le dice la comisión del wire: noventa y siete dólares con noventa y seis. Pero nadie le muestra el impuesto a la salida de divisas, ni los papeles que le faltan antes de pagar. Rumichaca es un pre-vuelo de pagos de Ecuador a Colombia: el modelo lee la factura, el código decide. |
| `b2` | 0:20–0:37 (audio 16,01 s) | Deck en `/deck/#s5` (ISD $350 vs $500). Zoom sucesivo en tarjetas de Resina (`$150`, 2,5%), Envases (`$200`, 5%), total (`$350` vs `$500`) y pill `Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.` | En este caso simulado, la resina entra al dos coma cinco por ciento y los envases al cinco. El ISD es trescientos cincuenta dólares, contra quinientos del cinco por ciento plano. Calculado sin exención como caso conservador; la exención de mil cuatrocientos cuarenta y seis dólares por quincena puede reducirlo, confírmalo con tu banco o contador. |
| `b3` | 0:37–0:51 (audio 12,90 s; espera IA absorbida) | App en `/`. Clic en `Caso A — Todo clasificado (listada + no listada)`. Workers AI lee la factura (~6–10 s) y aparece la tabla `#sec-lines` (`Líneas e ISD`) con estado, cita del Acuerdo MPCEI-2026-0043-A y resumen de ISD. | Abrimos la demo y elegimos el Caso A. El modelo de Workers AI lee la factura, y el código calcula el ISD línea por línea contra las mil ciento veintitrés subpartidas del acuerdo ministerial. Cada línea muestra su estado y su cita. |
| `b4` | 0:51–1:07 (audio 15,24 s) | Scroll y zoom en `#sec-routes` (`Comparación de rutas`: `Transferencia bancaria (Banco Pichincha)`, `Fintech internacional (SIMULADA)` y `Belo / COLt (cotización de referencia)` con precio en vivo, TRM diaria y nota de pago a S.A.S. no confirmado). Luego scroll a `#sec-exp` (`Expediente`) destacando el ítem `DAI / DAS / DAE`. | Abajo, tres rutas: transferencia bancaria, fintech simulada y Belo como cotización de referencia, con precio en vivo y TRM diaria, aclarando que el pago a una S.A.S. no está confirmado. El ISD es el mismo en todas; cambia la comisión. Y el expediente marca qué documentos faltan, como el DAI y la declaración de cambio. |
| `b5` | 1:07–1:19 (audio 10,59 s) | En `/` de Caso A: clic en fila `Transferencia bancaria`, marcar `Entiendo que esto no mueve dinero` en `#sec-decide` y pulsar `Decido yo: usar Transferencia bancaria`. Aparece el banner verde `Decisión registrada · hash … · No se movió dinero`. | La persona decide. Elige una ruta, confirma que esto no mueve dinero, y pulsa Decido yo. Se registra la decisión con un hash encadenado y se descarga el paquete. Rumichaca nunca mueve dinero. |
| `b6a` | 1:19–1:27 (audio 6,76 s; espera recortada) | Con la espera recortada (`trim`), ya visible el resultado de `Caso B`: fila `SIN FUENTE: no calculo` resaltada y luego el botón `Decido yo` deshabilitado. | Si falta información, falla cerrado. En el Caso B, una línea queda sin fuente: no calculo, y no deja decidir. |
| `b6b` | 1:27–1:31 (audio 3,29 s; espera recortada) | Con la espera recortada (`trim`), ya visible el resultado de `Caso C (trampa)`: banner rojo de bloqueo por total inconsistente. | En el Caso C, la suma no cuadra y la factura queda bloqueada. |
| `card` | ~1,4 s (sin audio) | Tarjeta intermedia `#111827` con título `Jurado · auditoría pública` y subtítulo `/jurado — arena, set ciego, cadena de decisiones`. | *(sin locución)* |
| `b7` | 1:32–1:50 (audio 17,22 s; carga recortada) | Vista `/jurado`. Resaltado en `.headline` (`8/8 normales · 0/12 trampas aceptadas`), luego scroll a `#sec-blind` (`10/10 correctas` y hash `290aa154…773f99`) y al contador `Costo por consulta` (`costo: NO MEDIDO`). | En la vista Jurado, cualquiera puede auditar. El veintiocho de noviembre, la arena de veinte casos dio ocho de ocho normales correctas y cero de doce trampas aceptadas. El set ciego de diez facturas, con su hash publicado antes de correrlo, dio diez de diez. El costo de IA por consulta no está medido, y lo decimos. |
| `b8` | 1:50–1:58 (audio 6,26 s + hold final 0,9 s) | Deck en `/deck/#s10` (Cierre). Resaltado en `El modelo lee, el código decide, la persona decide.` y el recuadro `Pedido al jurado` con la URL pública y `/jurado`. | Rumichaca: el modelo lee, el código decide, la persona decide. Pruébalo en la URL pública. |

---

## Cómo producirlo

Comandos del kit (`/workspace/hackathon-kit/tools/narrated-video`) + herramientas v2 (`docs/video/`) usando el directorio de trabajo `/workspace/rumichaca-video-work`:

```bash
K=/workspace/hackathon-kit/tools/narrated-video
W=/workspace/rumichaca-video-work

# Requiere FISH_AUDIO_API_KEY en el entorno (nunca imprimir ni guardar en git)
export VOICE_ID=7033e0e6d35e404d81a100701ceca41b

# 1. Generar audios WAV por beat (b1..b5, b6a, b6b, b7, b8)
python3 "$K/tts.py" docs/video/narration.json "$W/aud/"

# 2. Extraer timestamps por palabra en español
python3 "$K/word_timing.py" "$W/aud/" "$W/timing.json" --lang es

# 3. Grabar la demo guiada sobre la URL pública (--zoom 1.5, 1920x940; usar DRYRUN=1 en pruebas para no pulsar "Decido yo")
node "$K/record_demo.mjs" docs/video/scenario.mjs \
  --url https://rumichaca-prevuelo.ericmaster.workers.dev \
  --timing "$W/timing.json" \
  --out "$W/rec" \
  --zoom 1.5 \
  --width 1920 \
  --height 940

# 4. Recortar esperas marcadas con trim_rec.py sin copiar frames
python3 docs/video/trim_rec.py "$W/rec" --out-workdir "$W/rec-trim"

# 5. Renderizar MP4 final 1920x1080 con banda inferior de subtítulos, zoom suavizado y JSON de beats
python3 docs/video/render_band.py "$W/rec-trim" "$W/aud" docs/video/out-final/rumichaca-demo.mp4 \
  --beats-json "$W/beats.json"

# 6. Verificar que no excede 180 segundos (3:00)
"$K/check_duration.sh" docs/video/out-final/rumichaca-demo.mp4 180
```
