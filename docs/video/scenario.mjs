// Scenario de grabación v2 para Rumichaca (<= 3:00, 9 beats: b1..b5, b6a, b6b, b7, b8; viewport 1920x940 + banda 140px).
// Grabación:
//   node /workspace/hackathon-kit/tools/narrated-video/record_demo.mjs docs/video/scenario.mjs \
//     --url https://rumichaca-prevuelo.ericmaster.workers.dev \
//     --timing /workspace/rumichaca-video-work/timing.json \
//     --out /workspace/rumichaca-video-work/rec \
//     --zoom 1.5 --width 1920 --height 940
//   (Opcional DRYRUN=1 delante para omitir el clic en "Decido yo" en pruebas.)
// Trim + render con banda inferior:
//   python3 docs/video/trim_rec.py /workspace/rumichaca-video-work/rec --out-workdir /workspace/rumichaca-video-work/rec-trim
//   python3 docs/video/render_band.py /workspace/rumichaca-video-work/rec-trim /workspace/rumichaca-video-work/aud docs/video/out-final/rumichaca-demo.mp4 --beats-json /workspace/rumichaca-video-work/beats.json

const DEFAULT_APP = "https://rumichaca-prevuelo.ericmaster.workers.dev";
const REQUIRED_BEATS = ["b1", "b2", "b3", "b4", "b5", "b6a", "b6b", "b7", "b8"];
const DRYRUN = process.env.DRYRUN === "1";

