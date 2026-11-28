# Guion de video v3 — Rumichaca (≤ 3:00)

Guion **v3** (nueva UI en producción, flujo: subir factura → campos editables → pre-vuelo → decisión → expediente PDF).
- Duración total: **114,9 s (1:55)** (≤ 180 s / 3:00).
- Formato de video: **1920×1080** — captura de app **1920×940** (`--zoom 1.5`; `--zoom 1.2` en `/deck/#s2` para que quepa completo) + banda inferior **140 px** (`#111827`) para subtítulos sin tapar la UI.
- URL de grabación: `https://rumichaca-prevuelo.ericmaster.workers.dev`
- Nota: el guion anterior (v2) sigue disponible en `docs/video/scenario.mjs`.

## Cifras verificadas (`docs/NUMBERS.md`)

Medidas el **28 nov 2026 (UTC-5)**:
- **ISD escenario base (USD 10.000)**: **$350** (`6.000×2,5% + 4.000×5%`, sin exención) contra **$500** (5% plano; diferencia **$150**). Comisión wire Banco Pichincha (hasta USD 10.000): **$97,96**.
- **Subpartidas listado oficial ISD**: **1.123** (`1.014` al `2,5%`, `109` al `0%`, resto `5%`, Acuerdo MPCEI-2026-0043-A, RO 361).
- **Arena (20 casos)**: **8/8 normales · 0/12 trampas aceptadas**, **p50 5.921 ms** (`p95 8.070 ms`), corrida `28 nov 14:09` (`docs/arena-results/arena-20261128-1409.json`).
- **Set ciego (10 facturas)**: **10/10 correctas**, **p50 6.721 ms** (`p95 14.749 ms`), corrida `28 nov 14:10` (`docs/blind-results/blind-20261128-1410.json`).
- **Hash raíz SHA-256 (`blind/ROOT.sha256`)**: `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99` (`290aa154…773f99`).

> **Nota sobre costo de IA (`NO MEDIDO`)**: el costo de IA por consulta (`NO MEDIDO`) ya no se narra en el video porque la UI v2 no lo muestra en `/jurado` (sí permanece documentado en `/deck/#s8` y `docs/NUMBERS.md`).

## Tabla por beat (`b1`–`b9`)

| id | qué se ve (acción exacta en la UI) | narración (texto literal de `docs/video/narration.json`) |
|---|---|---|
| `b1` | Deck en `/deck/#s2` (Problema) con **zoom `1.2`** para que quepa completo. Resaltado en tarjeta de wire `$97,96`, tarjeta `$350 vs $500` y titular sobre los papeles antes de pagar. | Una pyme de Quito le paga diez mil dólares a un proveedor en Colombia. Su banco le dice la comisión del wire: noventa y siete dólares con noventa y seis. Pero nadie le muestra el impuesto a la salida de divisas, ni los papeles que le faltan. Rumichaca es un pre-vuelo de pagos: el modelo lee, el código decide. |
| `b2` | App en `/` (**Paso 1 · Factura**): zona para subir factura en PDF o foto, muestras de ejemplo y subida real del archivo `factura-resinas-andinas.pdf` (espera de extracción recortada en transición). | Primero subes la factura de tu proveedor, en PDF o en foto. Aquí usamos una de ejemplo, de resinas y envases. |
| `b3` | **Paso 2 · Revisar datos**: campos editables (`motivo: Importación`, proveedor, líneas de factura, valores y subpartida), verificación de que el total cuadra con la suma de las líneas y clic en `Hacer pre-vuelo`. | El modelo extrae los campos y tú los puedes editar: proveedor, líneas, valores y subpartida. El total cuadra con la suma de las líneas. Pulsamos hacer pre-vuelo. |
| `b4` | **Paso 3 · Pre-vuelo (ISD)**: cálculo de ISD **USD 350 vs 500** sin exención, con desglose línea por línea y cita al Acuerdo MPCEI-2026-0043-A (1.123 subpartidas). | El código calcula el ISD línea por línea contra las mil ciento veintitrés subpartidas del acuerdo ministerial. La resina paga dos coma cinco por ciento y los envases cinco. Son trescientos cincuenta dólares, contra quinientos del cinco por ciento plano, sin exención. |
| `b5` | **Paso 3 · Rutas y Expediente**: comparación de tres rutas (`Transferencia bancaria` con fuente, `Fintech SIMULADA` y `Belo` como cotización de referencia con aviso de pago a `S.A.S.` no confirmado) y bloque de **Expediente** destacando documentos faltantes (`DAI` y declaración de cambio). | Abajo, tres rutas: la transferencia bancaria, con precio con fuente; una fintech, simulada; y Belo, solo como cotización de referencia, porque el pago a una S.A.S. no está confirmado. Y el expediente marca los papeles que faltan, como el DAI y la declaración de cambio. |
| `b6` | **Paso 4 · Decisión y expediente PDF**: confirmación de que no mueve dinero, clic real en `Decido yo`, banner de decisión registrada con **hash encadenado** (desplegable de traza), clic en descarga y **vista previa del expediente PDF** mediante emulación de impresión (`media: "print"`). | La persona decide. Confirma que esto no mueve dinero, pulsa Decido yo, y queda un registro con hash encadenado. Y descarga el expediente en PDF para su banco o su contador. |
| `b7` | Regreso a Paso 1 y carga de **factura trampa**: falla cerrado por total inconsistente (`8.500 ≠ 10.000`), mensaje `SIN FUENTE` y sin botón para continuar a decisión. | Si algo no cuadra, falla cerrado. En la factura trampa, el total no coincide con la suma de las líneas: no calcula nada y no deja decidir. |
| `b8` | Vista `/jurado`: resultados de la **arena** `8/8 · 0/12` (`28 nov 14:09`), **set ciego** `10/10` (`14:10`) y tabla `Real vs simulado`. | En Jurado, cualquiera puede auditar. El veintiocho de noviembre, la arena de veinte casos dio ocho de ocho normales correctas y cero de doce trampas aceptadas. El set ciego dio diez de diez. Y una tabla separa lo real de lo simulado. |
| `b9` | Deck en `/deck/#s10` (**Cierre**): `El modelo lee, el código decide, la persona decide` y URL pública. | Rumichaca: el modelo lee, el código decide, la persona decide. Pruébalo en la URL pública. |

