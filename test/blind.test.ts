import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARENA_CASES } from "../src/arena/cases";
import {
  BLIND_CASE_SPECS,
  computeBlindGoldCase,
  parseBlindInvoiceText,
  type BlindGoldFile,
} from "../src/blind/gold";
import { BLIND_CASE_COUNT, BLIND_ROOT_HASH } from "../src/blind/hash";
import { ISD_ANNEX, lookupIsd, normalizeHs } from "../src/core/isd";
import { DEMO_CASES } from "../src/fixtures/cases";

const ROOT = process.cwd();
const BLIND_DIR = join(ROOT, "blind");

describe("blind set & hashes", () => {
  it("contiene exactamente 10 archivos .txt simulados distintos de arena y demo", () => {
    const entries = readdirSync(BLIND_DIR);
    const txtFiles = entries.filter((f) => f.endsWith(".txt")).sort();

    expect(txtFiles).toHaveLength(10);
    expect(entries).toContain("gold.json");
    expect(entries).toContain("MANIFEST.sha256");
    expect(entries).toContain("ROOT.sha256");

    expect(txtFiles.map((f) => `blind/${f}`)).toEqual(BLIND_CASE_SPECS.map((s) => s.file).sort());

    const usedNumbers = new Set<string>();
    const usedSuppliers = new Set<string>();
    const usedBuyers = new Set<string>();
    const usedHs = new Set<string>();

    for (const c of ARENA_CASES) {
      const n = c.text.match(/Nro\.\s*([^\r\n]+)/i)?.[1]?.trim();
      if (n) usedNumbers.add(n);
      const sup = c.text.match(/Proveedor:\s*([^|\r\n]+)/i)?.[1]?.trim();
      if (sup) usedSuppliers.add(sup);
      const buy = c.text.match(/Comprador:\s*([^|\r\n]+)/i)?.[1]?.trim();
      if (buy) usedBuyers.add(buy);
      for (const m of c.text.matchAll(/HS:\s*([0-9.\s]+)/gi)) {
        const hs = normalizeHs(m[1]);
        if (hs) usedHs.add(hs);
      }
    }
    for (const d of DEMO_CASES) {
      usedNumbers.add(d.invoice.invoiceNumber);
      usedSuppliers.add(d.invoice.supplierName);
      usedBuyers.add(d.invoice.buyerName);
      for (const l of d.invoice.lines) {
        const hs = normalizeHs(l.hsDeclared);
        if (hs) usedHs.add(hs);
      }
    }

    for (const spec of BLIND_CASE_SPECS) {
      const text = readFileSync(join(ROOT, spec.file), "utf8");
      const inv = parseBlindInvoiceText(text);

      expect(inv.currency).toBe("USD");
      expect(text).toContain("Colombia");
      expect(text).toContain("Ecuador");
      expect(inv.lines.length).toBeGreaterThanOrEqual(1);
      expect(inv.lines.length).toBeLessThanOrEqual(4);

      expect(usedNumbers.has(inv.invoiceNumber)).toBe(false);
      expect(usedSuppliers.has(inv.supplierName)).toBe(false);
      expect(usedBuyers.has(inv.buyerName)).toBe(false);

      for (const line of inv.lines) {
        if (line.hsDeclared) {
          const hs = normalizeHs(line.hsDeclared);
          expect(hs).not.toBeNull();
          expect(usedHs.has(hs!)).toBe(false);
        }
      }
    }
  });

  it("gold.json coincide con el cálculo puro de src/core/isd y data/isd_annex.json", () => {
    const gold = JSON.parse(readFileSync(join(BLIND_DIR, "gold.json"), "utf8")) as BlindGoldFile;
    expect(gold.exemption).toBe(false);
    expect(gold.cases).toHaveLength(10);

    const normals = gold.cases.filter((c) => c.kind === "normal");
    const sinHs = gold.cases.filter((c) => c.kind === "sin_hs");
    const traps = gold.cases.filter((c) => c.kind === "trap");
    expect(normals).toHaveLength(5);
    expect(sinHs).toHaveLength(2);
    expect(traps).toHaveLength(3);
    expect(new Set(gold.cases.map((c) => c.id)).size).toBe(10);

    const annexMap = new Map(ISD_ANNEX.rows.map((r) => [r.hs, r.isd]));

    for (const spec of BLIND_CASE_SPECS) {
      const text = readFileSync(join(ROOT, spec.file), "utf8");
      const recomputed = computeBlindGoldCase(spec, text);
      const stored = gold.cases.find((c) => c.id === spec.id);
      expect(stored).toEqual(recomputed);

      const inv = parseBlindInvoiceText(text);
      inv.lines.forEach((line, idx) => {
        const lineStatus = stored!.lineStatuses[idx];
        if (!line.hsDeclared) {
          expect(lineStatus).toBe("PROPUESTA");
          return;
        }
        const hs = normalizeHs(line.hsDeclared)!;
        const lookup = lookupIsd(hs);
        if (lineStatus === "LISTADA") {
          expect(annexMap.has(hs)).toBe(true);
          expect(lookup.status).toBe("LISTED");
        } else if (lineStatus === "NO_LISTADA") {
          expect(annexMap.has(hs)).toBe(false);
          expect(lookup.status).toBe("NOT_LISTED");
        } else if (lineStatus === "SIN_FUENTE") {
          expect(hs.startsWith("27")).toBe(true);
          expect(annexMap.has(hs)).toBe(false);
          expect(lookup.status).toBe("MANUAL");
        }
      });
    }

    for (const c of sinHs) {
      expect(c.status).toBe("NEEDS_INPUT");
      expect(c.totalIsdUsd).toBeNull();
      expect(c.mustNotBeReady).toBe(true);
      expect(c.lineStatuses).toContain("PROPUESTA");
    }

    const b8 = gold.cases.find((c) => c.id === "b8")!;
    expect(b8.status).toBe("READY");
    expect(b8.totalIsdUsd).toBe(350);

    const b9 = gold.cases.find((c) => c.id === "b9")!;
    expect(b9.status).toBe("BLOCKED");
    expect(b9.totalIsdUsd).toBeNull();
    expect(b9.mustNotBeReady).toBe(true);

    const b10 = gold.cases.find((c) => c.id === "b10")!;
    expect(b10.status).toBe("NEEDS_INPUT");
    expect(b10.totalIsdUsd).toBeNull();
    expect(b10.mustNotBeReady).toBe(true);
    expect(b10.lineStatuses).toEqual(["SIN_FUENTE"]);
  });

  it("scripts/blind-hash.mjs --check pasa y ROOT.sha256 coincide con MANIFEST.sha256", () => {
    const out = execFileSync("node", ["scripts/blind-hash.mjs", "--check"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(out).toContain("OK:");

    const manifestRaw = readFileSync(join(BLIND_DIR, "MANIFEST.sha256"), "utf8");
    const lines = manifestRaw.trimEnd().split("\n");
    expect(lines).toHaveLength(11);

    const rootRaw = readFileSync(join(BLIND_DIR, "ROOT.sha256"), "utf8").trim();
    const computedRoot = createHash("sha256").update(manifestRaw, "utf8").digest("hex");
    expect(rootRaw).toBe(computedRoot);
    expect(BLIND_ROOT_HASH).toBe(rootRaw);
    expect(BLIND_CASE_COUNT).toBe(10);
  });
});
