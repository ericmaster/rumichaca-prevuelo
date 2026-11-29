import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import app from "../src/index";

const ROOT = process.cwd();
const DECK_DIR = join(ROOT, "web", "public", "deck");

describe("deck HTML estático (/deck)", () => {
  const html = readFileSync(join(DECK_DIR, "index.html"), "utf8");
  const css = readFileSync(join(DECK_DIR, "deck.css"), "utf8");
  const js = readFileSync(join(DECK_DIR, "deck.js"), "utf8");
  const blindRootHash = readFileSync(join(ROOT, "blind", "ROOT.sha256"), "utf8").trim();

  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  it("tiene 9 o 10 slides (.step) y cumple CSP sin scripts inline ni CDNs", () => {
    const steps = html.match(/class="step\b[^"]*"/g) ?? [];
    expect(steps.length).toBeGreaterThanOrEqual(9);
    expect(steps.length).toBeLessThanOrEqual(10);

    const scriptTags = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
    expect(scriptTags.length).toBe(1);
    expect(scriptTags[0]).toMatch(/\bsrc="deck\.js"/);
    expect(scriptTags[0]).toMatch(/>\s*<\/script>$/);

    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html).not.toMatch(/<style\b/i);
    expect(html + css + js).not.toMatch(/https?:\/\/(?:cdn|unpkg|jsdelivr)/i);
  });

  it("incluye el hash raíz del set ciego, cifras clave y todas las frases de caveat de COPY.md", () => {
    expect(textOnly).toContain(blindRootHash);
    expect(textOnly).toContain("$350");
    expect(textOnly).toContain("$500");
    expect(textOnly).toContain("SIN FUENTE");
    expect(textOnly).toContain("NO MEDIDO");

    expect(textOnly).toContain(
      "Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.",
    );
    expect(textOnly).toContain(
      "Fintech internacional (SIMULADA): tarifa ilustrativa, no representa una cotización real.",
    );
    expect(textOnly).toContain("Empresas, NIT/RUC y facturas son datos simulados.");
    expect(textOnly).toContain("Esta aplicación nunca mueve dinero.");
    expect(textOnly).toContain(
      "TRM oficial diaria (Superfinanciera vía datos.gov.co); precios Belo en vivo con caché de 60 s y, si falla el vivo, última cotización guardada de cualquier antigüedad con su edad.",
    );
  });

  it("no contiene términos prohibidos de COPY.md ni afirmaciones desalineadas", () => {
    const normalized = textOnly.toLowerCase();
    expect(normalized).not.toContain("ahorro garantizado");
    expect(normalized).not.toContain("ahorras");
    expect(normalized).not.toContain("aprobado por el sri");
    expect(normalized).not.toContain("envía dinero");
    expect(normalized).not.toContain("banco conectado");
    expect(normalized).not.toMatch(/(?<!no\s+)verificado con contador/);
    expect(normalized).not.toContain("tú pagas");
    expect(normalized).not.toContain("al instante");
    expect(normalized).not.toContain("de inmediato");
    expect(normalized).not.toContain("isd exacto");
    expect(normalized).not.toContain("spec §9");
    expect(normalized).not.toContain("corredor de usd 1.949m");
  });

  it("cumple presupuesto de tiempo (≤180 s), notas (≤280 palabras) y copy revisado", () => {
    const timeMatches = Array.from(html.matchAll(/<!--\s*Slide\s+\d+:[^-]+?\(~(\d+)\s*s\)\s*-->/g));
    expect(timeMatches.length).toBeGreaterThanOrEqual(9);
    const totalSeconds = timeMatches.reduce((acc, m) => acc + Number(m[1]), 0);
    expect(totalSeconds).toBeLessThanOrEqual(180);

    const noteMatches = Array.from(html.matchAll(/<aside class="notes">([\s\S]*?)<\/aside>/g));
    expect(noteMatches.length).toBeGreaterThanOrEqual(9);
    const noteWords = noteMatches
      .map((m) => m[1].replace(/<[^>]+>/g, " ").trim())
      .join(" ")
      .split(/\s+/)
      .filter(Boolean);
    expect(noteWords.length).toBeLessThanOrEqual(280);

    expect(textOnly).toContain("El modelo lee, el código decide, la persona decide.");
    expect(textOnly).toContain("Modelo de ingresos: NO DEFINIDO; se valida en el piloto.");
    expect(textOnly).toContain("tarifario Pichincha, personas, IVA incl., nov-2026 (pyme: confirmar)");
    expect(textOnly).toContain("el SRI detectó (Vistazo, 27-mar-2026)");
  });

  it("redirige /deck a /deck/ sin afectar /health", async () => {
    const deckRes = await app.request("/deck");
    expect([301, 302, 308]).toContain(deckRes.status);
    expect(deckRes.headers.get("location")).toBe("/deck/");

    const healthRes = await app.request("/health");
    expect(healthRes.status).toBe(200);
  });
});
