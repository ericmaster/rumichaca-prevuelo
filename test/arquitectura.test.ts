import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

describe("arquitectura (/arquitectura y docs/ARCHITECTURE.md)", () => {
  const htmlPath = join(ROOT, "web", "public", "arquitectura.html");
  const svgPath = join(ROOT, "web", "public", "arquitectura", "diagrama.svg");
  const docPath = join(ROOT, "docs", "ARCHITECTURE.md");

  it("web/public/arquitectura.html existe, cumple CSP sin CDNs y cubre requisitos de contenido", () => {
    expect(existsSync(htmlPath)).toBe(true);
    expect(existsSync(svgPath)).toBe(true);

    const html = readFileSync(htmlPath, "utf8");
    const lower = html.toLowerCase();

    expect(html).not.toMatch(/https?:\/\/(?:cdn|unpkg|jsdelivr)/i);
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);

    expect(lower).toContain("worker");
    expect(lower).toContain("hono");
    expect(lower).toContain("d1");
    expect(lower).toMatch(/falla cerrado|fail-closed/);
    expect(lower).toContain("hash");
    expect(lower).toContain("nunca mueve dinero");
    expect(html).toContain("/arquitectura/diagrama.svg");
  });

  it("docs/ARCHITECTURE.md existe y contiene un diagrama mermaid", () => {
    expect(existsSync(docPath)).toBe(true);
    const doc = readFileSync(docPath, "utf8");
    expect(doc).toMatch(/```mermaid[\s\S]+?```/);
    expect(doc.toLowerCase()).toContain("nunca mueve dinero");
  });
});
