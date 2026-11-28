# PROBLEMA — Plata sin fronteras (Belo)

Actualizado: vie 27 nov 2026 19:30 (UTC-5). Fuentes y `[?]` detallados en `docs/COL-ECU-PAINS.md`. Cifra sin fuente = no se usa.

## Persona
**Dueña/o de una pyme de Quito que importa insumos de un proveedor colombiano** (y su contador/tesorero). Ficticia para la demo: *Plásticos Andinos Cía. Ltda.* (Quito) compra a *Insumos del Pacífico S.A.S.* (Cali).
Por qué ellos: Colombia fue el 3.er origen de importaciones de Ecuador en 2024 (7,3 %, [Analdex](https://analdex.org/2026/02/26/comercio-exterior-colombiano-con-ecuador/)); en 2025 Ecuador importó USD 1.949M CIF desde Colombia ([Camecol/BCE](https://www.camecol.com/de-interes/informe-camecol-balanza-comercial-ecuador---colombia)).

## Escenario
Orden de compra de **USD 10.000**: USD 6.000 de resina de polipropileno + USD 4.000 de envases plásticos.
1. Pide el costo del pago y el banco responde "wire: $97,96 + corresponsal aparte" ([tarifario Pichincha nov-2026](https://www.pichincha.com/sites/default/files/documents/2026-10/tarifario-web-noviembre-2026.pdf)).
2. No sabe cuánto es el **ISD**: 5% general, 2,5% si la subpartida exacta está en el listado oficial (1.123 subpartidas, [Acuerdo MPCEI-2026-0043-A, RO 361](https://asobanca.org.ec/wp-content/uploads/2026/09/Acuerdo-ministerial-Nro.-MPCEI-MPCEI-2026-0043-A.pdf)), 0% en farmacéuticos/combustibles ([SRI](https://srienlinea.ec/tramites-y-servicios/isd)). Depende de la subpartida **exacta de cada línea**.
3. El banco pide motivo de envío y, si es importación, el código DAI/DAS/DAE ([Pichincha](https://www.pichincha.com/transferencias-internacionales)). La exención quincenal de 3 SBU ($1.446) también aplica por Banca Móvil; solo la exención adicional por motivo requiere acudir a agencia.
4. Del lado Colombia, el proveedor debe canalizar el cobro por el mercado cambiario con declaración de cambio ([BanRep](https://www.banrep.gov.co/sites/default/files/reglamentacion/archivos/Anexo%203_5.pdf), [Global66](https://www.global66.com/co/empresas/industrias/importadores/)).
5. Si algo no cuadra: el banco puede retener, y el SRI cobra ISD retroactivo con intereses y multas.

**Workaround hoy:** preguntar al contador, adivinar la subpartida, comparar canales a mano o usar rutas no confirmadas para pagos empresariales (Belo envía localmente a cuentas personales y COLt para Ecuador no está confirmado; cripto no es medio de pago autorizado por el BCE y el ISD aplica igual).

## Dolor con números
| Dato | Valor | Fuente |
|---|---|---|
| ISD general 2026 | 5% (2,5% listadas; 0% farmacéuticas/combustibles) | [SRI](https://srienlinea.ec/tramites-y-servicios/isd) |
| Exención | USD 1.446 por quincena en transferencias (también Banca Móvil; adicional por motivo en agencia) | [SRI](https://srienlinea.ec/tramites-y-servicios/isd) · [Pichincha](https://www.pichincha.com/transferencias-internacionales) |
| Wire banco EC | $56,97 / $76,31 / $97,96 / $115 por tramo (≤1k / ≤5k / ≤10k / >10k) + corresponsal | tarifario Pichincha |
| Control SRI en importaciones | 221 contribuyentes con USD 363M en valor importado (2022–2024, no impuesto) pagado con créditos desde el exterior sin declarar ISD | [Vistazo 27-mar-2026](https://www.vistazo.com/actualidad/nacional/2026-03-27-impuesto-salida-divisas-sri-detecta-irregularidades-pide-regularizar-pagos-exterior-EI10812464) |
| Pymes LatAm | enviar USD 250 cuesta 23,3% en promedio (no es COL-ECU) | [Mastercard/PCMI/K2 2025](https://www.mastercard.com/news/latin-america/es/sala-de-prensa/comunicados-de-prensa/pr-es/2025/julio/pagos-transfronterizos-mas-modernos-nuevo-estudio-de-mastercard-revela-camino-para-fortalecer-a-las-pymes-en-america-latina-y-el-caribe/) |
| Comercio COL→ECU 2025 | USD 1.846,7M FOB (bienes) · USD 1.949M CIF (lado EC) | Analdex / Camecol-BCE |

**ISD del escenario (cálculo nuestro):** 6.000×2,5% + 4.000×5% = **$350**; peor caso 5% plano = **$500**; wire = $97,96 → el ISD es 3,6–5,1× la comisión del banco.

### ⚠ Por verificar (no usar en pitch como hecho hasta confirmar)
- **"$428 de ISD"** (de COL-ECU-PAINS: (10.000−1.446)×5%) es un cálculo nuestro. Ni la Ley ni el Reglamento excluyen importaciones de la exención de $1.446/quincena (inferencia nuestra sin ejemplo oficial), así que probablemente aplica al pago por banco pero sin regla oficial de reparto entre tasas distintas. El pitch mantiene **$350 / $500 sin exención** como **caso conservador**: *"Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador."*
- Si la exención aplica y cómo se reparte entre líneas con tarifas distintas.
- Monto/entidad del corresponsal, tiempo real del SWIFT COL↔ECU y tasa de rechazos: sin dato público.
- Cuándo existe el DAI respecto al pago (ISD se causa en la nacionalización, según SRI vía Vistazo; el banco pide DAI en el motivo): confirmar con contador/agente de aduanas.

## Lo que NO es
No mueve plata, no evade ISD ni regulación, no usa datos reales de personas o empresas (brief: datos simulados; fuera de alcance: agentes autónomos que muevan plata).

## Contexto de riesgo (sin sobreventa)
Guerra arancelaria feb–jun 2026 (Ecuador la derogó el 1-jun y Colombia el 5-jun mediante Decreto 0583; CAN Res. 2604). Hoy arancel 0; riesgo de repetición. No es el dolor del producto, solo contexto de por qué importa tener el expediente en orden.
