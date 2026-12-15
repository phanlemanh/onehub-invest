#!/usr/bin/env node
// 24-moc-gio.mjs — phép đo của hàng PB23 ca test danh sách tin (lộ trình: «Chạy ca ấy với đồng hồ giả ở 24 mốc giờ trong ngày: cả
// 24 lượt xanh»), đo trên phần sửa của #637. Giám sát giao 15/12, không mở vòng. Đặt ngoài thư mục hồ sơ #637 để PR không kéo hồ
// sơ đã ký ấy vào lượt soát lại; cấy tin dùng probes/cay-moc.mjs của hồ sơ ấy (chỉ chạy, không sửa). M5 đã chạy bản ở aab2db29d
// (đường cũ _acceptance/data-api-test-khong-troi-theo-gio/probes/24-moc-gio.mjs).
//
// Đồng hồ giả = dời dữ liệu: route /v1/listings và tệp test chỉ hỏi giờ qua now() của Postgres (cửa sổ `t.last_seen >= now() - 45
// ngày`, t.last_seen là sale_offers.last_seen). Dời mọi sale_offers.last_seen và first_seen lùi k giờ trên DB thử tương đương chạy
// lúc +k giờ. Với mỗi mốc k = 0…23: một DB lượt dùng một lần (`db/db-thu.sh oneinvest_suite_dapi_24m<k> --chay`, chép từ bản mẫu,
// xoá khi lệnh dừng), dời lùi k giờ, kiểm max(last_seen) giảm đúng k giờ, rồi chạy data-api/test/listings-tham-so.test.ts từ bản
// chép data-api/ ở thư mục tạm (không ghi cây nguồn).
//
//   node docs/plan/do/pb23-24-moc-gio.mjs              chiều xanh: tệp hiện tại, dữ liệu thật
//   … --cay                                                                              chiều xanh, mỗi mốc cấy thêm 1.200 tin sát
//                                                                                        mốc (cay-moc.mjs) — cùng dữ liệu với chiều đỏ
//   … --chieu-do                                                                         tệp ở c2365cfd5 (trước #637), luôn kèm --cay
//   … --moc 0,5,9                                                                        chỉ chạy các mốc kể (mặc định 0…23)
//
// Kỳ vọng — xanh: mọi mốc thoát 0, bốn ca PB20-DB, PB20-AC-1, PB20-AC-2, PB20-AC-3 có ✔. Đỏ: mọi mốc PB20-AC-2 có ✖ với
// «trọn tập khác trọn tập của 0». In mỗi mốc một dòng JSON, rồi bảng 24 ô, dòng cuối «24-moc: <đạt>/<n> mốc đạt (<chiều>)».
// Thoát 0 khi mọi mốc đạt; 1 khi có mốc lệch kỳ vọng (vẫn chạy hết các mốc để có bảng trọn); 2 khi không chạy được (máy thu, đối
// số sai, dời sai, cấy thiếu). Lượt dời sai ghim «24-moc: mốc <k> dời sai».
//
// Chạm DB thử trên :5433 → không chạy trên máy thu (VAI=may-thu trong ~/.config/onehub/hai-may.env) trừ khi có cờ --cho-may-thu,
// và khi ấy phải đang giữ khoá s4 của đợt. Chế độ trong (`--doi <k>`) do chính probe gọi bên trong db-thu.sh --chay.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEP_PROBE = fileURLToPath(import.meta.url);
const DAY = path.dirname(TEP_PROBE);
const ROOT = path.resolve(DAY, "..", "..", "..");
const TEST = "test/listings-tham-so.test.ts";
const SHA_CU = "c2365cfd5"; // PB20 gộp (#613), trước #637
const KHOP_DO = "trọn tập khác trọn tập của 0";
const CA = ["PB20-DB", "PB20-AC-1", "PB20-AC-2", "PB20-AC-3"];
const argv = process.argv.slice(2);
const co = (f) => argv.includes(f);
const giaTri = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };

// ── Chế độ trong: dời dữ liệu của DB lượt lùi k giờ ─────────────────────────────────────────────────────────────────
if (co("--doi")) {
  const k = Number(giaTri("--doi"));
  const url = process.env.DATABASE_URL ?? "";
  if (!(url.split("?")[0].split("/").pop() ?? "").includes("_suite_")) { console.log("24-moc: từ chối — DATABASE_URL không phải DB thử"); process.exit(2); }
  if (!Number.isInteger(k) || k < 0 || k > 23) { console.log(`24-moc: mốc «${giaTri("--doi")}» sai`); process.exit(2); }
  const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const maxLs = async () => Number((await c.query(`SELECT extract(epoch FROM max(last_seen))::float8 AS e FROM sale_offers`)).rows[0].e);
  const truoc = await maxLs();
  const r = await c.query(`UPDATE sale_offers SET last_seen = last_seen - $1 * interval '1 hour',
                                                  first_seen = first_seen - $1 * interval '1 hour'`, [k]);
  const sau = await maxLs();
  await c.end();
  const lech = (truoc - sau) / 3600;
  console.log(`24-moc: dời ${r.rowCount} tin lùi ${k} giờ, max(last_seen) giảm ${lech} giờ`);
  if (!(Math.abs(lech - k) < 1e-6) || (k > 0 && r.rowCount === 0)) { console.log(`24-moc: mốc ${k} dời sai`); process.exit(96); }
  process.exit(0);
}

