// do-mot-can-nha.test.mjs — thước DO2 (hồ sơ do-mot-can-nha, E1 E4 E5 E7 E8 E9 E12 E13). Mỗi ca chạy trong một giao dịch ROLLBACK
// trên lược đồ tạm (rang/fixture.mjs) của DB dùng một lần: bash _acceptance/do-mot-can-nha/rang/chay.sh pipeline.
// Mỗi ca có chiều đỏ: bộ kiểm của ca phải ném đúng thông điệp ghim khi chạy bản phá (đột biến dotBien) của chính mã.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { datLai, dungLuocDo, nhan, tin } from "../_acceptance/do-mot-can-nha/rang/fixture.mjs";
import {
  capNghiTach, chonMauDo2, doMotCanNha, dungTheCap, dungTheoMuc, ganDung, LAT_DO2, rutMau, tachGop, TRAN_MAU, treNgungRao,
} from "./do-mot-can-nha.mjs";
import { chayDo2, coGhi, doHangNgay } from "./do-hang-ngay.mjs";
import { chanLo, tuanIso } from "./lib/do-hang-ngay.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua rang/chay.sh pipeline (DB dùng một lần)" };
const D = "2026-12-24";
const VI_DU = ["offer_3cbed8a9ffbec502", "offer_33cd107365c787fc"];
const luiNgay = (ngay, d) => new Date(Date.parse(`${ngay}T00:00:00Z`) - d * 86400e3).toISOString().slice(0, 10);

