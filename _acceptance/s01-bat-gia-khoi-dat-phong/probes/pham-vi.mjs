#!/usr/bin/env node
// pham-vi.mjs — s01-bat-gia-khoi-dat-phong AC-11: tệp đổi so với điểm chung origin/main nằm trong ranh giới của lời giao
// (chỉ bộ thu chi tiết S01, tệp test mới, bốn fixture, thư mục hồ sơ, dòng executor của hồ sơ, hàng nối hồ sơ trong tệp
// lộ trình và hai tệp máy sinh từ hồ sơ; DATA-CONTRACT chỉ được thêm dòng); không migration, không plist/launchd, không
// checkpoint, không bản thu, không DB, không pipeline. Bộ thu giữ nguyên nhịp, số trang, tham số ngày; khuôn item chỉ
// thêm đúng MỘT khoá; schemaVersion 17 chỉ ở bộ thu chi tiết — bộ thu danh sách và hằng mặc định của lõi không đổi.
// Tự kiểm: năm tệp giả ngoài ranh giới phải bị coi là ngoài phạm vi (DATA-CONTRACT được phép vì điều phối đã trả lời).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { giaMotDem } from "../../../pipeline/lib/s01-gia.mjs";

const SLUG = "s01-bat-gia-khoi-dat-phong";
const TEN = ["air", "bnb"].join(""); // tên nguồn thật không viết nguyên văn trong tệp này
/** HỎI s02-2112-2 đã có lời trả lời (claudedp, 22/12/2026): thêm một khoá `payload.pdpBookIt` vào bản ghi căn,
 *  schemaVersion 17 chỉ cho bộ thu chi tiết S01. */
