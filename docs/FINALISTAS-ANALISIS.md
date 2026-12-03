# Finalistas Belo · Plata sin fronteras (30X nov 2026)

La galería pública y los ganadores del 2026-12-02 están en `docs/GANADORES-ANALISIS.md`. Este archivo conserva el corte del 29 nov, cuando la galería pedía login.

Análisis interno, fuera de la app. No inventa datos: lo que no apareció en público se marca «no encontrado».

- **Resultado nuestro:** Rumichaca no pasó a la final. Fuente: mensaje de Eric (29 nov 2026, America/Guayaquil) con la gráfica oficial «Finalistas reto Belo: Plata sin fronteras».
- **Lista de los 10** (equipo · proyecto), según esa gráfica: Blackfin · Belens; Inteligencia Artesanal · Fianza Belo; Beyond Stack · Irovak; Puente · Kinproof; MOREL · Plata clara; Loop · Alcancía de la familia; Blockstars · Pasaporte Belo: tu historial financiero cruza fronteras contigo; PyOne Dev · Envío claro; PepOS · Pasaporte Belo; Pentevark · Belo Llavero.
- **Método (29 nov 2026, America/Guayaquil):** WebSearch, WebFetch y `gh` (API de repositorio, no búsqueda repetida tras un 403 de rate limit). También búsquedas HTML de GitHub, rutas públicas de HackRadar/30X, y búsqueda en X. Sin navegador y sin login a HackRadar. HTTP 200 confirma que la URL responde; no es una auditoría de UX.
- **Galería del evento:** no hay listado público sin cuenta. `https://hackathon.30x.com/` y `/retos` no muestran proyectos. `https://hackradar.30x.com/projects`, `/galeria` y `/gallery` redirigen a `/login`. `https://hackradar.30x.com/api/projects` responde 401. `https://hackathon.30x.com/proyectos` y `/finalistas` responden 404.
- **Rúbrica:** el kickoff (`/workspace/30x-nov-2026/kickoff/BRIEF.md`) solo leyó en voz el peso de Impacto (30 %). Los otros cuatro criterios se nombraron sin %. En `docs/SPEC.md` quedó resuelto (D4) que para este reto aplicaba 30/20/20/20/10 (impacto / innovación / viabilidad técnica / viabilidad de implementación / presentación), leído en HackRadar durante el evento. El brief de «Plata sin fronteras»: mover, guardar y usar plata entre países de LATAM más barato, rápido y seguro, **sin** usar la API/MCP de banca agéntica; innovar por encima de lo que Belo ya hace.

## 1. Qué se encontró de cada finalista

### 1.1 Beyond Stack · Irovak — repo y demo públicos

- **Repo:** https://github.com/Iron-mind/hackathon-beyond-stack (creado 28 nov 2026; pushed 29 nov 2026). README: «IROVAK · Plata sin fronteras». Contribuyentes públicos: `Iron-mind` (13), `RonaldoBTC-code` (4), `vale34villa1` (1).
- **Demo:** https://irovak.web.app (HTTP 200; título «IROVAK · Nuevos destinos. Mismas raíces.»). Espejo: https://irovak.firebaseapp.com (200). Proyecto Firebase `irovak`. `irovak.app` / `demo.irovak.app` no respondieron en esta pasada.
- **Video:** no encontrado en el README ni en búsquedas públicas.
- **Problema / a quién:** plataforma transfronteriza para migrantes, diáspora latinoamericana y familias en distintos países. Billetera multidivisa, transferencias, intercambio, P2P, fondos familiares y planificación. Eslogan de la landing citado arriba.
- **Uso de Belo:** la spec del core (`apps/docs/core-specs.md`) toma a Belo como referencia de billetera internacional y prohíbe integrar APIs financieras reales, Belo u otros proveedores. Demo 100 % frontend, datos en `localStorage`, dinero ficticio. Cuentas de prueba `@demo.irovak.app` (`carlos`, `laura`, `maria`, `daniel`). El asistente conversacional queda fuera del alcance de esa implementación.
- **Demo que muestran:** landing + plataforma (`/` y `/home/` en Firebase). Selector de cuentas y «Perfil → Reiniciar demo».
- **UX / evidencia / usuarios reales:** README corto; la spec exige interfaz en español, modo claro y responsive. No hay cifra de arena, entrevista ni validación con usuarios reales en lo público. Tests o video: no encontrados en el README.

