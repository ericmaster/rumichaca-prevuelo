import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "esbuild";

const ROOT_DIR = process.cwd();
const BLIND_DIR = join(ROOT_DIR, "blind");

async function loadBlindGoldModule() {
  const compiled = await build({
    entryPoints: [resolve(ROOT_DIR, "src/blind/gold.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const code = compiled.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, "utf8").toString("base64")}`;
  return import(dataUrl);
}

async function main() {
  const { BLIND_CASE_SPECS, computeBlindGoldCase } = await loadBlindGoldModule();

  const diskTxtFiles = (await readdir(BLIND_DIR))
    .filter((f) => f.endsWith(".txt"))
    .sort()
    .map((f) => `blind/${f}`);

  const specFiles = BLIND_CASE_SPECS.map((s) => s.file).sort();
  if (JSON.stringify(diskTxtFiles) !== JSON.stringify(specFiles)) {
    throw new Error(
      `Archivos en blind/ no coinciden con BLIND_CASE_SPECS.\nEn disco: ${diskTxtFiles.join(", ")}\nEsperados: ${specFiles.join(", ")}`,
    );
  }

  const cases = [];
  for (const spec of BLIND_CASE_SPECS) {
    const absPath = join(ROOT_DIR, spec.file);
    const text = await readFile(absPath, "utf8");
    cases.push(computeBlindGoldCase(spec, text));
  }

  const gold = {
    version: 1,
    exemption: false,
    annexSource: "data/isd_annex.json",
    cases,
  };

  const outPath = join(BLIND_DIR, "gold.json");
  await writeFile(outPath, `${JSON.stringify(gold, null, 2)}\n`, "utf8");
  console.log(`Generado ${outPath} (${cases.length} casos)`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
