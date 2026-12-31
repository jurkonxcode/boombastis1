// Footer versi ringkas. Jalankan di folder utama repo: node footer-ringkas.mjs
import fs from "node:fs";
const css = "assets/redesign.css", mark = "/* footer ringkas */";
if (!fs.readFileSync(css, "utf8").includes(mark)) fs.appendFileSync(css, `
${mark}
.sf{margin-top:24px}
.sf .sf-in{display:block;max-width:760px;margin:0 auto;padding:14px 16px calc(10px + env(safe-area-inset-bottom,0px));text-align:center}
.sf .sf-brand>a{justify-content:center;font-size:1rem}
.sf .sf-brand p,.sf .copy-note,.sf-cols h2{display:none}
.sf .sf-all{display:inline-block;width:auto;margin:10px 0 6px;padding:8px 18px;border-radius:999px;font-size:.85rem}
.sf .sf-cols{display:flex;flex-wrap:wrap;justify-content:center;gap:0 14px;margin:0}
.sf .sf-cols nav{display:contents}
.sf .sf-cols a{display:inline-block;padding:7px 0;font-size:.85rem}
.sf .sf-end{display:flex;flex-direction:row;justify-content:center;align-items:center;gap:16px;margin-top:8px;padding-top:8px}
.sf .sf-end>a{align-self:center;padding:6px 0}
`);
console.log("Footer ringkas terpasang");
