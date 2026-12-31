// Tandai alat sebagai baru. Contoh: node tandai-baru.mjs kalkulator-thr
// Tanggal opsional (tahun-bulan-tanggal): node tandai-baru.mjs kalkulator-thr 2027-01-15
import fs from "node:fs";
const [nama, tgl = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })] = process.argv.slice(2);
const f = "data/tools.json", data = JSON.parse(fs.readFileSync(f, "utf8"));
const alat = data.tools.find((t) => nama && t.slug.split("/").filter(Boolean).pop() === nama);
if (!alat) {
  console.log("Nama alat tidak ditemukan. Pilihan:\n" + data.tools.map((t) => t.slug.split("/").filter(Boolean).pop()).join(", "));
  process.exit(1);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || Number.isNaN(Date.parse(tgl))) { console.log("Format tanggal: 2027-01-15"); process.exit(1); }
alat.added = tgl;
fs.writeFileSync(f, JSON.stringify(data, null, 1) + "\n");
console.log(`OK: ${alat.name} ditandai ${tgl}`);