const DOI_HOP_DONG = true;
const KHOA_MOI = "pdpBookIt";
const BO_THU_DS = `collector/src/collectors/${TEN}-discovery.ts`;
const LOI_STORAGE = "collector/src/core/storage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const base = git("merge-base", "HEAD", "origin/main").trim();
const BO_THU = `collector/src/collectors/${TEN}-listing.ts`;
const TEP_TEST = "collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts";
/** Tệp test của vòng claudedp-0812-4: chỉ được đổi đúng hai khẳng định ghím bộ khoá payload của lối hàng đợi (cộng khoá mới). */
const TEP_TEST_CU = "collector/src/test/s01-hang-doi-id.test.ts";
/** Tệp test nối bộ thu với lệnh kiểm hợp đồng thu của BT3, và bảng khuôn của lệnh ấy (lấy main 23/12/2026). */
const TEP_TEST_HD = "collector/src/test/s01-hop-dong-thu.test.ts";
const BANG_KHUON = "collector/contract/hop-dong.mjs";
const FIXTURE = [
  "collector/src/test/fixtures/s01-khoi-dat-phong-gia.json",
  "collector/src/test/fixtures/s01-pdp-gia-cu.json",
  "collector/src/test/fixtures/s01-pdp-khong-gia.json",
  "collector/src/test/fixtures/s01-can-tuong-tu-gia.json",
];
const CHO_PHEP = [
  new RegExp(`^${BO_THU.replaceAll(".", "\\.")}$`, "u"),
  new RegExp(`^${TEP_TEST.replaceAll(".", "\\.")}$`, "u"),
  new RegExp(`^${TEP_TEST_CU.replaceAll(".", "\\.")}$`, "u"),
  new RegExp(`^${TEP_TEST_HD.replaceAll(".", "\\.")}$`, "u"),
  new RegExp(`^${BANG_KHUON.replaceAll(".", "\\.")}$`, "u"),
  ...FIXTURE.map((f) => new RegExp(`^${f.replaceAll(".", "\\.")}$`, "u")),
  new RegExp(`^_acceptance/${SLUG}/`, "u"),
  /^_acceptance\/config\.yaml$/u,
  /^docs\/plan\/lo-trinh\.json$/u,
  /^LO-TRINH\.html$/u,
  /^PRODUCT-MAP\.md$/u,
  ...(DOI_HOP_DONG ? [/^collector\/docs\/DATA-CONTRACT\.md$/u] : []),
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const doc = (p) => readFileSync(resolve(ROOT, p), "utf8");
const cu = (p) => git("show", `${base}:${p}`);
// Dòng đổi của một tệp so với điểm chung; bỏ hai dòng đầu «+++ b/…», «--- a/…» — dòng thêm bắt đầu bằng «+-» (gạch đầu
// dòng của markdown) vẫn là dòng đổi.
const dongDoi = (p) => git("diff", base, "--", p).split("\n").filter((l) => /^[+-]/u.test(l) && !/^\+\+\+ /u.test(l) && !/^--- /u.test(l));
const layKhoi = (s, tu, den) => {
  const i = s.indexOf(tu);
  if (i < 0) return null;
  const j = s.indexOf(den, i);
  return j < 0 ? null : s.slice(i, j + den.length);
};

console.log(`điểm chung với origin/main: ${base.slice(0, 9)} · hợp đồng đổi: ${DOI_HOP_DONG ? "có (điều phối đã trả lời HỎI s02-2112-2)" : "không"}`);

// ---- 1. danh sách tệp đổi (đã commit, chưa commit, và tệp mới chưa được theo dõi) ----
const doi = [
  ...new Set([
    ...git("diff", "--name-only", base, "HEAD").split("\n"),
    ...git("diff", "--name-only", "HEAD").split("\n"),
    ...git("ls-files", "--others", "--exclude-standard").split("\n"),
  ]),
].filter(Boolean);
// Hai tệp do lúc chấm sinh ra (sổ chạy, báo cáo bằng chứng) có mặt hay không tùy thời điểm chạy phép đo — không kể.
const VAT_CHAM = new RegExp(`^_acceptance/${SLUG}/(?:run-log\\.jsonl|evidence-report\\.md)$`, "u");
let vatCham = 0;
for (const f of doi) {
  if (VAT_CHAM.test(f)) {
    vatCham++;
    continue;
  }
  if (hopLe(f)) console.log(`ok ${f}`);
  else {
    console.log(`NGOAI PHAM VI ${f.replaceAll(TEN, "S01")}`);
    loi++;
  }
}
console.log(`vật hồ sơ do lúc chấm sinh ra (run-log.jsonl, evidence-report.md): ${vatCham} tệp có mặt, không kể`);
for (const f of [BO_THU, TEP_TEST, TEP_TEST_HD, BANG_KHUON, ...FIXTURE, "docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md"]) {
  if (!doi.includes(f)) {
    console.log(`THIẾU TỆP ĐỔI ${f.replaceAll(TEN, "S01")}`);
    loi++;
  }
}

// ---- 2. bộ thu: nhịp, số trang, tham số ngày giữ nguyên; khuôn item giữ nguyên ----
const moi = doc(BO_THU);
const banCu = cu(BO_THU);
const GIU_DONG = [
  "const defaultCi = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);",
  "const defaultCo = new Date(Date.now() + 32 * 864e5).toISOString().slice(0, 10);",
  "await page.goto(url, { waitUntil: \"domcontentloaded\", timeout: NAV_TIMEOUT });",
  "const NAV_TIMEOUT = 45_000;",
  "requestsPerSecond: 0.35,",
  "const DEFAULT_BATCH = 25;",
  "await rateLimit.take();",
  ".waitForResponse((r) => r.url().includes(\"StaysPdpSections\"), { timeout: 20_000 })",
  ".waitForResponse((r) => isCalendarResponseUrl(r.url()), { timeout: 25_000 })",
  "chromium.launch({ channel: \"chrome\", headless: false })",
];
const dem = (s, x) => s.split(x).length - 1;
/** Trọn dòng địa chỉ trang, tới hết `check_out` — so bằng nhau, không đếm đoạn đầu dòng (vòng 7: xoá tham số ngày vẫn qua). */
const dongUrl = (s) => s.match(/^\s*const url = `https:\/\/www\..*$/gmu) ?? [];
const urlDung = (s) => dongUrl(s).length === 1 && dongUrl(s)[0] === dongUrl(banCu)[0] && dongUrl(s)[0].includes("&check_in=${ci}&check_out=${co}`");
const lechGiuCua = (s) => [...GIU_DONG.filter((x) => dem(s, x) !== dem(banCu, x)), ...(urlDung(s) ? [] : ["địa chỉ trang"])];
const lechGiu = lechGiuCua(moi);
/** Các lời nạp trang kèm tham số cửa sổ ngày, theo thứ tự. */
const loiGoi = (s) => s.match(/await load\([^)]*\)/gu) ?? [];
const soLanGoi = (s) => loiGoi(s).length;
const itemMoi = layKhoi(moi, "const listingItem = (", "\n});\n");
const itemCu = layKhoi(banCu, "const listingItem = (", "\n});\n");
const khuonDung = DOI_HOP_DONG
  ? itemMoi !== null && itemMoi === itemCu.replace("    calendar: r.cal,\n", `    calendar: r.cal,\n    ${KHOA_MOI}: r.bookIt ?? null,\n`)
  : itemMoi !== null && itemMoi === itemCu;
const phaUrl = lechGiuCua(moi.replace("&check_in=${ci}&check_out=${co}", ""));
if (lechGiu.length === 0 && phaUrl.length === 1 && loiGoi(moi).join("|") === loiGoi(banCu).join("|"))
  console.log(`bộ thu giữ ${GIU_DONG.length + 1} dòng nhịp/số trang/tham số ngày và ${soLanGoi(moi)} chỗ nạp trang kèm cửa sổ ngày như bản cũ (bản phá xoá check_in, check_out: bị bắt)`);
else {
  console.log(`BỘ THU ĐỔI NHỊP, SỐ TRANG HAY THAM SỐ NGÀY (${lechGiu.length} dòng lệch; chỗ nạp trang ${soLanGoi(banCu)} → ${soLanGoi(moi)})`);
  loi++;
}
if (khuonDung) console.log(DOI_HOP_DONG ? `khuôn item: chỉ thêm đúng một khoá payload.${KHOA_MOI} (null khi phản hồi không tới)` : "khuôn item giữ nguyên như bản cũ (không thêm khoá nào)");
else {
  console.log(`KHUÔN ITEM ĐỔI (${DOI_HOP_DONG ? "không phải chỉ thêm một khoá" : "không được đổi khi chưa có lời trả lời HỎI"})`);
  loi++;
}
if (DOI_HOP_DONG) {
  const d = dongDoi("collector/docs/DATA-CONTRACT.md");
  if (d.length && d.every((l) => l.startsWith("+")) && d.some((l) => l.includes(KHOA_MOI)) && d.some((l) => l.includes("schemaVersion 17")))
    console.log(`DATA-CONTRACT: chỉ thêm ${d.length} dòng, nêu khoá ${KHOA_MOI} và schemaVersion 17`);
  else {
    console.log("DATA-CONTRACT ĐỔI SAI (có dòng bị bỏ, hoặc không nêu khoá mới)");
    loi++;
  }
} else if (doi.includes("collector/docs/DATA-CONTRACT.md")) {
  console.log("DATA-CONTRACT ĐỔI KHI CHƯA CÓ LỜI TRẢ LỜI HỎI");
  loi++;
} else console.log("DATA-CONTRACT không đổi");
// Luật đọc giá trong tài liệu (AC-12): ba câu của luật, và ví dụ bằng số phải ra đúng kết quả của bộ đọc giá đang chạy.
{
  const phang = (s) => s.replace(/\s+/gu, " ");
  /** Lỗi của mục S01 v17 trong một bản tài liệu; mảng rỗng là đúng. */
  const loiLuatGia = (tl) => {
    const s = phang(layKhoi(tl, "## Nguồn S01 — bộ thu chi tiết: bản ghi căn (v17", "**Bên nạp phải chấp nhận") ?? "");
    const g = [];
    if (!s.includes("`pdpBookIt.data.node.pdpPresentation.bookIt.structuredDisplayPrice.primaryLine` mang giá **TỔNG cho số đêm của cửa sổ đã hỏi**, không phải giá một đêm")) g.push("không nói giá là tổng");
    if (!s.includes("Giá một đêm = tổng sau giảm chia cho số đêm ở `qualifier`")) g.push("không nói cách ra giá một đêm");
    if (!s.includes("**Không dùng đơn giá in sẵn** «N đêm x P»")) g.push("không cấm đơn giá in sẵn");
    const vd = s.match(/Ví dụ: tổng «([^»]+)» với nhãn «([^»]+)» → (\d+) đồng một đêm/u);
    if (!vd) g.push("không có ví dụ bằng số");
    else {
      const primaryLine = { price: vd[1], qualifier: vd[2] };
      const kq = giaMotDem({ pdpBookIt: { data: { node: { pdpPresentation: { bookIt: { structuredDisplayPrice: { primaryLine } } } } } } });
      if (kq.gia !== Number(vd[3])) g.push(`ví dụ ghi ${vd[3]}, bộ đọc giá ra ${kq.gia}`);
    }
    return g;
  };
  const tl = doc("collector/docs/DATA-CONTRACT.md");
  const g = loiLuatGia(tl);
  const PHA = [
    ["gọi tổng là giá một đêm", "mang giá **TỔNG cho số đêm của\n   cửa sổ đã hỏi**, không phải giá một đêm", "mang giá **một đêm**"],
    ["bỏ phép chia", "Giá một đêm = tổng sau giảm chia cho số đêm ở `qualifier`", "Giá một đêm = tổng sau giảm"],
    ["cho dùng đơn giá in sẵn", "**Không dùng đơn giá in sẵn**", "**Được dùng đơn giá in sẵn**"],
    ["ví dụ sai số", "→ 1515491 đồng một đêm", "→ 3030982 đồng một đêm"],
  ];
  const song = PHA.filter(([, a, b]) => tl.split(a).length !== 2 || loiLuatGia(tl.replace(a, b)).length !== 1).map(([ten]) => ten);
  if (g.length === 0 && song.length === 0) console.log(`DATA-CONTRACT, luật đọc giá: tổng theo số đêm, chia ra giá một đêm, cấm đơn giá in sẵn; ví dụ bằng số khớp bộ đọc giá đang chạy (${PHA.length} bản phá tài liệu đều bị bắt)`);
  else {
    console.log(`LUẬT ĐỌC GIÁ TRONG DATA-CONTRACT SAI (${[...g, ...song.map((x) => `bản phá sống: ${x}`)].join("; ")})`);
    loi++;
  }
}
// schemaVersion 17: khai đúng một lần ở bộ thu chi tiết; bộ thu danh sách và hằng mặc định của lõi không đổi
const soKhai = dem(moi, "  schemaVersion: 17,\n");
const hangLoiDoi = dongDoi(LOI_STORAGE);
const danhSachDoi = dongDoi(BO_THU_DS);
if (soKhai === (DOI_HOP_DONG ? 1 : 0) && hangLoiDoi.length === 0 && danhSachDoi.length === 0)
  console.log(`schemaVersion: bộ thu chi tiết khai 17 đúng ${soKhai} chỗ; bộ thu danh sách S01 và hằng mặc định của lõi không đổi`);
else {
  console.log(`SCHEMAVERSION SAI (bộ thu chi tiết khai ${soKhai} chỗ; hằng lõi đổi ${hangLoiDoi.length} dòng; bộ thu danh sách đổi ${danhSachDoi.length} dòng)`);
  loi++;
}

// ---- 2b. tệp test cũ: chỉ hai khẳng định ghím bộ khoá payload của lối hàng đợi cộng khoá mới, không đổi gì khác ----
{
  const d = dongDoi(TEP_TEST_CU);
  const them = d.filter((l) => l.startsWith("+"));
  const bo = d.filter((l) => l.startsWith("-"));
  const dung = d.length === 8 && them.length === 4 && bo.length === 4 && them.every((l) => l.includes(KHOA_MOI)) && bo.every((l) => l.includes('"url", "deferredState", "pdpSections", "calendar"]') || l.includes("không có cờ phân loại"));
  if (dung) console.log(`tệp test cũ ${TEP_TEST_CU.split("/").pop()}: chỉ đổi hai khẳng định ghím bộ khoá payload của lối hàng đợi (cộng khoá ${KHOA_MOI})`);
  else {
    console.log(`TỆP TEST CŨ ĐỔI NHIỀU HƠN (${them.length} dòng thêm, ${bo.length} dòng bỏ)`);
    loi++;
  }
}

// ---- 2c. bảng khuôn của lệnh kiểm: chỉ một thay đổi — kiểu của deferredState của S01 thêm null (kèm một dòng chú thích) ----
{
  const DOI_KHUON = [
    '-        "object": ["deferredState"],',
    '-        "object|null": ["calendar", "pdpSections"],',
    '+        "object|null": ["calendar", "deferredState", "pdpSections"],',
  ];
  const d = dongDoi(BANG_KHUON).filter((l) => !/^\+\s*\/\/ /u.test(l));
  if (d.length === DOI_KHUON.length && DOI_KHUON.every((l) => d.includes(l))) console.log("bảng khuôn của lệnh kiểm: chỉ cho deferredState của S01 được null, không đổi gì khác");
  else {
    console.log(`BẢNG KHUÔN ĐỔI NHIỀU HƠN (${d.length} dòng)`);
    loi++;
  }
}

// ---- 3. fixture: JSON hợp lệ, không mã phiên/thông tin căn khác, không tên nguồn ----
const NHAY_CAM = /logging|trace|session|token|cookie|host|RGVtYW5k|U2VydGlv|http|airdna|airbnb/iu;
let fixtureOk = 0;
for (const f of FIXTURE) {
  if (!existsSync(resolve(ROOT, f))) continue;
  const s = doc(f);
  let hop = false;
  try {
    const j = JSON.parse(s);
    // Thân của một phản hồi API: có data.node hoặc data.presentation; chỉ giữ phần đã rút gọn.
    hop = Boolean(j?.data?.node || j?.data?.presentation);
    if (f.endsWith("can-tuong-tu-gia.json")) hop = hop && j.data.node.pdpPresentation.similarListings.every((x) => Object.keys(x).length === 2 && "__typename" in x && "price" in x);
    else hop = hop && !/similar/iu.test(s);
  } catch {
    hop = false;
  }
  const lot = [...new Set(s.match(NHAY_CAM) ?? [])];
  if (hop && lot.length === 0) fixtureOk++;
  else {
    console.log(`FIXTURE SAI ${f}${lot.length ? ` (còn chuỗi nhạy cảm: ${lot.join(", ")})` : ""}`);
    loi++;
  }
}
if (fixtureOk === FIXTURE.length) console.log(`bốn fixture: JSON hợp lệ, đã rút gọn, không mã phiên, không thông tin căn khác, không tên nguồn`);

// ---- 4. tệp test: tên nguồn thật chỉ ở đường dẫn import và tên đối tượng bộ thu ----
const conLai = [TEP_TEST, TEP_TEST_HD].map(doc).join("\n").replaceAll(`${TEN}Listing`, "").replaceAll(`${TEN}-listing.js`, "").replaceAll(`${TEN}Discovery`, "").replaceAll(`${TEN}-discovery.js`, "");
if (!new RegExp(TEN, "iu").test(conLai)) console.log("hai tệp test chỉ ghi tên nguồn ở đường dẫn import và tên đối tượng hai bộ thu (chi tiết, danh sách)");
else {
  console.log("TỆP TEST CHÉP TÊN NGUỒN");
  loi++;
}

// ---- 5. _acceptance/config.yaml: chỉ được thêm dòng executor của hồ sơ này ----
const cfg = dongDoi("_acceptance/config.yaml");
if (cfg.length && !cfg.every((l) => /^\+\s+s01_gia_[a-z_]+: "/u.test(l))) {
  console.log("CONFIG ĐỔI NGOÀI DÒNG EXECUTOR CỦA HỒ SƠ");
  loi++;
} else console.log(`_acceptance/config.yaml: ${cfg.length ? `chỉ thêm ${cfg.length} dòng executor s01_gia_*` : "không đổi"}`);

// ---- 6. docs/plan/lo-trinh.json: chỉ thêm đúng một hàng, mang slug của hồ sơ ----
const dongLoTrinh = dongDoi("docs/plan/lo-trinh.json");
const hang = JSON.parse(doc("docs/plan/lo-trinh.json")).hang.filter((h) => h && h.slug === SLUG);
const soTieuChi = (doc(`_acceptance/${SLUG}/contract.md`).match(/^- AC-\d+:/gmu) ?? []).length;
const hangDung = dongLoTrinh.length > 0 && dongLoTrinh.every((l) => l.startsWith("+")) && hang.length === 1 && hang[0].hang === "T2" && hang[0].tieu_chi === soTieuChi;
if (hangDung) console.log(`lộ trình: chỉ thêm một hàng mang slug hồ sơ, hạng T2, ${soTieuChi} tiêu chí bằng hợp đồng`);
else {
  console.log(`LỘ TRÌNH SAI (${hang.length} hàng mang slug; ${dongLoTrinh.filter((l) => l.startsWith("-")).length} dòng bị bỏ)`);
  loi++;
}

// ---- 7. khai báo eval: tệp evals.yaml phải là YAML một dòng chuẩn (mọi chuỗi nháy kép đóng đủ) và phủ đủ tiêu chí ----
// Bài học vòng 3: thiếu một dấu nháy đóng ở `expected` của E13 mà mọi bộ đọc dòng vẫn chạy — chỉ bộ đọc YAML thật mới văng.
{
  const g = [];
  const chu = doc(`_acceptance/${SLUG}/evals.yaml`);
  const dongY = chu.split("\n");
  dongY.forEach((l, i) => {
    // giá trị một dòng nháy kép: đúng HAI dấu nháy kép không thoát, cái sau cùng ở cuối dòng
    const m = l.match(/^\s+[A-Za-z_][A-Za-z0-9_-]*:\s*"(.*)$/u);
    if (!m) {
      if (/^\s+(?:expected|cmd|criterion|verifier):\s*"/u.test(l)) g.push(`dòng ${i + 1} mở nháy kép nhưng không đúng dạng «khoá: "…"»`);
      return;
    }
    const than = m[1];
    const nhay = (than.match(/(?<!\\)"/gu) ?? []).length;
    if (nhay !== 1 || !than.endsWith('"')) g.push(`dòng ${i + 1}: chuỗi nháy kép không đóng (có ${nhay + 1} dấu nháy, cuối dòng ${JSON.stringify(than.slice(-3))})`);
  });
  const soAC = (doc(`_acceptance/${SLUG}/contract.md`).match(/^- AC-\d+:/gmu) ?? []).map((x) => x.replace(/^- /u, "").replace(/:$/u, ""));
  const { parseEvals } = createRequire(import.meta.url)(resolve(ROOT, "lib", "eval-yaml.cjs"));
  const ev = parseEvals(chu, ["criterion", "executor", "cmd", "expected", "paths"], (x) => String(x).trim().replace(/^"|"$/gu, ""));
  const idDung = ev.length === 17 && ev.every((e, i) => e.id === `E${i + 1}`);
  const truongDung = ev.every((e) => /^AC-\d+$/u.test(e.criterion) && soAC.includes(e.criterion) && e.cmd.startsWith("config:executors.test.s01_gia_") && e.expected.length > 20 && e.paths.length > 0);
  const phu = soAC.every((ac) => ev.some((e) => e.criterion === ac));
  if (g.length === 0 && idDung && truongDung && phu) console.log(`khai báo eval: 17 eval đọc được, mọi chuỗi nháy kép đóng đủ, phủ đủ ${soAC.length}/${soAC.length} tiêu chí`);
  else {
    console.log(`Khai báo eval hỏng (${g.join("; ") || "cấu trúc"} · eval: ${ev.map((e) => e.id).join(",")} · tiêu chí chưa phủ: ${soAC.filter((ac) => !ev.some((e) => e.criterion === ac)).join(",") || "không"})`);
    loi++;
  }
}

// ---- tự kiểm ----
const ngoai = ["db/migrations/999_gia.sql", `collector/src/collectors/${TEN}-discovery.ts`, "pipeline/scripts/weekly-collect.sh", "docs/ROADMAP.md", "collector/docs/DATA-CONTRACT.md"];
const bat = ngoai.filter((f) => !hopLe(f));
const kiemDung = bat.length === ngoai.length - 1; // DATA-CONTRACT được phép
console.log(`tự kiểm: ${ngoai.length} tệp giả ngoài ranh giới → ${kiemDung ? `${bat.length} bị từ chối (đúng; DATA-CONTRACT được phép vì điều phối đã trả lời)` : "lọt (hỏng)"}`);
if (!kiemDung) {
  console.log("TỰ KIỂM HỎNG");
  loi++;
}
console.log(loi ? `PHAM-VI ĐỎ (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