async function trongThu(fn, { coPublic = false } = {}) {
  const c = new pg.Client({ connectionString: DB });
  await c.connect();
  try {
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
    if (!/^oneinvest_/.test(db)) throw new Error(`DB ${db} không phải DB thử oneinvest_* — dừng`);
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    datLai();
    await dungLuocDo(c, { coPublic });
    await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}
/** Chạy fn rồi lùi về trước nó (bản phá không để lại gì). */
async function thu(c, fn) {
  await c.query("SAVEPOINT thu");
  try { return await fn(); } finally { await c.query("ROLLBACK TO SAVEPOINT thu"); }
}
const theNgay = async (c, ngay) => (await c.query(
  "SELECT item_id, ref_id, draft FROM eval_label_items WHERE lat = $1 AND stratum = $2 ORDER BY item_id", [LAT_DO2, ngay])).rows;

// ---------------- DO2-AC-1 ----------------
function kiemMau(the, { lan2 } = {}) {
  const dem = (m) => the.filter((t) => t.draft?.muc === m).length;
  if (lan2 !== undefined && lan2 !== the.length) throw new Error("THE LAP");
  if (dem("can") > TRAN_MAU.can || dem("truc") > TRAN_MAU.truc || the.length > TRAN_MAU.tong) throw new Error("TRAN MUC");
  for (const t of the) if (t.draft?.hien !== "gan-can" || !t.draft?.cach_doc?.["gan-can"]?.o) throw new Error("NHAP SAI KHUON");
}
test("DO2-AC-1 rút mẫu soát tin–căn: 2 căn, 3 trục, 3 toà theo md5, chạy lại không thêm, không tin gắn thì 0", coDb, async () => {
  await trongThu(async (c) => {
    assert.equal((await rutMau(c, D, { write: true })).them, 0, "DB không tin gắn → 0 thẻ");
    const id = {};
    for (let i = 0; i < 3; i++) id[`can${i}`] = await tin(c, { muc: "can", toa: "OP1", truc: `0${i + 1}`, tang: `${10 + i}`, dt: 50 + i });
    for (let i = 0; i < 5; i++) id[`truc${i}`] = await tin(c, { muc: "truc", toa: "OP2", truc: `1${i}A`, dt: 60 + i });
    for (let i = 0; i < 6; i++) id[`toa${i}`] = await tin(c, { muc: "toa", toa: `T${i}`, dt: 70 + i });
    await tin(c, { muc: "toa", toa: "S6", nguon: "S06" }); // nguồn khác không vào mẫu
    const kq = await rutMau(c, D, { write: true });
    const the = await theNgay(c, D);
    assert.equal(the.length, 8);
    kiemMau(the, { lan2: 8 });
    const theoMuc = (m) => the.filter((t) => t.draft.muc === m);
    assert.deepEqual([theoMuc("can").length, theoMuc("truc").length, theoMuc("toa").length], [2, 3, 3]);
    // Thứ tự md5(offer_id || D) trong mỗi mức, đúng hàm chọn.
    const md5 = (x) => createHash("md5").update(x).digest("hex");
    const canKyVong = [0, 1, 2].map((i) => id[`can${i}`]).sort((a, b) => md5(a + D).localeCompare(md5(b + D))).slice(0, 2);
    assert.deepEqual(theoMuc("can").map((t) => t.draft.offer_id), canKyVong);
    for (const t of the) assert.equal(t.ref_id, `p_${t.draft.offer_id}`, "ref_id là bài đầu của tin");
    const mot = theoMuc("can")[0].draft.cach_doc["gan-can"].o;
    assert.equal(mot.building, "OP1");
    assert.match(mot.stack, /^0[123]$/);
    assert.match(mot.floor, /^1[012]$/);
    assert.equal(theoMuc("toa")[0].draft.cach_doc["gan-can"].o.stack, null, "ô không gắn là null");
    assert.equal(kq.them, 8);
    assert.equal((await rutMau(c, D, { write: true })).them, 0);
    assert.equal((await theNgay(c, D)).length, 8, "chạy lại ngày D không thêm thẻ");
    // Chiều đỏ.
    await thu(c, async () => {
      await c.query("DELETE FROM eval_label_items");
      await rutMau(c, D, { write: true, dotBien: "bo-tran-muc" });
      const x = await theNgay(c, D);
      assert.throws(() => kiemMau(x), /TRAN MUC/);
    });
    await thu(c, async () => {
      await rutMau(c, D, { write: true, dotBien: "lap-the" });
      const x = await theNgay(c, D);
      assert.throws(() => kiemMau(x, { lan2: 8 }), /THE LAP/);
    });
    await thu(c, async () => {
      await c.query("DELETE FROM eval_label_items");
      await rutMau(c, D, { write: true, dotBien: "nhap-thieu-hien" });
      const x = await theNgay(c, D);
      assert.throws(() => kiemMau(x), /NHAP SAI KHUON/);
    });
  });
});

test("DO2-AC-1 chọn mẫu thuần: căn ≤ 2, trục ≤ 3, toà bù tới 8, bỏ tin đã có thẻ", () => {
  const uv = [...Array(4)].map((_, i) => ({ offer_id: `c${i}`, muc: "can" })).concat(
    [...Array(6)].map((_, i) => ({ offer_id: `t${i}`, muc: "truc" })), [...Array(9)].map((_, i) => ({ offer_id: `a${i}`, muc: "toa" })));
  const chon = chonMauDo2(uv, D, new Set(["c0", "c1", "c2"]));
  assert.deepEqual([chon.filter((t) => t.muc === "can").length, chon.filter((t) => t.muc === "truc").length, chon.length], [1, 3, 8]);
});

// ---------------- DO2-AC-3 ----------------
function kiemGanDung(dong, ky) {
  for (const [muc, [n, dung]] of Object.entries(ky)) {
    const r = dong.find((x) => x.entity === muc);
    if (r.detail.nay?.n !== n) throw new Error(`N SAI ${muc}`);
    if (r.detail.nay.k !== dung) {
      if (muc === "truc" && r.detail.nay.k > dung) throw new Error("TRONG LA DUNG");
      if (muc === "toa" && r.detail.nay.k < dung) throw new Error("TOA KHONG CHUAN");
      throw new Error(`DUNG SAI ${muc}`);
    }
  }
}
function kiemChuaSoat(dong) {
  for (const r of dong) {
    if (r.detail.nay && r.detail.nay.n === 0) throw new Error("CHUA SOAT GHI 0");
    if (r.status !== "skip" || r.detail.ly_do !== "chua-soat" || r.detail.nay?.ti_le !== undefined) throw new Error("CHUA SOAT GHI 0");
  }
}
test("DO2-AC-3 gắn đúng theo mức: toà 4/3, trục 3/2, căn 2/1; tuần không thẻ → skip chua-soat", coDb, async () => {
  await trongThu(async (c) => {
    for (let i = 0; i < 4; i++) await tin(c, { muc: "toa", toa: `OP ${i}`, dt: 40 + i });
    for (let i = 0; i < 3; i++) await tin(c, { muc: "truc", toa: "S2.05", truc: `0${i + 1}A`, dt: 50 + i });
    for (let i = 0; i < 2; i++) await tin(c, { muc: "can", toa: "R1", truc: "08", tang: `1${i}`, dt: 60 + i });
    await rutMau(c, D, { write: true });
    await rutMau(c, luiNgay(D, 1), { write: true }); // toà thứ tư, cùng tuần
    const { rows: the } = await c.query("SELECT item_id, draft FROM eval_label_items WHERE lat = $1 ORDER BY item_id", [LAT_DO2]);
    assert.equal(the.length, 9);
    const cua = (m) => the.filter((t) => t.draft.muc === m);
    const o = (t) => t.draft.cach_doc["gan-can"].o;
    // Toà: 3 khớp sau chuanTen (khác hoa thường, khoảng trắng), 1 khác.
    for (const [i, t] of cua("toa").entries()) await nhan(c, t.item_id, { building: i < 3 ? o(t).building.toLowerCase().replace(" ", "") : "Toà khác" });
    // Trục: 2 khớp (05A ~ 5a), 1 người để trống trục khi máy gắn trục.
    for (const [i, t] of cua("truc").entries()) await nhan(c, t.item_id, { building: "S2.05", stack: i < 2 ? o(t).stack.replace(/^0/, "").toLowerCase() : null });
    // Căn: 1 khớp đủ, 1 lệch tầng.
    for (const [i, t] of cua("can").entries()) await nhan(c, t.item_id, { building: "R1", stack: "8", floor: i === 0 ? o(t).floor : "99" });
    const dong = await ganDung(c, D);
    assert.equal(dong.length, 3);
    kiemGanDung(dong, { toa: [4, 3], truc: [3, 2], can: [2, 1] });
    for (const r of dong) {
      assert.equal(r.check_name, "do2-gan-dung");
      assert.equal(r.detail.tuan, tuanIso(D));
      assert.ok("truoc" in r.detail && "chenh" in r.detail && "co_y_nghia" in r.detail);
      assert.ok(r.detail.nay.thap <= r.detail.nay.ti_le && r.detail.nay.ti_le <= r.detail.nay.cao);
    }
    const sau = await ganDung(c, luiNgay(D, -14)); // hai tuần sau: không thẻ trong tuần
    kiemChuaSoat(sau);
    // Chiều đỏ.
    const trong = await ganDung(c, D, { dotBien: "trong-la-dung" });
    assert.throws(() => kiemGanDung(trong, { truc: [3, 2] }), /TRONG LA DUNG/);
    const ghi0 = await ganDung(c, luiNgay(D, -14), { dotBien: "chua-soat-ghi-0" });
    assert.throws(() => kiemChuaSoat(ghi0), /CHUA SOAT GHI 0/);
    const khongChuan = await ganDung(c, D, { dotBien: "toa-khong-chuan" });
    assert.throws(() => kiemGanDung(khongChuan, { toa: [4, 3] }), /TOA KHONG CHUAN/);
  });
});

test("DO2-AC-3 tầng: chỉ khớp khi cả hai bên đọc ra tầng; tầng không đọc được không bao giờ là đúng", () => {
  const may = (floor) => ({ building: "R1", stack: "08", floor }), nguoi = (floor) => ({ building: "R1", stack: "8", floor });
  const kiem = (f) => {
    if (f(may(null), nguoi("tầng nào đó"), "can") || f(may("??"), nguoi("không rõ"), "can")) throw new Error("TANG NULL LA DUNG");
  };
  assert.equal(dungTheoMuc(may("12"), nguoi("12"), "can"), true);
  assert.equal(dungTheoMuc(may("12"), nguoi("13"), "can"), false);
  assert.equal(dungTheoMuc(may("12"), nguoi(null), "can"), false);
  kiem(dungTheoMuc);
  assert.throws(() => kiem((a, b, m) => dungTheoMuc(a, b, m, { dotBien: "tang-null-la-dung" })), /TANG NULL LA DUNG/);
});

// ---------------- DO2-AC-4 ----------------
const bamBang = async (c) => (await c.query(`SELECT md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) AS h FROM (
  SELECT r::text AS t FROM sale_offer_records r UNION ALL SELECT b::text FROM offer_building b UNION ALL SELECT u::text FROM offer_unit u
  UNION ALL SELECT p::text FROM offer_project p) x`)).rows[0].h;
async function theDo2(c) {
  return (await c.query(`SELECT item_id, evidence FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE 'gom:do2-%' ORDER BY id`)).rows;
}
async function kiemThe(c, { soGt4 }) {
  const the = await theDo2(c);
  const tach = the.filter((t) => t.evidence.phia === "do2-nghi-tach"), gop = the.filter((t) => t.evidence.phia === "do2-nghi-gop");
  if (tach.length > 2 || gop.length > 2) throw new Error("TRAN THE");
  for (const t of the) if (/912[\s.]?345[\s.]?678/.test(JSON.stringify(t.evidence))) throw new Error("SDT TREN THE");
  const { rows: [g] } = await c.query(`SELECT count(*)::int AS n FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE 'gom:' || $1 || ':%'`, [tuanIso(D)]);
  if (g.n !== soGt4) throw new Error("LAN THE GT4");
  return { tach, gop };
}
test("DO2-AC-4 thẻ cặp: 2 nghi tách + 2 nghi gộp mã gom:do2-, chữ đã che SĐT, chạy lại 0 thẻ, không chạm tin, không lẫn GT4", coDb, async () => {
  await trongThu(async (c) => {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) await tin(c, { muc: "toa", toa: "TACH", dt: 50 + i * 10, chu: `Bán căn ${i} LH 0912 345 678 giá 3,57 tỷ` });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) await tin(c, { muc: "can", toa: "GOP", truc: `0${i + 1}`, tang: "9", can: `unt_gop_${i}`, dt: 100 + i * 10 });
    await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('data_quality', $1, 'GT4', '{}')`, [`gom:${tuanIso(D)}:x|y`]);
    const truoc = await bamBang(c);
    const kq = await dungTheCap(c, D, { write: true, entries: [{ code: "S90", realName: "TEN_THAT_DO2", wholeOnly: true }] });
    assert.equal(kq.them, 4);
    const { tach, gop } = await kiemThe(c, { soGt4: 1 });
    assert.equal(tach.length, 2);
    assert.equal(gop.length, 2);
    for (const t of [...tach, ...gop]) {
      assert.match(t.item_id, new RegExp(`^gom:do2-${tuanIso(D)}:offer_do2_\\d+\\|offer_do2_\\d+$`));
      assert.ok(t.evidence.a.chu.includes("[SĐT]") || t.evidence.phia === "do2-nghi-gop");
      assert.ok(!/912\s?345\s?678/.test(JSON.stringify(t.evidence)));
    }
    assert.equal((await dungTheCap(c, D, { write: true })).them, 0, "chạy lại cùng ngày không thêm thẻ");
    await dungTheCap(c, luiNgay(D, -1), { write: true });
    const moi = await theDo2(c);
    assert.equal(new Set(moi.map((t) => t.item_id.split(":").pop())).size, moi.length, "không cặp nào hai thẻ");
    assert.equal(await bamBang(c), truoc, "không chạm tin, gắn");
    // Chiều đỏ.
    await thu(c, async () => {
      await c.query("DELETE FROM review_queue WHERE item_id LIKE 'gom:do2-%'");
      await dungTheCap(c, D, { write: true, dotBien: "bo-tran-the" });
      await assert.rejects(kiemThe(c, { soGt4: 1 }), /TRAN THE/);
    });
    await thu(c, async () => {
      await c.query("DELETE FROM review_queue WHERE item_id LIKE 'gom:do2-%'");
      await dungTheCap(c, D, { write: true, dotBien: "bo-che" });
      await assert.rejects(kiemThe(c, { soGt4: 1 }), /SDT TREN THE/);
    });
    await thu(c, async () => {
      await c.query("DELETE FROM review_queue WHERE item_id LIKE 'gom:do2-%'");
      await dungTheCap(c, D, { write: true, dotBien: "tien-to-gt4" });
      await assert.rejects(kiemThe(c, { soGt4: 1 }), /LAN THE GT4/);
    });
  });
});

// ---------------- DO2-AC-5 ----------------
function kiemTach(r, cap) {
  const d = r.detail;
  if (!cap.some((x) => VI_DU.includes(x.a) && VI_DU.includes(x.b))) throw new Error("CAP VI DU MAT");
  if (d.cung_nguoi + d.khac_nguoi + d.chua_ro_nguoi !== d.cap_nghi_tach) throw new Error("PHAN NGUOI LECH");
  if (d.cap_nghi_tach > 3 && cap.some((x) => x.a.startsWith("offer_x1") || x.b.startsWith("offer_x1"))) throw new Error("NGHI TACH LONG");
  if (cap.some((x) => x.a.startsWith("offer_x4"))) throw new Error("CUNG CAN LA TACH");
  if (d.cung_nguoi !== 1 || d.khac_nguoi !== 1 || d.chua_ro_nguoi !== 1) throw new Error("PHAN NGUOI LECH");
}
test("DO2-AC-5 tách nhầm: cặp ví dụ đếm ở cùng người, ba phần cộng đủ, k/n thẻ duyệt; bốn cặp lệch một điều kiện không đếm", coDb, async () => {
  await trongThu(async (c) => {
    const vd = { muc: "toa", toa: "OP1", h: "h_cung", dt: 64.6, pn: 2, gia: 3570000000 };
    await tin(c, { ...vd, id: VI_DU[0] });
    await tin(c, { ...vd, id: VI_DU[1] });
    await tin(c, { ...vd, id: "offer_dt_rong", dt: null }); // thiếu m² không vào cặp
    await tin(c, { muc: "toa", toa: "X1", id: "offer_x1a", dt: 64.6 }); await tin(c, { muc: "toa", toa: "X1", id: "offer_x1b", dt: 66.1 });
    await tin(c, { muc: "toa", toa: "X2", id: "offer_x2a" }); await tin(c, { muc: "toa", toa: "X2", id: "offer_x2b", gia: 3570000000 * 1.04 });
    await tin(c, { muc: "toa", toa: "X3", id: "offer_x3a" }); await tin(c, { muc: "toa", toa: "X3", id: "offer_x3b", pn: 3 });
    await tin(c, { muc: "can", toa: "X4", id: "offer_x4a", can: "unt_x4" }); await tin(c, { muc: "can", toa: "X4", id: "offer_x4b", can: "unt_x4" });
    await tin(c, { muc: "toa", toa: "Y1", id: "offer_y1a", h: "h1" }); await tin(c, { muc: "toa", toa: "Y1", id: "offer_y1b", h: "h2" });
    await tin(c, { muc: "toa", toa: "Y2", id: "offer_y2a", h: "h3" }); await tin(c, { muc: "toa", toa: "Y2", id: "offer_y2b" });
    const tuan = tuanIso(D);
    const dat = (ab, phia, status, nguoi = "cung") => c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence, status)
      VALUES ('data_quality', $1, 't', $2, $3)`, [`gom:do2-${tuan}:${ab}`, JSON.stringify({ phia, nguoi }), status]);
    await dat("a1|b1", "do2-nghi-tach", "approved"); await dat("a2|b2", "do2-nghi-tach", "approved", "khac");
    await dat("a3|b3", "do2-nghi-tach", "approved"); await dat("a4|b4", "do2-nghi-tach", "rejected");
    await dat("a5|b5", "do2-nghi-tach", "deferred"); // «Không biết» không đếm
    const [tach] = await tachGop(c, D);
    const cap = await capNghiTach(c);
    assert.equal(tach.detail.cap_nghi_tach, 3);
    kiemTach(tach, cap);
    assert.ok(cap.find((x) => VI_DU.includes(x.a) && VI_DU.includes(x.b)).nguoi === "cung");
    assert.equal(tach.detail.nay.k, 3);
    assert.equal(tach.detail.nay.n, 4);
    assert.ok(tach.detail.nay.thap > 0 && tach.detail.nay.cao <= 1);
    assert.deepEqual(tach.detail.nguong, { m2: 1, gia: 0.03 });
    // Chiều đỏ.
    assert.throws(() => kiemTach(tach, capKhac(cap)), /CAP VI DU MAT/);
    const khac = await capNghiTach(c, { dotBien: "khac-nguoi" });
    assert.throws(() => kiemTach(tach, khac), /CAP VI DU MAT/);
    const [lech] = await tachGop(c, D, { dotBien: "phan-nguoi-lech" });
    const capLech = await capNghiTach(c, { dotBien: "phan-nguoi-lech" });
    assert.throws(() => kiemTach(lech, capLech), /PHAN NGUOI LECH/);
    const [rong] = await tachGop(c, D, { dotBien: "nghi-tach-long" });
    const capRong = await capNghiTach(c, { dotBien: "nghi-tach-long" });
    assert.throws(() => kiemTach(rong, capRong), /NGHI TACH LONG/);
    const capCung = await capNghiTach(c, { dotBien: "cung-can-la-tach" });
    assert.throws(() => kiemTach(tach, capCung), /CUNG CAN LA TACH/);
  });
});
const capKhac = (cap) => cap.filter((x) => !(VI_DU.includes(x.a) && VI_DU.includes(x.b)));