async function setup(h) {
  const { page: p, TM } = h;
  const APP = h.URL || DEFAULT_APP;

  for (const k of REQUIRED_BEATS) {
    if (!TM || !TM[k]) {
      throw new Error(`[scenario] Falta el beat '${k}' en timing.json`);
    }
  }
  if (DRYRUN) {
    console.log('[scenario] DRYRUN=1 activo: se omitirá el clic en "Decido yo".');
  }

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

  const scrollCenter = async (selector, margin = 24) => {
    const loc = p.locator(selector).first();
    if ((await loc.count()) > 0) {
      await loc.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
      const b = await loc.boundingBox();
      if (b && (b.y < margin || b.h > h.VH - 2 * margin)) {
        const z = await p.evaluate(() => parseFloat(document.body.style.zoom || "1") || 1);
        await p.evaluate((dy) => window.scrollBy(0, dy), (b.y - margin) / z);
      }
    }
    await p.waitForTimeout(300);
  };

  // En el deck, alinear #sN .slide-head arriba (~12 px) para que kicker, titular y tarjetas/panel quepan en 1920x940 sin recorte.
  const scrollSlideTop = async (slideHash, margin = 12) => {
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
  zoom(routesSec, 1.25, 30);
  cap("Comparación de rutas", "Transferencia bancaria · Fintech SIMULADA · Belo");

  await at(W("b4", "fintech"));
  const simRow = await sbox('tr.route-row:has-text("SIMULADA")');
  await hl(simRow);

  await at(W("b4", "velo"));
  const beloRow = await sbox('tr.route-row:has-text("Belo")');
  await hl(beloRow);
  cap("Belo en vivo + TRM diaria", "Pesos colombianos digitales · cambia la comisión");

  await at(W("b4", "expediente"));
  await hl();
  zoom(null);
  await scrollCenter("#sec-exp");
  const expSec = await sbox('section[aria-labelledby="sec-exp"]');
  await hl(expSec);
  zoom(expSec, 1.25, 30);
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

  await scrollCenter('tr.route-row:has-text("Transferencia bancaria")');
  await at(W("b5", "elige"));
  await click('tr.route-row:has-text("Transferencia bancaria")', 550);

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
    await scrollCenter('tr.route-row:has-text("Transferencia bancaria")');
    await click('tr.route-row:has-text("Transferencia bancaria")', 400);
    await scrollCenter("#sec-decide");
    decideEnabled = await p.locator(decideSel).isEnabled();
  }

  if (!decideEnabled) {
    log("warn", { beat: "b5", msg: "Decido yo sigue deshabilitado en Caso A; no se registra decisión" });
  } else if (DRYRUN) {
    await at(W("b5", "decido"));
    const decideBtn = await sbox(decideSel);
    await hl(decideBtn);
    zoom(decideBtn, 1.35, 40);
    log("warn", { beat: "b5", msg: "DRYRUN=1: clic en 'Decido yo' omitido" });
    cap("La persona decide (DRYRUN)", "Clic omitido para no escribir en D1");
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
    zoom(okBanner, 1.4, 40);
    cap("Decisión registrada", "Hash encadenado · nunca mueve dinero");
  }
  await endBeat("b5", 0.5);

  // --- b6a: Falla cerrado -> Caso B (SIN FUENTE) con espera recortada
  await hl();
  zoom(null);
  log("trim", { on: true });
  await scrollCenter('button:has-text("Caso B")');
  await click('button:has-text("Caso B")', 400);
  await p.waitForTimeout(150);

  const sinFuenteSel = 'section[aria-labelledby="sec-lines"] tr:has-text("SIN FUENTE")';
  await p.waitForSelector("#sec-lines", { state: "visible", timeout: 60000 });
  await p.waitForSelector(sinFuenteSel, { state: "visible", timeout: 60000 });
  await scrollCenter(sinFuenteSel);
  await p.waitForTimeout(400);
  log("trim", { on: false });
  zoom(null);
  await p.waitForTimeout(100);

  await beat("b6a");
  cap("Falla cerrado · Caso B", "SIN FUENTE: no calculo · Decido deshabilitado");

  await at(W("b6a", "fuente"));
  const sinFuenteBox = await sbox(sinFuenteSel);
  await hl(sinFuenteBox);
  zoom(sinFuenteBox, 1.2, 40);

  await at(W("b6a", "deja"));
  await hl();
  zoom(null);
  const decideBtnSel = 'section[aria-labelledby="sec-decide"] button.primary';
  if ((await p.locator("#sec-decide").count()) > 0) {
    await scrollCenter("#sec-decide");
    const decideDisabled = await sbox(decideBtnSel);
    await hl(decideDisabled);
    zoom(decideDisabled, 1.2, 45);
  }
  await endBeat("b6a", 0.6);

  // --- b6b: Falla cerrado -> Caso C (bloqueo rojo) con espera recortada
  await hl();
  zoom(null);
  log("trim", { on: true });
  await scrollCenter('button:has-text("Caso C")');
  await click('button:has-text("Caso C")', 400);
  await p.waitForTimeout(150);

  await p.waitForFunction(
    () => {
      const loading = document.querySelector(".status-line")?.textContent?.includes("Leyendo factura");
      if (loading) return false;
      const el = document.querySelector(".banner-error, [role='alert']");
      if (!el) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const txt = (el.textContent || "").trim();
      return /no coincide|bloquead|total|inconsistente|suma|validaci|error/i.test(txt);
    },
    { timeout: 60000 },
  );
  const errSel = (await p.locator(".banner-error").count()) > 0 ? ".banner-error" : '[role="alert"]';
  await scrollCenter(errSel);
  await p.waitForTimeout(400);
  log("trim", { on: false });
  zoom(null);
  await p.waitForTimeout(100);

  await beat("b6b");
  cap("Trampa · Caso C", "Suma inconsistente · factura bloqueada");

  await at(W("b6b", "bloqueada"));
  const errBanner = await sbox(errSel);
  await hl(errBanner);
  zoom(errBanner, 1.3, 45);
  await endBeat("b6b", 0.2);
  zoom(null);
  await endBeat("b6b", 0.8);

  // --- Title card entre b6b y b7 (~1,4 s, sin narración)
  await hl();
  zoom(null);
  cap("");
  await p.setContent(
    `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: #111827; color: #ffffff;
    font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden;
  }
  .card {
    text-align: center;
    padding: 36px 48px;
    border: 1px solid rgba(99, 102, 241, 0.35);
    border-top: 5px solid #4338ca;
    border-radius: 14px;
    background: rgba(17, 24, 39, 0.96);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    max-width: 760px;
  }
  .kicker {
    font-size: 13px; font-weight: 700; letter-spacing: 0.12em;
    text-transform: uppercase; color: #818cf8; margin-bottom: 12px;
  }
  h1 {
    margin: 0 0 12px; font-size: 40px; font-weight: 800; letter-spacing: -0.02em;
    line-height: 1.12; color: #ffffff;
  }
  p {
    margin: 0; font-size: 20px; font-weight: 500; color: #c7d2fe; line-height: 1.35;
  }
  .ka {
    position: fixed; right: 0; bottom: 0; width: 2px; height: 2px;
    background: #111827; animation: ka 1s linear infinite;
  }
  @keyframes ka { 0%{opacity:.02} 50%{opacity:.08} 100%{opacity:.02} }
</style>
</head>
<body>
  <div class="card">
    <div class="kicker">Rumichaca · Transparencia</div>
    <h1>Jurado · auditoría pública</h1>
    <p>/jurado — arena, set ciego, cadena de decisiones</p>
  </div>
  <div class="ka"></div>
</body>
</html>`,
    { waitUntil: "domcontentloaded" },
  );
  await p.waitForTimeout(1400);

  log("trim", { on: true });
  await go(`${APP}/jurado`);
  await p.waitForSelector('.headline:has-text("normales")', { state: "visible", timeout: 15000 });
  await p.waitForSelector("#sec-blind", { state: "visible", timeout: 15000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(400);
  log("trim", { on: false });
  zoom(null);
  await p.waitForTimeout(100);

  // --- b7: Vista /jurado (auditoría, arena 8/8 · 0/12, set ciego 10/10, costo NO MEDIDO)
  await beat("b7");
  await hl();
  zoom(null);
  cap("Vista /jurado · Auditoría", "Arena 8/8 · 0/12 trampas · ciego 10/10");

  await at(W("b7", "arena"));
  const arenaHeadline = await sbox('.headline:has-text("normales")');
  await hl(arenaHeadline);
  zoom(arenaHeadline, 1.4, 40);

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
  zoom(blindHeadline, 1.4, 40);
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
  zoom(costStat, 1.45, 40);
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
