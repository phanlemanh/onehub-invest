// xuat-xu-nhan.itest.mjs — NB2 xuat-xu-nhan-lop-cho, ca DB «NB2-AC-n» (E5, E6, E7, E8, E10). Chạy qua
// `bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-n` trên cụm dùng một lần; DB dựng từ db/migrations, không chép DB máy thu. Chữ bài, tên
// thẻ là bịa. Mỗi ca có chiều đỏ: bản sao mã sửa đúng một chỗ phải làm chính phép so của ca đỏ.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

import { apTep, GOC, MAY_CHU, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { docTapDongBang, dongBangLat } from "../label-dong-bang.mjs";
import * as TACH from "../eval-classify.mjs";
import * as EC from "../lib/eval-classify.mjs";
import * as DN from "../lib/do-hang-ngay.mjs";
import { docThe } from "../do-hang-ngay.mjs";
import { rutSo, veCsv } from "../label-xuat-xu-rut-so.mjs";
import { BANG, ghiSoGia, KHONG_KET_QUA } from "./xuat-xu-nhan-so-gia.mjs";

const TEN = (k) => `oneinvest_dbv_nb2_${process.pid}_${k}`;
const M188 = join(GOC, "db/migrations/188_xuat_xu_nhan.sql");
const L188 = join(GOC, "db/migrations/lui/lui-188.sql");
const TAM = mkdtempSync(join(tmpdir(), "nb2-"));
const moi = [];

async function quanTri(sql) {
  const c = new pg.Client({ connectionString: `${MAY_CHU}/postgres` });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}
let so = 0;
/** DB riêng của một ca, nhân bản từ DB mẫu đã áp 188. */
async function dbCa() {
  const ten = TEN(`ca${++so}`);
  await quanTri(`CREATE DATABASE ${ten} TEMPLATE ${TEN("mau")}`);
  const c = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await c.connect();
  moi.push({ ten, c });
  return Object.assign(c, { ten, url: `${MAY_CHU}/${ten}` });
}
before(() => taoDbThu(TEN("mau")));
after(async () => {
  for (const { ten, c } of moi) { await c.end().catch(() => {}); await xoaDbThu(ten); }
  await xoaDbThu(TEN("mau"));
  rmSync(TAM, { recursive: true, force: true });
});

let soBan = 0;
/** Bản sao pipeline/ sửa đúng một chỗ của một tệp; db/ trỏ về cây thật vì vài mô-đun đọc migration lúc nạp. Trả hàm nạp mô-đun của bản sao. */
function banSao(tep, tu, thanh) {
  const goc = join(TAM, `ban${++soBan}/pipeline`);
  mkdirSync(goc, { recursive: true });
  const boQua = new Set(["node_modules", "scripts", "tests"]);
  for (const f of readdirSync(join(GOC, "pipeline"))) if (!boQua.has(f)) cpSync(join(GOC, "pipeline", f), join(goc, f), { recursive: true });
  symlinkSync(realpathSync(join(GOC, "pipeline/node_modules")), join(goc, "node_modules"));
  symlinkSync(join(GOC, "db"), join(goc, "../db"));
  const chu = readFileSync(join(goc, tep), "utf8");
  assert.equal(chu.split(tu).length, 2, `bản sao ${tep}: chuỗi thay phải có đúng một chỗ`);
  writeFileSync(join(goc, tep), chu.replace(tu, () => thanh));
  return { goc, nap: (t) => import(pathToFileURL(join(goc, t)).href) };
}
let cayGoc = null;
/** Cây pipeline/ ở commit gốc của nhánh, lấy bằng git archive. */
function goc() {
  if (cayGoc) return cayGoc;
  const sha = readFileSync(join(GOC, "_acceptance/xuat-xu-nhan-lop-cho/rang/goc.txt"), "utf8").trim();
  const thuMuc = join(TAM, "goc");
  mkdirSync(thuMuc);
  execFileSync("tar", ["-x", "-C", thuMuc], { input: execFileSync("git", ["-C", GOC, "archive", sha, "pipeline", "db/migrations"], { maxBuffer: 1 << 30 }) });
  symlinkSync(realpathSync(join(GOC, "pipeline/node_modules")), join(thuMuc, "pipeline/node_modules"));
  assert.ok(!readFileSync(join(thuMuc, "pipeline/label-dong-bang.mjs"), "utf8").includes("provenance"), "commit gốc phải là mã trước NB2");
  cayGoc = { goc: join(thuMuc, "pipeline"), nap: (t) => import(pathToFileURL(join(thuMuc, "pipeline", t)).href) };
  return cayGoc;
}

const the = async (c, { lat = "nb2", ref, stratum = "g1", draft = null }) => Number((await c.query(
  `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed, stratum, draft) VALUES ($1, 'S03', $2, $2, 'test', 'nb2', $3, $4) RETURNING item_id`,
  [lat, ref, stratum, draft])).rows[0].item_id);
const COT_DU = ["item_id", "labeler_id", "field", "value", "saved_by", "draft_source", "model", "autonomy_level", "reviewed_at", "reviewed_by", "batch_id", "provenance_basis"];
const nhan = (c, d) => {
  const cot = COT_DU.filter((k) => k in d);
  return c.query(`INSERT INTO eval_labels (${cot.join()}) VALUES (${cot.map((_, i) => `$${i + 1}`)})`, cot.map((k) => d[k]));
};
const GIO = "2026-11-20T03:04:05Z";
const XX = {
  human_blind: (u) => ({ saved_by: "human", autonomy_level: 0, reviewed_at: GIO, reviewed_by: u, provenance_basis: "at_save" }),
  human_after_draft: (u) => ({ saved_by: "human", autonomy_level: 1, draft_source: "ghep", model: "m-nhap", reviewed_at: GIO, reviewed_by: u, provenance_basis: "at_save" }),
  machine_batch: (u) => ({ saved_by: "machine", model: "m-may", reviewed_by: u, provenance_basis: "ledger" }),
  unknown: () => ({}),
};

test("NB2-AC-5 ràng buộc ở DB: bảy ca thiếu ô bị từ chối đúng tên ràng buộc, không khai người lưu thì ra không rõ", async () => {
  const c = await dbCa();
  const id = await the(c, { ref: "r1" });
  const du = { item_id: id, labeler_id: "u1", field: "kind", value: "sale", saved_by: "machine", model: "m", autonomy_level: 2, reviewed_at: GIO, reviewed_by: "u1", provenance_basis: "at_save" };
  const nguoi = { ...du, saved_by: "human", model: null, autonomy_level: 0 };
  const CA = {
    "máy lưu lúc lưu thiếu giờ duyệt": [{ ...du, reviewed_at: null }, "eval_labels_reviewed_check"],
    "máy lưu thiếu người duyệt": [{ ...du, reviewed_by: null }, "eval_labels_reviewed_check"],
    "người lưu thiếu giờ duyệt": [{ ...nguoi, reviewed_at: null }, "eval_labels_reviewed_check"],
    "người lưu thiếu người duyệt": [{ ...nguoi, reviewed_by: null }, "eval_labels_reviewed_check"],
    "nấc 5": [{ ...du, autonomy_level: 5 }, "eval_labels_level_check"],
    "nấc 0 kèm nguồn nháp": [{ ...nguoi, draft_source: "ghep" }, "eval_labels_blind_check"],
    "người lưu lạ": [{ ...du, saved_by: "bot" }, "eval_labels_saved_by_check"],
    "máy lưu thiếu cả giờ duyệt lẫn căn cứ xuất xứ": [{ ...du, reviewed_at: null, provenance_basis: null }, "eval_labels_reviewed_check"],
  };
  const thu = async (viec) => {
    await c.query("SAVEPOINT s");
    try { await viec(); return null; } catch (e) { return e.constraint ?? e.message; } finally { await c.query("ROLLBACK TO SAVEPOINT s"); }
  };
  await c.query("BEGIN");
  for (const [ten, [d, rang]] of Object.entries(CA)) {
    assert.equal(await thu(() => nhan(c, d)), rang, `INSERT ${ten}`);
    assert.equal(await thu(async () => {
      await nhan(c, du);
      const cot = Object.keys(d).filter((k) => !["item_id", "labeler_id", "field"].includes(k));
      await c.query(`UPDATE eval_labels SET ${cot.map((k, i) => `${k} = $${i + 1}`).join()}`, cot.map((k) => d[k]));
    }), rang, `UPDATE ${ten}`);
    assert.equal(await thu(async () => { await c.query(`ALTER TABLE eval_labels DROP CONSTRAINT ${rang}`); await nhan(c, d); }), null, `gỡ ${rang} mà ca «${ten}» vẫn bị chặn: ca đo nhầm ràng buộc khác`);
  }
  assert.equal(await thu(() => nhan(c, du)), null, "đối chứng: dòng máy lưu đủ ô vào được");
  assert.equal(await thu(() => nhan(c, { ...du, reviewed_at: null, autonomy_level: null, provenance_basis: "ledger" })), null, "đối chứng: dòng ghi theo sổ thiếu giờ duyệt vào được");
  await nhan(c, { item_id: id, labeler_id: "u1", field: "kind", value: "sale" });
  assert.equal((await c.query("SELECT saved_by FROM eval_labels")).rows[0].saved_by, "unknown");
  await c.query("ROLLBACK");
  const dn = async (bang, ten) => (await c.query("SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conrelid = $1::regclass AND conname = $2", [bang, ten])).rows[0].d;
  for (const o of ["field", "basis"]) assert.equal(await dn("eval_label_pending", `eval_label_pending_${o}_check`), await dn("eval_labels", `eval_labels_${o}_check`), `bảng chờ và bảng nhãn khác danh sách ${o}`);
});

const CAP = [["human_blind", "human_after_draft"], ["human_blind", "machine_batch"], ["human_blind", "unknown"], ["human_after_draft", "machine_batch"], ["human_after_draft", "unknown"], ["machine_batch", "unknown"]];
/** Bảng viết tay: sáu thẻ hai người (người thứ hai yếu hơn) và một thẻ một người. */
const MONG_DONG_BANG = [
  ["p1", "human_after_draft", null], ["p2", "machine_batch", null], ["p3", "unknown", null], ["p4", "machine_batch", null], ["p5", "unknown", null], ["p6", "unknown", null],
  ["q1", "machine_batch", "m-may"]];

test("NB2-AC-6 tệp đóng băng: 7 dòng của 9 thẻ, xuất xứ và model đúng bảng viết tay, tệp đời trước vẫn đọc được", async () => {
  const c = await dbCa();
  const ba = async (id, u, xx, toa) => { for (const [field, value] of [["building", toa], ["stack", "05"], ["unit_number", "A1.1205"]]) await nhan(c, { item_id: id, labeler_id: u, field, value, ...XX[xx](u) }); };
  for (const [i, [a, b]] of CAP.entries()) { const id = await the(c, { ref: `p${i + 1}` }); await ba(id, "u1", a, "A1"); await ba(id, "u2", b, "A1"); }
  await ba(await the(c, { ref: "q1" }), "u1", "machine_batch", "A1");
  const lech = await the(c, { ref: "x1" });
  await ba(lech, "u1", "human_blind", "A1"); await ba(lech, "u2", "human_blind", "A2");
  const cho = await the(c, { ref: "x2" });
  await c.query("INSERT INTO eval_label_batches (batch_id, lat, model, prompt_version, autonomy_level, content_sha256) VALUES ('lo-cho', 'nb2', 'm', 'v1', 2, 'x')");
  await c.query("INSERT INTO eval_label_pending (batch_id, item_id, field, value) VALUES ('lo-cho', $1, 'building', 'A1')", [cho]);

  const kiem = async (lib, ten) => {
    const kq = await lib(c, { lat: "nb2", ra: mkdtempSync(join(TAM, "ra-")) });
    const x = docTapDongBang(kq.tep);
    assert.equal(x.so_dong, 7, `${ten}: số dòng`);
    assert.equal(x.so_bo_lech, 1, `${ten}: thẻ hai người lệch`);
    assert.deepEqual(x.dong.map((d) => [d.ref_id, d.provenance, d.model]), MONG_DONG_BANG, `${ten}: xuất xứ`);
  };
  await kiem(dongBangLat, "mã thật");
  const caCho = await banSao("label-dong-bang.mjs", "FROM eval_labels l JOIN eval_label_items i",
    "FROM (SELECT item_id, labeler_id, field, value FROM eval_labels UNION ALL SELECT item_id, 'cho', field, value FROM eval_label_pending) l JOIN eval_label_items i").nap("label-dong-bang.mjs");
  await assert.rejects(kiem(caCho.dongBangLat, "lấy cả bảng chờ"), /lấy cả bảng chờ: số dòng/);
  const dau = await banSao("label-dong-bang.mjs", "provenance: yeuNhat([...x.xuatXu])", "provenance: [...x.xuatXu][0]").nap("label-dong-bang.mjs");
  await assert.rejects(kiem(dau.dongBangLat, "lấy người đầu tiên"), /lấy người đầu tiên: xuất xứ/);

  const cu = await goc().nap("label-dong-bang.mjs");
  const sinh = await cu.dongBangLat(c, { lat: "nb2", ra: mkdtempSync(join(TAM, "ra-")) });
  const tepCu = readdirSync(join(GOC, "pipeline/eval-sets")).filter((f) => f.endsWith(".json")).map((f) => join(GOC, "pipeline/eval-sets", f));
  assert.equal(tepCu.length, 5, "năm tệp trong pipeline/eval-sets");
  const doc = (f, t) => { try { return f(t); } catch { return null; } };
  let docDuoc = 0;
  for (const t of [...tepCu, sinh.tep]) {
    const truoc = doc(cu.docTapDongBang, t), sau = doc(docTapDongBang, t);
    assert.equal(sau === null, truoc === null, `${t}: trước và sau khác nhau ở việc đọc được`);
    if (!truoc) continue;
    docDuoc++;
    assert.equal(sau.sha256, truoc.sha256);
    assert.deepEqual(sau.dong.map(({ model: _m, provenance: _p, ...d }) => d), truoc.dong);
    assert.ok(sau.dong.every((d) => d.provenance === "unknown" && d.model === null), `${t}: xuất xứ phải là unknown`);
  }
  assert.equal(docDuoc, 4, "ba tệp có dòng và tệp do mã gốc sinh đọc được; hai tệp pl20-doc-bu không có dòng, trước đây cũng không đọc được");
});

const LAT_CC = "s03-cuon-chieu";
const NGAY = "2026-12-20";
const CHU = "Bán căn hộ 2PN diện tích 64 m2, giá 3,1 tỷ, liên hệ chính chủ";
/** Thẻ của AC-7: xuất xứ, giao dịch, phòng ngủ người gắn. Cách đọc và nháp đều ra «sale», «2». */
const THE7 = [["human_blind", "sale", "2"], ["human_blind", "rent_lt", "2"], ["human_after_draft", "sale", "3"], ["machine_batch", "sale", "2"], ["machine_batch", "sale", "3"], ["unknown", "rent_lt", "2"], ["unknown", "sale", "2"]];
/** Bảng viết tay: xuất xứ → ô → [n, đúng]. */
const MONG7 = {
  unknown: { kind: [2, 1], bedrooms: [2, 2] }, machine_batch: { kind: [2, 2], bedrooms: [2, 1] },
  human_after_draft: { kind: [1, 1], bedrooms: [1, 0] }, human_blind: { kind: [2, 1], bedrooms: [2, 2] } };

async function dung7(c) {
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb2__thu', 'vn', 'nb2-thu', '{}')");
  for (const [i, [xx, kind, bedrooms]] of THE7.entries()) {
    const ref = `t7-${i}`;
    await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at) VALUES ($1, 'nb2__thu', 'nhóm thử', $2, $3)", [ref, CHU, `${NGAY}T03:00:00Z`]);
    const id = await the(c, { lat: LAT_CC, ref, stratum: NGAY, draft: { hien: "ghep", o_nguoi: [], cach_doc: { ghep: { trang_thai: "co", o: { kind: "sale", bedrooms: "2" } } } } });
    for (const [field, value] of [["kind", kind], ["bedrooms", bedrooms]]) await nhan(c, { item_id: id, labeler_id: "u1", field, value, ...XX[xx]("u1") });
  }
}