test("DO2-AC-5 gộp nhầm: căn 3 tin, Khác căn k/n, chép số GT4 kèm nguồn, thiếu GT4 thì null, tuần không thẻ thì chua-soat", coDb, async () => {
  await trongThu(async (c) => {
    for (let j = 0; j < 3; j++) await tin(c, { muc: "can", toa: "G", truc: "01", tang: "5", can: "unt_g", dt: 70 + j * 5 });
    const tuan = tuanIso(D);
    const dat = (ab, status) => c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence, status) VALUES ('data_quality', $1, 't', $2, $3)`,
      [`gom:do2-${tuan}:${ab}`, JSON.stringify({ phia: "do2-nghi-gop" }), status]);
    await dat("g1|g2", "rejected"); await dat("g3|g4", "approved");
    await c.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('gt4-gom-mu', 'gop-nham', 'pass', $1)`,
      [JSON.stringify({ tuan, k: 2, n: 9, ti_le: 2 / 9 })]);
    let [, gop] = await tachGop(c, D);
    assert.equal(gop.detail.can_nhieu_tin, 1);
    assert.equal(gop.detail.cap_cung_can, 3);
    assert.deepEqual([gop.detail.nay.k, gop.detail.nay.n], [1, 2]);
    assert.deepEqual(gop.detail.gt4, { k: 2, n: 9, ti_le: 2 / 9, tuan, nguon: `gt4-gom-mu:gop-nham:${tuan}` });
    // GT4 ghi số của tuần VỪA QUA: chỉ có dòng tuần trước thì lấy dòng ấy kèm tuần của nó; dòng cũ hơn không thế chỗ.
    const tTruoc = tuanIso(luiNgay(D, 7)), kiemGt4 = (g) => {
      if (g.detail.gt4?.nguon !== `gt4-gom-mu:gop-nham:${tTruoc}` || g.detail.gt4.tuan !== tTruoc) throw new Error("GT4 TUAN TRUOC MAT");
    };
    await c.query("UPDATE dq_check_results SET detail = $1 WHERE check_name = 'gt4-gom-mu'", [JSON.stringify({ tuan: tTruoc, k: 1, n: 8, ti_le: 1 / 8 })]);
    [, gop] = await tachGop(c, D);
    kiemGt4(gop);
    assert.equal(gop.detail.gt4.n, 8);
    const chiNay = (await tachGop(c, D, { dotBien: "gt4-chi-tuan-nay" }))[1];
    assert.throws(() => kiemGt4(chiNay), /GT4 TUAN TRUOC MAT/);
    await c.query("UPDATE dq_check_results SET detail = $1 WHERE check_name = 'gt4-gom-mu'", [JSON.stringify({ tuan: tuanIso(luiNgay(D, 14)), k: 1, n: 8, ti_le: 1 / 8 })]);
    assert.equal((await tachGop(c, D))[1].detail.gt4, null, "dòng GT4 hai tuần trước là thiếu");
    await c.query("DELETE FROM dq_check_results WHERE check_name = 'gt4-gom-mu'");
    [, gop] = await tachGop(c, D);
    assert.equal(gop.detail.gt4, null);
    assert.equal(gop.detail.ly_do_gt4, "chua-co-dong-gt4");
    const [tSau, gSau] = await tachGop(c, luiNgay(D, -14));
    for (const r of [tSau, gSau]) { assert.equal(r.detail.nay, null); assert.equal(r.detail.ly_do, "chua-soat"); assert.equal(r.status, "skip"); }
  });
});

