import { Hono } from "hono";
import { getBelo, getTrm } from "./adapters/prices";

const app = new Hono();

app.get("/health", (c) => c.json({ ok: true, name: "rumichaca-prevuelo", ts: new Date().toISOString() }));
app.get("/api/health", (c) => c.json({ ok: true }));

// Spike H0: precios en vivo (Belo + TRM). 60 s de caché; etiqueta stale si hay 429/timeout (<=5 min).
app.get("/api/prices", async (c) => {
  const [belo, trm] = await Promise.all([getBelo(), getTrm()]);
  return c.json({ belo, trm });
});

app.get("/", (c) =>
  c.html(
    `<!doctype html><meta charset="utf-8"><title>Rumichaca</title>
<body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem">
<h1>Rumichaca</h1><p>Pre-vuelo de pago COL↔ECU. <b>Placeholder</b> (H0). Datos simulados; la app nunca mueve dinero.</p>
<ul><li><a href="/health">/health</a></li><li><a href="/api/prices">/api/prices</a></li><li><a href="/jurado">/jurado</a></li></ul></body>`,
  ),
);
app.get("/jurado", (c) =>
  c.html(
    `<!doctype html><meta charset="utf-8"><title>Rumichaca · jurado</title>
<body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem">
<h1>/jurado</h1><p>Esqueleto. Aquí irán: titular N/N · 0/M, arena, contadores, rúbrica y real vs simulado. <b>NO MEDIDO</b> todavía.</p></body>`,
  ),
);

export default app;
