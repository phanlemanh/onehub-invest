// tong-hop-nguoi-doi-chieu.test.mjs — hồ sơ tong-hop-theo-nguoi (NG1) AC-9: phần THUẦN của đối chiếu toàn DB (không kết nối DB).
//   node --test pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs
// Giữ: đột biến --thu-pha cắt đúng bước đệ quy chuỗi gộp; danh sách cột so suy từ COT_STATS và khớp tên cột của đếm độc lập
// (probes/dem-doc-lap.sql); luật kết luận xanh/đỏ (lệch, thiếu, neo số người cuối, tỉ lệ nối 99,5 %, trần 60 s, thu-pha phải đỏ);
// cờ CLI sai thì thoát 2 trước khi kết nối. Phần cần DB (FULL JOIN trên fixture, --bang) ở tong-hop-nguoi.itest.mjs ca NG1-AC-9/*.
// Mỗi phép đo một cặp: vật lành xanh, đột biến đỏ với thông điệp ghim.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  COT_STATS, COT_WEEKS, NGUONG_NOI, SQL_430_STATS, SQL_430_WEEKS, TRAN_GIAY, boChuoiGop, cotSoStats, docCo, ketLuan, tachCau,
} from "../lib/tong-hop-nguoi.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const LIB_TEP = join(ROOT, "pipeline/lib/tong-hop-nguoi.mjs");
const PROBE = tachCau(readFileSync(join(ROOT, "_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql"), "utf8"));
const BUOC = "SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'";

// ---- Đột biến --thu-pha ----
test("NG1-AC-9/thu-pha boChuoiGop cắt đúng bước đệ quy chuỗi gộp của cả hai câu 430, chỉ một chỗ", () => {
  for (const [ten, sql] of [["stats", SQL_430_STATS], ["weeks", SQL_430_WEEKS]]) {
    assert.equal(sql.split(BUOC).length, 2, `NG1-AC-9 tiền đề: câu ${ten} có đúng một bước đệ quy`);
    const pha = boChuoiGop(sql);
    assert.notEqual(pha, sql, `NG1-AC-9 thu-pha: câu ${ten} không đổi`);
    assert.equal(pha, sql.replace(BUOC, `${BUOC} AND false`), `NG1-AC-9 thu-pha: câu ${ten} đổi ngoài bước đệ quy`);
    assert.equal(pha.length - sql.length, " AND false".length, `NG1-AC-9 thu-pha: câu ${ten} đổi nhiều hơn một chỗ`);
  }
});

test("NG1-AC-9/do-thu-pha 430 viết lại bước đệ quy (hay lặp hai lần): boChuoiGop ném «đột biến lệch mã», không lặng lẽ chạy bản lành", () => {
  const vietLai = SQL_430_STATS.replace(BUOC, "SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON ch.party_key = p.merged_into WHERE p.status = 'merged'");
  assert.throws(() => boChuoiGop(vietLai), /có 0 lần .* đột biến lệch mã/);
  assert.throws(() => boChuoiGop(`${SQL_430_STATS}\n-- ${BUOC}`), /có 2 lần .* đột biến lệch mã/);
});

// ---- Cột so ----
/** Tên cột ở danh sách SELECT cuối của một câu đếm độc lập. */
function cotCuoi(sql) {
  const i = sql.lastIndexOf("\nSELECT ");
  const j = sql.indexOf("\n  FROM ", i);
  assert.ok(i >= 0 && j > i, "NG1-AC-9 tiền đề: không tìm thấy SELECT cuối của đếm độc lập");
  return sql.slice(i, j);
}
const thieuCot = (sql, cot) => cot.filter((x) => !new RegExp(`\\b${x}\\b`).test(cotCuoi(sql)));
const COT_CAN_STATS = [...COT_STATS.filter((x) => x !== "potential_evidence"), "hoat_dong", "lien_he"];

test("NG1-AC-9/cot so mọi cột COT_STATS trừ khoá và evidence, thành phần evidence, numeric sau round 3; đếm độc lập có đủ cột", () => {
  const ten = cotSoStats().map(([t]) => t);
  const mong = COT_STATS.filter((x) => x !== "party_key" && x !== "potential_evidence");
  for (const x of mong) assert.ok(ten.includes(x), `NG1-AC-9 cột so thiếu ${x}`);
  for (const x of ["khung", "hoat_dong", "lien_he", "n_offers_new_30d", "active_weeks_13", "contact_level"]) {
    assert.ok(ten.includes(`potential_evidence.${x}`), `NG1-AC-9 cột so thiếu potential_evidence.${x}`);
  }
  assert.equal(new Set(ten).size, ten.length, "NG1-AC-9 cột so lặp tên");
  assert.ok(!ten.includes("as_of"), "NG1-AC-9 câu 430 không có as_of để so");
  assert.ok(cotSoStats({ bang: true }).some(([t, bt]) => t === "as_of" && bt.includes("$1::date")), "NG1-AC-9 --bang phải so as_of với $1");
  for (const [t, bt] of cotSoStats()) {
    if (/price_p\d\d$|potential_score$/.test(t)) assert.match(bt, /round\(a\.\w+::numeric, 3\) IS DISTINCT FROM round\(b\.\w+::numeric, 3\)/, `NG1-AC-9 ${t} chưa round 3`);
    else assert.match(bt, /IS DISTINCT FROM/, `NG1-AC-9 ${t} so bằng = (NULL nuốt lệch)`);
  }
  assert.deepEqual(thieuCot(PROBE.nguoi, COT_CAN_STATS), [], "NG1-AC-9 đếm độc lập thiếu cột");
  assert.deepEqual(thieuCot(PROBE.tuan, COT_WEEKS), [], "NG1-AC-9 đếm độc lập (tuần) thiếu cột");
});

