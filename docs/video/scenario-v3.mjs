// Scenario de grabación v3 para Rumichaca (UI nueva en prod, 9 beats: b1..b9; viewport 1920x940 + banda 140px).
// Grabación:
//   node /workspace/hackathon-kit/tools/narrated-video/record_demo.mjs docs/video/scenario-v3.mjs \
//     --url https://rumichaca-prevuelo.ericmaster.workers.dev \
//     --timing /workspace/rumichaca-video-work-v3/timing.json \
//     --out /workspace/rumichaca-video-work-v3/rec \
//     --zoom 1.5 --width 1920 --height 940
//   (Usar DRYRUN=1 en pruebas para omitir el clic en "Decido yo" y no escribir en D1.)

import path from "path";

const DEFAULT_APP = "https://rumichaca-prevuelo.ericmaster.workers.dev";
const REQUIRED_BEATS = ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9"];
const DRYRUN = process.env.DRYRUN === "1";
const SAMPLE_RESINAS_PDF = path.resolve(
  "/workspace/rumichaca-prevuelo/web/public/samples/factura-resinas-andinas.pdf",
);

async function setup(h) {
  const { page: p, TM } = h;
  const APP = h.URL || DEFAULT_APP;

  for (const k of REQUIRED_BEATS) {
    if (!TM || !TM[k]) {
      throw new Error(`[scenario-v3] Falta el beat '${k}' en timing.json`);
    }
  }
  if (DRYRUN) {
    console.log('[scenario-v3] DRYRUN=1 activo: se omitirá el clic en "Decido yo".');
  }

  // Precalentar ruta principal y deck antes de iniciar la cámara.
  await p.goto(`${APP}/`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#invoice-file-input", { state: "attached", timeout: 15000 });
  await p.waitForTimeout(400);

  await p.goto(`${APP}/deck/#s2`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#s2.step.active", { state: "visible", timeout: 15000 });
  await p.evaluate(() => {
    document.body.style.zoom = "1.2";
  });
  await p.waitForTimeout(500);
}

async function run(h) {
  const { page: p, beat, endBeat, at, W, box, click, hl, zoom, cap, sbox, log } = h;
  const APP = h.URL || DEFAULT_APP;

  const go = async (url) => {
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(400);
  };

  const goDeckSlide = async (hash, deckZoom = "1.5") => {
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
    await p.evaluate((z) => {
      document.body.style.zoom = z;
    }, deckZoom);
    await p.waitForTimeout(400);
  };

  const clearHl = async () => {
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await hl();
    await p.waitForTimeout(350);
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
    await p.waitForTimeout(250);
  };

  const scrollSlideTop = async (slideHash, margin = 12) => {
    const loc = p.locator(`${slideHash}.step.active .slide-head`).first();
    if ((await loc.count()) === 0) {
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(250);
      return;
    }
    await loc.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));
    const r = await loc.boundingBox();
    if (r && Math.abs(r.y - margin) > 2) {
      const z = await p.evaluate(() => parseFloat(document.body.style.zoom || "1") || 1);
      await p.evaluate((dy) => window.scrollBy(0, dy), (r.y - margin) / z);
    }
    await p.waitForTimeout(250);
  };

  const unionBox = async (selector) => {
    const loc = p.locator(selector);
    const n = await loc.count();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const r = await loc.nth(i).boundingBox();
      if (r) {
        minX = Math.min(minX, r.x);
        minY = Math.min(minY, r.y);
        maxX = Math.max(maxX, r.x + r.width);
        maxY = Math.max(maxY, r.y + r.height);
      }
    }
    if (!Number.isFinite(minX)) {
      throw new Error(`no box ${selector}`);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  };

  // --- b1: Problema en deck #s2 ($97,96 wire vs $350-$500 ISD)
  await goDeckSlide("#s2", "1.2");
  await scrollSlideTop("#s2");
  await beat("b1");
  await hl();
  zoom(null);
  cap("Pyme Quito · USD 10.000 (simulado)");

  await at(W("b1", "97"));
  await hl(await sbox('#s2.step.active .stat-card:has-text("$97,96")'));

  await at(W("b1", "impuesto"));
  await hl(await sbox('#s2.step.active .stat-card:has-text("$350 vs $500")'));

  await at(W("b1", "papeles"));
  await hl(await sbox("#s2.step.active h2.msg"));

  await at(W("b1", "prevuelo"));
  await hl();
  cap("Rumichaca · pre-vuelo EC → CO");
  await endBeat("b1", 0.4);

  // --- Transición b1 -> b2: navegar a / (Paso 1) con espera recortada
  await clearHl();
  zoom(null);
  cap("");
  log("trim", { on: true });
  await go(`${APP}/`);
  await p.waitForSelector(".dropzone", { state: "visible", timeout: 15000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(250);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  // --- b2: Paso 1 · Factura (dropzone + muestras + subida PDF)
  await beat("b2");
  cap("Paso 1 · Factura", "PDF o foto · datos simulados");
  await hl(await sbox(".dropzone"));

  await at(W("b2", "foto"));
  await clearHl();
  await scrollCenter('.sample-card:has-text("Polímeros del Sur (foto)")');
  await hl(await box('.sample-card:has-text("Polímeros del Sur (foto)")'));

  await at(W("b2", "resinas"));
  await hl(await box('.sample-card:has-text("Resinas y Envases Andinos")'));
  await endBeat("b2", 0.2);

  // Subida visual de factura-resinas-andinas.pdf tras el final de b2
  await clearHl();
  zoom(null);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(200);
  const uploadBtnSel = 'button:has-text("Elegir archivo PDF o imagen")';
  const [fc] = await Promise.all([
    p.waitForEvent("filechooser"),
    click(uploadBtnSel, 550),
  ]);
  await fc.setFiles(SAMPLE_RESINAS_PDF);
  await p.waitForSelector(".upload-loading", { state: "visible", timeout: 4000 }).catch(() => {});
  cap("Leyendo factura…", "Extracción PDF / Workers AI");
  await Promise.race([
    p.waitForSelector("#rev-supplier-name", { state: "visible", timeout: 1200 }).catch(() => {}),
    p.waitForTimeout(1200),
  ]);

  log("trim", { on: true });
  await p.waitForSelector("#rev-supplier-name", { state: "visible", timeout: 60000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(250);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  // --- b3: Paso 2 · Revisar datos
  await beat("b3");
  await hl();
  zoom(null);
  cap("Paso 2 · Revisar datos", "Campos editables leídos del PDF");

  await at(W("b3", "campos"));
  await click("#rev-motivo", 450);
  await p.selectOption("#rev-motivo", "importacion");
  cap("Paso 2 · Revisar datos", "Motivo del envío: Importación");

  await at(W("b3", "proveedor"));
  await hl(await box("#rev-supplier-name"));

  await at(W("b3", "líneas"));
  await clearHl();
  await scrollCenter(".totals-check-box");
  await hl(await box(".lines-editor-list"));

  await at(W("b3", "valores"));
  await hl(await unionBox(".lines-cell-val"));

  await at(W("b3", "subpartida"));
  await hl(await unionBox('[id^="line-hs-"]'));

  await at(W("b3", "total"));
  await hl(await box(".totals-check-box"));
  cap("Total cuadra con líneas", "USD 10.000,00 = USD 10.000,00");

  await at(W("b3", "pulsamos"));
  await clearHl();
  await click('button:has-text("Hacer pre-vuelo")', 450);
  await endBeat("b3", 0.15);

  log("trim", { on: true });
  await p.waitForSelector("#sec-lines", { state: "visible", timeout: 60000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(300);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  // --- b4: Paso 3 · Pre-vuelo (héroe ISD + 1.123 subpartidas + líneas + $350 vs $500 + sin exención)
  await beat("b4");
  await hl();
  zoom(null);
  cap("Paso 3 · Pre-vuelo", "ISD fijado por código · fuente oficial");

  await at(W("b4", "isd"));
  const heroBox = await box(".isd-hero-card");
  await hl(heroBox);
  zoom(heroBox, 1.22, 35);

  await at(W("b4", "1123"));
  await hl(await box('.cite-small:has-text("Acuerdo MPCEI-2026-0043-A")'));
  zoom(null);

  await at(W("b4", "resina"));
  await hl(await box('.lines-desktop-only tr:has-text("Resina")'));

  await at(W("b4", "embases"));
  await hl(await box('.lines-desktop-only tr:has-text("Envases")'));

  await at(W("b4", "350"));
  await hl(await box(".isd-hero-value"));
  cap("ISD $350 vs $500 plano", "Sin exención · caso conservador");

  await at(W("b4", "500"));
  await hl(await box('.isd-hero-side .metric-box:has-text("Peor caso")'));

  await at(W("b4", "sin"));
  await hl(await box(".exemption-toggle"));
  await endBeat("b4", 0.3);

  // --- b5: Paso 3 · Comparación de rutas y Expediente
  await beat("b5");
  await clearHl();
  zoom(null);
  await scrollCenter('section[aria-labelledby="sec-routes"]');
  const routesSec = await sbox('section[aria-labelledby="sec-routes"]');
  await hl(routesSec);
  zoom(routesSec, 1.18, 30);
  cap("Comparación de rutas", "Transferencia · Fintech SIMULADA · Belo");

  await at(W("b5", "transferencia"));
  await hl(await box('label.route-card:has-text("Transferencia bancaria")'));

  await at(W("b5", "fintech"));
  await hl(await box('label.route-card:has-text("Fintech")'));

  await at(W("b5", "velo"));
  await hl(await box('label.route-card:has-text("Belo")'));
  cap("Belo = cotización de referencia", "API en vivo + TRM diaria");

  await at(W("b5", "pago"));
  await hl(await box('label.route-card:has-text("Belo") .route-ref-fixed'));

  await at(W("b5", "expediente"));
  await clearHl();
  zoom(null);
  await scrollCenter('section[aria-labelledby="sec-exp"]');
  const expSec = await sbox('section[aria-labelledby="sec-exp"]');
  await hl(expSec);
  zoom(expSec, 1.18, 30);
  cap("Expediente previo al pago", "Documentos Ecuador y Colombia");

  await at(W("b5", "dai"));
  await hl(await box('section[aria-labelledby="sec-exp"] li:has-text("DAI")'));

  await at(W("b5", "cambio"));
  await hl(await box('section[aria-labelledby="sec-exp"] li:has-text("Declaración de cambio")'));
  await endBeat("b5", 0.3);

  // --- b6: Paso 4 · Decisión y expediente PDF
  await beat("b6");
  await clearHl();
  zoom(null);
  await click('button:has-text("Continuar a decisión"):visible', 450);
  await p.waitForSelector("#decision-title", { state: "visible", timeout: 10000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  cap("Paso 4 · Decisión", "La persona decide");

  await at(W("b6", "confirma"));
  await click('section[aria-labelledby="decision-title"] input[type="checkbox"]', 450);

  const decideBtnSel = 'button:has-text("Decido yo: usar Transferencia bancaria")';
  if (DRYRUN) {
    await at(W("b6", "decido"));
    const decideBtn = await sbox(decideBtnSel);
    await hl(decideBtn);
    zoom(decideBtn, 1.3, 40);
    log("warn", { beat: "b6", msg: "DRYRUN=1: clic en 'Decido yo' omitido" });
    cap("Decido yo (DRYRUN)", "Clic omitido para no escribir en D1");
    await endBeat("b6", 0.5);
  } else {
    await p.evaluate(() => {
      window.print = () => {};
    });
    await at(W("b6", "decido"));
    await click(decideBtnSel, 450);
    await p.waitForSelector(".banner-ok", { state: "visible", timeout: 15000 });
    const okBanner = await sbox(".banner-ok");
    await hl(okBanner);
    zoom(okBanner, 1.25, 40);
    cap("Decisión registrada", "Hash encadenado · nunca mueve dinero");

    await at(W("b6", "hash"));
    await clearHl();
    zoom(null);
    await click("details.trace-details summary", 400);
    await hl(await sbox("details.trace-details .trace-body"));

    await at(W("b6", "descarga"));
    await clearHl();
    await click('button:has-text("Descargar expediente (PDF)")', 450);

    await at(W("b6", "pdf"));
    await p.evaluate(() => {
      window.__savedZoom = document.body.style.zoom;
      document.body.style.zoom = "1.25";
    });
    await p.emulateMedia({ media: "print" });
    await p.evaluate(() => {
      if (!document.getElementById("__printpaper")) {
        const st = document.createElement("style");
        st.id = "__printpaper";
        st.textContent = [
          "html{background:#525659!important}",
          "body{background:#525659!important;padding:18px 0!important;margin:0!important}",
          ".print-expediente{max-width:820px!important;margin:0 auto!important;background:#fff!important;padding:36px 44px!important;box-shadow:0 6px 24px rgba(0,0,0,.45)!important;font-size:13px!important}",
        ].join("\n");
        document.head.appendChild(st);
      }
      window.scrollTo(0, 0);
    });
    cap("Expediente PDF listo", "Para tu banco o contador");
    await endBeat("b6", 2.0);

    await p.evaluate(() => {
      document.getElementById("__printpaper")?.remove();
    });
    await p.emulateMedia({ media: "screen" });
    await p.evaluate(() => {
      document.body.style.zoom = window.__savedZoom || "1.5";
    });
    await p.waitForTimeout(200);
  }

  // --- Transición b6 -> b7: volver a Paso 1 y cargar Factura trampa
  await clearHl();
  zoom(null);
  cap("");
  log("trim", { on: true });
  if ((await p.locator('button:has-text("Nuevo pre-vuelo")').count()) > 0) {
    await click('button:has-text("Nuevo pre-vuelo")', 350);
  } else {
    await go(`${APP}/`);
  }
  await p.waitForSelector(".dropzone", { state: "visible", timeout: 15000 });
  await scrollCenter('.sample-card:has-text("Factura trampa")');
  await click('.sample-card:has-text("Factura trampa") button:has-text("Usar esta")', 350);
  await p.waitForSelector("#rev-supplier-name", { state: "visible", timeout: 60000 });
  await scrollCenter(".totals-check-box");
  await p.waitForTimeout(250);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  // --- b7: Falla cerrado (Factura trampa)
  await beat("b7");
  cap("Falla cerrado", "Factura trampa · total ≠ suma");
  const mismatchBox = await box(".status-inline.status-block");
  await hl(mismatchBox);
  zoom(mismatchBox, 1.3, 40);

  await at(W("b7", "falla"));
  await clearHl();
  zoom(null);
  await click('button:has-text("Hacer pre-vuelo")', 400);
  await p.waitForSelector(".block-panel", { state: "visible", timeout: 60000 });
  await p.evaluate(() => window.scrollTo(0, 0));

  await at(W("b7", "total"));
  const blockBanner = await sbox(".block-panel");
  await hl(blockBanner);
  zoom(blockBanner, 1.2, 35);

  await at(W("b7", "calcula"));
  zoom(null);
  await hl(await box(".isd-hero-value"));
  cap("Bloqueado: no calculo", "No deja decidir");

  await at(W("b7", "deja"));
  await hl(await box(".preflight-aside .aside-card"));
  await endBeat("b7", 0.4);

  // --- Transición b7 -> b8: /jurado con espera recortada
  await clearHl();
  zoom(null);
  cap("");
  log("trim", { on: true });
  await go(`${APP}/jurado`);
  await p.waitForSelector('.headline:has-text("normales")', { state: "visible", timeout: 15000 });
  await p.waitForSelector("#sec-blind", { state: "visible", timeout: 15000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(300);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  // --- b8: Vista /jurado (auditoría, arena 8/8 · 0/12, set ciego 10/10, Real vs simulado)
  await beat("b8");
  cap("Vista /jurado · Auditoría", "Arena 8/8 · 0/12 trampas · ciego 10/10");

  await at(W("b8", "arena"));
  await scrollCenter('.headline:has-text("normales")');
  const arenaHeadline = await sbox('.headline:has-text("normales")');
  await hl(arenaHeadline);
  zoom(arenaHeadline, 1.35, 40);

  await at(W("b8", "set"));
  await clearHl();
  zoom(null);
  await scrollCenter("#sec-blind");
  const blindHeadline = await sbox('section[aria-labelledby="sec-blind"] .headline');
  await hl(blindHeadline);
  zoom(blindHeadline, 1.35, 40);
  cap("Set ciego: 10/10 correctas", "Hash publicado antes de correrlo");

  await at(W("b8", "10", 1));
  await hl(await box('section[aria-labelledby="sec-blind"] .hash-mono'));

  await at(W("b8", "tabla"));
  await clearHl();
  zoom(null);
  await scrollCenter("#sec-rvs");
  const rvsBox = await sbox('section[aria-labelledby="sec-rvs"]');
  await hl(rvsBox);
  zoom(rvsBox, 1.2, 30);
  cap("Real vs simulado", "Transparencia de fuentes y alcances");
  await endBeat("b8", 0.4);

  // --- Transición b8 -> b9: Cierre en deck #s10
  await clearHl();
  zoom(null);
  cap("");
  log("trim", { on: true });
  await goDeckSlide("#s10");
  await scrollSlideTop("#s10");
  await p.waitForTimeout(250);
  log("trim", { on: false });
  await p.waitForTimeout(100);

  await beat("b9");
  cap("Rumichaca · Pre-vuelo EC → CO", "rumichaca-prevuelo.ericmaster.workers.dev");

  await at(W("b9", "modelo"));
  await hl(await sbox("#s10.step.active h2.msg"));

  await at(W("b9", "url"));
  await hl(await sbox("#s10.step.active .panel"));
  await endBeat("b9", 0.9);
}

export default { setup, run };