test("NB2-AC-7 hai phép đo tách theo xuất xứ: tổng các nhóm bằng số chung, số chung bằng mã ở commit gốc", async () => {
  const c = await dbCa();
  await dung7(c);
  const kiem = async (tach, dn, ten) => {
    const { tin } = await EC.docNhanNguoi(c, { lat: LAT_CC, split: "test" });
    assert.equal(tin.length, 7);
    const chung = EC.chamO({ tin });
    const nhom = tach.chamTheoXuatXu(tin, tach.xuatXuTheoTin(tin, await tach.docXuatXuNhan(c, { lat: LAT_CC, split: "test" })));
    const lay = (ds, pk, f) => ds.find((x) => x.phan_khuc === pk && x.truong === f);
    for (const o of chung) for (const k of ["n", "dung"]) {
      assert.equal(Object.values(nhom).reduce((s, ds) => s + (lay(ds, o.phan_khuc, o.truong)?.[k] ?? 0), 0), o[k] ?? 0, `${ten}: tổng ${k} của ${o.truong}`);
    }
    const the7 = await docThe(c, NGAY);
    const giuChung = dn.giuNhap(the7, NGAY), giuNhom = dn.giuNhapTheoXuatXu(the7, NGAY);
    for (const r of giuChung.dong) for (const k of ["n", "giu"]) {
      assert.equal(Object.values(giuNhom).reduce((s, g) => s + (g.dong.find((d) => d.o === r.o)?.tuan_nay[k] ?? 0), 0), r.tuan_nay[k], `${ten}: tổng ${k} giữ nháp của ${r.o}`);
    }
    for (const [x, o] of Object.entries(MONG7)) for (const [f, [n, dung]] of Object.entries(o)) {
      const a = lay(nhom[x], "tat-ca", f), g = giuNhom[x].dong.find((d) => d.o === f).tuan_nay;
      assert.deepEqual([a.n, a.dung, g.n, g.giu], [n, dung, n, dung], `${ten}: nhóm ${x} ô ${f}`);
    }
    return { tin, chung, giuChung };
  };
  const that = await kiem(TACH, DN, "mã thật");
  const bo = await banSao("eval-classify.mjs", "Object.fromEntries(XUAT_XU.map((x) => [x, chamO(", "Object.fromEntries(XUAT_XU.slice(1).map((x) => [x, chamO(").nap("eval-classify.mjs");
  await assert.rejects(kiem(bo, DN, "bỏ nhóm không rõ"), /bỏ nhóm không rõ: tổng n/);
  const boGiu = await banSao("lib/do-hang-ngay.mjs", "Object.fromEntries([...nhom].map(", "Object.fromEntries([...nhom].slice(1).map(").nap("lib/do-hang-ngay.mjs");
  await assert.rejects(kiem(TACH, boGiu, "bỏ nhóm không rõ"), /bỏ nhóm không rõ: tổng n giữ nháp/);

  const ecCu = await goc().nap("lib/eval-classify.mjs"), dnCu = await goc().nap("lib/do-hang-ngay.mjs"), docCu = (await goc().nap("do-hang-ngay.mjs")).docThe;
  const doc = await ecCu.docNhanNguoi(c, { lat: LAT_CC, split: "test" });
  assert.deepEqual(await EC.docNhanNguoi(c, { lat: LAT_CC, split: "test" }), doc);
  assert.deepEqual(that.chung, ecCu.chamO({ tin: doc.tin }));
  assert.deepEqual(that.giuChung, dnCu.giuNhap(await docCu(c, NGAY), NGAY));
  const lenh = (g) => execFileSync(process.execPath, [join(g, "eval-classify.mjs"), "--lat", LAT_CC, "--dry"], { env: { ...process.env, DATABASE_URL: c.url }, encoding: "utf8" });
  const dongO = (s) => s.split("theo xuất xứ")[0].split("\n").filter((d) => d.startsWith("  "));
  const ra = lenh(join(GOC, "pipeline"));
  assert.deepEqual(dongO(ra), dongO(lenh(goc().goc)));
  assert.match(ra, /machine_batch: 2 tin\n    parser\|kind {2}n 2 {2}đúng 2/);
});