// ---------------- DO2-AC-6 ----------------
function kiemTre(dong) {
  const s06 = dong.find((r) => r.entity === "S06").detail;
  if (s06.roi_chao.n === 0 && (s06.roi_chao.p50 === 0 || s06.roi_chao.p90 === 0)) throw new Error("P50 0 KHI RONG");
  const s03 = dong.find((r) => r.entity === "S03").detail;
  if (s03.ton_dong.n !== 3) throw new Error("TON DONG SAI NGUONG");
}
test("DO2-AC-6 độ trễ ngừng rao: p50/p90 rời chào, tồn đọng quá 21 ngày, null khi rỗng, cờ luat_v6", coDb, async () => {
  await trongThu(async (c) => {
    const nghi = "2026-12-22T03:00:00Z";
    for (const tre of [2, 5, 9, 30]) await tin(c, { nghi, thay: new Date(Date.parse(nghi) - tre * 86400e3).toISOString() });
    for (const tuoi of [25, 40, 60]) await tin(c, { thay: `${luiNgay(D, tuoi)}T05:00:00Z` });
    await tin(c, { thay: `${luiNgay(D, 10)}T05:00:00Z` }); // thấy lại 10 ngày: không tồn đọng
    for (const tuoi of [30, 45]) await tin(c, { nguon: "S06", thay: `${luiNgay(D, tuoi)}T05:00:00Z`, area: null });
    const dong = await treNgungRao(c, D);
    assert.deepEqual(dong.map((r) => r.entity), ["S03", "S05", "S06"]);
    const s03 = dong[0].detail, s06 = dong[2].detail;
    assert.equal(s03.roi_chao.n, 4);
    assert.equal(s03.roi_chao.p50, 7);
    assert.ok(Math.abs(s03.roi_chao.p90 - 23.7) < 1e-9);
    assert.equal(s03.ton_dong.n, 3);
    assert.equal(s03.ton_dong.p50, 40);
    assert.equal(s06.roi_chao.n, 0);
    assert.equal(s06.roi_chao.p50, null);
    assert.equal(s06.roi_chao.p90, null);
    assert.equal(s06.ton_dong.n, 2);
    assert.equal(s03.luat_v6, "chua-ap");
    kiemTre(dong);
    await c.query("CREATE FUNCTION ghi_khong_thay_lai() RETURNS int LANGUAGE sql AS 'SELECT 0'");
    assert.equal((await treNgungRao(c, D))[0].detail.luat_v6, "co");
    // Chiều đỏ.
    const p50 = await treNgungRao(c, D, { dotBien: "p50-0-khi-rong" });
    assert.throws(() => kiemTre(p50), /P50 0 KHI RONG/);
    const sai = await treNgungRao(c, D, { dotBien: "ton-dong-sai-nguong" });
    assert.throws(() => kiemTre(sai), /TON DONG SAI NGUONG/);
  });
});

