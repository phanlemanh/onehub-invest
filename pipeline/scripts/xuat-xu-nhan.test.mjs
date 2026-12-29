// xuat-xu-nhan.test.mjs — NB2 xuat-xu-nhan-lop-cho: hàm thuần của xuất xứ nhãn, không DB. Ca DB ở xuat-xu-nhan.itest.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { XUAT_XU, xuatXu, yeuNhat } from "../lib/xuat-xu-nhan.mjs";
import { bamDong, docTapDongBang, dongBang } from "../label-dong-bang.mjs";
import { chamTheoXuatXu, xuatXuTheoTin } from "../eval-classify.mjs";
import { CACH_DOC, chamO } from "../lib/eval-classify.mjs";
import { giuNhap, giuNhapTheoXuatXu } from "../lib/do-hang-ngay.mjs";
import { COT, rutSo, veCsv } from "../label-xuat-xu-rut-so.mjs";
import { docTepRutGon } from "../label-xuat-xu-ghi.mjs";
import { BANG, ghiSoGia } from "./xuat-xu-nhan-so-gia.mjs";

const bamTep = (s) => createHash("sha256").update(s).digest("hex");
const MAY = { saved_by: "machine", draft_source: null };
const NHAP = { saved_by: "human", draft_source: "ghep" };
const MU = { saved_by: "human", draft_source: null };
const LA = { saved_by: "unknown", draft_source: null };

test("NB2 xếp xuất xứ: bốn giá trị, thiếu cột hay giá trị lạ là unknown", () => {
  assert.deepEqual([MAY, NHAP, MU, LA, {}, { saved_by: "bot" }].map(xuatXu),
    ["machine_batch", "human_after_draft", "human_blind", "unknown", "unknown", "unknown"]);
  assert.equal(xuatXu({ saved_by: "machine", draft_source: "ghep" }), "machine_batch");
});

test("NB2 xuất xứ yếu nhất: đủ sáu cặp, hai chiều; không có dòng nào là unknown", () => {
  assert.deepEqual([...XUAT_XU], ["unknown", "machine_batch", "human_after_draft", "human_blind"]);
  for (const [a, b, mong] of [
    ["human_blind", "human_after_draft", "human_after_draft"], ["human_blind", "machine_batch", "machine_batch"], ["human_blind", "unknown", "unknown"],
    ["human_after_draft", "machine_batch", "machine_batch"], ["human_after_draft", "unknown", "unknown"], ["machine_batch", "unknown", "unknown"],
  ]) assert.deepEqual([yeuNhat([a, b]), yeuNhat([b, a])], [mong, mong], `${a} × ${b}`);
  assert.equal(yeuNhat([]), "unknown");
});

const dongNhan = (ref_id, labeler_id, them) => ["building", "stack", "unit_number"].map((field) =>
  ({ ref_id, stratum: "g1", labeler_id, field, value: field === "building" ? "A1" : null, ...them }));

test("NB2 đóng băng: mỗi dòng mang xuất xứ yếu nhất và model; hai model khác nhau thì để rỗng", () => {
  const { dong } = dongBang([
    ...dongNhan("r1", "u1", { ...MU, model: null }),
    ...dongNhan("r2", "u1", { ...MAY, model: "m-a" }),
    ...dongNhan("r3", "u1", { ...MU, model: null }), ...dongNhan("r3", "u2", { ...NHAP, model: "m-a" }),
    ...dongNhan("r4", "u1", { ...NHAP, model: "m-a" }), ...dongNhan("r4", "u2", { ...NHAP, model: "m-b" }),
    ...dongNhan("r5", "u1", {}),
  ]);
  assert.deepEqual(dong.map((d) => [d.ref_id, d.provenance, d.model]), [
    ["r1", "human_blind", null], ["r2", "machine_batch", "m-a"], ["r3", "human_after_draft", null], ["r4", "human_after_draft", null], ["r5", "unknown", null]]);
  assert.deepEqual(Object.keys(dong[0]), ["building", "model", "provenance", "ref_id", "stack", "stratum", "unit_number"]);
});

test("NB2 đọc tệp đóng băng đời trước: băm tính trên dòng gốc, thiếu xuất xứ đọc ra unknown", () => {
  const tep = join(mkdtempSync(join(tmpdir(), "nb2-")), "cu.json");
  const dong = [{ building: "A1", ref_id: "r1", stack: null, stratum: "g1", unit_number: null }];
  writeFileSync(tep, JSON.stringify({ lat: "x", sha256: bamDong(dong), so_dong: 1, dong }));
  const x = docTapDongBang(tep);
  assert.equal(x.sha256, bamDong(dong));
  assert.deepEqual(x.dong, [{ ...dong[0], model: null, provenance: "unknown" }]);
  writeFileSync(tep, JSON.stringify({ ...JSON.parse(readFileSync(tep, "utf8")), sha256: "0" }));
  assert.throws(() => docTapDongBang(tep), /băm trong tệp/);
});

const nhanTin = (kind) => ({ kind: { value: kind, not_stated: false }, property_type: { value: "apartment", not_stated: false } });