### 1.2 Puente · Kinproof — repo y demo públicos

- **Repo:** https://github.com/Andres-devp/Kinproof (creado 28 nov 2026). Descripción: escudo antiestafa familiar para quien recibe remesas. El nombre de equipo «Puente» no aparece en el README; se toma de la gráfica oficial. Un contribuyente público: `Andres-devp`.
- **Demo:** https://kinproof-navy.vercel.app (HTTP 200).
- **Video:** el README deja «Pitch (3 min): _(link)_» sin URL. Video no encontrado.
- **Problema / a quién:** la persona que recibe la remesa (ejemplo: Rosa en Venezuela) ante el mensaje «mamá, cambié de número, mándame plata», ahora con voz clonada. Cita en el README: remesa promedio ~US$80/mes; en Argentina, 9 de cada 10 mayores de 60 ya recibieron intentos de fraude digital (el README no pone la URL de esa cifra en el párrafo del problema).
- **Uso de Belo:** concepto de función para Belo, no producto oficial. `lib/belo-adapter.ts` declara seguir el modelo de la API B2B de Belo (grafo familiar, hook de autorización, hold, webhook al guardián) y está mockeado. Datos sintéticos. Tasa USDT/CLP en vivo desde CriptoYa, con snapshot de respaldo. «Comisión 0% vs ~6% de una remesadora» es el ahorro que comunican.
- **Demo que muestran:** dos teléfonos (Rosa y Carlos), escenarios E1–E4, subir captura o pegar un mensaje de WhatsApp, voz (ElevenLabs pregrabada o API; si falla, `speechSynthesis`).
- **UX / evidencia / usuarios reales:** UI pensada para personas mayores (texto 17–19 px, áreas táctiles ≥56 px). «La IA solo puede agregar fricción, nunca mover ni liberar plata.» 20 tests del motor de reglas (el README lo afirma). Sin entrevista ni usuario real citado. Piloto sugerido y métrica («dólares de fraude evitados») son propuesta, no resultado.

### 1.3 Loop · Alcancía de la familia — repo, demo y video públicos

- **Repo:** https://github.com/s0arsonist/alcancia-de-la-familia (creado 29 nov 2026). El nombre de equipo «Loop» no aparece en el README; se toma de la gráfica oficial. Un contribuyente público: `s0arsonist`.
- **Demo:** https://s0arsonist.github.io/alcancia-de-la-familia/ (HTTP 200). La versión en línea usa respuestas de IA guardadas; la lectura en vivo queda para local (Claude Code por terminal, sin API key en el repo).
- **Video:** https://s0arsonist.github.io/alcancia-de-la-familia/pitch/ (HTTP 200; título «Alcancía de la familia · video del pitch»; archivo `alcancia-de-la-familia.mp4`). El README dice 1 min 36 s y que la voz es de IA, con una grabación real de la demo.
- **Problema / a quién:** familias en varios países que apartan plata para un propósito y no ven en qué se fue. Historia de demo: Laura (EE. UU.), Andrés (Chile) y Rosa (Pereira), arreglo de techo y cocina. Cifras citadas con fuente: remesas a Colombia US$13.098 M en 2025 (BanRep vía Valora Analitik / Portafolio); ~2,1 millones de personas receptoras en 2024; encuesta 2016 sobre gasto básico del hogar; papers NBER sobre marcar el destino de la remesa (laboratorio, no vida real).
- **Uso de Belo:** no usa la marca como producto oficial. Se apoya en alcancías, pagos con llave/QR Bre-B y **el servicio público de precios de Belo** (`motor/precios.mjs`; en la versión en línea, desde el navegador, con copia fechada si el servicio no responde). Pagos y saldos simulados. Pruebas de precios: 24/24 (28 nov 2026, según el README).
- **Demo que muestran:** dos teléfonos a la vez (quien aporta y quien compra); crear alcancía, aportar, foto de factura, aprobar, registro.
- **UX / evidencia / usuarios reales:** 20/20 pruebas de reglas y un recorrido automatizado con IA (4,5–6,9 s por lectura), corridos el 28 nov 2026 (README). No hay entrevista a una familia real. La «versión anterior» del mismo fin de semana («Ojo») se menciona como antecedente interno, no como validación de usuarios.