const kiemS06 = (dong) => {
  if (dong.find((r) => r.entity === "S06").detail.ton_dong.n !== 1) throw new Error("S06 GIO DANG LA LAN THAY");
};
const kiemV6 = (dong) => {
  const d = dong.find((r) => r.entity === "S03").detail;
  if (d.roi_chao.n !== 2 || d.ton_dong.n !== 1) throw new Error("ROI CHAO SOT LUAT V6");
};
test("DO2-AC-6 lần thấy cuối S06 là lần thu; tin luật V6 ghi ngừng rao là rời chào, không là tồn đọng; đổi khoá không là rời chào; tuần trước", coDb, async () => {
  await trongThu(async (c) => {
    const luc = (d) => `${luiNgay(D, d)}T03:00:00Z`; // D là thứ Năm: tuần này từ D−3, tuần trước D−10 … D−4
    // S06: đăng 60 ngày trước, thu lại 3 ngày trước → còn rao; thu lần cuối 30 ngày trước → tồn đọng 30 ngày.
    await tin(c, { nguon: "S06", thay: luc(60), thu: luc(3) });
    await tin(c, { nguon: "S06", thay: luc(60), thu: luc(30) });
    await tin(c, { nguon: "S06", thay: luc(50), thu: luc(12), nghi: luc(2), lyDoNghi: "het_trong_luot" });
    // S03: luật V6 ghi hôm qua (trễ 24), ghi tuần trước, đã rút vì thấy lại (vẫn tồn đọng), nghỉ thường (trễ 4), đổi khoá.
    await tin(c, { thay: luc(25), v6: luc(1) });
    await tin(c, { thay: luc(30), v6: luc(5) });
    await tin(c, { thay: luc(28), v6: luc(2), v6Rut: luc(1) });
    await tin(c, { thay: luc(6), nghi: luc(2), lyDoNghi: "het_trong_luot" });
    await tin(c, { thay: luc(6), nghi: luc(2), lyDoNghi: "doi_khoa" });
    const dong = await treNgungRao(c, D), d = (s) => dong.find((r) => r.entity === s).detail;
    kiemS06(dong);
    kiemV6(dong);
    assert.deepEqual([d("S06").ton_dong.p50, d("S06").roi_chao.n, d("S06").roi_chao.p50], [30, 1, 10]);
    assert.deepEqual([d("S03").roi_chao.p50, d("S03").ton_dong.p50], [14, 28], "trễ 24 và 4 ngày; tin rút phát biểu vẫn tồn đọng 28 ngày");
    assert.deepEqual(d("S03").roi_chao_truoc, { n: 1, p50: 25, p90: 25 });
    assert.deepEqual(d("S05").roi_chao_truoc, { n: 0, p50: null, p90: null });
    // Chiều đỏ.
    const gioDang = await treNgungRao(c, D, { dotBien: "s06-gio-dang" });
    assert.throws(() => kiemS06(gioDang), /S06 GIO DANG LA LAN THAY/);
    const boV6 = await treNgungRao(c, D, { dotBien: "bo-luat-v6" });
    assert.throws(() => kiemV6(boV6), /ROI CHAO SOT LUAT V6/);
  });
});

