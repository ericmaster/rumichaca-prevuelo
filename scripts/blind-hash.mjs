import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT_DIR = process.cwd();
const BLIND_DIR = join(ROOT_DIR, "blind");
const MANIFEST_PATH = join(BLIND_DIR, "MANIFEST.sha256");
const ROOT_HASH_PATH = join(BLIND_DIR, "ROOT.sha256");

function sha256Buffer(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function compareCodePoint(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

async function collectBlindTargets() {
  const entries = await readdir(BLIND_DIR);
  const txtFiles = entries
    .filter((name) => name.endsWith(".txt"))
    .sort(compareCodePoint)
    .map((name) => `blind/${name}`);

  if (!entries.includes("gold.json")) {
    throw new Error("Falta blind/gold.json; ejecuta primero scripts/blind-gold.mjs");
  }

  return [...txtFiles, "blind/gold.json"];
}

export async function buildManifestAndRoot() {
  const targets = await collectBlindTargets();
  const lines = [];

  for (const relPath of targets) {
    const content = await readFile(join(ROOT_DIR, relPath));
    const digest = sha256Buffer(content);
    lines.push(`${digest}  ${relPath}`);
  }

  const sortedLines = [...lines].sort(compareCodePoint);
  const manifestText = `${sortedLines.join("\n")}\n`;
  const rootHash = sha256Buffer(Buffer.from(manifestText, "utf8"));
  return { sortedLines, manifestText, rootHash };
}

export async function checkManifestAndRoot() {
  let manifestRaw;
  let rootRaw;
  try {
    manifestRaw = await readFile(MANIFEST_PATH, "utf8");
    rootRaw = await readFile(ROOT_HASH_PATH, "utf8");
  } catch (err) {
    return {
      ok: false,
      reason: `No se pudieron leer MANIFEST.sha256 o ROOT.sha256: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const { manifestText, rootHash } = await buildManifestAndRoot();

  const normalizedStoredManifest = manifestRaw.replace(/\r\n/g, "\n");
  if (normalizedStoredManifest !== manifestText) {
    return {
      ok: false,
      reason: "blind/MANIFEST.sha256 difiere de los hashes actuales de blind/*.txt y blind/gold.json",
    };
  }

  const storedRootMatch = rootRaw.trim().match(/^([0-9a-f]{64})(?:\s+.*)?$/i);
  if (!storedRootMatch) {
    return {
      ok: false,
      reason: "Formato inválido en blind/ROOT.sha256",
    };
  }

  const storedRoot = storedRootMatch[1].toLowerCase();
  if (storedRoot !== rootHash) {
    return {
      ok: false,
      reason: `ROOT.sha256 no coincide: esperado ${rootHash}, encontrado ${storedRoot}`,
    };
  }

  return { ok: true, rootHash };
}

async function main() {
  const isCheck = process.argv.includes("--check");
  if (isCheck) {
    const res = await checkManifestAndRoot();
    if (!res.ok) {
      console.error(`FAIL: ${res.reason}`);
      process.exit(1);
    }
    console.log(`OK: blind/MANIFEST.sha256 y blind/ROOT.sha256 verificados (${res.rootHash})`);
    return;
  }

  const { sortedLines, manifestText, rootHash } = await buildManifestAndRoot();
  await writeFile(MANIFEST_PATH, manifestText, "utf8");
  await writeFile(ROOT_HASH_PATH, `${rootHash}\n`, "utf8");
  console.log(`Escrito ${MANIFEST_PATH} (${sortedLines.length} archivos)`);
  console.log(`Escrito ${ROOT_HASH_PATH}: ${rootHash}`);
}

const isDirectRun = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isDirectRun) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