// ── Chế độ ngoài ─────────────────────────────────────────────────────────────────────────────────────────────────────
const chieuDo = co("--chieu-do");
const cay = chieuDo || co("--cay");
const chieu = chieuDo ? "chiều đỏ, tệp c2365cfd5, cấy 1.200 tin" : cay ? "chiều xanh, cấy 1.200 tin" : "chiều xanh, dữ liệu thật";
const MOC = (giaTri("--moc") ?? Array.from({ length: 24 }, (_, i) => i).join(",")).split(",").map(Number);
if (MOC.some((k) => !Number.isInteger(k) || k < 0 || k > 23)) { console.log(`24-moc: --moc sai «${giaTri("--moc")}»`); process.exit(2); }

const tepVai = process.env.HAI_MAY_ENV ?? path.join(os.homedir(), ".config", "onehub", "hai-may.env");
const vai = existsSync(tepVai) ? (/^\s*(?:export\s+)?VAI=["']?([a-z-]+)/m.exec(readFileSync(tepVai, "utf8"))?.[1] ?? "") : "";
if (vai === "may-thu" && !co("--cho-may-thu")) {
  console.log("24-moc: từ chối — máy này là máy thu; probe chạm DB thử trên :5433, chạy ở M5 (hoặc --cho-may-thu khi đang giữ khoá s4)");
  process.exit(2);
}

const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const trangThai = () => git("status", "--porcelain", "--untracked-files=all", "--", "data-api");
const truocCay = trangThai();

const tam = mkdtempSync(path.join(os.tmpdir(), "pb23-24moc-"));
const env = { ...process.env };
delete env.DATABASE_URL;
const ketQua = [];
let ma = 0;
try {
  for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) {
    if (existsSync(path.join(ROOT, "data-api", p))) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
  }
  symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
  if (chieuDo) writeFileSync(path.join(tam, TEST), git("show", `${SHA_CU}:data-api/${TEST}`));
  const chayTest = `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 ${TEST}`;
  const caySh = cay ? ` && node '${path.join(ROOT, "_acceptance", "data-api-test-khong-troi-theo-gio", "probes", "cay-moc.mjs")}' || exit 97` : " || exit 96";

  for (const k of MOC) {
    const t0 = Date.now();
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_24m${k}`, "--chay", "sh", "-c",
      `node '${TEP_PROBE}' --doi ${k}${caySh}; ${chayTest}`], { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const dong = { moc: k, rc: r.status, giay: Math.round((Date.now() - t0) / 1000) };
    const lechGio = /max\(last_seen\) giảm ([-\d.e]+) giờ/.exec(ra);
    if (lechGio) dong.lech_gio = Number(lechGio[1]);
    const doi = /PB20-DB dời (\d+) tin/.exec(ra);
    if (doi) dong.doi = Number(doi[1]);
    if (cay) dong.cay = Number(/cay-moc: (\d+) tin/.exec(ra)?.[1] ?? 0);
    for (const c of CA) dong[c] = new RegExp(`^\\s*✔ ${c} `, "m").test(ra) ? "✔" : new RegExp(`^\\s*✖ ${c} `, "m").test(ra) ? "✖" : "-";
    if (/mốc \d+ dời sai/.test(ra) || r.status === 96 || !lechGio) {
      dong.dat = false; console.log(JSON.stringify(dong)); console.log(lechGio ? `24-moc: mốc ${k} dời sai` : `24-moc: mốc ${k} không dời được (DB lượt hay lệnh dời hỏng)`);
      console.log(ra.split("\n").filter((l) => /24-moc|db-thu|Error/.test(l)).slice(0, 10).join("\n"));
      ma = 2; ketQua.push(dong); break;
    }
    if (cay && (r.status === 97 || dong.cay !== 1200)) {
      dong.dat = false; console.log(JSON.stringify(dong)); console.log(`24-moc: không cấy được mốc ${k} (cấy ${dong.cay}/1200)`);
      ma = 2; ketQua.push(dong); break;
    }
    dong.dat = chieuDo
      ? dong["PB20-AC-2"] === "✖" && ra.includes(KHOP_DO)
      : r.status === 0 && CA.every((c) => dong[c] === "✔");
    console.log(JSON.stringify(dong));
    if (!dong.dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB20 |PB20-DB|ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
      ma = ma || 1;
    }
    ketQua.push(dong);
  }
} finally {
  rmSync(tam, { recursive: true, force: true });
}
if (trangThai() !== truocCay) { console.log("24-moc: probe để tạo phẩm trong cây nguồn data-api/"); ma = ma || 1; }

console.log(`\n| mốc | rc | ${CA.join(" | ")} | dời${cay ? " | cấy" : ""} | lệch giờ | giây | đạt |`);
console.log(`|---|---|${CA.map(() => "---").join("|")}|---|${cay ? "---|" : ""}---|---|---|`);
for (const d of ketQua) {
  console.log(`| ${d.moc} | ${d.rc} | ${CA.map((c) => d[c]).join(" | ")} | ${d.doi ?? "-"}${cay ? ` | ${d.cay}` : ""} | ${d.lech_gio ?? "-"} | ${d.giay} | ${d.dat ? "đạt" : "LỆCH"} |`);
}
const dat = ketQua.filter((d) => d.dat).length;
console.log(`24-moc: ${dat}/${MOC.length} mốc đạt (${chieu})`);
process.exitCode = ma || (dat === MOC.length ? 0 : 1);