// ---------------- DO2-AC-7 ----------------
const kiemNghi = (dong) => {
  const l = dong.find((r) => r.check_name === "do2-tre-ngung-rao" && r.entity === "S03").detail.roi_chao.lat;
  if (l.toa.o.bld_Z00 !== 1 || l.du_an.o["7"] !== 1 || l.toa.o["chua-gan"] !== 1) throw new Error("TIN NGHI MAT VI TRI");
};
test("DO2-AC-7 lát: bốn chiều (+ trục), ô chua-gan, tổng ô = tổng chung, 35 toà → 30 + khac; lệch → fail lat-lech", coDb, async () => {
  await trongThu(async (c) => {
    for (let i = 0; i < 35; i++) await tin(c, { muc: "toa", toa: `Z${String(i).padStart(2, "0")}`, dt: 40 + (i % 3), area: i % 2 ? "vn-thu-p1" : "vn-thu-p2", duAn: i < 5 ? 7 : undefined });
    for (let i = 0; i < 35; i++) await tin(c, { muc: "toa", toa: `Z${String(i).padStart(2, "0")}`, dt: 40 + (i % 3), area: null });
    for (let i = 0; i < 4; i++) await tin(c, { muc: "truc", toa: "TR", truc: `0${i + 1}`, dt: 80 + i });
    await tin(c, { muc: "can", toa: "TR", truc: "01", tang: "3", dt: 90 });
    for (const tuoi of [30, 45]) await tin(c, { nguon: "S06", thay: `${luiNgay(D, tuoi)}T05:00:00Z` });
    // Hai tin nghỉ trong tuần: một tin gắn toà + dự án lúc nghỉ (phát biểu bị rút ở đêm kế), một tin đã mất nơi gắn trước khi nghỉ.
    const nghi = `${luiNgay(D, 2)}T03:00:00Z`, thay = `${luiNgay(D, 5)}T03:00:00Z`;
    await tin(c, { muc: "toa", toa: "Z00", duAn: 7, nghi, thay, rut: `${luiNgay(D, 1)}T20:00:00Z` });
    await tin(c, { muc: "toa", toa: "Z01", duAn: 7, nghi, thay, rut: `${luiNgay(D, 3)}T20:00:00Z` });
    await rutMau(c, D, { write: true });
    const { rows: the } = await c.query("SELECT item_id, draft FROM eval_label_items WHERE lat = $1", [LAT_DO2]);
    for (const t of the) await nhan(c, t.item_id, { building: t.draft.cach_doc["gan-can"].o.building, stack: t.draft.cach_doc["gan-can"].o.stack, floor: t.draft.cach_doc["gan-can"].o.floor });
    const kq = await doMotCanNha(c, D);
    const chieu = ["thi_truong", "phuong", "du_an", "toa"];
    const tong = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    // Ma trận viết trước: (check_name, nhóm) → [đường tới lát, tổng chung, có trục].
    const mt = [];
    for (const r of kq.dong) {
      if (r.check_name === "do2-gan-dung" && r.detail.nay) mt.push([r, r.detail.lat, r.detail.nay.n, r.entity !== "toa"], [r, r.detail.lat_dung, r.detail.nay.k, r.entity !== "toa"]);
      if (r.check_name === "do2-tach-nham") mt.push([r, r.detail.lat, r.detail.cap_nghi_tach, false]);
      if (r.check_name === "do2-gop-nham") mt.push([r, r.detail.lat, r.detail.cap_cung_can, false]);
      if (r.check_name === "do2-tre-ngung-rao") mt.push([r, r.detail.roi_chao.lat, r.detail.roi_chao.n, false], [r, r.detail.ton_dong.lat, r.detail.ton_dong.n, false]);
    }
    assert.ok(mt.length >= 10);
    for (const [r, lat, n, coTruc] of mt) {
      assert.notEqual(r.status, "fail", `${r.check_name} không lệch`);
      for (const ch of [...chieu, ...(coTruc ? ["truc"] : [])]) {
        assert.ok(lat[ch], `${r.check_name}/${r.entity} thiếu chiều ${ch}`);
        if (!("chua-gan" in lat[ch].o)) throw new Error("CHUA GAN MAT");
        assert.equal(tong(lat[ch].o), n, `${r.check_name}/${r.entity}/${ch}: tổng ô = tổng chung`);
      }
    }
    const tach = kq.dong.find((r) => r.check_name === "do2-tach-nham");
    assert.equal(Object.keys(tach.detail.lat.toa.o).filter((k) => k !== "chua-gan").length, 31, "30 ô + khac");
    assert.ok(tach.detail.lat.toa.o.khac > 0);
    const s06 = kq.dong.find((r) => r.check_name === "do2-tre-ngung-rao" && r.entity === "S06");
    assert.equal(s06.detail.ton_dong.lat.toa.o["chua-gan"], 2, "tin S06 không gắn danh bạ vào chua-gan");
    assert.equal(s06.detail.ton_dong.lat.du_an.o["chua-gan"], 2);
    kiemNghi(kq.dong);
    // Chiều đỏ.
    const matViTri = await doMotCanNha(c, D, { dotBien: "nghi-mat-vi-tri" });
    assert.throws(() => kiemNghi(matViTri.dong), /TIN NGHI MAT VI TRI/);
    const roi = await doMotCanNha(c, D, { dotBien: "roi-o-lat" });
    assert.ok(roi.dong.some((r) => r.status === "fail" && r.detail.ten_soat === "lat-lech"));
    const boChua = await doMotCanNha(c, D, { dotBien: "bo-chua-gan" });
    assert.ok(boChua.dong.some((r) => r.check_name === "do2-tre-ngung-rao" && r.status === "fail" && r.detail.ten_soat === "lat-lech"));
    assert.throws(() => {
      for (const r of boChua.dong) if (r.check_name === "do2-gan-dung" && r.detail.nay) for (const ch of chieu) if (!("chua-gan" in r.detail.lat[ch].o)) throw new Error("CHUA GAN MAT");
    }, /CHUA GAN MAT/);
  });
});

