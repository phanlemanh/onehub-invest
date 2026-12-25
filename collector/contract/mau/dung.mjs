// Bản tham khảo của collector/contract/mau/dung.mjs (BT4, phiên P1). Dựng bộ mẫu thành thư mục bản thu.
//   node dung.mjs --ra <thư mục> --ten <tệp JSON {"S01":["…"],…} | -> [--chi <khoá>@<phiên bản>]   → mỗi bản thu một dòng JSON ở stdout
import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
const GOC = process.env.MAU_GOC ?? dirname(fileURLToPath(import.meta.url));
const co = (t) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : null; };
const ra = co("--ra"), tenTep = co("--ten"), chi = co("--chi");
if (!ra || !tenTep) { console.error("dùng: node dung.mjs --ra <thư mục> --ten <tệp|-> [--chi <khoá>@<phiên bản>]"); process.exit(2); }
const ten = JSON.parse(readFileSync(tenTep === "-" ? 0 : tenTep, "utf8"));
const bam = (b) => createHash("sha256").update(b).digest("hex");
const thay = (v, t) => typeof v === "string" ? v.replaceAll("{TEN_DAU}", t.split("-")[0]).replaceAll("{TEN}", t)
  : Array.isArray(v) ? v.map((x) => thay(x, t)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [thay(k, t), thay(x, t)])) : v;
let n = 0, thu = 0;
for (const khoa of readdirSync(GOC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort())
  for (const tep of readdirSync(join(GOC, khoa)).filter((f) => /^v\d+\.json$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) {
    const m = JSON.parse(readFileSync(join(GOC, khoa, tep), "utf8"));
    for (const b of m.banThu) {
      n++;
      if (chi && chi !== `${m.khoa}@${m.phienBan}`) continue;
      const khop = /^s\d\d-/.test(m.khoa) ? [m.khoa] : (ten[m.khoa] ?? []).filter((x) => !b.hauTo || x.endsWith(`-${b.hauTo}`));
      if (khop.length !== 1) { console.error(`${m.khoa}@${m.phienBan} «${b.ten}»: cần đúng một tên có hậu tố «${b.hauTo}», có ${khop.length}`); process.exit(2); }
      const t = khop[0];
      const id = `${b.city}__${t}__2001-01-01T${String(n).padStart(9, "0")}`;
      const dir = join(ra, b.city, id);
      if (existsSync(dir)) { console.error("thư mục đã có, không ghi đè"); process.exit(2); }
      mkdirSync(dir, { recursive: true });
      const items = thay(b.items, t);
      const files = [];
      const ghi = (name, buf) => { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), buf); files.push({ name, sha256: bam(buf), bytes: buf.length }); };
      for (const p of b.tepPhu ?? []) ghi(p.name, Buffer.from(p.base64, "base64"));
      ghi("items-0001.json.gz", gzipSync(JSON.stringify(items)));
      writeFileSync(join(dir, "manifest.json"), JSON.stringify({ schemaVersion: m.phienBan, snapshotId: id, city: b.city, source: t, startedAt: b.startedAt, finishedAt: b.finishedAt,
        counts: { items: items.length, failed: b.coverage.failed ?? 0 }, coverage: b.coverage, files, ...(b.error ? { error: b.error } : {}) }, null, 2));
      console.log(JSON.stringify({ khoa: m.khoa, phienBan: m.phienBan, ten: b.ten, duong: dir }));
      thu++;
    }
  }
if (thu === 0) { console.error("0 bản thu được dựng"); process.exit(2); }
