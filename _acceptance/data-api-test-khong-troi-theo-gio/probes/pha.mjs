#!/usr/bin/env node
// pha.mjs — chiều đỏ của hàng data-api-test-khong-troi-theo-gio (AC-2, eval E2). Chép data-api/ sang thư mục tạm của hệ thống
// (KHÔNG ghi cây nguồn), chạy test/listings-tham-so.test.ts ở năm ô, bốn ô đầu mỗi ô một DB thử cấy 1.200 tin sát mốc 45 ngày
// (probes/cay-moc.mjs) ngay trước khi test chạy:
//   cu           — tệp test ở merge-base: PB20-AC-2 đỏ «trọn tập khác trọn tập của 0».
//   moi          — tệp sau hàng: ca PB20-DB và ba ca PB20 xanh; số tin đã dời ≥ 1100.
//   bo-dong-bang — tệp sau hàng bỏ lượt dời: PB20-AC-2 đỏ «trọn tập khác trọn tập của 0».
//   bo-can-duoi  — lượt dời bỏ cận dưới last_seen ≥ mốc: PB20-DB đỏ «PB20 đóng băng đổi tin ngoài dải».
//   khoa-db      — tệp sau hàng, DATABASE_URL trỏ DB tên không chứa _suite_: thoát khác 0 «PB20 từ chối chạy», 0 ca chạy.
// In mỗi ô một dòng JSON, cuối «pha: đủ 5 ô; bốn ô cấy 1200 tin sát mốc; cây nguồn không đổi» (thoát 0) hoặc «pha: ô <tên> sai»
// (thoát 1); không cấy được (mẫu sửa không khớp, thiếu tin để cấy) → thoát 2 gọi tên ô.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DAY, "..", "..", "..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const trangThai = () => git("status", "--porcelain", "--untracked-files=all", "--", "data-api");
const truoc = trangThai();
const TEST = "test/listings-tham-so.test.ts";
const nen = git("merge-base", "HEAD", "origin/main").trim();
const KHOP_DO = "trọn tập khác trọn tập của 0";

const O = [
  { o: "cu", cay: true, tepCu: true, ca_do: ["PB20-AC-2"], mong: [KHOP_DO] },
  { o: "moi", cay: true, ca_xanh: ["PB20-DB", "PB20-AC-1", "PB20-AC-2", "PB20-AC-3"], doiToiThieu: 1100 },
  { o: "bo-dong-bang", cay: true, sua: [["  const r = await pool.query(DONG_BANG, [moc]);\n", "  const r = { rowCount: 0 };\n"]], ca_do: ["PB20-AC-2"], mong: [KHOP_DO] },
  { o: "bo-can-duoi", cay: true, sua: [["  WHERE last_seen >= $1::timestamptz AND last_seen < $1::timestamptz + interval '6 hours'`;", "  WHERE last_seen < $1::timestamptz + interval '6 hours'`;"]],
    ca_do: ["PB20-DB"], mong: ["PB20 đóng băng đổi tin ngoài dải"] },
  { o: "khoa-db", khoa: true, mong: ["PB20 từ chối chạy"] },
];

const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "ktg-pha-"));
  try {
    for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
    const f = path.join(tam, TEST);
    if (o.tepCu) writeFileSync(f, git("show", `${nen}:data-api/${TEST}`));
    for (const [a, b] of o.sua ?? []) {
      const s = readFileSync(f, "utf8");
      if (s.split(a).length !== 2) { console.log(`pha: không cấy được ô ${o.o} (chuỗi gốc gặp ${s.split(a).length - 1} lần)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s.split(a).join(b));
    }
    if (ma === 2) break;
    const chayTest = `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 ${TEST}`;
    const r = o.khoa
      ? spawnSync("sh", ["-c", chayTest], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20,
          env: { ...env, DATABASE_URL: "postgres://localhost:5433/oneinvest_ktg_khoa_khong_co" /* không cần khoá: tệp từ chối trước khi nối */ } })
      : spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_ktg${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
          `node '${path.join(DAY, "cay-moc.mjs")}' || exit 97; ${chayTest}`], { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const cay = Number(/cay-moc: (\d+) tin/.exec(ra)?.[1] ?? 0);
    const doi = Number(/PB20-DB dời (\d+) tin/.exec(ra)?.[1] ?? -1);
    const dong = { o: o.o, rc: r.status, ...(o.cay ? { cay } : {}), ...(doi >= 0 ? { doi } : {}) };
    if (o.cay && (r.status === 97 || cay !== 1200)) { console.log(JSON.stringify(dong)); console.log(`pha: không cấy được ô ${o.o} (cấy ${cay}/1200)`); sai = o.o; ma = 2; break; }
    let dat;
    if (o.ca_xanh) dat = r.status === 0 && o.ca_xanh.every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra)) && doi >= o.doiToiThieu;
    else if (o.khoa) {
      dong.so_ca = (ra.match(/^\s*[✔✖] PB20/gm) ?? []).length;
      dat = r.status !== 0 && dong.so_ca === 0 && o.mong.every((m) => ra.includes(m));
    } else {
      dong.ca_do = o.ca_do.every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB20 |PB20-DB|cay-moc|ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn data-api/"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; bốn ô cấy 1200 tin sát mốc; cây nguồn không đổi`);