// ---------------- DO2-AC-9 ----------------
function soatRo(dong, cam) {
  const s = JSON.stringify(dong);
  for (const x of cam) if (s.includes(x)) throw new Error(`LO DO2: ${x.length} ký tự cấm trong detail`);
}
test("DO2-AC-9 chặn rò: detail không SĐT, băm, người đăng, tên nguồn thật, labeler; thẻ không SĐT; băm vào lát → dừng LO DO2", coDb, async () => {
  await trongThu(async (c) => {
    const cam = { sdt: "+84912345678", h: "h1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", ten: "Nguyễn Văn Hiếu", nguon: "TEN_THAT_DO2", lab: "LABELER_DO2_X" };
    for (let j = 0; j < 2; j++) await tin(c, { muc: "toa", toa: "OP1", sdt: cam.sdt, h: cam.h, ten: cam.ten, chu: `Bán căn qua ${cam.nguon} gọi 0912 345 678` });
    await tin(c, { muc: "can", toa: "OP1", truc: "01", tang: "5", sdt: cam.sdt, h: cam.h, ten: cam.ten, dt: 90 });
    await doMotCanNha(c, D, { write: true });
    const { rows: the } = await c.query("SELECT item_id FROM eval_label_items WHERE lat = $1", [LAT_DO2]);
    for (const t of the) await nhan(c, t.item_id, { building: "OP1" }, cam.lab);
    await doMotCanNha(c, D, { write: true });
    const { rows: dong } = await c.query("SELECT detail FROM dq_check_results WHERE check_name LIKE 'do2-%'");
    assert.equal(dong.length, 8, "3 mức gắn đúng + tách + gộp + 3 nguồn trễ");
    const chu = JSON.stringify(dong);
    for (const x of ["912345678", cam.h, "Hiếu", cam.nguon, cam.lab]) assert.ok(!chu.includes(x), `detail không chứa ${x}`);
    const ev = JSON.stringify((await c.query("SELECT evidence FROM review_queue WHERE item_id LIKE 'gom:do2-%'")).rows);
    assert.ok(ev.length > 10);
    for (const x of ["912345678", "912 345 678", cam.nguon]) assert.ok(!ev.includes(x), `thẻ không chứa ${x}`);
    assert.equal(chanLo.name, "chanLo", "bộ chặn là hàm dùng chung của DO1");
    // Bản phá: băm SĐT vào ô lát → dừng, 0 dòng do2-* mới.
    await c.query("DELETE FROM dq_check_results WHERE check_name LIKE 'do2-%'");
    await assert.rejects(doMotCanNha(c, D, { write: true, dotBien: "bam-vao-lat" }), /LO DO2/);
    const loi = [];
    await chayDo2(c, D, { write: true, dotBien: "bam-vao-lat", log: (s) => loi.push(s) });
    assert.equal((await c.query("SELECT count(*)::int AS n FROM dq_check_results WHERE check_name LIKE 'do2-%'")).rows[0].n, 0);
    assert.match(loi.join("\n"), /LO DO2/);
    // Chiều đỏ: bỏ chặn → băm lọt vào detail, bộ soát của ca phải bắt.
    const lot = await doMotCanNha(c, D, { dotBien: "bam-vao-lat+bo-chan" });
    assert.throws(() => soatRo(lot.dong, [cam.h]), /LO DO2/);
    soatRo((await doMotCanNha(c, D)).dong, [cam.h, "912345678", cam.nguon, cam.lab]);
    await thu(c, async () => {
      await c.query("DELETE FROM review_queue WHERE item_id LIKE 'gom:do2-%'");
      await dungTheCap(c, D, { write: true, dotBien: "bo-che" });
      const s = JSON.stringify((await c.query("SELECT evidence FROM review_queue WHERE item_id LIKE 'gom:do2-%'")).rows);
      assert.throws(() => { if (/912 345 678|912345678/.test(s)) throw new Error("SDT TREN THE"); }, /SDT TREN THE/);
    });
  });
});