### 1.4 Pentevark · Belo Llavero — repo, demo y video públicos

- **Repo:** https://github.com/NicoRLasso/30x_belo_llavero (creado 27 nov 2026). Badge y créditos: equipo Pentevark. Un contribuyente público: `NicoRLasso` (328 commits según la API de contributors).
- **Demo:** https://30x-belo-llavero.vercel.app (HTTP 200).
- **Video:** https://youtu.be/jUQxOaACcNs — oEmbed (29 nov 2026): título «Belo Llavero · Pitch · Hackathon 30X (reto Plata sin fronteras)», autor «Nicolas Andres Rodriguez». Duración no consultada.
- **Problema / a quién:** quien manda plata desde afuera, quien la recibe en Colombia sin cuenta propia o sin práctica con apps, y el comercio de barrio que cobra con QR. Cifras citadas: remesas a Colombia US$13.098 M en 2025 (BanRep, citado por La República, ene 2026); Global Findex 2025, 57,1 % con cuenta (el «4 de cada 10 no» lo marcan como resta suya).
- **Uso de Belo:** prototipo no oficial. La cuenta Belo, los dólares digitales, la conversión, el pago al comercio y la biometría están simulados. Lo real en la demo: bot de Telegram, lectura de QR con formato público Bre-B, reglas de la llave, aprobación del dueño, panel en vivo, enlace de confirmación de un solo uso. La IA (Claude Haiku/Sonnet) interpreta mensajes y redacta solicitudes; no decide ni paga. Costo de conversión 1 %: ilustrativo, no un precio de Belo.
- **Demo que muestran:** panel del dueño (Camilo), bot como Gloria, foto de QR de muestra, confirmación simulada, caso que supera el tope.
- **UX / evidencia / usuarios reales:** README afirma 2.330 pruebas en el último `pnpm check`. Ilustración del problema en el repo. No hay entrevista ni usuario real citado. La oportunidad para Belo (activar a quien aún no tiene cuenta) está rotulada como hipótesis.

### 1.5 Seis finalistas: no encontrado (repo, demo, video, descripción propia)

Se buscaron nombres de proyecto y de equipo en GitHub (`gh search` / API de repos / búsquedas HTML), rutas adivinadas de repo, WebSearch y X (27–29 nov 2026). Ninguno de estos seis apareció con un repo o demo claramente ligados a este hackathon:

| Equipo | Proyecto | Qué se vio, y por qué no cuenta |
|---|---|---|
| Blackfin | Belens | El usuario de GitHub `blackfin` existe y no tiene repos de este fin de semana. Un «Belen» de un Agentic Banking Buildathon anterior de Belo (post de LinkedIn de Marco Amado, otro evento) no se puede dar por el mismo proyecto. |
| Inteligencia Artesanal | Fianza Belo | Búsqueda HTML de `"Fianza Belo"` / `fianza-belo` en repos: sin coincidencias. Usuario `InteligenciaArtesanal`: no encontrado. |
| MOREL | Plata clara | Hay varios repos antiguos o ajenos llamados PlataClara / plata-clara (anteriores al kickoff o sin mención a 30X/Belo). Ninguno se pudo ligar a MOREL ni a este evento. |
| Blockstars | Pasaporte Belo: tu historial financiero cruza fronteras contigo | `"Pasaporte Belo"` / `pasaporte-belo`: cero repos. La org `BlockStars` solo muestra un repo de 2015, sin relación. |
| PyOne Dev | Envío claro | `carltonking/envio-claro` es de oct 2026 (Latinos x AI Hackathon NYC), anterior al kickoff; no se afirma que sea este equipo. Usuarios `pyonedev` / `Pyone`: sin repo de este evento. |
| PepOS | Pasaporte Belo | Igual que Blockstars: el nombre no apareció. El usuario `pepos` no tiene repos recientes de este tema. |

