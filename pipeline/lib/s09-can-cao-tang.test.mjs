// DA43 nap-s09-can-cao-tang-vao-danh-ba — AC-3, E3: ma trận viết trước, khuôn lấy từ gói 2 thật (đếm 26/11, thiết kế §0.3).
// Mỗi ô một assert giá trị trả về; chiều đỏ chạy hai đột biến trên bản sao tệp hàm.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { gomDauVaoCan, tachMaCanS09, khoaCan } from "./s09-can-cao-tang.mjs";
import { bangCon, chonMau, chuanTang, dangMa, khuon, oMau, soS09Tho, soS16Tho, xetCap } from "./s09-can-cao-tang-mau.mjs";

const TEP = fileURLToPath(new URL("./s09-can-cao-tang.mjs", import.meta.url));

/** [tên ô, code, tầng của item, kỳ vọng]. Toà không có trong đầu vào: hàm không đọc toà từ mã (toà là của item). */
export const MA_TRAN = [
  ["mã chuẩn", "A14A1.02.01", "02", { ok: true, tang: "2", so: "1", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["toà có dấu chấm", "A1.1.05.03", "05", { ok: true, tang: "5", so: "3", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["toà viết tắt", "AQL1.04.11", "04", { ok: true, tang: "4", so: "11", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["hai đoạn có gạch", "AK1-015.21", "15", { ok: true, tang: "15", so: "21", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["hai đoạn trần", "04.01", "04", { ok: true, tang: "4", so: "1", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["dấu tách gạch dưới", "T1-2_2", "2", { ok: true, tang: "2", so: "2", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["tầng có chữ", "A14A1.12A.03", "12A", { ok: true, tang: "12A", so: "3", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["số căn có số 0 đầu", "05.007", "5", { ok: true, tang: "5", so: "7", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["mã ghi tầng khác tầng item", "A14A1.12A.01", "02", { ok: true, tang: "12A", so: "1", tangTuMa: true, lechItem: true, ngoaiKhuon: false }],
  ["mã không có đoạn tầng", "T1.05", "7", { ok: true, tang: "7", so: "5", tangTuMa: false, lechItem: false, ngoaiKhuon: false }],
  ["số căn có chữ", "A-09.B5", "09", { ok: true, tang: "9", so: "B5", tangTuMa: true, lechItem: false, ngoaiKhuon: false }],
  ["mã không có dấu tách", "A905", "9", { ok: false, lyDo: "khong-dau-tach" }],
  ["số căn rỗng", "A.05.", "5", { ok: false, lyDo: "so-rong" }],
  ["tầng ngoài khuôn", "1+2.05", "1+2", { ok: true, tang: "1+2", so: "5", tangTuMa: false, lechItem: false, ngoaiKhuon: true }],
];

for (const [ten, code, tangItem, mong] of MA_TRAN) {
  test(`AC-3 ô «${ten}»: ${code} (tầng item ${tangItem})`, () => {
    assert.deepEqual(tachMaCanS09(code, { tangItem }), mong, `ô «${ten}»`);
  });
}

// Chỗ chọn giữa hai trường là gomDauVaoCan (dòng view mang `ma` và `ten`), không phải hàm tách: đưa dữ liệu lệch vào đó (vòng 2 t21).
const TANG_LECH = [{ toa_id: "T", du_an_id: "D", tang_id: "f5", trang_thai: "tot" }];
const CAN_LECH = [{ can_id: "c1", ma: "A.05.02", ten: "A.05.09" }, { can_id: "c2", ma: "A.05.03", ten: "A.05.03" }, { can_id: "c3", ma: "A.05.04", ten: null }]
  .map((r) => ({ du_an_id: "D", toa_id: "T", tang_id: "f5", tang_ten: "5", ...r }));
const docLech = (f) => { const { toa, dem } = f(TANG_LECH, CAN_LECH); return { so: toa.get("T").can.map((c) => c.tach.so), dem: dem.code_khac_name }; };
test("AC-3 «code» khác «name»: tách theo code và đếm", () => {
  assert.deepEqual(docLech(gomDauVaoCan), { so: ["2", "3", "4"], dem: 2 });
});
test("AC-3 chiều đỏ: tách theo name thay vì code, hay bỏ bộ đếm, thì ca «code khác name» đỏ", async () => {
  const theoTen = await banSao("tachMaCanS09(r.ma, {", "tachMaCanS09(r.ten ?? r.ma, {");
  assert.deepEqual(docLech(theoTen.gomDauVaoCan).so, ["9", "3", "4"], "đột biến r.ma → r.ten phải đổi số căn");
  const boDem = await banSao('if ((r.ma ?? "") !== (r.ten ?? "")) dem.code_khac_name++;', "");
  assert.equal(docLech(boDem.gomDauVaoCan).dem, 0, "đột biến bỏ bộ đếm phải ra 0");
});

test("khoaCan ghép toà, tầng, số căn", () => {
  assert.equal(khoaCan("bld_1", "12A", "3"), "bld_1|12A|3");
});

/** Bản sao tệp hàm với một chỗ thay. */
async function banSao(tim, thay) {
  const goc = readFileSync(TEP, "utf8");
  assert.ok(goc.includes(tim), `đột biến không tìm thấy chuỗi: ${tim}`);
  const dir = mkdtempSync(join(tmpdir(), "s09-can-dot-bien-"));
  try {
    const tep = join(dir, "s09-can-cao-tang.mjs");
    writeFileSync(tep, goc.replace(tim, thay));
    return await import(pathToFileURL(tep).href);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Chạy lại ma trận trên bản sao tệp hàm đã đột biến; trả tên các ô đỏ. */
async function oDoSauDotBien(tim, thay) {
  const goc = readFileSync(TEP, "utf8");
  assert.ok(goc.includes(tim), `đột biến không tìm thấy chuỗi: ${tim}`);
  const dir = mkdtempSync(join(tmpdir(), "s09-can-dot-bien-"));
  try {
    const tep = join(dir, "s09-can-cao-tang.mjs");
    writeFileSync(tep, goc.replace(tim, thay));
    const { tachMaCanS09: f } = await import(pathToFileURL(tep).href);
    return MA_TRAN.filter(([, code, tangItem, mong]) => {
      try { assert.deepEqual(f(code, { tangItem }), mong); return false; } catch { return true; }
    }).map(([ten]) => ten);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("chiều đỏ: tách ở dấu tách ĐẦU thay vì cuối → ô «toà có dấu chấm» đỏ", async () => {
  const do_ = await oDoSauDotBien("/* DOT-BIEN:dau-tach */ Math.max(s.lastIndexOf(\".\"), s.lastIndexOf(\"_\"))",
    "/* DOT-BIEN:dau-tach */ s.search(/[._]/)");
  assert.ok(do_.includes("toà có dấu chấm"), `ô đỏ: ${do_.join(", ")}`);
});

test("chiều đỏ: bỏ đọc tầng trong mã, luôn lấy tầng của item → ô «mã ghi tầng khác tầng item» đỏ", async () => {
  const do_ = await oDoSauDotBien("/* DOT-BIEN:tang-tu-ma */ TANG.test(doan)", "/* DOT-BIEN:tang-tu-ma */ false");
  assert.ok(do_.includes("mã ghi tầng khác tầng item"), `ô đỏ: ${do_.join(", ")}`);
});

// ---- Bàn đo E10 (mẫu năm khuôn): số căn phía S16 lấy từ trường thô, không qua tachMa (vòng 2 t12) ----

const CAP = (ma, ma16, toa16, tang16, tang_ten = tang16) => ({ ma, ma16: `du-an-x/${ma16}`, toa16, tang16, tang_ten });
test("AC-10 số căn S16 từ mã, tên toà và tầng thô — sáu dạng mã", () => {
  for (const [ma16, toa16, tang16, mong] of [
    ["SA11205", "SA1", "12", "5"], ["SA1.12.05", "SA1", "12", "5"], ["A01-05-07", "A01", "5", "7"], ["S1.020512A", "S1.02", "5", "12A"],
    ["SA112.05", "SA1", "12", "5"], ["A.12A.03", "A", "12A", "3"], ["A.12.05", "A", null, "5"], ["SA11205", "SA1", null, null],
    ["B11205", "SA1", "12", null], ["SA1", "SA1", "12", null],
  ]) assert.equal(soS16Tho({ ma16: `d/${ma16}`, toa16, tang16 }), mong, `${ma16} · ${toa16} · ${tang16}`);
});

test("AC-10 tachMa tách sai số căn: thước mới ra sai khớp, thước cũ (so với chính tachMa) vẫn xanh", () => {
  // Căn thật số 05. Bộ tách hỏng đọc ra trục 12 → bước căn khớp nó với căn S09 số 12.
  const r = CAP("SA1.12.12", "SA11205", "SA1", "12");
  const tachSai = () => ({ truc: "12" });
  const thuocCu = (x) => String(x.ma).split(/[._]/).at(-1) === tachSai(x.ma16).truc;
  assert.equal(thuocCu(r), true, "đối chứng: thước cũ không thấy lỗi");
  assert.equal(xetCap(r).sai, true, "sai khớp");
  assert.equal(xetCap(CAP("SA1.12.05", "SA11205", "SA1", "12")).sai, false);
});

test("AC-10 lệch tầng là sai khớp; thiếu tầng S16 không tính là đúng", () => {
  assert.equal(xetCap(CAP("SA1.12.05", "SA11205", "SA1", "12", "13")).sai, true);
  const x = xetCap(CAP("SA1.12.05", "SA1.12.05", "SA1", null, "12"));
  assert.deepEqual([x.du, x.thieuTang, x.tangDung], [false, true, null]);
});

test("AC-10 chuẩn hoá tầng: bỏ số 0 đầu, chữ hoa, khoảng trắng; không quy đổi gì khác", () => {
  for (const [a, b] of [["05", "5"], [" 5 ", "5"], ["12a", "12A"], ["08A", "8A"], ["10", "10"], ["k2", "K2"], ["g", "G"]]) assert.equal(chuanTang(a), chuanTang(b), `${a} = ${b}`);
  for (const [a, b] of [["12A", "12"], ["12A", "12B"], ["12A", "13"], ["G", "1"], ["G", "0"], ["9+10", "9"], ["K2", "2"], ["10", "1"]]) {
    assert.notEqual(chuanTang(a), chuanTang(b), `${a} ≠ ${b}`);
  }
});

test("AC-10 tầng S16 lệch là sai kể cả khi mã S16 hết tách được; tầng khớp mà không suy được số thì loại, không tính đúng", () => {
  const lech = xetCap(CAP("SA1.12.05", "SA11205", "SA1", "13", "12"));
  assert.deepEqual([lech.du, lech.sai], [true, true], "lệch tầng bị loại khỏi mẫu là giấu lỗi");
  const khongSo = xetCap(CAP("SA1.12.05", "B11205", "SA1", "12"));
  assert.deepEqual([khongSo.du, khongSo.thieuSo], [false, true]);
  assert.equal(xetCap(CAP("A.8A.03", "A08A03", "A", "8A")).sai, false);
});

test("AC-10 mẫu chỉ lấy cặp so được, đếm cặp bị loại trên toàn khuôn; khuôn thiếu in «không đủ cặp»", () => {
  const tot = CAP("SA1.12.05", "SA11205", "SA1", "12"), thieu = CAP("SA1.12.05", "SA1.12.05", "SA1", null, "12");
  const m = mauCua([...lap(50, thieu), ...lap(45, tot)]);
  assert.deepEqual([m.kq.ba_doan.tong, m.kq.ba_doan.so_duoc, m.kq.ba_doan.du, m.kq.ba_doan.thieu_tang], [95, 45, 40, 50]);
  const oIt = oMau(mauCua(lap(7, tot)), NG).find((o) => o.ten.includes("ba_doan"));
  assert.equal(oIt.thuc, "không đủ cặp (7 < 20)");
});

test("AC-10 chiều đỏ: 1/10 mẫu lệch tầng thì đỏ «sai khớp»; bỏ so tầng thì không bắt được", async () => {
  const tot = CAP("SA1.12.05", "SA11205", "SA1", "12"), lech = CAP("SA1.12.05", "SA11205", "SA1", "13", "12");
  const rows = Array.from({ length: 40 }, (_, i) => (i % 10 ? tot : lech));
  assert.deepEqual(doO(mauCua(rows)), ["sai khớp ba_doan"]);
  const tep = fileURLToPath(new URL("./s09-can-cao-tang-mau.mjs", import.meta.url));
  const goc = readFileSync(tep, "utf8"), tim = "/* DOT-BIEN:so-tang */ chuanTang(r.tang_ten) === chuanTang(r.tang16)";
  assert.ok(goc.includes(tim));
  const dir = mkdtempSync(join(tmpdir(), "s09-mau-"));
  try {
    writeFileSync(join(dir, "m.mjs"), goc.replace(tim, "true"));
    const m = await import(pathToFileURL(join(dir, "m.mjs")).href);
    const xau = m.oMau({ tong: 40, kq: m.chonMau(rows, () => "ba_doan", 40), quaTran: false }, NG).filter((o) => !o.ok).map((o) => o.ten.trim());
    assert.ok(!xau.includes("sai khớp ba_doan"), "đột biến phải làm thước mù");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

const NG = { toiThieu: 20, saiKhop: 0.01 };
const mauCua = (rows) => ({ tong: rows.length, kq: chonMau(rows, () => "ba_doan", 40), quaTran: false });
const doO = (m) => oMau(m, NG).filter((o) => !o.ok).map((o) => o.ten.trim());
const lap = (n, r) => Array.from({ length: n }, () => r);
test("AC-10 mẫu: rỗng, hay chỉ có cặp thiếu tầng, thì đỏ «có gì để so»; đủ 20 cặp thì xét", () => {
  const tot = CAP("SA1.12.05", "SA11205", "SA1", "12"), thieu = CAP("SA1.12.05", "SA1.12.05", "SA1", null, "12");
  assert.deepEqual(doO(mauCua([])), ["mẫu năm khuôn có gì để so"], "không có gì để so");
  assert.deepEqual(doO(mauCua(lap(40, thieu))), ["mẫu năm khuôn có gì để so"], "40 cặp thiếu tầng không phải 40 cặp đúng");
  assert.deepEqual(doO(mauCua(lap(19, tot))), ["mẫu năm khuôn có gì để so"]);
  assert.deepEqual(doO(mauCua(lap(20, tot))), []);
  assert.deepEqual(doO(mauCua([...lap(39, tot), CAP("SA1.12.06", "SA11205", "SA1", "12")])), ["sai khớp ba_doan"], "1/40 vượt 1%");
  assert.deepEqual(doO({ tong: null, kq: {}, quaTran: true }), ["mẫu năm khuôn đo được", "mẫu năm khuôn có gì để so"]);
});
test("AC-10 chiều đỏ: bỏ đòi có khuôn được xét thì mẫu rỗng lại đạt", async () => {
  const tep = fileURLToPath(new URL("./s09-can-cao-tang-mau.mjs", import.meta.url));
  const goc = readFileSync(tep, "utf8"), tim = "/* DOT-BIEN:mau-rong */ xet.length > 0";
  assert.ok(goc.includes(tim));
  const dir = mkdtempSync(join(tmpdir(), "s09-can-mau-"));
  try {
    writeFileSync(join(dir, "m.mjs"), goc.replace(tim, "true"));
    const m = await import(pathToFileURL(join(dir, "m.mjs")).href);
    assert.deepEqual(m.oMau(mauCua([]), NG).filter((o) => !o.ok), [], "đột biến phải cho mẫu rỗng đạt");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---- Hai thước sửa theo lời GS 03/12: tên toà có dấu chấm, mã không dấu tách ----
test("AC-10 khuôn: tên toà có dấu chấm vẫn là ba đoạn; tên khác là toà viết tắt; mã không dấu tách là «khác»", () => {
  for (const [ma, toa, mong] of [
    ["S2.17.05.12A", "S2.17", "ba_doan"], ["S2.17.05A.02", "S2.17", "ba_doan"], ["SA1.12.05", "SA1", "ba_doan"], ["S2.17.05.12", "S2.18", "toa_viet_tat"],
    ["A.12.05", "Toà A", "toa_viet_tat"], ["S2.1701S12", "S2.17", "khac"], ["12.05", "B1", "hai_doan_tran"], ["B1-12.05", "B1", "hai_doan_gach"], ["B1_12_05", "B1", "gach_duoi"],
  ]) assert.equal(khuon(ma, toa), mong, `${ma} · ${toa}`);
});

test("AC-10 số căn S09 của mã không dấu tách: trừ tên toà và tầng; không trừ được thì giữ cách cũ", () => {
  for (const [ma, toa_ten, tang_ten, mong] of [
    ["S2.1701S12", "S2.17", "1", "S12"], ["S2.170105", "S2.17", "01", "5"], ["S2.1712S5A", "S2.17", "12", "S5A"],
    ["S2.17.05.12A", "S2.17", "5", "12A"], ["SA1.12.05", "SA1", "12", "5"], ["S2.1701S12", "S2.18", "1", "1701S12"], ["S2.1701S12", "S2.17", "3", "1701S12"],
  ]) assert.equal(soS09Tho({ ma, toa_ten, tang_ten }), mong, `${ma} · ${toa_ten} · ${tang_ten}`);
  const r = { ma: "S2.1701S12", toa_ten: "S2.17", tang_ten: "1", ma16: "d/S2.1701S12", toa16: "S2.17", tang16: "1" };
  assert.equal(xetCap(r).sai, false, "mã hai bên giống hệt");
  assert.equal(xetCap({ ...r, ma16: "d/S2.1701S13" }).sai, true, "số khác nhau vẫn phải sai");
});

test("AC-10 bảng con đếm trên toàn cặp của từng dạng mã: 9 cặp chữ A sai không bị 300 cặp đúng che", () => {
  const dung = { ...CAP("S2.17.05.12", "S2.170512", "S2.17", "5"), toa_ten: "S2.17" };
  const saiA = { ...CAP("S2.17.05A.12", "S2.1705A12", "S2.17", "5A", "5"), toa_ten: "S2.17" };
  const b = bangCon([...lap(300, dung), ...lap(9, saiA)]);
  assert.deepEqual(b.map((d) => [d.dang, d.cap, d.so_duoc, d.sai]), [["ba_doan · A9.9.9.9", 300, 300, 0], ["ba_doan · A9.9.9A.9", 9, 9, 9]]);
  assert.equal(dangMa("S2.17.05.12A"), "A9.9.9.9A");
});

const voiDotBien = async (tim, thay, f) => {
  const tep = fileURLToPath(new URL("./s09-can-cao-tang-mau.mjs", import.meta.url));
  const goc = readFileSync(tep, "utf8");
  assert.ok(goc.includes(tim), tim);
  const dir = mkdtempSync(join(tmpdir(), "s09-mau-"));
  try { writeFileSync(join(dir, "m.mjs"), goc.replace(tim, thay)); await f(await import(pathToFileURL(join(dir, "m.mjs")).href)); } finally { rmSync(dir, { recursive: true, force: true }); }
};
test("AC-10 chiều đỏ: bỏ dấu chấm trong tên toà thì cặp ấy ra ngoài năm khuôn", async () => {
  await voiDotBien("/* DOT-BIEN:khuon-dau-cham */ /^([^-]+)", "/* DOT-BIEN:khuon-dau-cham */ /^([^.\\-]+)", (m) =>
    assert.equal(m.khuon("S2.17.05.12A", "S2.17"), "khac"));
});
test("AC-10 chiều đỏ: bỏ trừ tên toà thì mã giống hệt hai bên thành sai khớp", async () => {
  await voiDotBien("/* DOT-BIEN:so-khong-dau */ toa && s.startsWith(toa)", "false", (m) =>
    assert.equal(m.xetCap({ ma: "S2.1701S12", toa_ten: "S2.17", tang_ten: "1", ma16: "d/S2.1701S12", toa16: "S2.17", tang16: "1" }).sai, true));
});
