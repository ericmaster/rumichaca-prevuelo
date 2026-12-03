# Ganadores 30X noviembre 2026 — comparación

Análisis interno, fuera de la app. No inventa datos: lo que no se pudo comprobar se marca «no encontrado» o «no auditado». El juicio va rotulado como juicio.

- **Fuente principal:** galería pública [Proyectos · Hackathon 30X Noviembre](https://hackradar.30x.com/proyectos/hackathon-30x-noviembre) (HTML del 2026-12-02, America/Bogota). El payload de la página trae 107 proyectos. `award.kind` es `"winner"` en 4 y `null` en 103. No hay campo de finalista. Las fichas individuales de `/proyecto/...` redirigen a login; para cada uno se usan la ficha de la galería, el README del repo (HTTP 200 vía raw.githubusercontent.com) y, donde cargó, la demo o el manual.
- **Fecha de anuncio prevista por el organizador:** 2 de diciembre de 2026. No se encontró un comunicado aparte de esta galería.
- **Retos en la galería:** Plata sin fronteras (29), Banca agéntica (45), Mycelium · No code / segundo cerebro (33).
- **Antecedente:** `docs/FINALISTAS-ANALISIS.md` (29 nov 2026), cuando la galería pedía login. Este archivo no lo reemplaza; lo cruza con el lote completo y con los ganadores.
- **Qué no se auditó:** pulido visual de las 107 demos (sin recorrido de UI con capturas de todas). API de GitHub: 403 por rate limit; no hay cifras de stars/commits de esta pasada.

## 1. Los cuatro ganadores

Los cuatro aparecen primero, con la etiqueta «Ganador» y `place: null`. No hay 1.º/2.º publicado. En Mycelium la galería lista **dos** ganadores del mismo reto.

### 1.1 Orellana · antes del Sí — A2ARisk

- **Reto:** Mycelium · No code — Comienza con tu segundo cerebro.
- **Ficha / demo / video / repo:** [galería](https://hackradar.30x.com/proyectos/hackathon-30x-noviembre) · [demo](https://orellana-antes-del-si.pages.dev) (HTTP 200) · [video](https://www.youtube.com/watch?v=Hpg1fG09dM0) (no listado; título «Orellana · antes del Sí — Hackathon 30X»; 144 s; canal Hack_Pitch) · [repo](https://github.com/TechMorD/orellana-antes-del-si).
- **Usuario:** Laura Gómez, fundadora de Andina Alimentos (28 personas, datos de ejemplo), que aprueba pagos por WhatsApp. Área: Fraude, transversal, junto a Reishi (finanzas) y Amanita (permisos).
- **Problema y cifras:** «A una pyme no la estafan atacando el banco: la estafan por WhatsApp». Citas fechadas: Nequi / El Tiempo 2026-02-19; Policía Nacional 13.000 casos / El Tiempo 2025-12-30; FBI IC3 2025 y 2024, **rotuladas como denuncias de EE. UU., no de LatAm**; desvío a un supermercado colombiano, Infobae 2023-12-08. Escena central: un proveedor «cambia de cuenta» por WhatsApp dos días antes de un pago de COP 38.420.000.
- **Metáfora:** honguito nuevo; Orellana es el hongo ostra, «sistema inmune» de la empresa. Encaja en la taxonomía del sponsor (Reishi, Amanita, Myko).
- **Demo:** prototipo estático, sin backend ni IA en vivo; el comportamiento está escrito sobre datos de ejemplo. HTML de la demo (2026-12-02): «Prototipo · datos de ejemplo», «Cerebro empresarial · Laura Gómez», «Recorrido A/B», «Paso 1 / 11», botón «Siguiente paso». README: «Cómo probarlo» y capturas del recorrido (V0, V4a, V4b).
- **Validación con usuarios reales:** la ficha lo niega: «No es un producto ni está validado con clientes».
- **Encaje con el sponsor:** «Usa lo que Mycelium ya tiene (la Bandeja, el de dónde salió, la memoria compartida y el registro de Amanita) y agrega un solo puesto».
- **Alcance:** onboarding (entrevista de 5 preguntas + mapa de fuentes) y tres casos. La persona decide; Orellana no acusa.

### 1.2 Lo prometido es deuda — J&R

- **Reto:** Mycelium · No code — Comienza con tu segundo cerebro.
- **Ficha / demo / video / repo:** [galería](https://hackradar.30x.com/proyectos/hackathon-30x-noviembre) · [demo](https://claude.ai/artifact/6N7C1TW3EjZcBr3c341mdT) (HTTP 200; Artifact de Claude) · [video](https://youtu.be/gHfEs6luejo) (oEmbed: «Lo prometido es deuda. Hackaton 30X Mycelium», Andres Martinez; duración no confirmada: el extractor pidió login) · [repo](https://github.com/juan2812006-arch/hackaton-mycelium-JR).
- **Usuario:** Martín (Finanzas) cobra una factura vencida de $6,2M; no ve que el cliente ya le prometió a Sofía (Ventas) un abono de $3M. Personajes y marca: kit de Mycelium (Andina Alimentos), declarados ficticios.
- **Problema:** las promesas de pago viven en WhatsApp y Finanzas cobra sin verlas. README: el primer día, de $38M vencidos, $26M ya tenían fecha en el chat. La ficha de la galería es corta (539 caracteres); el detalle está en el README.
- **Metáfora / narrativa:** el proverbio del título. Sin citas de prensa en la ficha.
- **Demo:** prototipo conceptual en HTML/CSS/JS, publicado como Artifact. Sin sesión: modo guion con el chat de ejemplo «Grano de Oro». Con sesión en Claude: IA en vivo (texto, .txt o captura). Teclas: flechas, L (En vivo), F (pantalla completa). «Nada sale sin el sí» de Martín.
- **Validación con usuarios reales:** no encontrada (ficción declarada).
- **Encaje con el sponsor:** convierte la promesa en memoria de Mycelium (cita + fuente) y la usa en cobranza, crédito y proyección de caja. README: «Cómo llega a Mycelium». El equipo aclara que no es no-code: código propio asistido por Claude Code.
- **Alcance:** entrevista inicial con Myko, mapa de fuentes y tres casos.

### 1.3 Pasaporte Belo: tu historial financiero cruza fronteras contigo — Blockstars

- **Reto:** Belo · Plata sin fronteras. **También estaba en los 10 finalistas** de la gráfica oficial del 29 nov (ver `FINALISTAS-ANALISIS.md`).
- **Ficha / demo / video / repo:** [galería](https://hackradar.30x.com/proyectos/hackathon-30x-noviembre) · [demo](https://pasaporte-belo-546291204818.us-east1.run.app/) (HTTP 200; título «Pasaporte Financiero · prototipo para belo») · [video](https://youtu.be/QznCey-WClQ) (no listado; título «pitch pasaporte final»; 222 s; Jairo Amaya) · [repo](https://github.com/jairoamayac/pagos-30x).
- **Usuario:** María, 31 años, peruana, trabaja por su cuenta en Bogotá, paga arriendo y le manda plata a su madre en Lima. El banco le dice que «no existe».
- **Problema:** «El problema no es la falta de disciplina financiera. Es que esa disciplina no se puede demostrar.» Citas de teoría (Spence 1973, Stiglitz y Weiss 1981, Kahneman y Tversky 1979, Thaler y Benartzi 2004, Ostrom, Schelling/Kleros), no de un mercado de remesas.
- **Metáfora:** pasaporte / extracto portable. (Juicio: cerca del «pasaporte financiero» de la propia app de Belo; eso no se afirma como causa del premio.)
- **Demo:** «Funciona completo con datos simulados» en Cloud Run; 43 pruebas del flujo de María; «conexión a la API real de belo cambiando un solo adaptador». README: guion de 3 minutos (María @maria.lima; alcancía; +4 semanas × 2; crédito; QR Auténtico / Alterado / Revocado; cierre opcional con Jairo). HTML de esta pasada: SPA en «Cargando…» / «Mi plata»; el guion no se verificó paso a paso en el navegador.
- **Validación con usuarios reales:** no encontrada. Datos simulados, declarados.
- **Encaje con el sponsor:** «dentro de la app que la persona ya usa: belo». Bloque **VALOR PARA BELO**: más saldo y retención, tarifa de microcrédito con riesgo casi nulo, verificación por API para bancos aliados. La persona no paga por su historial.
- **Alcance:** alcancías, crédito constructor (belo no arriesga capital), extracto firmado (SHA-256 + Ed25519, QR), comité de tres jurados de IA que opina y no mueve dinero. «Sin IA, el sistema sigue funcionando con reglas.»

### 1.4 Arka — Tesorería agéntica — Syllpa

- **Reto:** Belo · Banca agéntica.
- **Ficha / demo / video / repo:** [galería](https://hackradar.30x.com/proyectos/hackathon-30x-noviembre) · [demo](https://arka-console.onrender.com/login) (HTTP 200) · [landing](https://arka-landing.onrender.com) · [manual](https://arka-landing.onrender.com/manual-demo.html) · [video](https://youtu.be/AJwiIpUWrNY) (no listado; título «Arka: tu tesorería se anticipa | Pitch Hackathon 30X · SYLLPA»; 172 s) · [repo](https://github.com/SYLLPA/arka-tesoreria).
- **Usuario:** Sofía, aprobadora de Nimbo Labs (empresa de ejemplo). Problema de tesorería: el cliente se atrasa y la planilla no espera.
- **Problema y cifras:** «El 79 % de las empresas de América Latina sufre retrasos en sus cobros» (Coface, junio 2026). Lema: «Anticiparse es una ventaja».
- **Demo:** manual de diez pasos, «Entrar a la demo» como Sofía, sin contraseña. La ficha y el manual declaran **saldos reales** de la cuenta Belo `$jlsanchezp1987`, conexión por MCP oficial, y que «el pago y el cobro se hicieron con dinero real el 29 de noviembre». Doble firma: se aprueba en Arka y se confirma en Belo; en la demo pública «no sale dinero» porque el código llega al dueño. La demo se reinicia cada 30 minutos. La ficha invita a transferir ARS 500 a esa cuenta para ver el reconocimiento del cobro. «Más de 2.000 pruebas automáticas» (afirmación de la ficha; no reejecutada aquí). El README del repo describe cimientos (auth, puerto a Belo, consola) y dice que «la lógica de negocio llega en las siguientes etapas»: no se usó para contradecir la ficha; es un desfase no resuelto.
- **Validación con usuarios reales:** no hay entrevista publicada. Hay un ciclo de pago/cobro real en una cuenta de demostración, según la ficha y el manual.
- **Encaje con el sponsor:** «Arka es un agente de tesorería construido sobre la wallet digital de Belo.» Bloque «SEGURO PORQUE ES BELO».
- **Alcance:** semáforo de caja a 30 días, plan ante un atraso, recordatorio por WhatsApp, bitácora. Un cliente pide pagar otro día y «transferir a una cuenta nueva»; Arka lo trata como compromiso, no como dinero, y no sigue la instrucción escondida.

## 2. Finalistas

La galería **no marca** finalistas. Para Plata sin fronteras se mantiene la lista de 10 de la gráfica oficial del 29 nov, en `FINALISTAS-ANALISIS.md`. De esos 10, el único ganador es Blockstars · Pasaporte Belo. Los otros nueve están en la galería (ahora sí con demo, video y repo públicos): Belens, Fianza Belo, Irovak, Kinproof, Plata clara, Alcancía de la familia, Envío claro, Pasaporte belo (PepOS) y Belo Llavero.

Finalistas de Mycelium y de Banca agéntica: **no encontrados** en esta galería.

## 3. Qué los distingue (evidencia vs. juicio)

Muestra de no ganadores (fichas de la misma galería): en Plata sin fronteras, Rumichaca y los finalistas citados; PepOS · Pasaporte belo (misma idea que el ganador); enBelope, Letra Chica. En Banca agéntica, Elo (persona nombrada, MCP real, «más de 2.100 pruebas»). En Mycelium, El segundo cerebro de Andina, Brisa, UBIKA. No es una auditoría de los 103.

### Lo que sí se ve en los cuatro, y mucho menos en el resto

1. **Una persona con nombre, rol y escena, no un segmento.** Los 4 ganadores abren así (Laura, Martín, María, Sofía). En las 103 fichas restantes, un patrón de nombres propios habituales aparece en 20 (19 %); en Plata sin fronteras, en 6 de 28 (21 %). Rumichaca habla de «una pyme en Quito», sin protagonista. *Juicio:* es el rasgo más claro y barato de copiar.
2. **Un puesto o función dentro de lo que el sponsor ya tiene, no una app paralela.** Orellana «agrega un solo puesto» a Mycelium. Pasaporte vive «dentro de la app que la persona ya usa: belo». Arka está «construido sobre la wallet» y el MCP de Belo. Lo prometido convierte un dato de WhatsApp en memoria de Mycelium (el patrón es más débil en la ficha corta, más claro en el README). Un patrón parecido aparece en 12 de 103 no ganadores (p. ej. Kinproof «función para Belo», Elo «no es otra app… opera tu belo a través de su MCP»). *Juicio:* necesario, no suficiente; el resto del relato importa.
3. **Valor para el sponsor, escrito.** Pasaporte tiene un bloque «VALOR PARA BELO» (retención, microcrédito, API a bancos). Arka, «SEGURO PORQUE ES BELO». Orellana y Lo prometido explican qué asiento nuevo entra al cerebro. En el resto, un patrón explícito de «valor para el sponsor» aparece en 5 de 103.
4. **Recorrido guiado en la propia demo.** Orellana: «Cómo probarlo (2 minutos)», «Ver la semana de Laura», «Siguiente paso», paso 1/11. Arka: manual de 10 pasos y «Entrar a la demo» como Sofía. Pasaporte: guion de 3 minutos en el README (no verificado clic a clic). Lo prometido: modo guion sin sesión. Un «cómo probarlo» en la ficha es raro fuera de los ganadores (3 de 103). El kit ya pedía un PDF de guía; *juicio:* lo que suma es que el recorrido viva en la primera pantalla.
5. **Acción real cuando el reto da API/MCP; honestidad cuando no.** Arka muestra un ciclo con dinero real (según ficha y manual del 29 nov) y declara qué es de ejemplo. Orellana ganó **sin** backend, **sin** IA en vivo y **sin** validación con clientes, y lo escribió en la ficha. Pasaporte declara datos simulados y un adaptador listo. *Juicio:* fingir una integración no ayuda; en un reto de prototipo, un recorrido honesto puede ganar.

### Lo que no distingue (en esta galería)

- **Tener demo, video y repo:** 107 de 107.
- **Entrevista a un usuario real:** ningún ganador la publica; Orellana niega validación con clientes.
- **Contar pruebas:** Elo declara más de 2.100 y no ganó Banca agéntica; Arka declara más de 2.000 y sí. Pasaporte declara 43. *Juicio:* el número de tests no ordena el podio.
- **Una idea parecida a la del ganador:** PepOS · Pasaporte belo (finalista) también ofrece un historial de remesas firmado por belo, con QR y revocación. Su ficha tiene 351 caracteres, sin protagonista ni bloque de valor para belo, sin el arco ahorro → crédito → extracto. *Juicio:* la profundidad del relato y el encaje explícito pesaron más que el nombre.
- **Integración real por sí sola:** Elo tiene protagonista (Lucía), MCP en producción con cuentas reales y un «Probar la demo», y no ganó frente a Arka. *Juicio (sin el brief a la vista en esta pasada):* Arka además documenta un ciclo de tesorería ya ejecutado, un manual de 10 pasos y «SEGURO PORQUE ES BELO». No se afirma una causa oficial.

Pulido de UX: **no auditado** en el lote. Solo se constata que los ganadores dejan un camino de clic explícito (Orellana y Arka, en HTML; Pasaporte y Lo prometido, en README o modo guion).

## 4. Rumichaca, en esa misma vara

Hechos de la ficha de la galería y de este repo (`PROPUESTA-VALOR.md`, `EXPERT-CALL.md`, `VOZ-CLIENTE.md`, `NUMBERS.md`):

| Rasgo de los ganadores | Rumichaca |
|---|---|
| Usuario del brief (personas que mueven plata entre países) | No: pyme importadora, corredor EC→CO, ISD y papeles. Ya documentado el 29 nov (F-017). |
| Protagonista con nombre y escena | No. «Una pyme en Quito paga USD 10.000…» |
| Puesto o función dentro de Belo | Pre-vuelo propio que usa fuentes y el precio de Belo; no se presenta como función de la app que la persona ya usa. |
| Valor para el sponsor, escrito | No encontrado como bloque. Ingresos del producto: `NO DEFINIDO` en el repo. |
| Recorrido guiado en la primera pantalla | Hay `/jurado`, video y demo desplegada. En el HTML inicial de esta pasada no aparece un «entrar como X» ni un «siguiente paso» de 2 min. |
| Cifras citadas | Sí, y con fuente (BCE/Camecol, Analdex, tarifario). Orellana y Arka también citan; las citas solas no bastaron. |
| Real vs simulado, fail-closed, nunca mueve dinero | Sí, declarado. Varios ganadores y finalistas usan el mismo patrón. |
| Validación con quien vive el problema | `EXPERT-CALL.md` en `NO MEDIDO`. Igual que los ganadores en lo público; ellos no ganaron por tener esa entrevista. |

*Juicio:* el desajuste de usuario (ya en la retro del kit) se junta con la falta de un protagonista y de un «esto es una función de Belo que les sirve para X». La evidencia técnica y las cifras del corredor no compensan eso en un reto de personas. No se afirma que, con esos dos cambios y el mismo nicho, habría ganado.

## 5. Qué entró al kit

Lecciones genéricas, sin listas de equipos, en `hackathon-kit`: retro `retros/30x-nov-2026.md` y gates **F-022 a F-026** (`PLAYBOOK.md`, plantillas, `gate-check.mjs`).