En Play Store, la ficha de Belo aparece como «belo: tu pasaporte financiero». Eso es branding del sponsor, no una descripción de esos dos proyectos.

### 1.6 Otros repos públicos del mismo reto (no están en los 10)

Quedan fuera de la comparación de finalistas. Se anotan para no confundirlos con la lista oficial: `Iro007/beloshield`, `agente001jos/Belo_platasinfronteras` (Pulso + Mesa), `R4venSlayer/belo-hackaton-demo` (Mándale), `giovanny4561/llega`.

## 2. Rumichaca, en la misma rúbrica

Fuente: `docs/` de este repo (en particular `PROPUESTA-VALOR.md` §10, `EXPERT-CALL.md`, `VOZ-CLIENTE.md`, `NUMBERS.md`) y el brief.

| Criterio | Rumichaca (hechos del repo) | Frente a los 4 finalistas con material público |
|---|---|---|
| **Impacto 30%** | Pre-vuelo de ISD y papeles para pymes de Quito que pagan a proveedores de Colombia. Hay números de corredor (BCE/Camecol, Analdex) y de ISD. **Hueco documentado:** no hubo entrevista; `EXPERT-CALL.md` está en `NO MEDIDO: sin experto disponible`; `VOZ-CLIENTE.md` es evidencia secundaria de gremios, rotulada como tal. Ingresos `NO DEFINIDO`. | Los 4 apuntan a personas o familias que mueven o reciben remesas, o a quien no tiene cuenta. Tampoco publican una entrevista a un usuario real. La diferencia visible es el **usuario y el dolor**, no que ellos hayan validado con cliente y nosotros no (eso último, en lo público, no está demostrado). |
| **Innovación 20%** | El modelo lee y el código decide; fail-closed; `SIN FUENTE` si no hay precio. | Kinproof y Alcancía usan el mismo patrón (IA extrae, reglas deciden, la IA no mueve plata). Llavero igual (IA interpreta, el dueño aprueba). Irovak, en la spec del core, no integra IA ni Belo. |
| **Viabilidad técnica 20%** | App desplegada, arena 8/8 · 0/12, set ciego 10/10 con hash, precio Belo en vivo + TRM, `/jurado`. Costo de IA `NO MEDIDO`. | Llavero declara 2.330 tests y un bot de Telegram real. Alcancía declara 20/20 + 24/24 y recorrido con IA. Kinproof declara 20 tests y modo respaldo sin key. Irovak es demo frontend persistida en el navegador, sin backend. No se midió calidad de código de ellos más allá de lo que dicen sus README. |
| **Viabilidad de implementación 20%** | No mueve dinero; listado ISD público; fintech simulada; exención apagada; ingresos indefinidos. Encaje: un checklist fiscal de un corredor, no una función nativa de la billetera. | Alcancía y Llavero se plantean como extensión de lo que Belo ya tiene (alcancías, QR/Bre-B, saldos). Kinproof se plantea como hook de autorización sobre la API B2B (mock). Irovak se plantea como billetera con fondos familiares, sin integración. |
| **Presentación 10%** | Video en `/video`, deck, `/arquitectura`, `/jurado`. | Llavero y Alcancía tienen video público. Kinproof no publicó el link del pitch. Irovak: video no encontrado; landing pública. |

## 3. Por qué es probable que no hayamos pasado

