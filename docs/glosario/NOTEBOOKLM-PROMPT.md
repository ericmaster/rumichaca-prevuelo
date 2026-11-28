# NotebookLM para aprender el dominio de Rumichaca

Idea: NotebookLM busca sus propias fuentes (investigación independiente) y tú subes **solo una fuente propia**: el glosario. Así puedes contrastar lo que dice el glosario con lo que NotebookLM encuentra por su cuenta.

## Pasos
1. Crea un cuaderno nuevo en https://notebooklm.google.com (nombre sugerido: *Rumichaca — pagos Colombia↔Ecuador*).
2. **Fuente propia (la única):** sube `glosario-rumichaca.pdf` (en el repo: `docs/glosario/glosario-rumichaca.pdf`; copia en `/workspace/glosario-rumichaca.pdf`). Opcional: `docs/glosario/VERIFICACION.md` si quieres que también compare afirmaciones; no lo subas si prefieres una comparación "ciega".
3. En el panel de fuentes pulsa **"Descubrir fuentes" / "Investigación profunda" (Deep Research)**, elige **Web**, pega **una consulta a la vez** (abajo), y cuando termine agrega los resultados que te parezcan oficiales o buenos explicadores. Repite con las otras dos.
4. Después usa las preguntas de la sección "Preguntas para el chat".

## Consulta 1 — el corredor y la pyme que paga a Colombia
```
Cómo paga hoy una pyme ecuatoriana a un proveedor colombiano de insumos (importación terrestre Colombia–Ecuador por Rumichaca, 2025–2026): pasos de punta a punta, documentos que se piden (factura, DAI, certificado de origen CAN, motivo de envío), bancos y costos reales de una transferencia internacional (comisión, banco corresponsal, tipo de cambio), volumen del comercio bilateral en 2025 y efecto de la disputa arancelaria de febrero a junio de 2026. Prioriza fuentes oficiales (SENAE, SRI, Banco Central del Ecuador, Banco de la República, DIAN, Comunidad Andina), informes de cámaras (Analdex, CAMECOL) y prensa económica de 2026.
```

## Consulta 2 — ISD e importaciones
```
Impuesto a la Salida de Divisas (ISD) en Ecuador en 2026 aplicado a pagos por importaciones: tarifa general del 5%, tarifa diferenciada del 2,5% y 0% según el listado de subpartidas del Acuerdo ministerial MPCEI-MPCEI-2026-0043-A (Registro Oficial 361), Decreto Ejecutivo 272, exención de tres salarios básicos por quincena (USD 1.446) y si aplica al pago de importaciones, momento en que se causa el impuesto (nacionalización o transferencia), base imponible (valor en aduana), pagos desde el exterior y presunción, control del SRI sobre importaciones pagadas con créditos del exterior (221 contribuyentes, USD 363 millones), formulario 4580. Prioriza SRI, Ministerio de Producción, Reglamento del ISD, bancos ecuatorianos y firmas tributarias ecuatorianas, y señala contradicciones entre fuentes.
```

## Consulta 3 — rutas de pago: banco, fintech y stablecoins
```
Rutas para mover dinero entre Colombia y Ecuador para pagos B2B de pymes en 2026: transferencia bancaria SWIFT, fintech de remesas y pagos, y stablecoins (USDT, COLt del peso colombiano emitido por Twin Finance y disponible en Belo). Explica cómo funcionan las rampas de entrada y salida (on-ramp/off-ramp), costos y spreads frente a la TRM, declaración de cambio en Colombia, controles KYC/AML y UAFE en Ecuador, y el estatus legal de las criptomonedas en Ecuador (Banco Central del Ecuador: no son medio de pago autorizado) y en Colombia. Incluye qué pasó con el sistema SUCRE (Ecuador salió en junio de 2026). Prioriza fuentes oficiales y documentación de Belo y Twin; marca lo que sea opinión de blog.
```

## Preguntas para el chat (después de cargar fuentes)
1. "Explícame con un ejemplo de USD 10.000 cuánto cuesta pagar a un proveedor colombiano por transferencia bancaria desde Ecuador, separando comisión del banco, ISD, cambio y corresponsal. ¿Qué cifra falta o es incierta?"
2. "¿Aplica la exención de USD 1.446 por quincena cuando el pago es de una importación? Muéstrame qué fuente lo dice y cuáles se contradicen."
3. "Compara lo que dice mi glosario con las fuentes encontradas. Lista en una tabla: afirmación del glosario → confirmada / contradicha / sin evidencia → fuente."
4. "¿Qué diferencia hay entre FOB y CIF y cuál se usa para transporte por camión entre Colombia y Ecuador?"
5. "¿Un proveedor colombiano constituido como S.A.S. puede recibir pesos colombianos de una cuenta Belo? ¿Qué restricciones hay?"
6. "Hazme un cuestionario de 10 preguntas sobre ISD, subpartida y declaración de cambio, con respuestas al final."
7. Genera la **Guía de estudio** y el **Resumen de audio** (Audio Overview) con enfoque "yo soy ingeniero de software sin formación financiera".

## Notas
- Cuando NotebookLM traiga una fuente que contradiga una cifra del glosario, anótala: `VERIFICACION.md` ya lista los puntos débiles conocidos (exención sobre importaciones, Belo y cuentas corporativas, COLt en Ecuador, corresponsal, "$1.200" vs "$1.446").
- No subas datos reales de personas ni de empresas.
