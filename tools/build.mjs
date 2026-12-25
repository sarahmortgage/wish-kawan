// Copies the tested Client Moments engine (TypeScript) into public/core as plain JavaScript,
// and stamps the service worker so phones pick up each new build. No npm packages needed.
//   node tools/build.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const src = join(root, "..", "kaibuilds-platform", "modules", "moments");
const pub = join(root, "public");
const core = join(pub, "core");
const MODULES = ["types", "dates", "celebrations", "phone", "moments", "state", "store", "templates", "ics"];

rmSync(core, { recursive: true, force: true });
mkdirSync(core, { recursive: true });
for (const m of MODULES) {
  const js = stripTypeScriptTypes(readFileSync(join(src, `${m}.ts`), "utf8")).replace(/(from\s+"\.\/[\w-]+)\.ts"/g, '$1.js"');
  writeFileSync(join(core, `${m}.js`), js);
}

const files = [
  ...readdirSync(pub, { withFileTypes: true }).filter((f) => f.isFile() && f.name !== "sw.js").map((f) => f.name),
  ...MODULES.map((m) => `core/${m}.js`),
].sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync(join(pub, f)));
const sw = readFileSync(join(root, "tools", "sw.template.js"), "utf8")
  .replace("__VERSION__", hash.digest("hex").slice(0, 12))
  .replace("__FILES__", JSON.stringify(["./", ...files]));
writeFileSync(join(pub, "sw.js"), sw);
console.log(`Siap: ${files.length} fail dalam public/`);