---

## Cómo producirlo

Comandos del kit (`/workspace/hackathon-kit/tools/narrated-video`) + scripts en `docs/video/` usando el directorio de trabajo `/workspace/rumichaca-video-work-v3`:

```bash
K=/workspace/hackathon-kit/tools/narrated-video
W=/workspace/rumichaca-video-work-v3

# Requiere FISH_AUDIO_API_KEY en el entorno (nunca imprimir ni guardar en git)
export VOICE_ID=7033e0e6d35e404d81a100701ceca41b

# 1. Generar audios WAV por beat (b1..b9)
python3 "$K/tts.py" docs/video/narration.json "$W/aud/"

# 2. Extraer timestamps por palabra en español
# Nota: Whisper no es determinista entre corridas; en scenario-v3.mjs usar palabras por prefijo en W(beat, prefijo).
python3 "$K/word_timing.py" "$W/aud/" "$W/timing.json" --lang es

# 3. Grabar la demo guiada sobre la URL pública (--zoom 1.5, 1920x940; usar DRYRUN=1 en pruebas para omitir "Decido yo")
node "$K/record_demo.mjs" docs/video/scenario-v3.mjs \
  --url https://rumichaca-prevuelo.ericmaster.workers.dev \
  --timing "$W/timing.json" \
  --out "$W/rec" \
  --zoom 1.5 \
  --width 1920 \
  --height 940

# 4. Recortar esperas marcadas con trim_rec.py
python3 docs/video/trim_rec.py "$W/rec" --out-workdir "$W/rec-trim"

# 5. Renderizar MP4 final 1920x1080 con banda inferior de 140 px, subtítulos y JSON de beats
python3 docs/video/render_band.py "$W/rec-trim" "$W/aud" docs/video/out-final/rumichaca-demo.mp4 \
  --beats-json "$W/beats.json"

# 6. Verificar que no excede 180 segundos (3:00) -> esperado ~114,9 s (1:55)
"$K/check_duration.sh" docs/video/out-final/rumichaca-demo.mp4 180
```

### Limpieza en D1 de producción después de grabar

El clic real en `Decido yo` (sin `DRYRUN=1`) escribe una decisión y análisis nuevos en la base D1 de producción. Después de grabar:
1. Limpiar las filas creadas durante la grabación (`DELETE` en `decisions` y las filas nuevas de `analyses` y `analysis_snapshots`).
2. Verificar integridad de la cadena consultando `GET /api/audit/verify` y confirmar `count: 0` (sin decisiones residuales ni cadena rota).