test("NB2 chấm cách đọc theo xuất xứ: tổng các nhóm bằng số chung ở từng ô", () => {
  const tin = [["a", "sale", MU], ["b", "sale", MAY], ["c", "rent_lt", NHAP], ["d", "sale", LA]].map(([id, k]) =>
    ({ id, text: "Bán căn hộ 2PN 64 m2 giá 3,1 tỷ", nhan: nhanTin(k) }));
  const dong = [["a", MU], ["b", MAY], ["c", NHAP], ["d", LA]].flatMap(([ref_id, x]) => [{ ref_id, field: "kind", basis: "chu_bai", ...x }]);
  const theo = xuatXuTheoTin(tin, [...dong,
    { ref_id: "a", field: "view", basis: "chu_bai", ...LA },              // ô bất đồng: không có trong nhan của tin
    { ref_id: "a", field: "kind", basis: "danh_muc_cdt", ...LA }]);       // căn cứ ngoài tin: không vào phép chấm
  assert.deepEqual(Object.fromEntries(theo), { a: "human_blind", b: "machine_batch", c: "human_after_draft", d: "unknown" });
  const chung = chamO({ tin });
  const nhom = chamTheoXuatXu(tin, theo);
  assert.deepEqual(Object.keys(nhom), [...XUAT_XU]);
  for (const o of chung) {
    const cung = Object.values(nhom).map((ds) => ds.find((x) => x.phan_khuc === o.phan_khuc && x.cach_doc === o.cach_doc && x.truong === o.truong));
    assert.equal(cung.reduce((s, x) => s + (x?.n ?? 0), 0), o.n, `${o.phan_khuc} ${o.truong} n`);
    assert.equal(cung.reduce((s, x) => s + (x?.dung ?? 0), 0), o.dung ?? 0, `${o.phan_khuc} ${o.truong} đúng`);
  }
  assert.ok(CACH_DOC.parser);
});

test("NB2 giữ nháp theo xuất xứ: tổng các nhóm bằng số chung, số chung không đổi khi thẻ mang xuất xứ", () => {
  const the = [MU, MAY, NHAP, LA, null].map((x, i) => ({
    ngay: "2026-12-20", item_id: i, draft: { hien: "ghep", o_nguoi: [], cach_doc: { ghep: { trang_thai: "co", o: { kind: "sale", bedrooms: "2" } } } },
    nhan: x ? { kind: { value: i === 1 ? "rent_lt" : "sale", not_stated: false }, bedrooms: { value: "2", not_stated: false } } : null,
    xuat_xu: x ? [x] : null }));
  const chung = giuNhap(the, "2026-12-20");
  assert.deepEqual(giuNhap(the.map(({ xuat_xu: _b, ...t }) => t), "2026-12-20"), chung);
  const nhom = giuNhapTheoXuatXu(the, "2026-12-20");
  assert.deepEqual(Object.keys(nhom), [...XUAT_XU]);
  for (const r of chung.dong) {
    const cung = Object.values(nhom).map((g) => g.dong.find((d) => d.cach_doc === r.cach_doc && d.o === r.o));
    assert.equal(cung.reduce((s, d) => s + (d?.tuan_nay.n ?? 0), 0), r.tuan_nay.n, `${r.o} n`);
    assert.equal(cung.reduce((s, d) => s + (d?.tuan_nay.giu ?? 0), 0), r.tuan_nay.giu, `${r.o} giữ`);
  }
  assert.equal(nhom.machine_batch.dong.find((d) => d.o === "kind").tuan_nay.giu, 0);
  assert.equal(nhom.human_blind.dong.find((d) => d.o === "kind").tuan_nay.giu, 1);
});

const MA = { b1: 11, b2: 12, b3: 13, b4: 14, c1: 21, c2: 22, t1: 31, s1: 41, s2: 42, s3: 43 };

test("NB2 rút bốn sổ: từng thẻ ra đúng bảng viết tay, sổ không ghi kết quả thì không vào tệp", () => {
  const thuMuc = mkdtempSync(join(tmpdir(), "nb2-so-"));
  const bam = ghiSoGia(thuMuc, (k) => MA[k]);
  const dong = rutSo({ thuMuc, bam });
  assert.deepEqual(dong, Object.entries(BANG).map(([k, d]) => ({ item_id: String(MA[k]), ...d })).sort((a, b) => a.lat.localeCompare(b.lat) || a.item_id - b.item_id)
    .map((d) => Object.fromEntries(COT.map((c) => [c, d[c]]))));
  const chu = veCsv(dong);
  assert.equal(chu.split("\n")[0], "lat,item_id,saved_by,draft_source,model,ledger_batch,reviewed_at");
  for (const cam of ["chữ, có phẩy", "sửa toà", "Mạnh", "A1"]) assert.ok(!chu.includes(cam), `tệp rút gọn chứa «${cam}»`);
  const tep = join(thuMuc, "rut.csv");
  writeFileSync(tep, chu);
  assert.deepEqual(docTepRutGon(tep, bamTep(chu)), dong);
  assert.throws(() => docTepRutGon(tep, "0".repeat(64)), /sai băm/);
  writeFileSync(tep, chu.replace("ledger_batch", "chu_bai"));
  assert.throws(() => docTepRutGon(tep, bamTep(readFileSync(tep, "utf8"))), /bảy cột/);
  assert.throws(() => rutSo({ thuMuc, bam: { ...bam, "hai-khu-truc": "0".repeat(64) } }), /hai-khu-truc.*sai băm/);
});
