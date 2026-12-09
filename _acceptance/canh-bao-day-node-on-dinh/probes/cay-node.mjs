#!/usr/bin/env node
// cay-node.mjs — VH15 E6 (AC-6): cấy lại từng lỗi vào bản chép scripts/canh-bao-day/ trên thư mục tạm, chạy test VH15 trên bản
// chép; mỗi vế phải đỏ và câu đỏ (dòng chẩn đoán «VH15-DO:» test dựng từ đầu ra của mã đang thử) khớp khuôn riêng của vế, chứa
// «số phiên bản» hoặc «không chạy được».
//   node _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs [--them-ve-vo-hai] [--them-ve-lac-ten] [--them-ve-doi-gach]
// Chiều đỏ của chính probe (mỗi cờ thêm một vế, probe phải thoát 1): --them-ve-vo-hai chỉ đổi chú thích → «SỐNG»;
// --them-ve-lac-ten làm test đỏ ở chỗ không dính node → «ĐỎ KHÔNG TÊN»; --them-ve-doi-gach đổi «—» thành «-» trong câu HỎNG của
// kiem, mượn khuôn của vế «kiem bỏ xem node» → không được ra «đỏ».
// Thoát: 0 mọi vế đỏ gọi tên và ma trận vế × khuôn chỉ khớp đường chéo · 1 bản không cấy đỏ, có vế SỐNG / ĐỎ KHÔNG TÊN / ĐỎ SAI
// TÊN, hay LỆCH CHÉO (một vế khớp khuôn của vế khác) · 2 phép thay không khớp.
// Chỉ đọc kho; mọi ghi ở thư mục tạm. Không DB, không launchctl, không mạng.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
// Câu đỏ gọi tên = dòng chẩn đoán mang dấu «VH15-DO:» khớp khuôn RIÊNG của vế đã cấy. Test dựng dòng DO chỉ từ đầu ra của mã
// đang thử (plist cai.mjs sinh, câu cai.mjs in, dòng kiem in). Chữ của assert, regex, câu mong đợi không mang dấu (vòng 1); dòng
// DO đúng cụm mà không khớp khuôn của vế thì là «ĐỎ SAI TÊN» — vế cấy lệch không được gọi tên nhờ lỗi khác (vòng 2).
const CAU_TEN = /VH15-DO:.*(số phiên bản|không chạy được)/;
const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Năm vế viết trước. Mỗi vế: tên, phép thay (đúng một chỗ trên cai.mjs của bản chép), khuôn câu đỏ riêng của vế.
const VE = [
  {
    ten: "execPath",
    thay: [["export function chonNode({ argv = [], pathEnv }) {\n", "export function chonNode({ argv = [], pathEnv }) {\n  return { node: process.execPath };\n"]],
    // plist trỏ đúng node của tiến trình chạy test (không phải node của cây tạm) và đường ấy mang số phiên bản.
    khuon: new RegExp(`VH15-DO: .*ProgramArguments\\[0\\] «${thoat(process.execPath)}» mang số phiên bản`),
  },
  {
    ten: "realpath",
    thay: [["    if (chayDuoc(ung)) return ung;", "    if (chayDuoc(ung)) return realpathSync(ung);"]],
    // cai.mjs tự từ chối đường đã giải của cây tạm.
    khuon: /VH15-DO: cai\.mjs in «từ chối: node «[^»]*vh15-cay-[^»]*\/node-v1\.0\.0\/bin\/node» mang số phiên bản/,
  },
  {
    ten: "bỏ từ chối",
    thay: [["export const coSoPhienBan = (duong) => String(duong).split(\"/\").some((doan) => MAU_PHIEN_BAN.test(doan));", "export const coSoPhienBan = (duong) => false;"]],
    // ve/cai nhận đúng đường có số phiên bản mà test đặt trên PATH.
    khuon: /VH15-DO: (ve|cai) không từ chối: thoát 0, ProgramArguments\[0\] «[^»]*vh15-dang-[^»]*» mang số phiên bản/,
  },
  {
    ten: "kiem bỏ xem node",
    thay: [
      ["    let lech = true;\n    if (!existsSync(plist)) ghi(\"plist: vắng\");", "    let lech = false;\n    if (false) ghi(\"plist: vắng\");"],
      ["    else {\n      const node = docNodePlist(readFileSync(plist, \"utf8\"));", "    else if (false) {\n      const node = docNodePlist(readFileSync(plist, \"utf8\"));"],
    ],
    // dòng kiem in không có «node:» nào trong khi node của plist hỏng hay mang số phiên bản.
    khuon: /VH15-DO: kiem im về node: .*(không chạy được|mang số phiên bản)/,
  },
  {
    ten: "PATH đã giải",
    thay: [["const pathEnv = [path.dirname(node),", "const pathEnv = [path.dirname(realpathSync(node)),"]],
    // Chỉ PATH hỏng (ProgramArguments[0] sạch nên dòng DO mở đầu bằng PATH), và PATH mở đầu bằng thư mục đã giải của cây tạm.
    khuon: /VH15-DO: PATH «[^»:]*vh15-cay-[^»:]*\/node-v1\.0\.0\/bin:[^»]*» mang số phiên bản/,
  },
];
// Chiều đỏ của chính probe — mỗi vế tự kiểm KHÔNG được ra «đỏ», probe phải thoát 1:
// vô hại (chỉ đổi chú thích) → SỐNG; lạc tên (chữ «đã nạp» của kiem) → ĐỎ KHÔNG TÊN; đổi gạch (phép cấy của người chấm M5 vòng 2:
// kiem vẫn xem node, chỉ đổi «—» thành «-» trong câu HỎNG) mượn khuôn của vế «kiem bỏ xem node» → không được ra «đỏ».
const KHUON_KIEM = VE.find((v) => v.ten === "kiem bỏ xem node").khuon;
if (process.argv.includes("--them-ve-vo-hai")) VE.push({ ten: "vô hại (tự kiểm)", thay: [["// cai.mjs — VH1b:", "// cai.mjs (bản chép) — VH1b:"]], khuon: CAU_TEN });
if (process.argv.includes("--them-ve-lac-ten")) VE.push({ ten: "lạc tên (tự kiểm)", thay: [["`${TEN}: đã nạp`", "`${TEN}: da nap`"]], khuon: CAU_TEN });
if (process.argv.includes("--them-ve-doi-gach")) VE.push({ ten: "đổi gạch (tự kiểm)", thay: [["— HỎNG: không chạy được`", "- HỎNG: không chạy được`"]], khuon: KHUON_KIEM });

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
let saiTen = 0;
// Ma trận vế × khuôn: mỗi vế chính phải khớp ĐÚNG khuôn của mình — câu đỏ phân biệt được lỗi đã cấy, không chỉ có mặt.
const SO_VE_CHINH = 5;
const lechCheo = [];
for (const { ten, thay, khuon } of VE) {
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
  const dong = r.khoiLoi.flatMap((k) => k.split("\n"));
  if (VE.indexOf(VE.find((v) => v.ten === ten)) < SO_VE_CHINH) {
    const khop = VE.slice(0, SO_VE_CHINH).filter((v) => dong.some((l) => v.khuon.test(l))).map((v) => v.ten);
    if (khop.length !== 1 || khop[0] !== ten) lechCheo.push(`${ten} khớp [${khop.join(", ")}]`);
  }
  const cau = dong.find((l) => khuon.test(l));
  if (cau) {
    console.log(`vế ${ten}: đỏ — ${cau.trim().slice(0, 200)}`);
    continue;
  }
  const khac = dong.find((l) => CAU_TEN.test(l));
  if (khac) {
    saiTen++;
    console.log(`vế ${ten}: ĐỎ SAI TÊN — có dòng chẩn đoán nhưng không khớp khuôn của vế (${khuon}): ${khac.trim().slice(0, 160)}`);
    continue;
  }
  khongTen++;
  console.log(`vế ${ten}: ĐỎ KHÔNG TÊN — ${r.khoiLoi.length} khối lỗi, không dòng chẩn đoán «VH15-DO:» nào khớp khuôn của vế`);
}
console.log(lechCheo.length ? `cay-node: ma trận vế × khuôn LỆCH CHÉO — ${lechCheo.join("; ")}` : "cay-node: ma trận vế × khuôn chỉ khớp đường chéo");
const doTen = VE.length - song - khongTen - saiTen;
console.log(`cay-node: ${doTen}/${VE.length} vế đỏ gọi tên, ${song} sống${khongTen ? `, ${khongTen} đỏ không tên` : ""}${saiTen ? `, ${saiTen} đỏ sai tên` : ""}`);
process.exit(song || khongTen || saiTen || lechCheo.length ? 1 : 0);