test("NB2-AC-7 DB chưa áp hay đã lùi 188: đóng băng và hai phép đo vẫn chạy, mọi thẻ là không rõ", async () => {
  const c = await dbCa();
  await dung7(c);
  apTep(c.ten, L188);
  const kq = await dongBangLat(c, { lat: LAT_CC, ra: mkdtempSync(join(TAM, "ra-")) });
  assert.deepEqual(kq.xuat_xu, { unknown: 7, machine_batch: 0, human_after_draft: 0, human_blind: 0 });
  const { tin } = await EC.docNhanNguoi(c, { lat: LAT_CC, split: "test" });
  assert.deepEqual([...new Set(TACH.xuatXuTheoTin(tin, await TACH.docXuatXuNhan(c, { lat: LAT_CC, split: "test" })).values())], ["unknown"]);
  assert.equal(DN.giuNhapTheoXuatXu(await docThe(c, NGAY), NGAY).unknown.ty_le_soat.tuan_nay.soat, 7);
});

const COT_CU = "id, item_id, labeler_id, field, value, not_stated, basis, labeled_at";
const anhChup = async (c, cot = "*") => JSON.stringify((await c.query(`SELECT ${cot} FROM eval_labels ORDER BY id`)).rows);

test("NB2-AC-8 nhãn cũ theo sổ: từng thẻ đúng bảng viết tay, cột cũ không đổi, chạy lại 0 dòng, bốn ca dừng", async () => {
  const c = await dbCa();
  const ma = {};
  for (const [k, lat] of [...Object.entries(BANG).map(([k, d]) => [k, d.lat]), ...Object.entries(KHONG_KET_QUA), ["z1", "lat-khong-so"]]) {
    ma[k] = await the(c, { lat, ref: k });
    for (const field of ["building", "stack"]) await nhan(c, { item_id: ma[k], labeler_id: "u1", field, value: field === "stack" ? "05" : "A1" });
  }
  const thuMuc = mkdtempSync(join(TAM, "so-"));
  const chu = veCsv(rutSo({ thuMuc, bam: ghiSoGia(thuMuc, (k) => ma[k]) }));
  assert.equal(chu.split("\n")[0].split(",").length, 7);
  const ghiTep = (ten, s) => { const t = join(thuMuc, ten); writeFileSync(t, s); return [t, createHash("sha256").update(s).digest("hex")]; };
  const chay = (g, [tep, bam], ...co) => spawnSync(process.execPath, [join(g, "label-xuat-xu-ghi.mjs"), "--tep", tep, "--bam", bam, ...co], { env: { ...process.env, DATABASE_URL: c.url }, encoding: "utf8" });
  const P = join(GOC, "pipeline");
  const dung = ghiTep("rut.csv", chu);
  const truocHet = await anhChup(c), cotCu = await anhChup(c, COT_CU);

  const MONG = Object.fromEntries(Object.entries(ma).map(([k, id]) => {
    const d = BANG[k];
    return [id, d ? { saved_by: d.saved_by, draft_source: d.draft_source || null, model: d.model || null, gio: d.saved_by === "human" ? "giờ lưu" : d.reviewed_at || null, reviewed_by: "u1", provenance_basis: "ledger" }
      : { saved_by: "unknown", draft_source: null, model: null, gio: null, reviewed_by: null, provenance_basis: null }];
  }));
  const kiem = async (ten) => {
    const { rows } = await c.query("SELECT * FROM eval_labels ORDER BY id");
    for (const r of rows) {
      const gio = r.reviewed_at === null ? null : r.reviewed_at.getTime() === r.labeled_at.getTime() ? "giờ lưu" : r.reviewed_at.toISOString().replace(".000Z", "Z");
      assert.deepEqual({ saved_by: r.saved_by, draft_source: r.draft_source, model: r.model, gio, reviewed_by: r.reviewed_by, provenance_basis: r.provenance_basis }, MONG[r.item_id], `${ten}: thẻ ${Object.keys(ma).find((k) => ma[k] === Number(r.item_id))}`);
      assert.deepEqual([r.autonomy_level, r.batch_id, r.prompt_version], [null, null, null], `${ten}: nấc, mã lô, phiên bản phải rỗng`);
    }
  };

  const nham = await banSao("label-xuat-xu-ghi.mjs", "    const { rows: [sau] } =", "    await c.query(\"UPDATE eval_labels SET saved_by = 'human', reviewed_by = labeler_id, reviewed_at = labeled_at WHERE saved_by = 'unknown'\");\n    const { rows: [sau] } =");
  assert.equal(chay(nham.goc, dung, "--ghi").status, 0);
  await assert.rejects(kiem("đoán là người"), /đoán là người: thẻ (b4|c2|s3|z1)/);
  await c.query("UPDATE eval_labels SET saved_by = 'unknown', draft_source = NULL, model = NULL, reviewed_at = NULL, reviewed_by = NULL, provenance_basis = NULL");
  assert.equal(await anhChup(c), truocHet);

  const thu = chay(P, dung);
  assert.equal(thu.status, 0, thu.stderr);
  assert.match(thu.stdout, /máy lưu 5 thẻ · người lưu 2 thẻ · không rõ 4 thẻ · 14 dòng đổi \(chạy thử/);
  assert.equal(await anhChup(c), truocHet, "chạy thử không được đổi gì");

  const la = Number((await c.query("SELECT max(item_id) + 100 AS n FROM eval_label_items")).rows[0].n);
  const tuChoi = async (ten, tep, cau) => {
    const truoc = await anhChup(c);
    const r = chay(P, tep, "--ghi");
    assert.notEqual(r.status, 0, ten);
    assert.match(r.stderr, cau, ten);
    assert.equal(await anhChup(c), truoc, `${ten}: có dòng đổi`);
  };
  await tuChoi("sai băm", [dung[0], "0".repeat(64)], /sai băm/);
  await tuChoi("mã thẻ lạ", ghiTep("la.csv", `${chu}s03-cuon-chieu,${la},human,,,,\n`), /1 thẻ trong tệp không có ở DB/);
  await nhan(c, { item_id: ma.b1, labeler_id: "u2", field: "building", value: "A1" });
  await tuChoi("hai người gắn", dung, /1 thẻ có hai người gắn/);
  await c.query("DELETE FROM eval_labels WHERE labeler_id = 'u2'");
  await c.query("UPDATE eval_labels SET saved_by = 'human', autonomy_level = 0, reviewed_at = labeled_at, reviewed_by = labeler_id, provenance_basis = 'at_save' WHERE item_id = $1", [ma.b1]);
  await tuChoi("đã có xuất xứ lúc lưu", dung, /1 thẻ đã có xuất xứ ghi lúc lưu/);
  await c.query("UPDATE eval_labels SET saved_by = 'unknown', autonomy_level = NULL, reviewed_at = NULL, reviewed_by = NULL, provenance_basis = NULL WHERE item_id = $1", [ma.b1]);

  assert.equal(chay(P, dung, "--ghi").status, 0);
  await kiem("mã thật");
  assert.equal(await anhChup(c, COT_CU), cotCu, "cột cũ bị đổi");
  const lan1 = await anhChup(c);
  assert.match(chay(P, dung, "--ghi").stdout, / 0 dòng đổi/);
  assert.equal(await anhChup(c), lan1);
  const bang = docTapDongBang((await dongBangLat(c, { lat: "hai-khu-ghep-b", ra: thuMuc })).tep);
  assert.deepEqual(bang.dong.map((d) => [d.ref_id, d.provenance]), [["b1", "machine_batch"], ["b2", "machine_batch"], ["b3", "human_after_draft"], ["b4", "unknown"]]);
});

/** Ảnh chụp lược đồ của các bảng nhãn: cột, ràng buộc, chỉ mục, view. */
const luocDo = async (c) => JSON.stringify(await Promise.all([
  "SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name LIKE 'eval_label%' ORDER BY 1, 2",
  "SELECT conrelid::regclass::text AS bang, conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conrelid::regclass::text LIKE 'eval_label%' ORDER BY 1, 2",
  "SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename LIKE 'eval_label%' ORDER BY 1, 2",
  "SELECT viewname, definition FROM pg_views WHERE schemaname = 'public' AND viewname LIKE 'eval_label%' ORDER BY 1",
].map(async (s) => (await c.query(s)).rows)), null, 1);

test("NB2-AC-9 áp hai lần, lùi trả đúng lược đồ và nhãn cũ, lùi dừng khi còn lô, áp lại được", async () => {
  const ten = TEN("truoc188");
  const c = new pg.Client({ connectionString: await taoDbThu(ten, { hetSo: 187 }) });
  await c.connect();
  moi.push({ ten, c });
  for (const ref of ["r1", "r2"]) for (const field of ["building", "kind"]) await nhan(c, { item_id: ref === "r1" ? await idCua(c, ref) : await idCua(c, ref), labeler_id: "u1", field, value: "x" });
  const ld0 = await luocDo(c), nhan0 = await anhChup(c), cu0 = await anhChup(c, COT_CU);
  assert.ok(!ld0.includes("saved_by"), "đối chứng: DB trước 188 chưa có cột xuất xứ");
  apTep(ten, M188);
  const ld1 = await luocDo(c);
  apTep(ten, M188);
  assert.equal(await luocDo(c), ld1, "áp lần hai đổi lược đồ");
  assert.equal(await anhChup(c, COT_CU), cu0, "áp 188 làm đổi cột cũ");

  const id = await idCua(c, "r1");
  await c.query("INSERT INTO eval_label_batches (batch_id, lat, model, prompt_version, autonomy_level, content_sha256) VALUES ('lo-1', 'nb2', 'm', 'v1', 2, 'x')");
  const luiDung = async (cau, vi) => {
    const truoc = [await luocDo(c), await anhChup(c)];
    assert.throws(() => apTep(ten, L188), (e) => { assert.match(String(e.stderr), cau, vi); return true; }, vi);
    assert.deepEqual([await luocDo(c), await anhChup(c)], truoc, `${vi}: lùi dừng mà có thay đổi`);
  };
  await luiDung(/còn 1 lô chờ, 0 dòng nhãn sinh từ lô/, "còn lô chờ");
  await c.query("UPDATE eval_label_batches SET status = 'approved', decided_by = 'u1', decided_at = now()");
  await nhan(c, { item_id: id, labeler_id: "u1", field: "stack", value: "05", ...XX.machine_batch("u1"), batch_id: "lo-1" });
  await luiDung(/còn 0 lô chờ, 1 dòng nhãn sinh từ lô/, "còn nhãn từ lô");
  await c.query("DELETE FROM eval_labels WHERE batch_id = 'lo-1'");
  await c.query("UPDATE eval_label_batches SET status = 'withdrawn', withdrawn_by = 'u1', withdrawn_at = now()");
  apTep(ten, L188);
  assert.equal(await luocDo(c), ld0, "lùi không trả đúng lược đồ trước khi áp");
  assert.equal(await anhChup(c), nhan0, "lùi làm đổi nhãn cũ");
  apTep(ten, L188);
  apTep(ten, M188);
  assert.equal(await luocDo(c), ld1, "áp lại sau khi lùi ra lược đồ khác");
});
async function idCua(c, ref) {
  const { rows } = await c.query("SELECT item_id FROM eval_label_items WHERE lat = 'nb2' AND ref_id = $1", [ref]);
  return rows.length ? Number(rows[0].item_id) : the(c, { ref });
}

test("NB2-AC-9 bốn bảng nhãn không lên cloud: cấy từng tên vào danh sách thì bộ soát gọi đúng tên", async () => {
  const { bangCamTrongFill, FILL } = await import("../sync-cloud.mjs");
  assert.deepEqual(bangCamTrongFill(FILL), []);
  const BANG_NHAN = ["eval_labels", "eval_label_batches", "eval_label_pending", "eval_label_pending_reasons"];
  assert.deepEqual(FILL.filter((b) => /^eval_label/.test(b)), []);
  for (const b of BANG_NHAN) assert.deepEqual(bangCamTrongFill([...FILL, b]), [b], `cấy ${b} mà bộ soát im`);
});
