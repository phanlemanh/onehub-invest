#!/usr/bin/env node
// cay-node.mjs — VH15 E6 (AC-6): cấy lại từng lỗi vào bản chép scripts/canh-bao-day/ trên thư mục tạm, chạy test VH15 trên bản
// chép; mỗi vế phải đỏ và câu đỏ (khối lỗi của ca hỏng, không tính tên ca) chứa «số phiên bản» hoặc «không chạy được».
//   node _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs [--them-ve-vo-hai] [--them-ve-lac-ten]
// Chiều đỏ của chính probe: --them-ve-vo-hai thêm một vế chỉ đổi chú thích → «SỐNG», thoát 1; --them-ve-lac-ten thêm một vế làm
// test đỏ ở chỗ không dính node → «ĐỎ KHÔNG TÊN», thoát 1.
// Thoát: 0 mọi vế đỏ gọi tên · 1 bản không cấy đỏ, hay có vế SỐNG / ĐỎ KHÔNG TÊN · 2 phép thay không khớp (bản cấy lỗi thời).
// Chỉ đọc kho; mọi ghi ở thư mục tạm. Không DB, không launchctl, không mạng.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
// Câu đỏ gọi tên = dòng chẩn đoán mang dấu «VH15-DO:» (test dựng nó từ trạng thái đo trên vật thật) chứa một trong hai cụm.
// Chữ của assert, regex, câu mong đợi không mang dấu nên không được tính (vòng 1, người chấm M5).
const CAU_TEN = /VH15-DO:.*(số phiên bản|không chạy được)/;

// Năm vế viết trước. Mỗi vế: [tên, [[chuỗi cũ, chuỗi mới], …]] — thay đúng một lần trên cai.mjs của bản chép.
const VE = [
  ["execPath", [["export function chonNode({ argv = [], pathEnv }) {\n", "export function chonNode({ argv = [], pathEnv }) {\n  return { node: process.execPath };\n"]]],
  ["realpath", [["    if (chayDuoc(ung)) return ung;", "    if (chayDuoc(ung)) return realpathSync(ung);"]]],
  ["bỏ từ chối", [["export const coSoPhienBan = (duong) => String(duong).split(\"/\").some((doan) => MAU_PHIEN_BAN.test(doan));", "export const coSoPhienBan = (duong) => false;"]]],
  [
    "kiem bỏ xem node",
    [
      ["    let lech = true;\n    if (!existsSync(plist)) ghi(\"plist: vắng\");", "    let lech = false;\n    if (false) ghi(\"plist: vắng\");"],
      ["    else {\n      const node = docNodePlist(readFileSync(plist, \"utf8\"));", "    else if (false) {\n      const node = docNodePlist(readFileSync(plist, \"utf8\"));"],
    ],
  ],
  ["PATH đã giải", [["const pathEnv = [path.dirname(node),", "const pathEnv = [path.dirname(realpathSync(node)),"]]],
];
if (process.argv.includes("--them-ve-vo-hai")) VE.push(["vô hại (tự kiểm)", [["// cai.mjs — VH1b:", "// cai.mjs (bản chép) — VH1b:"]]]);
// Vế lạc tên: làm test đỏ vì một chỗ không dính node (chữ «đã nạp» của kiem) — phải hiện «ĐỎ KHÔNG TÊN», dù khối lỗi có regex
// và câu mong đợi chứa «số phiên bản» / «không chạy được».
if (process.argv.includes("--them-ve-lac-ten")) VE.push(["lạc tên (tự kiểm)", [["`${TEN}: đã nạp`", "`${TEN}: da nap`"]]]);

/** Bản chép tạm: scripts/canh-bao-day/ chép, scripts/lib và scripts/canh-bao-day.mjs symlink về kho (giữ đường tương đối). */
function banChep() {
  const goc = mkdtempSync(path.join(realpathSync(tmpdir()), "vh15-cay-node-"));
  mkdirSync(path.join(goc, "scripts"), { recursive: true });
  cpSync(path.join(ROOT, "scripts/canh-bao-day"), path.join(goc, "scripts/canh-bao-day"), { recursive: true });
  symlinkSync(path.join(ROOT, "scripts/lib"), path.join(goc, "scripts/lib"));
  symlinkSync(path.join(ROOT, "scripts/canh-bao-day.mjs"), path.join(goc, "scripts/canh-bao-day.mjs"));
  return goc;
}

// Tiến trình con chạy test độc lập: bỏ biến báo «đang trong node --test» của tiến trình cha (nếu probe chạy từ một test).
const envCon = { ...process.env };
delete envCon.NODE_TEST_CONTEXT;

/** Chạy test VH15 trên bản chép (TAP); trả mã và các khối lỗi của ca hỏng (không gồm dòng tên ca). */
function chayTest(goc) {
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "scripts/canh-bao-day/node-on-dinh.test.mjs"], {
    cwd: goc,
    encoding: "utf8",
    env: envCon,
  });
  const dong = `${r.stdout}\n${r.stderr}`.split("\n");
  const khoiLoi = [];
  let trong = false;
  let khoi = [];
  for (const l of dong) {
    if (/^\s*not ok \d+ /.test(l)) {
      trong = true;
      khoi = [];
      continue;
    }
    if (trong && /^\s*\.\.\.\s*$/.test(l)) {
      khoiLoi.push(khoi.join("\n"));
      trong = false;
      continue;
    }
    if (trong) khoi.push(l);
  }
  return { ma: r.status, khoiLoi, tho: `${r.stdout}${r.stderr}` };
}

const goc0 = banChep();
const r0 = chayTest(goc0);
rmSync(goc0, { recursive: true, force: true });
if (r0.ma !== 0) {
  console.log("cay-node: bản không cấy ĐỎ — test VH15 phải xanh trên bản chép trước khi cấy");
  console.log(r0.tho.split("\n").slice(-30).join("\n"));
  process.exit(1);
}
console.log("cay-node: bản không cấy xanh");

let song = 0;
let khongTen = 0;
for (const [ten, thay] of VE) {
  const goc = banChep();
  const tep = path.join(goc, "scripts/canh-bao-day/cai.mjs");
  let src = readFileSync(tep, "utf8");
  for (const [cu, moi] of thay) {
    if (src.split(cu).length !== 2) {
      console.log(`cay-node: vế «${ten}»: phép thay không khớp đúng một chỗ — bản cấy lỗi thời: ${JSON.stringify(cu.slice(0, 80))}`);
      rmSync(goc, { recursive: true, force: true });
      process.exit(2);
    }
    src = src.replace(cu, moi);
  }
  writeFileSync(tep, src);
  const r = chayTest(goc);
  rmSync(goc, { recursive: true, force: true });
  if (r.ma === 0) {
    song++;
    console.log(`vế ${ten}: SỐNG — test VH15 vẫn xanh trên bản cấy`);
    continue;
  }
  const cau = r.khoiLoi.flatMap((k) => k.split("\n")).find((l) => CAU_TEN.test(l));
  if (!cau) {
    khongTen++;
    console.log(`vế ${ten}: ĐỎ KHÔNG TÊN — ${r.khoiLoi.length} khối lỗi, không khối nào có dòng chẩn đoán «VH15-DO:» chứa «số phiên bản» hay «không chạy được»`);
    continue;
  }
  console.log(`vế ${ten}: đỏ — ${cau.trim().slice(0, 200)}`);
}
const doTen = VE.length - song - khongTen;
console.log(`cay-node: ${doTen}/${VE.length} vế đỏ gọi tên, ${song} sống${khongTen ? `, ${khongTen} đỏ không tên` : ""}`);
process.exit(song || khongTen ? 1 : 0);