// ---------------- DO2-AC-10 ----------------
const SQL_DUONG_DO = readFileSync(path.join(GOC, "_acceptance/do-mot-can-nha/rang/duong-do.sql"), "utf8");
test("DO2-AC-10 bước đêm: câu đo đường đo đếm chuỗi đúng; DO2 lỗi chỉ JOB WARN, DO1 vẫn ghi; --thu không ghi; cloud-sync không đổi", coDb, async () => {
  await trongThu(async (c) => {
    for (let i = 0; i < 6; i++) await tin(c, { muc: "toa", toa: `OP${i}`, dt: 40 + i });
    for (let i = 0; i < 6; i++) await tin(c, { muc: "truc", toa: "TR", truc: `0${i + 1}`, dt: 60 + i });
    for (let i = 0; i < 4; i++) await tin(c, { muc: "can", toa: "TR", truc: "01", tang: `${i + 2}`, dt: 80 + i });
    for (const tuoi of [30]) await tin(c, { nguon: "S06", thay: `${luiNgay(D, tuoi)}T05:00:00Z` });
    // (a) chín ngày D-8…D; ngày D-4 mọi mức chưa soát (nhãn chỉ có từ thẻ ngày khác tuần đó không tính) → dựng bằng chính --write.
    const ngays = [...Array(9)].map((_, i) => luiNgay(D, 8 - i));
    for (const ng of ngays) {
      await doMotCanNha(c, ng, { write: true });
      const { rows: the } = await c.query(`SELECT i.item_id, i.draft FROM eval_label_items i WHERE lat = $1
        AND NOT EXISTS (SELECT 1 FROM eval_labels l WHERE l.item_id = i.item_id)`, [LAT_DO2]);
      for (const t of the) await nhan(c, t.item_id, t.draft.cach_doc["gan-can"].o);
      await doMotCanNha(c, ng, { write: true });
    }
    // Ngày D-4: ép chua-soat cho mọi mức (dòng thật của ngày ấy đổi sang skip như ngày không thẻ).
    await c.query(`UPDATE dq_check_results SET status = 'skip', detail = (detail::jsonb - 'nay' || '{"nay": null, "ly_do": "chua-soat"}')::text
      WHERE check_name = 'do2-gan-dung' AND detail::jsonb ->> 'ngay' = $1`, [luiNgay(D, 4)]);
    const { rows } = await c.query(SQL_DUONG_DO);
    const chuoi = Object.fromEntries(rows.map((r) => [r.check_name, r.chuoi_dai_nhat]));
    assert.equal(chuoi["do2-gan-dung"], 4);
    assert.equal(chuoi["do2-tre-ngung-rao"], 9);
    const boLoc = SQL_DUONG_DO.replace("OR (status <> 'skip' AND jsonb_typeof(detail::jsonb -> 'nay') = 'object')", "OR true");
    const sai = Object.fromEntries((await c.query(boLoc)).rows.map((r) => [r.check_name, r.chuoi_dai_nhat]));
    assert.throws(() => { if (sai["do2-gan-dung"] !== 4) throw new Error("CHUOI DEM SKIP"); }, /CHUOI DEM SKIP/);
  });
  // (b) do-hang-ngay: DO1 + DO2 một lượt; lỗi DO2 chỉ JOB WARN; --thu không ghi.
  await trongThu(async (c) => {
    await tin(c, { muc: "toa", toa: "OP1" });
    await tin(c, { muc: "toa", toa: "OP1" });
    const dem = async () => (await c.query(`SELECT (SELECT count(*) FROM dq_check_results) + (SELECT count(*) FROM eval_label_items)
      + (SELECT count(*) FROM review_queue) AS n`)).rows[0].n;
    const truoc = await dem();
    const log = [];
    await doHangNgay(c, { ngay: D, write: false, log: (s) => log.push(s) });
    assert.equal(await dem(), truoc, "--thu / không --write: 0 dòng mới");
    const kiemThu = (f) => { if (f(["--write", "--thu"])) throw new Error("THU CO GHI"); };
    kiemThu(coGhi);
    assert.equal(coGhi(["--write"]), true);
    assert.throws(() => kiemThu((a) => a.includes("--write")), /THU CO GHI/);
    const kq = await doHangNgay(c, { ngay: D, write: true, log: (s) => log.push(s) });
    const { rows: ten } = await c.query("SELECT DISTINCT check_name FROM dq_check_results ORDER BY 1");
    assert.ok(ten.some((r) => r.check_name.startsWith("do1-")), "có dòng do1-*");
    assert.ok(ten.some((r) => r.check_name === "do2-gan-dung"), "có dòng do2-*");
    assert.equal(kq.do2.loi, null);
    await c.query("DELETE FROM dq_check_results");
    const warn = [];
    const kq2 = await doHangNgay(c, { ngay: D, write: true, do2DotBien: "nem-loi", log: (s) => warn.push(s) });
    assert.equal(warn.filter((s) => s.startsWith("JOB WARN [do2]")).length, 1);
    const { rows: sau } = await c.query("SELECT DISTINCT check_name FROM dq_check_results");
    assert.ok(sau.some((r) => r.check_name.startsWith("do1-")), "dòng do1-* của lượt vẫn ghi");
    assert.ok(!sau.some((r) => r.check_name.startsWith("do2-")));
    assert.ok(kq2.do2.loi);
    const kiemDo1 = async (dotBien) => {
      try { await doHangNgay(c, { ngay: D, write: true, do2DotBien: dotBien, log: () => {} }); } catch { throw new Error("DO2 CHAN DO1"); }
    };
    await kiemDo1("nem-loi");
    await assert.rejects(kiemDo1("do2-chan-do1"), /DO2 CHAN DO1/);
  }, { coPublic: true });
  const diff = execFileSync("git", ["diff", "--name-only", "origin/main", "--", "scripts/cloud-sync.sh"], { cwd: GOC }).toString().trim();
  assert.equal(diff, "", "scripts/cloud-sync.sh không đổi");
  assert.match(readFileSync(path.join(GOC, "pipeline/do-hang-ngay.mjs"), "utf8"), /const write = coGhi\(a\)/, "main() đọc cờ qua coGhi");
});