test("NG1-AC-9/do-cot thêm cột vào COT_STATS thì phép so tự có cột ấy; đếm độc lập bị cắt cột thì đỏ nêu cột", () => {
  assert.ok(cotSoStats({ cot: [...COT_STATS, "n_cot_moi"] }).some(([t]) => t === "n_cot_moi"), "NG1-AC-9 cột so viết tay, không theo COT_STATS");
  const cat = PROBE.nguoi.replace("       active_weeks_13, contact_level,", "       contact_level,");
  assert.notEqual(cat, PROBE.nguoi, "NG1-AC-9 đột biến lệch mã: dòng cột của đếm độc lập đã đổi");
  assert.deepEqual(thieuCot(cat, COT_CAN_STATS), ["active_weeks_13"]);
});

// ---- Kết luận ----
const XANH = Object.freeze({ lech: {}, thieu: 0, dong: 53_336, nguoiCuoi: 53_336, tiLeNoi: 1, giay: 12.5 });

test("NG1-AC-9/ket-luan lượt lành 0 lệch, đủ dòng, nối 100 %, dưới 60 s: xanh; đúng ngưỡng 99,5 % và 60 s vẫn xanh", () => {
  assert.deepEqual(ketLuan(XANH), []);
  assert.deepEqual(ketLuan({ ...XANH, tiLeNoi: NGUONG_NOI, giay: TRAN_GIAY }), []);
  assert.deepEqual(ketLuan({ ...XANH, lech: { n_offers_active: 0 } }), [], "NG1-AC-9 cột đếm 0 không là lệch");
});

test("NG1-AC-9/do-ket-luan mỗi cách hỏng đỏ với lý do ghim", () => {
  assert.deepEqual(ketLuan({ ...XANH, lech: { n_offers_active: 3, "weeks.n_new_sale": 1 } }), ["lệch n_offers_active=3", "lệch weeks.n_new_sale=1"]);
  assert.deepEqual(ketLuan({ ...XANH, thieu: 2 }), ["thiếu 2 dòng ở một phía"]);
  assert.deepEqual(ketLuan({ ...XANH, dong: 53_335 }), ["số dòng 53335 khác số người cuối 53336"]);
  assert.match(ketLuan({ ...XANH, tiLeNoi: 0.9949 }).join(), /tỉ lệ khoá vai nối tin 99\.490 % dưới 99,5 %/);
  assert.match(ketLuan({ ...XANH, tiLeNoi: null }).join(), /không có khoá vai sống nào/);
  assert.match(ketLuan({ ...XANH, giay: 60.2 }).join(), /chạy 60\.2 s quá 60 s/);
});

test("NG1-AC-9/thu-pha-ket-luan lượt phá có lệch hay thiếu: đạt; lượt phá 0 lệch 0 thiếu: đỏ «thước mù»", () => {
  assert.deepEqual(ketLuan({ ...XANH, lech: { n_offers_active: 120, contact_level: 9 } }, { thuPha: true }), []);
  assert.deepEqual(ketLuan({ ...XANH, thieu: 4 }, { thuPha: true }), []);
  assert.match(ketLuan(XANH, { thuPha: true }).join(), /thu-pha: 430 bỏ chuỗi gộp mà 0 ô lệch.*thước mù/);
});

// ---- Cờ CLI ----
test("NG1-AC-9/co cờ hợp lệ: --doi-chieu [--bang] [--thu-pha] [--as-of]; --thu giữ như cũ", () => {
  assert.deepEqual(docCo(["--doi-chieu", "--thu-pha"]), { thu: false, doiChieu: true, bang: false, thuPha: true, asOf: undefined });
  assert.deepEqual(docCo(["--doi-chieu", "--bang", "--as-of", "2026-12-01"]),
    { thu: false, doiChieu: true, bang: true, thuPha: false, asOf: "2026-12-01" });
  assert.deepEqual(docCo(["--thu", "--as-of", "2026-11-25"]), { thu: true, doiChieu: false, bang: false, thuPha: false, asOf: "2026-11-25" });
});

test("NG1-AC-9/do-co cờ sai: báo lỗi; CLI thoát 2 trước khi kết nối DB", () => {
  assert.match(docCo(["--bang"]).loi, /chỉ đi cùng --doi-chieu/);
  assert.match(docCo(["--thu-pha"]).loi, /chỉ đi cùng --doi-chieu/);
  assert.match(docCo(["--thu", "--doi-chieu"]).loi, /không đi cùng nhau/);
  assert.match(docCo(["--doi-chieu", "--as-of", "01/12/2026"]).loi, /YYYY-MM-DD/);
  assert.match(docCo(["--doi-chieu", "--as-of"]).loi, /thiếu ngày/);
  assert.match(docCo(["--la"]).loi, /cờ lạ --la/);
  // Địa chỉ DB không tới được: nếu CLI lỡ kết nối thì lỗi kết nối thoát 1, không phải 2.
  const env = { ...process.env, DATABASE_URL: "postgres://khong:khong@127.0.0.1:1/khong" };
  for (const co of [["--bang"], ["--doi-chieu", "--thu"], ["--doi-chieu", "--as-of", "x"]]) {
    const r = spawnSync(process.execPath, [LIB_TEP, ...co], { env, encoding: "utf8" });
    assert.equal(r.status, 2, `NG1-AC-9 CLI ${co.join(" ")} thoát ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /^tong-hop-nguoi: /m);
  }
});
