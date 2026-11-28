// Scenario de grabación para Rumichaca (<= 3:00, 8 beats b1..b8).
// Uso: node record_demo.mjs docs/video/scenario.mjs --url https://rumichaca-prevuelo.ericmaster.workers.dev --timing timing.json --zoom 1.5 --out rec

const DEFAULT_APP = "https://rumichaca-prevuelo.ericmaster.workers.dev";

async function setup(h) {
  const { page: p } = h;
  const APP = h.URL || DEFAULT_APP;

  // Precalentar ruta principal y deck antes de iniciar la cámara.
  await p.goto(`${APP}/`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector('button:has-text("Caso A")', { state: "visible", timeout: 15000 });
  await p.waitForTimeout(400);

  await p.goto(`${APP}/deck/#s2`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#s2.step.active", { state: "visible", timeout: 15000 });
  await p.waitForTimeout(500);
}

async function run(h) {
  const { page: p, beat, endBeat, at, W, click, hl, zoom, cap, sbox, log, now } = h;
  const APP = h.URL || DEFAULT_APP;

  const go = async (url) => {
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(500);
  };

  const goDeckSlide = async (hash) => {
    if (!p.url().includes("/deck")) {
      await go(`${APP}/deck/${hash}`);
    } else {
      await p.evaluate((targetHash) => {
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      }, hash);
      await p.waitForTimeout(300);
    }
    await p.waitForSelector(`${hash}.step.active`, { state: "visible", timeout: 10000 });
  };

  const scrollCenter = async (selector) => {
    const loc = p.locator(selector).first();
    if ((await loc.count()) > 0) {
      await loc.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
    }
    await p.waitForTimeout(300);
  };

  // En el deck, alinear #sN .slide-head arriba (~16 px) para que kicker, titular y tarjetas/panel quepan sin recorte.
  const scrollSlideTop = async (slideHash, margin = 16) => {
    const loc = p.locator(`${slideHash}.step.active .slide-head`).first();
    if ((await loc.count()) === 0) {
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(300);
      return;
    }
    await loc.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));
    const box = await loc.boundingBox();
    if (box && Math.abs(box.y - margin) > 2) {
      await p.evaluate((dy) => window.scrollBy(0, dy), box.y - margin);
    }
    await p.waitForTimeout(300);
  };

  // --- b1: Problema en deck #s2 ($97,96 wire vs $350-$500 ISD)
  await beat("b1");
  await hl();
  zoom(null);
  await goDeckSlide("#s2");
  await scrollSlideTop("#s2");
  cap("Pyme Quito · USD 10.000 (simulado)");

  await at(W("b1", "97"));
  const wireCard = await sbox('#s2.step.active .stat-card:has-text("$97,96")');
  await hl(wireCard);

  await at(W("b1", "impuesto"));
  const isdCard = await sbox('#s2.step.active .stat-card:has-text("$350 vs $500")');
  await hl(isdCard);

  await at(W("b1", "papeles"));
  const msgS2 = await sbox("#s2.step.active h2.msg");
  await hl(msgS2);

  await at(W("b1", "prevuelo"));
  await hl();
  cap("Rumichaca · pre-vuelo EC → CO");
  await endBeat("b1", 0.4);

  // --- b2: Cálculo determinista en deck #s5 ($350 vs $500, sin exención)
  await beat("b2");
  await hl();
  zoom(null);
  await goDeckSlide("#s5");
  await scrollSlideTop("#s5");
  cap("ISD Caso A: $350 vs $500", "2,5% resina + 5% envases · sin exención");

  await at(W("b2", "resina"));
  const resinaCard = await sbox('#s5.step.active .stat-card:has-text("Resina")');
  await hl(resinaCard);

  await at(W("b2", "5%"));
  const envasesCard = await sbox('#s5.step.active .stat-card:has-text("Envases")');
  await hl(envasesCard);

  await at(W("b2", "$350"));
  const totalCard = await sbox("#s5.step.active .stat-card.stat-highlight");
  await hl(totalCard);

  await at(W("b2", "sin"));
  const caveatPill = await sbox("#s5.step.active .caveat-pill");
  await hl(caveatPill);
  cap("Sin exención de $1.446/quincena", "No verificado con contador");
  await endBeat("b2", 0.4);

  // --- b3: App en / -> Caso A (Workers AI lee, código calcula 1.123 subpartidas)
  await beat("b3");
  await hl();
  zoom(null);
  await go(`${APP}/`);
  await p.waitForSelector('button:has-text("Caso A")', { state: "visible", timeout: 15000 });
  cap("Demo en vivo · Caso A", "Workers AI lee · código fija ISD");

  // handleSelectDemo ejecuta runAnalysis automáticamente al hacer clic en Caso A.
  await at(W("b3", "elegimos"));
  await click('button:has-text("Caso A")', 600);

  await p.waitForTimeout(100);
  await p.waitForSelector("#sec-lines", { state: "visible", timeout: 60000 });
  await scrollCenter('section[aria-labelledby="sec-lines"]');
  const linesSec = await sbox('section[aria-labelledby="sec-lines"]');
  await hl(linesSec);
  zoom(linesSec, 1.25, 35);
  cap("Líneas e ISD · MPCEI-2026-0043-A", "1.123 subpartidas · estado y cita");

  await at(W("b3", "cada"));
  const isdSummary = await sbox('section[aria-labelledby="sec-lines"] .isd-summary');
  await hl(isdSummary);
  await endBeat("b3", 0.6);

  // --- b4: Comparación de rutas (#sec-routes) + Expediente (#sec-exp)
  await beat("b4");
  await hl();
  zoom(null);
  await scrollCenter("#sec-routes");
  const routesSec = await sbox('section[aria-labelledby="sec-routes"]');
  await hl(routesSec);
  zoom(routesSec, 1.25, 35);
  cap("Comparación de rutas", "Wire · Fintech SIMULADA · Belo / COLt");

  await at(W("b4", "fintech"));
  const simRow = await sbox('tr.route-row:has-text("SIMULADA")');
  await hl(simRow);

  await at(W("b4", "velo"));
  const beloRow = await sbox('tr.route-row:has-text("Belo")');
  await hl(beloRow);
  cap("Belo en vivo + TRM diaria", "El ISD es igual · cambia la comisión");

  await at(W("b4", "expediente"));
  await hl();
  zoom(null);
  await scrollCenter("#sec-exp");
  const expSec = await sbox('section[aria-labelledby="sec-exp"]');
  await hl(expSec);
  zoom(expSec, 1.25, 35);
  cap("Expediente del pre-vuelo", "DAI y declaración de cambio pendientes");

  await at(W("b4", "dai"));
  const daiItem = await sbox('section[aria-labelledby="sec-exp"] li:has-text("DAI")');
  await hl(daiItem);
  await endBeat("b4", 0.4);

  // --- b5: La persona decide (#sec-decide)
  await beat("b5");
  await hl();
  zoom(null);
  cap("La persona decide", "Elige ruta · confirma · hash en D1");

  await scrollCenter('tr.route-row:has-text("Wire Banco Pichincha")');
  await at(W("b5", "elige"));
  await click('tr.route-row:has-text("Wire Banco Pichincha")', 550);

  await scrollCenter("#sec-decide");
  await at(W("b5", "confirma"));
  await click('section[aria-labelledby="sec-decide"] input[type="checkbox"]', 450);

  const decideSel = 'section[aria-labelledby="sec-decide"] button.primary';
  let decideEnabled = await p.locator(decideSel).isEnabled();
  if (!decideEnabled) {
    log("warn", { beat: "b5", msg: "Decido yo deshabilitado con Caso A; probando #motivo-select" });
    await scrollCenter("#motivo-select");
    await p.selectOption("#motivo-select", "importacion");
    await p.waitForSelector('.status-line:has-text("Listo en")', { state: "visible", timeout: 60000 });
    await scrollCenter('tr.route-row:has-text("Wire Banco Pichincha")');
    await click('tr.route-row:has-text("Wire Banco Pichincha")', 400);
    await scrollCenter("#sec-decide");
    decideEnabled = await p.locator(decideSel).isEnabled();
  }

  if (!decideEnabled) {
    log("warn", { beat: "b5", msg: "Decido yo sigue deshabilitado en Caso A; no se registra decisión" });
  } else {
    await at(W("b5", "decido"));
    await click(decideSel, 500);
    await p.waitForSelector('section[aria-labelledby="sec-decide"] .banner-ok', {
      state: "visible",
      timeout: 15000,
    });
    await scrollCenter('section[aria-labelledby="sec-decide"] .banner-ok');
    const okBanner = await sbox('section[aria-labelledby="sec-decide"] .banner-ok');
    await hl(okBanner);
    zoom(okBanner, 1.45, 45);
    cap("Decisión registrada", "Hash encadenado · nunca mueve dinero");
  }
  await endBeat("b5", 0.5);

  // --- b6: Falla cerrado -> Caso B (SIN FUENTE) y Caso C (bloqueo rojo)
  await beat("b6");
  await hl();
  zoom(null);
  await scrollCenter('button:has-text("Caso B")');
  await click('button:has-text("Caso B")', 400);
  await p.waitForTimeout(100);

  await p.waitForSelector('#sec-lines, .banner-error, [role="alert"]', {
    state: "visible",
    timeout: 60000,
  });
  const sinFuenteSel = 'section[aria-labelledby="sec-lines"] tr:has-text("SIN FUENTE")';
  const targetBSel =
    (await p.locator(sinFuenteSel).count()) > 0
      ? sinFuenteSel
      : (await p.locator(".banner-error").count()) > 0
        ? ".banner-error"
        : '[role="alert"]';
  await scrollCenter(targetBSel);
  await at(W("b6", "fuente"));
  const sinFuenteBox = await sbox(targetBSel);
  await hl(sinFuenteBox);
  zoom(sinFuenteBox, 1.2, 45);
  cap("Falla cerrado · Caso B", "SIN FUENTE: no calculo · Decido deshabilitado");
  const bVisibleAt = now();

  await at(W("b6", "decidir"));
  const waitB1 = bVisibleAt + 1.2 - now();
  if (waitB1 > 0) await p.waitForTimeout(waitB1 * 1000);

  await hl();
  zoom(null);
  const decideBtnSel = 'section[aria-labelledby="sec-decide"] button.primary';
  if ((await p.locator("#sec-decide").count()) > 0) {
    await scrollCenter("#sec-decide");
    const decideDisabled = await sbox(decideBtnSel);
    await hl(decideDisabled);
    zoom(decideDisabled, 1.2, 60);
  }
  const decideShownAt = now();
  const waitB2 = Math.max(bVisibleAt + 2.4, decideShownAt + 1.0) - now();
  if (waitB2 > 0) await p.waitForTimeout(waitB2 * 1000);

  await hl();
  zoom(null);
  await scrollCenter('button:has-text("Caso C")');
  await click('button:has-text("Caso C")', 400);
  await p.waitForTimeout(100);

  await p.waitForSelector('.banner-error, [role="alert"]', {
    state: "visible",
    timeout: 60000,
  });
  const errSel = (await p.locator(".banner-error").count()) > 0 ? ".banner-error" : '[role="alert"]';
  await scrollCenter(errSel);
  const errBanner = await sbox(errSel);
  await hl(errBanner);
  zoom(errBanner, 1.3, 55);
  cap("Trampa · Caso C", "Suma inconsistente · factura bloqueada");
  const cVisibleAt = now();

  await at(W("b6", "bloqueada"));
  const waitC = cVisibleAt + 2.4 - now();
  if (waitC > 0) await p.waitForTimeout(waitC * 1000);
  await endBeat("b6", 6);

  // --- b7: Vista /jurado (auditoría, arena 8/8 · 0/12, set ciego 10/10, costo NO MEDIDO)
  await beat("b7");
  await hl();
  zoom(null);
  await go(`${APP}/jurado`);
  await p.waitForSelector('.headline:has-text("normales")', { state: "visible", timeout: 15000 });
  cap("Vista /jurado · Auditoría", "Arena 8/8 · 0/12 trampas · ciego 10/10");

  await at(W("b7", "arena"));
  const arenaHeadline = await sbox('.headline:has-text("normales")');
  await hl(arenaHeadline);
  zoom(arenaHeadline, 1.45, 50);

  await at(W("b7", "set"));
  await hl();
  zoom(null);
  await scrollCenter("#sec-blind");
  await p.waitForSelector('section[aria-labelledby="sec-blind"] .headline:has-text("correctas")', {
    state: "visible",
    timeout: 15000,
  });
  const blindHeadline = await sbox('section[aria-labelledby="sec-blind"] .headline');
  await hl(blindHeadline);
  zoom(blindHeadline, 1.45, 50);
  cap("Set ciego: 10/10 correctas", "Hash publicado antes de correrlo");

  await at(W("b7", "hash"));
  const blindHash = await sbox('section[aria-labelledby="sec-blind"] .hash-mono');
  await hl(blindHash);

  await at(W("b7", "costo"));
  await hl();
  zoom(null);
  await scrollCenter("#sec-counters");
  const costStat = await sbox('.stat:has-text("Costo por consulta")');
  await hl(costStat);
  zoom(costStat, 1.5, 50);
  cap("Costo IA: NO MEDIDO", "Reportado explícitamente en /jurado");
  await endBeat("b7", 0.4);

  // --- b8: Cierre en deck #s10
  await beat("b8");
  await hl();
  zoom(null);
  await goDeckSlide("#s10");
  await scrollSlideTop("#s10");
  cap("Rumichaca · Pre-vuelo EC → CO", "rumichaca-prevuelo.ericmaster.workers.dev");

  await at(W("b8", "modelo"));
  const closeMsg = await sbox("#s10.step.active h2.msg");
  await hl(closeMsg);

  await at(W("b8", "url"));
  const closePanel = await sbox("#s10.step.active .panel");
  await hl(closePanel);
  await endBeat("b8", 0.9);
}

export default { setup, run };
