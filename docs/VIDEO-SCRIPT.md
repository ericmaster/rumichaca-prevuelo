# Guion de video — Rumichaca (≤ 3:00)

Duración objetivo: **~2:05** (máximo 3:00 / 180 s).
Narración en español: 8 beats (`b1`–`b8`), suma de locución medida en `timing.json`: **107,35 s** (≈107 s); total con pausas y esperas de Workers AI en vivo: **~122–130 s** (≤ 180 s).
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
| `b2` | 0:20–0:37 (audio 16,01 s) | Deck en `/deck/#s5` (ISD $350 vs $500). Zoom sucesivo en tarjetas de Resina (`$150`, 2,5%), Envases (`$200`, 5%), total (`$350` vs `$500`) y pill `ISD calculado sin exención de $1.446/quincena (no verificado con contador).` | En este caso simulado, la resina entra al dos coma cinco por ciento y los envases al cinco. El ISD es trescientos cincuenta dólares, contra quinientos del cinco por ciento plano. Calculado sin exención de mil cuatrocientos cuarenta y seis dólares por quincena, y no verificado con contador. |
| `b3` | 0:37–0:51 (audio 12,90 s; espera IA absorbida) | App en `/`. Clic en `Caso A — Todo clasificado (listada + no listada)`. Workers AI lee la factura (~6–10 s) y aparece la tabla `#sec-lines` (`Líneas e ISD`) con estado, cita del Acuerdo MPCEI-2026-0043-A y resumen de ISD. | Abrimos la demo y elegimos el Caso A. El modelo de Workers AI lee la factura, y el código calcula el ISD línea por línea contra las mil ciento veintitrés subpartidas del acuerdo ministerial. Cada línea muestra su estado y su cita. |
| `b4` | 0:51–1:06 (audio 14,39 s) | Scroll y zoom en `#sec-routes` (`Comparación de rutas`: `Transferencia bancaria`, `Fintech (SIMULADA)` con badge `SIMULADA`, y `Belo / COLt` con precio en vivo y TRM diaria). Luego scroll a `#sec-exp` (`Expediente`) destacando el ítem `DAI / DAS / DAE`. | Abajo, tres rutas: transferencia bancaria, fintech simulada, y Belo con COLt, con precio en vivo y TRM diaria. El ISD es el mismo en todas; cambia la comisión. Y el expediente marca qué documentos faltan, como el DAI y la declaración de cambio. |
| `b5` | 1:06–1:18 (audio 10,59 s) | En `/` de Caso A: clic en fila `Transferencia bancaria`, marcar `Entiendo que esto no mueve dinero` en `#sec-decide` y pulsar `Decido yo: usar Transferencia bancaria`. Aparece el banner verde `Decisión registrada · hash … · No se movió dinero`. | La persona decide. Elige una ruta, confirma que esto no mueve dinero, y pulsa Decido yo. Se registra la decisión con un hash encadenado y se descarga el paquete. Rumichaca nunca mueve dinero. |
| `b6` | 1:18–1:36 (audio 11,09 s + ~6 s espera IA en vivo) | Clic en `Caso B` → aparece línea `SIN FUENTE: no calculo` y el botón `Decido yo` deshabilitado. Luego clic en `Caso C (trampa)` → aparece el banner rojo de bloqueo por total inconsistente. | Si falta información, falla cerrado. En el Caso B, una línea queda sin fuente: no calculo, y no deja decidir. En el Caso C, la suma no cuadra y la factura queda bloqueada. |
| `b7` | 1:36–1:54 (audio 17,22 s) | Navegar a `/jurado`. Resaltado en `.headline` (`8/8 normales · 0/12 trampas aceptadas`), luego scroll a `#sec-blind` (`10/10 correctas` y hash `290aa154…773f99`) y al contador `Costo por consulta` (`costo: NO MEDIDO`). | En la vista Jurado, cualquiera puede auditar. El veintiocho de noviembre, la arena de veinte casos dio ocho de ocho normales correctas y cero de doce trampas aceptadas. El set ciego de diez facturas, con su hash publicado antes de correrlo, dio diez de diez. El costo de IA por consulta no está medido, y lo decimos. |
| `b8` | 1:54–2:02 (audio 6,26 s + hold final 0,9 s) | Deck en `/deck/#s10` (Cierre). Resaltado en `El modelo lee, el código decide, la persona decide.` y el recuadro `Pedido al jurado` con la URL pública y `/jurado`. | Rumichaca: el modelo lee, el código decide, la persona decide. Pruébalo en la URL pública. |

---

## Cómo producirlo

Comandos del kit (`/workspace/hackathon-kit/tools/narrated-video`) usando el directorio de trabajo `/workspace/rumichaca-video-work`:

```bash
K=/workspace/hackathon-kit/tools/narrated-video
W=/workspace/rumichaca-video-work

# Requiere FISH_AUDIO_API_KEY en el entorno (nunca imprimir ni guardar en git)
export VOICE_ID=7033e0e6d35e404d81a100701ceca41b

# 1. Generar audios WAV por beat (b1..b8)
python3 "$K/tts.py" docs/video/narration.json "$W/aud/"

# 2. Extraer timestamps por palabra en español
python3 "$K/word_timing.py" "$W/aud/" "$W/timing.json" --lang es

# 3. Grabar la demo guiada sobre la URL pública (--zoom 1.5, 1920x1080)
node "$K/record_demo.mjs" docs/video/scenario.mjs \
  --url https://rumichaca-prevuelo.ericmaster.workers.dev \
  --timing "$W/timing.json" \
  --zoom 1.5 \
  --out "$W/rec"

# 4. Renderizar MP4 final con subtítulos, zoom suavizado y JSON de beats
python3 "$K/render_demo.py" "$W/rec" "$W/aud" docs/video/rumichaca-demo.mp4 \
  --beats-json "$W/beats.json"

# 5. Verificar que no excede 180 segundos (3:00)
"$K/check_duration.sh" docs/video/rumichaca-demo.mp4 180
```
