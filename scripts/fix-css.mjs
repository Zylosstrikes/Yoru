import fs from "fs";
import path from "path";

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    let st;
    try { st = fs.statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const root = path.resolve(".output");
const files = walk(root);
const css = files.filter((f) => /[/\\]assets[/\\]styles-[A-Za-z0-9_-]+\.css$/.test(f));
if (!css.length) {
  console.warn("fix-css: no emitted stylesheet under .output");
  process.exit(0);
}
css.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
const real = "/assets/" + path.basename(css[0]);
let changed = 0;
for (const f of files) {
  if (!/\.(js|mjs|html|json)$/.test(f)) continue;
  const buf = fs.readFileSync(f);
  if (buf.includes(0)) continue;
  const text = buf.toString("utf8");
  if (!text.includes("/assets/styles-")) continue;
  const next = text.replace(/\/assets\/styles-[A-Za-z0-9_-]+\.css/g, real);
  if (next !== text) {
    fs.writeFileSync(f, next);
    changed += 1;
  }
}
console.log("fix-css:", real, "updated", changed, "files");
