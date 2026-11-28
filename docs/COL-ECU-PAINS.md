# COL↔ECU — dolores de pago (Plata sin fronteras)

Investigado: 27 nov 2026 (UTC-5). Regla: solo lo que tiene fuente. `[?]` = no encontrado / sin verificar. `[snippet]` = leído solo en resumen de buscador, no en la página.
Hecho verificado en la página = sin marca.

## 0. Alertas de contexto
- **Guerra arancelaria COL-ECU feb–may 2026** (tasa de seguridad EC 30%→50%→100%; aranceles CO 35–75% a ~190 productos). Eliminada 1-jun-2026 (SENAE Res. 2026-0051-RE); CAN Res. 2604 cerró el caso. Hoy: arancel 0 CAN. Riesgo de repetición sigue. Fuentes: [Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/colombia/noboa-elimina-aranceles-a-colombia-este-1-de-junio-luego-de-respaldar-a-de-la-espriella/), [El Hueco](https://elhueco.com.co/aranceles-colombia-ecuador-2026/), [Deloitte jul-2026](https://www.deloitte.com/content/dam/assets-zone4/latam/es/docs/services/tax/2026/Resolucion_2604_cierre_definitivo_de_la_Tasa.pdf).
- ⚠ Un buscador devolvió "Ecuador reduce al 75% la tasa (25-nov-2026)": **falso**. El artículo de El Comercio es del 4-may-2026 (la cabecera muestra la fecha de hoy). No usar.
- Belo (sponsor) ya opera en Colombia y Ecuador: cuenta, envíos en moneda local a bancos de ambos, 16 países destino. Ver [help.belo.app](https://help.belo.app/es/articles/8545031-transferencias-en-moneda-local-a-que-paises-se-puede-enviar-dinero) y [países](https://help.belo.app/es/articles/5705628-donde-se-puede-usar-belo). Hay que innovar sobre eso.

## 1. Canales estándar hoy

| Canal | Costo | Tiempo | Requisitos / notas | Fuente |
|---|---|---|---|---|
| **Wire SWIFT banco EC (Pichincha, personas, nov-2026)** | Envío $56,97 (≤$1.000), $76,31 (≤$5.000), $97,96 (≤$10.000), $115 (>$10.000), IVA incl.; +1% si hay cambio de moneda; **banco corresponsal NO incluido** (OUR/SHA); recibir $10,27 | `[?]` (Wise dice SWIFT hasta 6 días hábiles) | Motivo de envío obligatorio (SRI); si es importación, **código DAI/DAS/DAE**; SWIFT/ABA, dirección banco y beneficiario; ISD 5% sobre lo que pase de $1.446/quincena | [Tarifario Pichincha nov-2026](https://www.pichincha.com/sites/default/files/documents/2026-10/tarifario-web-noviembre-2026.pdf), [Pichincha transf. intl.](https://www.pichincha.com/transferencias-internacionales) |
| Wire banco EC, 2023 (Pichincha/Guayaquil → Colombia) | $55–112 por enviar + ~$30 recibir (Itaú CO) + corresponsales + spread oculto | 3–5 días hábiles | Declaración de pagos en Colombia | [Wise blog dic-2023](https://wise.com/co/blog/como-recibir-dinero-de-ecuador-a-colombia) (desactualizado) |
| **Wire banco CO (pyme importadora)** | `[?]` tarifas Bancolombia/BBVA no publicadas con cifra; incluye comisión + spread + intermediarios | `[?]` | Declaración de cambio, numeral cambiario, factura, vínculo comercial; el canal tradicional se queja de horarios solo en la mañana | [Bancolombia](https://www.bancolombia.com/empresas/productos-servicios/cash-management/giros-internacionales/hacia-exterior), [BBVA](https://www.bbva.com.co/empresas/productos/comex/transferencias.html), [Global66 B2B](https://www.global66.com/co/empresas/industrias/importadores/) |
| **Paysend** COP→USD cuenta EC | Fee 0 + spread 0,83% (1M COP → 275,61 USD); a tarjeta fee 9.000 COP | ~2 días (1 día el más rápido) | Persona; el más barato en 92% de comparaciones Monito. Total 3,1% (mejor) a 5,0% (peor) | [Monito COL→ECU](https://www.monito.com/enviar-dinero/colombia/ecuador/cop/usd) |
| **Global66** | EC→CO: ~$110 por $2.000 (5,5%) `[snippet]`; USD→USD entre usuarios Global66 gratis e instantáneo; B2B comprar USD 0,1–1,5% | hasta 24 h (2023) | Colombia: SEDPE + IMC aprobado BanRep (declaración de cambio automática, cuentas de compensación) | [Global66 Colombia](https://www.global66.com/co/empresas/industrias/importadores/), [Wise blog](https://wise.com/co/blog/como-recibir-dinero-de-ecuador-a-colombia) |
| **Wise** | USD→Ecuador por SWIFT $7,33 fijo (desde EE.UU.), sin spread; COP→EC: `[?]` buscador dice que no se puede enviar COP fuera de Colombia `[snippet]` | SWIFT hasta 6 días hábiles | **Ecuador NO está en la lista de residencias** para tener saldo Wise; Colombia sí | [Wise USD](https://wise.com/help/articles/2946451/how-much-does-it-cost-to-send-usd-to-countries-outside-the-us), [residencia](https://wise.com/help/articles/2813542/where-do-i-need-to-live-to-hold-money-with-wise) |
| **Western Union** | Sin cifra COL↔ECU publicada; spread sobre cambio, opaco (hay que ir a agencia en EC para ver la tasa) | `[?]` | Efectivo o cuenta | [Wise blog](https://wise.com/co/blog/como-recibir-dinero-de-ecuador-a-colombia) |
| **Belo** | `[?]` cotización solo dentro de la app | "estimación en pantalla" | Cuenta con ID de CO o EC; envío a cuenta bancaria propia o de terceros; el banco receptor puede rechazar si exige titularidad | [Belo](https://help.belo.app/es/articles/8545031-transferencias-en-moneda-local-a-que-paises-se-puede-enviar-dinero) |
| **Cripto / Binance P2P / USDT** | Spread P2P `[?]` | minutos | **BCE: criptoactivos no son medio de pago autorizado en Ecuador**; ISD aplica igual a cualquier envío "con o sin intermediación financiera"; bancos pueden congelar cuentas por pagos de terceros | [BCE](https://www.bce.fin.ec/los-criptoactivos-no-son-una-moneda-de-curso-legal-ni-un-medio-de-pago-autorizado-en-ecuador/), [stablecoin.com.ec](https://stablecoin.com.ec/noticias/importadores-ecuador-pagar-proveedores-exterior-dolares) |
| **Efectivo/cambistas Tulcán–Ipiales** | Oct-2026: oficial 3.174 COP/USD vs cambistas 3.250–3.270 (informal da ~2,4–3,0% más pesos por dólar) | inmediato | Informal; comercios cobran en pesos o dólares. Más de 70 pasos ilegales en Carchi (Ejército) | [La Hora 20-oct-2026](https://www.lahora.com.ec/imbaburacarchi/el-cambio-de-moneda-atrae-a-compradores-colombianos-a-tulcan-20261019-0039.html), [Expreso mar-2026](https://www.expreso.ec/actualidad/economia/contrabando-ignora-tasa-del-50-en-frontera-ecuador-colombia-el-comercio-se-fr-279031.html) |
| **SUCRE** | — | — | **Muerto para Ecuador**: sin operaciones relevantes desde 2019; Ecuador lo denunció (Decreto 430, 23-jun-2026) | [El Telégrafo](https://www.eltelegrafo.com.ec/noticias/nacionales/210/noboa-oficializa-la-salida-de-ecuador-del-sucre) |
| dLocal / Payoneer / Airtm | `[?]` no investigado a fondo (Belo lista Payoneer y Airtm como fuentes de depósito) | — | — | [Belo](https://help.belo.app/es/articles/5705628-donde-se-puede-usar-belo) |

**Dolarización:** Ecuador usa USD → no hay spread cambiario del lado ecuatoriano (WB EE.UU.→EC: margen cambiario 0,00%). El spread lo paga el lado colombiano (COP). [WB RPW EE.UU.→EC](https://remittanceprices.worldbank.org/corridor/United%20States/Ecuador).
**Banco para recibir en EC:** puede retener la transferencia mientras verifica origen lícito; formulario G-323 + soporte; reclamos hasta 40 días [snippet] ([Pichincha G-323](https://www.pichincha.com/detalle-producto/formulario-g323)). Declaración de origen desde ~USD 5.000 `[snippet]`.
**Colombia (control cambiario):** pagos de importaciones se canalizan por el mercado cambiario (IMC o cuenta de compensación) con declaración de cambio; el numeral depende del plazo desde el documento de transporte (2015 ≤1 mes; 2022/2023 1–12 meses; 2024/2025 >12) `[snippet de BanRep]`. Global66 es IMC y reporta a BanRep/DIAN. [Régimen cambiario BanRep](https://www.banrep.gov.co/sites/default/files/reglamentacion/archivos/Anexo%203_5.pdf).
**ISD Ecuador 2026:** general **5%**; combustibles y farmacéuticos 0%; sectores productivos listados 2,5%. Exento hasta 3 SBU = **USD 1.446 por quincena** en transferencias (no con tarjeta); tarjetas USD 5.188,26/año. También se presume ISD en pagos hechos desde el exterior por residentes. [SRI en línea](https://srienlinea.ec/tramites-y-servicios/isd) (actualizado 5-oct-2026). Nota: la página de Pichincha para microempresas aún dice $1.200 (desactualizada).

## 2. Volumen del corredor
- Bienes 2025: Colombia→Ecuador **USD 1.846,7M** FOB; Ecuador→Colombia **USD 830,1M** (Analdex). Lado ecuatoriano (BCE vía Camecol): importa de CO USD 1.949M; exporta no petrolero a CO USD 868M. [Analdex](https://analdex.org/2026/02/26/comercio-exterior-colombiano-con-ecuador/), [Camecol](https://www.camecol.com/de-interes/informe-camecol-balanza-comercial-ecuador---colombia). Ecuador = 6.º comprador de Colombia; Colombia = 3.º origen de importaciones de Ecuador (7,3%).
- Remesas 4T-2025 (BCE, leído en el PDF): desde Ecuador a Colombia **USD 66,1M** (59% de lo que Ecuador envía a la región); de Colombia a Ecuador **USD 7,0M**. El flujo de personas es sobre todo EC→CO. [BCE 4T-2025](https://contenido.bce.fin.ec/documentos/Estadisticas/SectorExterno/BalanzaPagos/Remesas/ere2025IV.pdf).
- Pymes LatAm (Mastercard/PCMI/K2, 70 transacciones, 18 pymes entrevistadas): enviar USD 250 cuesta en promedio **23,3%**, hasta 30%; 3 de 5 pymes ya compran a proveedores extranjeros; bancos tienen 75% del flujo B2B. No es específico de COL-ECU. [Mastercard jul-2025](https://www.mastercard.com/news/latin-america/es/sala-de-prensa/comunicados-de-prensa/pr-es/2025/julio/pagos-transfronterizos-mas-modernos-nuevo-estudio-de-mastercard-revela-camino-para-fortalecer-a-las-pymes-en-america-latina-y-el-caribe/).
- No hay precio del Banco Mundial para COL↔ECU `[?]` (los datos WB encontrados son desde EE.UU.: →EC 3,92%, →CO 4,96%, T3-2025; solo proxy).

## 3. Top 3 dolores (ranking)

Criterios: evidencia · encaje con el reto · construible en ~36 h con datos simulados · IA con intención · persona decide.

### #1 — "Cuánto me cuesta de verdad pagarle a mi proveedor colombiano" (ISD + corresponsales + papeles)
- **Quién:** pyme importadora ecuatoriana que compra a proveedores colombianos (y su contador/tesorero).
- **Escenario:** Pyme en Quito compra USD 10.000 de insumos a un proveedor de Cali. Banco: $97,96 + corresponsal (sin cifra) + ISD. Con la base reducida por la exención quincenal, ISD ≈ (10.000−1.446)×5% = **$427,7** (cálculo mío; confirmar con contador), unas 4× la comisión del wire. Tarifa 5%, 2,5% o 0% según la subpartida. El banco pide motivo y código DAI.
- **Workaround hoy:** ir al banco, preguntar al contador, adivinar la subpartida, o pagar por canales raros (cripto/terceros) con riesgo.
- **Evidencia:** ISD 5% general (SRI); exención solo hasta $1.446/quincena (SRI); fees banco (tarifario Pichincha); **el SRI revisa 221 contribuyentes por USD 363M de importaciones 2022-24 que no pagaron ISD** ([Vistazo 27-mar-2026](https://www.vistazo.com/actualidad/nacional/2026-03-27-impuesto-salida-divisas-sri-detecta-irregularidades-pide-regularizar-pagos-exterior-EI10812464)); gremios piden eliminar el ISD [snippet] ([El Comercio](https://www.elcomercio.com/actualidad/negocios/todavia-debate-impacto-de-impuestos/)); volumen USD ~1,9B de importaciones ecuatorianas desde CO. El ISD aplica igual con cualquier canal (stablecoin.com.ec).
- **Evidencia que falta:** quejas textuales de pymes (Reddit/foros): no encontré, no se inventan.
- **MVP (la persona decide):** "Pre-vuelo de pago". Pegas/subes la factura del proveedor → la IA extrae proveedor, monto, producto y **propone la subpartida y la tarifa ISD (con su razón y fuente)**. Muestra una tabla de costo total por ruta (wire banco, fintech, etc.) = fee + corresponsal estimado + spread + ISD + tiempo, con el "lo que llega" garantizado. Genera la lista de papeles que pide el banco. Al final un botón "preparar orden" que **no mueve plata**: exporta el paquete y la persona lo ejecuta. Datos simulados: tablas de tarifas públicas (marcadas) + facturas sintéticas.
- **Riesgos:** el ISD es un costo fijo que ninguna ruta evita (la app no puede "ahorrarlo"; no sugerir evasión, fuera de alcance del reto). El valor es transparencia, preparación y no equivocarse, no "más barato".

### #2 — Rechazos, retenciones y riesgo de multa por papeles (ambos lados)
- **Quién:** misma pyme + exportador colombiano que cobra; personas que reciben transferencias.
- **Escenario:** el proveedor colombiano en Cali factura; la pyme paga; en Colombia hay que presentar declaración de cambio con el numeral correcto (según plazo desde el transporte). En Ecuador el banco puede retener una transferencia recibida hasta que se explique el origen (G-323), y el SRI cobra ISD retroactivo con multas si el pago se hizo desde el exterior o por crédito.
- **Workaround:** carpeta de PDFs, correos al banco, contador externo, o ir a la agencia antes de las 12:00.
- **Evidencia:** SRI/Vistazo (arriba); Pichincha: motivo obligatorio y código DAI/DAS/DAE; las transferencias por agencia cierran a las 12:00 y las exentas solo por agencia; G-323 y retención por origen de fondos; Colombia: numerales por plazo (BanRep); Global66 describe el proceso bancario como "engorroso", con "reportería ineficiente" y horario solo de mañana (autopublicidad: tomar como pista, no como prueba). Mastercard: opacidad y demoras en pymes LatAm. Evidencia cuantitativa de rechazos COL-ECU `[?]` no encontrada.
- **MVP:** "Expediente automático". Subes factura + documento de transporte + comprobante → la IA arma y valida el paquete (campos de motivo, DAI, numeral cambiario según fechas, tarifa ISD), marca inconsistencias (monto, fechas, proveedor) y dice qué falta, con cita de la regla. La persona revisa y descarga. Se puede fusionar con #1 como un flujo único.
- **Riesgo:** reglas fiscales finas; hay que mostrar fuente y poner "confirma con tu contador". No inventar numerales.

### #3 — Mandar poco (< USD 1.000) cuesta mucho y nadie dice qué llega (personas / microcomercios, EC→CO sobre todo)
- **Quién:** ecuatorianos y migrantes que mandan a Colombia (USD 66M en el 4T-2025), microempresas que pagan facturas chicas.
- **Escenario:** mandar USD 200 por banco ecuatoriano cuesta $56,97 fijo = **28,5%** (cálculo mío); USD 1.000 = 5,7%; USD 5.000 = 1,5%. Fintech ~3–5% (Monito). Wise no deja a residentes de Ecuador tener saldo; el que no sabe, usa banco o Western Union.
- **Workaround:** WhatsApp con amigos, efectivo en frontera, cuentas de terceros, comparar a mano en Monito.
- **Evidencia:** tarifario Pichincha; Monito 3,1–5,0% COL→EC; WB 3,92% (EE.UU.→EC) como proxy; BCE 66,1M; Mastercard 23,3% en USD 250 para pymes; Wise (residencia).
- **Evidencia que falta:** precio WB del corredor `[?]`; Western Union COL↔ECU `[?]`; quejas reales `[?]`.
- **MVP:** "Antes de enviar, ¿qué llega y por dónde?" Comparador honesto con ISD, quincena acumulada (ya usaste $X de tus $1.446) y alerta de "umbral de declaración de origen"; la IA explica el porqué en simple. Persona elige.
- **Riesgo:** es lo más parecido a lo que Eric descartó (comparador); Monito/Wise/Belo ya lo hacen; innovación baja.

### Por qué este orden
| | Evidencia | Encaje reto | Construible 36h | IA con intención | Diferenciación |
|---|---|---|---|---|---|
| #1 | Alta (SRI, tarifario, auditoría SRI) | Alta (más barato/seguro, B2B) | Alta | Alta (subpartida, extracción, explicación con cita) | Media-alta |
| #2 | Media (reglas sí; cifras de rechazo no) | Alta (seguro/cumplimiento) | Media | Alta | Alta |
| #3 | Media-alta en costo, baja en dolor "sentido" | Alta | Muy alta | Media | Baja |

## 4. Recomendación
Construir **#1 + #2 como un solo flujo**: "Pre-vuelo de pago pyme COL↔ECU" (costo real + expediente), con #3 solo como modo "persona". Es el único ángulo con (a) dato duro y reciente (ISD 5% + $363M auditados por el SRI), (b) corredor de USD ~2,7B en bienes, (c) algo que Belo/Wise/Monito no hacen (clasificación de subpartida + papeles + ISD), y (d) persona decide, sin plata moviéndose.

**Odds honestas (juicio mío, no dato):** pasar a top 10 del reto ~20–30% (depende de cuántos equipos entreguen: quedaban 21 de 70 cupos en este reto, o sea ~49 tomados; la entrega real suele ser menor, sin dato); ganar el reto ~4–8%. Palanca: demo muy claro con números reales, `/jurado` con evidencia y fuentes. Riesgo mayor: tema fiscal ecuatoriano es de nicho y puede parecer aburrido o "contable"; el pitch debe abrir con la historia (la pyme de Quito que paga $427 de ISD sin saberlo) y no con la ley.

## 5. Vacíos
- Tarifas de bancos colombianos para giros a Ecuador, Western Union COL↔ECU, Airtm/dLocal/Payoneer, tiempos reales de SWIFT COL↔ECU, cuántas transferencias son rechazadas: sin datos públicos hallados.
- Citas textuales de pymes (Reddit/foros): no encontradas. Una búsqueda en Reddit no devolvió hilos COL-ECU.
- Reuters 1-may-2026 (tráfico en Rumichaca de ~150 a ~5 camiones) leído vía AnewZ/Reuters, no el original (paywall).
- Hay que verificar con un contador la base del ISD (exención quincenal aplicada a pagos de importación) antes de poner la cifra en el pitch.