Las siguientes son hipótesis. Cada una dice si hay **evidencia** o es **juicio**.

1. **El usuario no era el del brief ni el que Belo sirve de día a día (juicio, con evidencia de contraste).** El kickoff define el reto como mover, guardar y usar plata entre países, más barato, rápido y seguro, para personas en LATAM. Los 4 finalistas con material público hablan de remesas, familia, migrantes o no bancarizados. Rumichaca habla de ISD y papeles de importación para una pyme ecuatoriana. Impacto pesa 30 % y se define como «el problema real que planteó la empresa». El propio `docs/COL-ECU-PAINS.md` ya estimaba el riesgo de que el tema fiscal se viera de nicho. **No es evidencia** de que el prejurado haya puntuado así; no hay rúbricas publicadas por proyecto.

2. **Sin persona real que viva el problema (evidencia de nuestra brecha; no de la de ellos).** Está documentado que no hubo experto ni pyme entrevistada. El kit ya pedía esa llamada. El fallback de citas públicas no la sustituye. En lo público, los 4 finalistas también carecen de entrevista citada: no se puede afirmar que «ellos sí hablaron con usuarios». Sí se puede afirmar que nosotros llegamos a la entrega sabiendo que ese hueco existía en el criterio de más peso.

3. **Producto tipo checklist/panel vs. función que Belo podría enviar a sus usuarios (juicio).** `/jurado`, arena y log encadenado son evidencia técnica fuerte (y encajan con lo que nos metió a la final en octubre, en un reto de agente de pagos). Aquí el sponsor es una billetera de personas. Kinproof, Alcancía y Llavero se venden como una pantalla o un chat que esa persona ya usaría. Irovak se vende como la app misma. Eso no prueba que su código sea mejor; prueba una apuesta de producto distinta.

4. **Dos «Pasaporte Belo» en el top 10, y varios productos de familia/remesas (evidencia de patrón en los nombres; juicio sobre la causa).** En la gráfica oficial hay dos proyectos con ese nombre y varios de alcancía, envío, llavero o fianza. Belo se presenta en tiendas como «pasaporte financiero». El patrón sugiere afinidad con identidad, historial y dinero de personas que cruzan fronteras, no con un impuesto de un solo país. No se revisó el contenido de esos seis proyectos (no encontrado).

5. **La evidencia secundaria y la técnica no compensaron el hueco de impacto (juicio).** Arena, set ciego y fuentes públicas son reales. No equivalen a «un importador nos dijo que esto le duele». Si el prejurado mira primero el video y el texto de entrega, un dolor de pyme/ISD puede perder frente a un dolor de remesa que el jurado ya conoce.

Lo que **no** se afirma: que el video, el deck o el repo hayan estado mal; que el prejurado haya abierto o no la demo; que los finalistas tengan más tests, mejor UX o un cliente real (salvo lo citado arriba). Tampoco se afirma el puntaje de nadie.

## 4. Qué no se pudo verificar

- El contenido de HackRadar (briefs largos, textos de entrega, videos subidos, puntajes). Hace falta login.
- Repo, demo y video de Belens, Fianza Belo, Plata clara, los dos Pasaporte Belo y Envío claro.
- Si el equipo de un repo coincide con el nombre de la gráfica, salvo cuando el README lo dice (Irovak / Beyond Stack en el título del repo; Pentevark en Llavero). En Kinproof y Alcancía el equipo se asigna solo por el nombre del proyecto.
- Entrevistas, números de uso real o demos rotas por dentro (no se recorrió la UI).
- Posts de X o LinkedIn de los finalistas indexados al momento de la búsqueda (en X, las consultas con los nombres del proyecto no devolvieron posts de este evento; LinkedIn no ofreció resultados útiles sin login).
- La duración del video de Llavero y la calidad de los videos.
- Los pesos 20/20/20/10 en una fuente pública posterior al kickoff (solo constan como «resueltos» en `docs/SPEC.md`).
