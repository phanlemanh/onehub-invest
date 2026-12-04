#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB21 (AC-3, eval E3). Chép scripts/, data-api/ (không node_modules), db/migrations/, app/package.json
// (cộng pipeline/lib/mask-source-names.mjs mà scripts/lib nhập)
// vào .acceptance-runs/soat-ten-nguon-data-api-moc-doc-lap/<ô>/ (trong thư mục nhà để colima gắn được; KHÔNG ghi cây nguồn),
// cấy, rồi chạy scripts/data-api-ten-nguon-db.sh CỦA BẢN CHÉP (PostGIS dùng một lần, chỉ nhóm ca PB5-AC-4) ở năm ô:
//   goc        — test mới, không cấy: thoát 0.
//   bang-la    — test mới, cấy CREATE TABLE IF NOT EXISTS pb21_bang_la vào schema.sql: thoát ≠ 0, «PB21 ngoài mốc: BASE TABLE pb21_bang_la».
//   view-la    — test mới, cấy CREATE VIEW pb21_view_la: thoát ≠ 0, «PB21 ngoài mốc: VIEW pb21_view_la».
//   bo-018     — test mới, bỏ khúc 018 khỏi schema.sql: thoát ≠ 0, «PB21 thiếu so mốc: BASE TABLE ops_audit».
//   cu-bang-la — test của merge-base với origin/main, cấy bảng lạ: thoát 0 (lỗ của bản cũ có thật).
// In mỗi ô một dòng JSON; cuối «pha: đủ <n> ô; cây nguồn không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1); không cấy
// được → thoát 2. Cuối lượt soát `git status --porcelain` của cây nguồn không đổi so đầu lượt.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SLUG = "soat-ten-nguon-data-api-moc-doc-lap";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const TEST = "scripts/data-api-ten-nguon.test.mjs";
const SCHEMA = "data-api/db/schema.sql";
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
// Ô cây nguồn so trước/sau trên ĐÚNG các đường probe đọc để chép (probe chỉ ghi vào .acceptance-runs/). Không so cả cây: bộ
// chấm ghi tạo phẩm vào _acceptance/<slug>/ trong lúc eval chạy song song — PB21 vòng 2 ô này đỏ vì tiến trình khác, không vì probe.
const DUONG_PROBE_CHAM = ["scripts", "data-api", "db/migrations", "app/package.json", "pipeline/lib/mask-source-names.mjs"];
const trangThai = () => git("status", "--porcelain", "--untracked-files=all", "--", ...DUONG_PROBE_CHAM);
const truoc = trangThai();
const nen = git("merge-base", "HEAD", "origin/main").trim();
const GOC_CHEP = path.join(ROOT, ".acceptance-runs", SLUG, "pha");

const BANG = "CREATE TABLE IF NOT EXISTS pb21_bang_la (id int);";
const VIEW = "CREATE VIEW pb21_view_la AS SELECT 1 AS x;";
const themCuoi = (cau) => (s) => `${s}\n${cau}\n`;
/** Bỏ khúc mở bằng «-- ═════ 018_…» (cùng cách boKhuc của tệp test). */
const bo018 = (s) => s.split(/(?=^-- ═════ )/m).filter((k) => !/018_/.test(k.split("\n")[0])).join("");

const O = [
  { o: "goc", rc0: true },
  { o: "bang-la", sua: themCuoi(BANG), mong: "PB21 ngoài mốc: BASE TABLE pb21_bang_la" },
  { o: "view-la", sua: themCuoi(VIEW), mong: "PB21 ngoài mốc: VIEW pb21_view_la" },
  { o: "bo-018", sua: bo018, mong: "PB21 thiếu so mốc: BASE TABLE ops_audit" },
  { o: "cu-bang-la", sua: themCuoi(BANG), testCu: true, rc0: true },
];

let sai = "";
let ma = 0;
rmSync(GOC_CHEP, { recursive: true, force: true });
for (const o of O) {
  const g = path.join(GOC_CHEP, o.o);
  try {
    mkdirSync(path.join(g, "app"), { recursive: true });
    mkdirSync(path.join(g, "db"), { recursive: true });
    const boNm = (s) => !s.includes(`${path.sep}node_modules`) && !s.includes(`${path.sep}dist`);
    cpSync(path.join(ROOT, "scripts"), path.join(g, "scripts"), { recursive: true, filter: boNm });
    cpSync(path.join(ROOT, "data-api"), path.join(g, "data-api"), { recursive: true, filter: boNm });
    cpSync(path.join(ROOT, "db", "migrations"), path.join(g, "db", "migrations"), { recursive: true });
    cpSync(path.join(ROOT, "app", "package.json"), path.join(g, "app", "package.json"));
    // scripts/lib/tier-a-source-names.mjs nhập lõi che tên từ pipeline/lib — chép đúng tệp ấy (sổ fix S3).
    mkdirSync(path.join(g, "pipeline", "lib"), { recursive: true });
    cpSync(path.join(ROOT, "pipeline", "lib", "mask-source-names.mjs"), path.join(g, "pipeline", "lib", "mask-source-names.mjs"));
    if (o.testCu) writeFileSync(path.join(g, TEST), git("show", `${nen}:${TEST}`));
    if (o.sua) {
      const f = path.join(g, SCHEMA);
      const s = readFileSync(f, "utf8");
      const s2 = o.sua(s);
      if (s2 === s) { console.log(`pha: không cấy được ô ${o.o}`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s2);
    }
    const r = spawnSync("bash", [path.join(g, "scripts", "data-api-ten-nguon-db.sh")], { cwd: g, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const dong = { o: o.o, rc: r.status, skipped: Number(/^ℹ skipped (\d+)/m.exec(ra)?.[1] ?? -1) };
    let dat;
    if (o.rc0) dat = r.status === 0 && dong.skipped === 0;
    else {
      dong.thay = ra.includes(o.mong);
      dat = r.status !== 0 && dong.thay;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB21 |ℹ (tests|pass|fail|skipped)|data-api-ten-nguon-db|Error/.test(l)).slice(0, 30).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(g, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn không đổi`);
