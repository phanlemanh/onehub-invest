#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB20 (AC-4, eval E4). Chép data-api/ sang thư mục tạm của hệ thống (KHÔNG ghi cây nguồn), chạy
// test/listings-tham-so.test.ts trên bản chép ở năm ô, mỗi ô một DB thử riêng (db/db-thu.sh --chay):
//   goc        — không đổi: ba ca PB20 xanh.
//   bo-bed     — bỏ kiểm bedroomsTotal: AC-1 đỏ ở 9 giá trị sai × 2 đường.
//   min-cu     — kiểm minBelowMedianPct trả về Number.isFinite: AC-2 đỏ ở rỗng, %20, 1e1, 0x10 × 2 ngữ cảnh.
//   bo-trang   — bỏ kiểm limit, offset: AC-3 đỏ ở rỗng, abc, -1, 1.5 × 2 tham số.
//   bo-loc-bed — bỏ điều kiện t.bedrooms khỏi câu truy vấn: AC-1 đỏ ở bedroomsTotal=2 cả hai đường.
// In mỗi ô một dòng JSON, cuối «pha: đủ <n> ô; cây nguồn data-api/ không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1);
// không cấy được → thoát 2. Cuối lượt soát `git status --porcelain data-api` không đổi so đầu lượt.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "data-api"], { encoding: "utf8" });
const truoc = trangThai();
const ROUTE = "src/routes/listings.ts";
const SAI_BED = ["abc", "2.5", "-1", "", "%20", "1e1", "0x2", "99999999999", "Infinity"];
const DUONG = ["thuong", "gia-tot"];

const O = [
  { o: "goc" },
  { o: "bo-bed", ca: ["PB20-AC-1"], sua: [[`  if (rawBed !== undefined && !SO_NGUYEN.test(rawBed)) return loi(c, 400, "BAD_REQUEST", "bedroomsTotal phải là số nguyên không âm");\n`, ""]],
    mong: DUONG.flatMap((d) => SAI_BED.map((v) => `PB20 ô bedroomsTotal=${v} ${d}:`)) },
  { o: "min-cu", ca: ["PB20-AC-2"], sua: [["!SO_THAP_PHAN.test(rawMin)", "!Number.isFinite(Number(rawMin))"]],
    mong: ["khong-bed", "bed-2"].flatMap((n) => ["", "%20", "1e1", "0x10"].map((v) => `PB20 ô minBelowMedianPct=${v} ${n}:`)) },
  { o: "bo-trang", ca: ["PB20-AC-3"], sua: [
      [`  if (rawLimit !== undefined && !SO_NGUYEN.test(rawLimit)) return loi(c, 400, "BAD_REQUEST", "limit phải là số nguyên không âm");\n`, ""],
      [`  if (rawOffset !== undefined && !SO_NGUYEN.test(rawOffset)) return loi(c, 400, "BAD_REQUEST", "offset phải là số nguyên không âm");\n`, ""]],
    mong: ["limit", "offset"].flatMap((p) => ["", "abc", "-1", "1.5"].map((v) => `PB20 ô ${p}=${v}:`)) },
  { o: "bo-loc-bed", ca: ["PB20-AC-1"], sua: [["loc.push(`t.bedrooms = $${params.length}`);", "loc.push(`$${params.length}::int IS NOT NULL`);"]],
    mong: DUONG.map((d) => `PB20 ô bedroomsTotal=2 ${d}:`) },
];

const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb20-pha-"));
  try {
    for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
    for (const [a, b] of o.sua ?? []) {
      const f = path.join(tam, ROUTE);
      const s = readFileSync(f, "utf8");
      if (s.split(a).length !== 2) { console.log(`pha: không cấy được ô ${o.o} (chuỗi gốc gặp ${s.split(a).length - 1} lần)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s.replace(a, b));
    }
    if (ma === 2) break;
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_pb20${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
      `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const fail = Number(/^ℹ fail (\d+)/m.exec(ra)?.[1] ?? -1);
    const dong = { o: o.o, rc: r.status, fail };
    let dat;
    if (!o.sua) dat = r.status === 0 && fail === 0 && ["PB20-AC-1", "PB20-AC-2", "PB20-AC-3"].every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra));
    else {
      dong.ca_do = o.ca.every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dong.so_mong = o.mong.length;
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB20 |ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn data-api/"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn data-api/ không đổi`);
