// nap-dvhc-cu.test.mjs — PX1 danh-ba-phuong-xa-toan-quoc E10 (AC-10): code mới gộp vào main TRƯỚC khi máy thu áp 084
// vẫn chạy như cũ. DB thử (bản chép máy thu) đưa về trạng thái chưa 084 trong giao dịch (bản chép đã có 084 thì DROP cột,
// bảng trong giao dịch), rồi: bộ đọc tên = như cũ, gán S06/S03 = area_id đang lưu, reassign mới = reassign nhánh chính.
// Mọi thứ ROLLBACK. Không có bản chép thật (CI) → bỏ qua có lý do.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import pg from "pg";

import { coDanhBa, docPhuongHopLe, docThiTruongCoPhuong, docThiTruongCoXa, khuVucKhopTen } from "../lib/osm.mjs";
import { runReassign } from "../reassign-areas.mjs";
import { docTinNoi, doiChung, dungBoiCanh } from "./nap-dvhc-do.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const ROOT = join(import.meta.dirname, "../..");
const IM = { log() {}, warn() {} };

async function chuaAp084(t, fn, { truocXoa } = {}) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    const { rows: [r] } = await c.query(
      `SELECT (SELECT count(*)::int FROM areas WHERE region_type = 'market' AND country_code = 'vn') AS n`,
    );
    if (r.n < 34) return t.skip("không có bản chép thật của DB máy thu (CI dựng từ migration)");
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    // Bản chép máy thu sau 084 có tin, căn trỏ xã danh bạ (vd Hoàng Sa của Đà Nẵng): khu ấy do bản sau 084 ghi, trước 084
    // xã chưa có. Gỡ tham chiếu trong cùng giao dịch (tin, căn về khu cha; dòng số tính sẵn, thị trường đã lưu của xã bỏ đi)
    // rồi mới xoá xã — không thì khoá ngoại chặn (23503). Tập tin đã gỡ trả cho ca so «area_id đang lưu»: khu lưu của chúng
    // không thuộc trạng thái trước 084 nên không đem so.
    await c.query(`CREATE TEMP TABLE xa_dvhc ON COMMIT DROP AS SELECT id, parent_id FROM areas WHERE meta->>'source' = 'dvhc'`);
    const { rows: troXa } = await c.query(
      `SELECT o.offer_id FROM sale_offer_records o JOIN xa_dvhc x ON x.id = o.area_id`,
    );
    // Ca chiều đỏ cấy dữ liệu trong cùng giao dịch, trước khi xoá xã (cần id xã danh bạ còn sống).
    const cay = truocXoa ? await truocXoa(c) : undefined;
    // px1-ac10-nhan-tin-trai-tinh: giá trị nguồn ghi (G = goc của nhãn đè) trỏ xã danh bạ — cột đã bị lớp sau dời khỏi xã nên
    // troXa không thấy, nhưng G vẫn do bản sau 084 ghi. Đọc TRƯỚC khi xoá xã (goc là JSON, không có khoá ngoại giữ nó).
    const { rows: goXa } = await c.query(
      `SELECT o.offer_id FROM sale_offer_records o JOIN xa_dvhc x ON x.id = o.field_provenance -> 'area_id' ->> 'goc'
        WHERE o.area_id IS DISTINCT FROM x.id`,
    );
    await c.query(`
      UPDATE sale_offer_records o SET area_id = x.parent_id FROM xa_dvhc x WHERE o.area_id = x.id;
      UPDATE listing_records l SET area_id = x.parent_id FROM xa_dvhc x WHERE l.area_id = x.id;
      UPDATE properties p SET area_id = x.parent_id FROM xa_dvhc x WHERE p.area_id = x.id;
      DELETE FROM market_metrics WHERE area_id IN (SELECT id FROM xa_dvhc);
      DELETE FROM market_asset_stats WHERE area_id IN (SELECT id FROM xa_dvhc);
      DELETE FROM saved_markets WHERE area_id IN (SELECT id FROM xa_dvhc);
      UPDATE areas a SET parent_id = x.parent_id FROM xa_dvhc x WHERE a.parent_id = x.id AND a.meta->>'source' IS DISTINCT FROM 'dvhc';`);
    await c.query(`DROP TABLE IF EXISTS area_aliases; DROP INDEX IF EXISTS areas_admin_code_uq;
                   DELETE FROM areas WHERE meta->>'source' = 'dvhc'; ALTER TABLE areas DROP COLUMN IF EXISTS admin_code;`);
    const { rows: [v] } = await c.query(
      `SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'areas' AND column_name = 'admin_code') AS cot,
              to_regclass('area_aliases') IS NOT NULL AS bang`,
    );
    assert.deepEqual(v, { cot: false, bang: false }, "tiền đề: DB phải ở trạng thái chưa 084");
    await fn(c, { troXa: new Set(troXa.map((x) => x.offer_id)), goXa: new Set(goXa.map((x) => x.offer_id)), cay });
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

test("PX1-AC-10 bộ đọc tên chạy như cũ, in đúng một dòng «chưa áp 084»", (t) => chuaAp084(t, async (c) => {
  const dong = [];
  const goc = console.log;
  console.log = (...a) => dong.push(a.join(" "));
  try {
    assert.equal(await coDanhBa(c), false);
    assert.deepEqual(await docThiTruongCoXa(c), await docThiTruongCoPhuong(c));
    const tt = await docThiTruongCoPhuong(c);
    const { rows: cu } = await c.query(
      `SELECT id, name, parent_id FROM areas WHERE region_type = 'submarket' AND parent_id = ANY($1::text[])
       AND meta->>'source' = 'osm-phuong' AND NOT (meta ? 'lac') ORDER BY id`,
      [tt],
    );
    assert.deepEqual(await docPhuongHopLe(c, tt), cu);
  } finally {
    console.log = goc;
  }
  assert.equal(dong.filter((l) => l.startsWith("chưa áp 084")).length, 1);
}));

// HT4 px1-ac-10-so-dung-tin-gan-theo-ten: bộ gán PX1 «trước 084» chỉ biết gán theo tên trong bài và thị trường của nhóm — đúng
// thứ transform-zalo ghi vào cột area_id. Từ 21/11 lớp phường kế thừa từ dự án (DA45, migration 099) đè phường lên cột và giữ
// giá trị nguồn ghi ở field_provenance.area_id.goc. Ca so với G của 099 (giá trị nguồn ghi): G = goc khi cột bằng v của nhãn,
// ngược lại G = cột. Định nghĩa dương theo hợp đồng của 099, không liệt tên luật nào — lớp sau thêm luật mới không làm ca mục.
// Vì sao lọt: ca đỏ ngầm từ 18–21/11 (1.905–1.908 tin S03) vì CI bỏ qua (không có bản chép thật) và các dãy chạy suite trên bản
// mẫu DB thử dựng trước khi hai lớp ghi khu mới vào dữ liệu thật.
/** Sàn tập so (đo 22/11 trên bản chép DB máy thu: S03 2.177–2.186, trong đó 1.900–1.905 so với G): khoảng 70% số đo — co rút quá
 * 30% thì ca đỏ nêu số; dao động trong ngày (gom bài, lượt nạp) không chạm sàn. */
export const SAN_TIN_S03 = 1500;
export const SAN_TIN_SO_VOI_G = 1300;

/** Giá trị nguồn ghi (G của 099) cho mỗi tin S03 sống, và số tin có cột bị lớp sau đè, chia theo nhãn nguồn. */
export async function docGiaTriNguonGhi(c) {
  const { rows } = await c.query(
    `SELECT offer_id, area_id, field_provenance -> 'area_id' AS fp FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`);
  const g = new Map();
  const de = {};
  const matGoc = [];
  for (const r of rows) {
    // Nhãn đè (099): cột đang bằng v của nhãn. goc = NULL là hợp lệ (cột rỗng trước khi nhận phường); THIẾU khoá goc thì lớp
    // đè đã quên giữ giá trị nguồn ghi — ghi tên tin để ca đỏ, không lặng lẽ so với cột.
    const de_ = r.fp && r.fp.v !== undefined && r.fp.v === r.area_id;
    if (de_ && !("goc" in r.fp)) matGoc.push(r.offer_id);
    g.set(r.offer_id, de_ && "goc" in r.fp ? r.fp.goc ?? null : r.area_id);
    if (de_) { const k = `${r.fp.method ?? "?"}/${r.fp.nguon ?? "?"}`; de[k] = (de[k] ?? 0) + 1; }
  }
  return { g, de, matGoc };
}

// px1-ac10-nhan-tin-trai-tinh (GS giao 01/12): sau lượt áp DV5 (143 + 145, 30/11 22:21Z) ca đỏ «lệch 2» — hai tin S03 «lưu
// vn-hcmc-can-gio · mới null». Hai tin ấy mang nhãn `du-an-trai-tinh` của DV5: G (goc) là phường chữ bài ở tỉnh khác tỉnh dự
// án, nhóm không khai thị trường; bộ gán trước 084 không tái tạo được giá trị ấy. Tập so gỡ thêm hai lớp, đếm và in từng lớp:
//   · goXa      — G trỏ xã danh bạ (bản sau 084 ghi) mà cột đã bị lớp sau dời khỏi xã (troXa chỉ thấy cột);
//   · traiTinh  — tin mang nhãn `du-an-trai-tinh` (DV5): G là giá trị lớp DV5 đã bác vì trái tỉnh dự án.
// Trần: tổng tin S03 gỡ thêm không quá TRAN_GO_PHAN của tập S03 trước khi gỡ — lớp gỡ phình ra thì ca đỏ nêu số, không lặng
// lẽ co tập so; sàn SAN_TIN_S03 / SAN_TIN_SO_VOI_G vẫn áp sau khi gỡ. Assert lệch không đổi.
export const NHAN_TRAI_TINH = "du-an-trai-tinh";
/** Phần tối đa của tập S03 được gỡ thêm (goXa + traiTinh + baiAnh). Đo 01/12 trên DB máy thu: 32 tin trái tỉnh / 2.784 tin S03 đem so ≈ 1,1%. */
export const TRAN_GO_PHAN = 0.05;

/** Tin S03 sống mang nhãn trái tỉnh của DV5 ở field_provenance.area_id.nguon. */
export async function docTinTraiTinh(c) {
  const { rows } = await c.query(
    `SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL
       AND field_provenance -> 'area_id' ->> 'nguon' = $1`, [NHAN_TRAI_TINH]);
  return new Set(rows.map((r) => r.offer_id));
}

// px1-ac10-go-tin-bai-anh (GS giao 09/12): từ khi công tắc GT9 bật (from_date 2026-12-09) ca đỏ «lệch 13» — 13 tin S03 «lưu null
// · mới vn-hcmc», cả 13 dựng từ một bài có outcome=accepted trong s03_image_post_reads (119). Đường GT9 (bài chỉ có ảnh thành tin
// từ nhãn đọc gộp, luật Mạnh ký) ghi khu null, lớp registry_inherit/du-an sau đó gán phường; bộ gán trước 084 đọc chữ bài và
// nhóm nên không tái tạo được giá trị nguồn ghi của đường ấy. Lớp gỡ thứ ba:
//   · baiAnh    — tin S03 sống dựng từ bài ảnh GT9 đã nhận; chịu chung trần TRAN_GO_PHAN với goXa + traiTinh.
/** Tin S03 sống dựng từ bài ảnh GT9 đã nhận (outcome=accepted ở s03_image_post_reads); bảng chưa có (chưa áp 119) → rỗng. */
export async function docTinBaiAnh(c) {
  const { rows: [co] } = await c.query(`SELECT to_regclass('s03_image_post_reads') IS NOT NULL AS ok`);
  if (!co.ok) return new Set();
  const { rows } = await c.query(
    `SELECT o.offer_id FROM sale_offer_records o WHERE o.source = 'S03' AND o.retired_at IS NULL
       AND EXISTS (SELECT 1 FROM s03_image_post_reads s WHERE s.outcome = 'accepted' AND s.post_id = ANY(o.post_ids))`);
  return new Set(rows.map((r) => r.offer_id));
}

/** Gỡ khỏi tập so: troXa (cột trỏ xã danh bạ, như cũ), goXa, traiTinh, baiAnh — trả tập còn lại và số gỡ từng lớp (S03, S06). */
export function locTapSo(tin, { troXa, goXa = new Set(), traiTinh = new Set(), baiAnh = new Set() }) {
  const lopS03 = (o) => (troXa.has(o) ? "troXa" : goXa.has(o) ? "goXa" : traiTinh.has(o) ? "traiTinh" : baiAnh.has(o) ? "baiAnh" : null);
  const go = { troXa: 0, goXa: 0, traiTinh: 0, baiAnh: 0 };
  const s03 = tin.s03.filter((x) => { const l = lopS03(x.o.offer_id); if (l) go[l] += 1; return !l; });
  const s06 = tin.s06.filter((x) => { if (troXa.has(x.offer)) { go.troXa += 1; return false; } return true; });
  const them = go.goXa + go.traiTinh + go.baiAnh;
  const tran = Math.floor(tin.s03.length * TRAN_GO_PHAN);
  if (them > tran) {
    throw new Error(`PX1-AC-10 gỡ thêm ${them} tin S03 (goXa ${go.goXa} · traiTinh ${go.traiTinh} · baiAnh ${go.baiAnh}) vượt trần ${tran} = ${TRAN_GO_PHAN * 100}% của ${tin.s03.length}`);
  }
  return { tin: { ...tin, s03, s06 }, go, tran };
}

/** So tin S06 với cột (như cũ) và tin S03 với G; tập so rỗng hay dưới sàn là lỗi, không phải xanh. */
export function soVoiNguonGhi(tin, g, bc, { san = 0, sanG = 0 } = {}) {
  const soTin = tin.s06.length + tin.s03.length;
  if (soTin === 0) throw new Error("PX1-AC-10 tập so rỗng");
  const soG = tin.s03.filter((x) => g.has(x.o.offer_id) && g.get(x.o.offer_id) !== x.o.area_id).length;
  if (tin.s03.length < san) throw new Error(`PX1-AC-10 tập so S03 ${tin.s03.length} dưới sàn ${san}`);
  if (soG < sanG) throw new Error(`PX1-AC-10 tập so với G ${soG} dưới sàn ${sanG}`);
  const s03 = tin.s03.map((x) => ({ ...x, o: { ...x.o, area_id: g.has(x.o.offer_id) ? g.get(x.o.offer_id) : x.o.area_id } }));
  return { lech: doiChung({ ...tin, s03 }, bc), soTin, soG };
}

test("PX1-AC-10 gán S06, S03 bằng code mới = giá trị nguồn ghi", (t) => chuaAp084(t, async (c, { troXa, goXa }) => {
  const tinDu = await docTinNoi(c);
  // Tin mà khu lưu do bản sau 084 ghi (cột trỏ xã danh bạ, đã gỡ ở chuaAp084; hay G trỏ xã danh bạ) và tin mang nhãn trái
  // tỉnh của DV5, tin dựng từ bài ảnh GT9 không có giá trị «trước 084» để so — gỡ, đếm từng lớp, chịu trần (locTapSo).
  const traiTinh = await docTinTraiTinh(c);
  const baiAnh = await docTinBaiAnh(c);
  const { tin, go, tran } = locTapSo(tinDu, { troXa, goXa, traiTinh, baiAnh });
  assert.ok(tinDu.s06.length + tinDu.s03.length - tin.s06.length - tin.s03.length <= troXa.size + goXa.size + traiTinh.size + baiAnh.size,
    "chỉ được bỏ tin trỏ xã danh bạ (cột hay G), mang nhãn trái tỉnh hoặc dựng từ bài ảnh GT9");
  const { g, de, matGoc } = await docGiaTriNguonGhi(c);
  assert.deepEqual(matGoc.slice(0, 10), [], `PX1-AC-10 nhãn đè thiếu goc ở ${matGoc.length} tin`);
  const bc = await dungBoiCanh(c);
  const { lech, soTin, soG } = soVoiNguonGhi(tin, g, bc, { san: SAN_TIN_S03, sanG: SAN_TIN_SO_VOI_G });
  console.log(`# PX1-AC-10 đem so: S06 ${tin.s06.length} · S03 ${tin.s03.length} (trong đó ${soG} so với giá trị nguồn ghi vì cột bị lớp sau đè) · tin trỏ xã danh bạ đã gỡ, không so ${troXa.size} · cột bị đè toàn bộ S03 sống theo nhãn ${JSON.stringify(de)}`);
  console.log(`# PX1-AC-10 gỡ khỏi tập so: cột trỏ xã danh bạ ${go.troXa} · G trỏ xã danh bạ ${go.goXa} · nhãn ${NHAN_TRAI_TINH} ${go.traiTinh} · trần gỡ thêm ${tran} · bài ảnh GT9 ${go.baiAnh}`);
  assert.ok(soTin > 0);
  assert.deepEqual(lech.slice(0, 10), [], `PX1-AC-10 lệch ${lech.length}`);
  // Đối soát: so với cột như cũ thì mọi tin lệch đều là tin có cột bị đè — không tin nào lệch vì lý do khác bị G che.
  const daDe = new Set(tin.s03.filter((x) => g.get(x.o.offer_id) !== x.o.area_id).map((x) => x.o.offer_id));
  const lechCot = doiChung(tin, bc);
  const ngoai = lechCot.filter((l) => !daDe.has(l.split(" ")[1].replace(/:$/, "")));
  console.log(`# PX1-AC-10 so với cột như cũ: lệch ${lechCot.length}, ngoài tập bị đè ${ngoai.length}`);
  assert.deepEqual(ngoai.slice(0, 10), [], `PX1-AC-10 ${ngoai.length} tin lệch so với cột mà không bị lớp sau đè`);
}));

// px1-ac10-go-tin-bai-anh chiều đỏ, thuần (không DB): bỏ lớp baiAnh thì tin bài ảnh còn trong tập so; có lớp thì đúng các tin ấy
// rời tập so và được đếm; lớp baiAnh chịu chung trần với goXa + traiTinh, vượt thì ném nêu số từng lớp.
test("PX1-AC-10 chiều đỏ: lớp bài ảnh GT9 — bỏ lớp thì tin bài ảnh còn trong tập so; có lớp thì rời, được đếm; quá trần chung thì ném", () => {
  const tin = { s06: [{ offer: "s06-a" }], s03: Array.from({ length: 40 }, (_, i) => ({ o: { offer_id: `s03-${i}` } })) };
  const baiAnh = new Set(["s03-1", "s03-2"]);
  const ids = (r) => r.tin.s03.map((x) => x.o.offer_id);
  const khong = locTapSo(tin, { troXa: new Set() });
  assert.ok(ids(khong).includes("s03-1") && ids(khong).includes("s03-2"), "bỏ lớp baiAnh mà tin bài ảnh đã rời tập so");
  assert.equal(khong.go.baiAnh, 0);
  const co = locTapSo(tin, { troXa: new Set(), baiAnh });
  assert.deepEqual(tin.s03.map((x) => x.o.offer_id).filter((o) => !ids(co).includes(o)), ["s03-1", "s03-2"], "lớp baiAnh gỡ sai tin");
  assert.deepEqual(co.go, { troXa: 0, goXa: 0, traiTinh: 0, baiAnh: 2 });
  assert.equal(co.tin.s06.length, 1, "lớp baiAnh không được chạm S06");
  // Trần = floor(40 × 5%) = 2: ba tin bài ảnh, hay một G trỏ xã + hai bài ảnh, đều vượt.
  assert.throws(() => locTapSo(tin, { troXa: new Set(), baiAnh: new Set(["s03-1", "s03-2", "s03-3"]) }),
    /PX1-AC-10 gỡ thêm 3 tin S03 \(goXa 0 · traiTinh 0 · baiAnh 3\) vượt trần 2/);
  assert.throws(() => locTapSo(tin, { troXa: new Set(), goXa: new Set(["s03-9"]), baiAnh }),
    /PX1-AC-10 gỡ thêm 3 tin S03 \(goXa 1 · traiTinh 0 · baiAnh 2\) vượt trần 2/);
});

test("PX1-AC-10 chiều đỏ: phá ánh xạ tên → khu thì lệch trên chính tập so; tập so rỗng thì ném", (t) => chuaAp084(t, async (c, { troXa }) => {
  const tin = await docTinNoi(c);
  tin.s06 = tin.s06.filter((x) => !troXa.has(x.offer));
  tin.s03 = tin.s03.filter((x) => !troXa.has(x.o.offer_id));
  const { g } = await docGiaTriNguonGhi(c);
  const bc = await dungBoiCanh(c);
  // Phá: mỗi phường trong ánh xạ tên của S03 (bc.entries) trỏ sang id của phường kế tiếp cùng thị trường.
  const goc = bc.entries;
  const hong = { ...bc, entries: (ms) => { const e = goc(ms); return e.map((x, i) => ({ ...x, id: e[(i + 1) % e.length].id })); } };
  const { lech, soG } = soVoiNguonGhi(tin, g, hong);
  assert.ok(lech.length > 0, "PX1-AC-10 chiều đỏ: phá ánh xạ tên → khu mà ca không lệch — thước chết");
  assert.throws(() => soVoiNguonGhi({ ...tin, s06: [], s03: [] }, g, bc), /PX1-AC-10 tập so rỗng/);
  // Dưới sàn: cắt tập S03 xuống 10 tin thì ném, thông điệp nêu số.
  assert.throws(() => soVoiNguonGhi({ ...tin, s03: tin.s03.slice(0, 10) }, g, bc, { san: SAN_TIN_S03 }),
    new RegExp(`PX1-AC-10 tập so S03 10 dưới sàn ${SAN_TIN_S03}`));
  // Nhãn đè thiếu goc: cấy trong giao dịch (xoá khoá goc của một tin có nhãn) thì bộ đọc nêu đúng tin đó.
  const { rows: [mot] } = await c.query(`SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL
    AND field_provenance -> 'area_id' ? 'goc' AND field_provenance -> 'area_id' ->> 'v' = area_id LIMIT 1`);
  assert.ok(mot, "PX1-AC-10 chiều đỏ: bản chép không có tin nhãn đè còn goc để cấy");
  await c.query(`UPDATE sale_offer_records SET field_provenance = jsonb_set(field_provenance, '{area_id}', (field_provenance -> 'area_id') - 'goc')
                  WHERE offer_id = $1`, [mot.offer_id]);
  assert.deepEqual((await docGiaTriNguonGhi(c)).matGoc, [mot.offer_id], "PX1-AC-10 chiều đỏ: nhãn đè thiếu goc phải nêu đúng tin");
  // Lỗi cũ: so với cột sau khi lớp sau đè (bỏ G) thì lệch ở các tin có cột bị đè. Tập bị đè phải đủ sàn — rỗng là thước chết.
  assert.ok(soG >= SAN_TIN_SO_VOI_G, `PX1-AC-10 chiều đỏ: tập so với G ${soG} dưới sàn ${SAN_TIN_SO_VOI_G} — phép thử bỏ G không còn nghĩa`);
  assert.ok(doiChung(tin, bc).length > 0, "PX1-AC-10 chiều đỏ: bỏ G mà không lệch — ca không còn phân biệt cột bị đè");
}));

// px1-ac10-nhan-tin-trai-tinh chiều đỏ: cấy trong giao dịch một tin có G trỏ xã danh bạ (trước khi xoá xã) và một tin mang
// nhãn trái tỉnh với G ở tỉnh khác; bỏ lớp gỡ tương ứng thì lệch nêu đúng tin cấy, có lớp gỡ thì tin cấy rời tập so và được đếm;
// lớp gỡ phình quá trần thì ném nêu số.
/** Một tin S03 sống, một bài có trong stg, cột không phải xã danh bạ, chưa có nhãn đè (không khoá v), bỏ qua tin trong `tru`. */
async function chonTinS03(c, tru = []) {
  const { rows: [r] } = await c.query(
    `SELECT o.offer_id, o.area_id FROM sale_offer_records o
       JOIN stg_zalo_posts p ON p.post_id::text = o.post_ids[1]::text
       JOIN areas a ON a.id = o.area_id AND a.meta->>'source' = 'osm-phuong'
      WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) = 1
        AND NOT coalesce(o.field_provenance -> 'area_id' ? 'v', false) AND NOT (o.offer_id = ANY($1::text[]))
      ORDER BY o.offer_id LIMIT 1`, [tru]);
  return r;
}
const nhanDe = (v, goc, nguon) => ({ v, goc, nguon, method: "registry_inherit", tier: "inferred" });
async function datNhan(c, offerId, nhan) {
  await c.query(`UPDATE sale_offer_records SET field_provenance = jsonb_set(coalesce(field_provenance, '{}'::jsonb), '{area_id}', $2::jsonb)
                  WHERE offer_id = $1`, [offerId, JSON.stringify(nhan)]);
}

test("PX1-AC-10 chiều đỏ: G trỏ xã danh bạ và nhãn trái tỉnh — bỏ lớp gỡ thì lệch nêu đúng tin; lớp gỡ quá trần thì ném", (t) => chuaAp084(t, async (c, { troXa, goXa, cay }) => {
  // Tin cấy G = xã danh bạ (chuaAp084 đã đọc goXa sau khi cấy).
  assert.ok(goXa.has(cay.x), `PX1-AC-10 chiều đỏ: goXa không thấy tin cấy G trỏ xã danh bạ ${cay.x}`);
  // Tin cấy nhãn trái tỉnh: G là một phường ở tỉnh khác tỉnh của cột.
  const y = await chonTinS03(c, [cay.x]);
  assert.ok(y, "PX1-AC-10 chiều đỏ: bản chép không có tin S03 để cấy nhãn trái tỉnh");
  const { rows: [khac] } = await c.query(
    `SELECT a.id FROM areas a, areas b WHERE b.id = $1 AND a.region_type = 'submarket' AND a.meta->>'source' = 'osm-phuong'
        AND a.parent_id IS DISTINCT FROM b.parent_id ORDER BY a.id LIMIT 1`, [y.area_id]);
  await datNhan(c, y.offer_id, nhanDe(y.area_id, khac.id, NHAN_TRAI_TINH));
  const tinDu = await docTinNoi(c);
  const { g } = await docGiaTriNguonGhi(c);
  const traiTinh = await docTinTraiTinh(c);
  assert.ok(traiTinh.has(y.offer_id), "PX1-AC-10 chiều đỏ: docTinTraiTinh không thấy tin cấy nhãn trái tỉnh");
  const bc = await dungBoiCanh(c);
  const lechCua = (r, id) => r.lech.filter((l) => l.startsWith(`S03 ${id}:`));
  // Bỏ lớp goXa: tin cấy vào tập so, G là xã đã xoá — bộ gán trước 084 không ra được → lệch nêu đúng tin.
  const khongGoXa = soVoiNguonGhi(locTapSo(tinDu, { troXa, traiTinh }).tin, g, bc);
  assert.deepEqual(lechCua(khongGoXa, cay.x).map((l) => l.split(" · ")[0]), [`S03 ${cay.x}: lưu ${cay.xa}`],
    "PX1-AC-10 chiều đỏ: bỏ lớp goXa mà tin G trỏ xã danh bạ không lệch");
  // Bỏ lớp traiTinh: lệch nêu đúng tin cấy nhãn trái tỉnh với G ở tỉnh khác.
  const khongTraiTinh = soVoiNguonGhi(locTapSo(tinDu, { troXa, goXa }).tin, g, bc);
  assert.deepEqual(lechCua(khongTraiTinh, y.offer_id).map((l) => l.split(" · ")[0]), [`S03 ${y.offer_id}: lưu ${khac.id}`],
    "PX1-AC-10 chiều đỏ: bỏ lớp traiTinh mà tin nhãn trái tỉnh không lệch");
  // Đủ ba lớp: hai tin cấy rời tập so, được đếm.
  const du = locTapSo(tinDu, { troXa, goXa, traiTinh });
  const r = soVoiNguonGhi(du.tin, g, bc);
  assert.deepEqual([...lechCua(r, cay.x), ...lechCua(r, y.offer_id)], [], "PX1-AC-10: tin cấy vẫn trong tập so khi đủ lớp gỡ");
  assert.ok(du.go.goXa >= 1 && du.go.traiTinh >= 1, `PX1-AC-10: số gỡ không đếm tin cấy (${JSON.stringify(du.go)})`);
  // Trần: coi mọi tin S03 là trái tỉnh thì ném nêu số.
  const tatCa = new Set(tinDu.s03.map((x) => x.o.offer_id));
  assert.throws(() => locTapSo(tinDu, { troXa, goXa, traiTinh: tatCa }), /PX1-AC-10 gỡ thêm \d+ tin S03 .* vượt trần \d+/);
}, {
  truocXoa: async (c) => {
    const x = await chonTinS03(c);
    assert.ok(x, "PX1-AC-10 chiều đỏ: bản chép không có tin S03 để cấy G trỏ xã danh bạ");
    const { rows: [xa] } = await c.query(`SELECT id FROM areas WHERE meta->>'source' = 'dvhc' ORDER BY id LIMIT 1`);
    assert.ok(xa, "PX1-AC-10 chiều đỏ: bản chép không có xã danh bạ để cấy");
    await datNhan(c, x.offer_id, nhanDe(x.area_id, xa.id, "du-an"));
    return { x: x.offer_id, xa: xa.id };
  },
}));

test("PX1-AC-10 reassign mới cho cùng kết quả với reassign của nhánh chính", (t) => chuaAp084(t, async (c) => {
  const tam = join(ROOT, `pipeline/.tmp-main-reassign-${process.pid}.mjs`);
  let goc;
  try {
    goc = execFileSync("git", ["show", "origin/main:pipeline/reassign-areas.mjs"], { cwd: ROOT, encoding: "utf8" });
  } catch {
    return t.skip("không đọc được origin/main:pipeline/reassign-areas.mjs");
  }
  writeFileSync(tam, goc);
  try {
    const { runReassign: runCu } = await import(tam);
    const tom = (r) => JSON.stringify({
      moves: r.moves, dropped: r.dropped.map((d) => d.id).sort(), removed: r.removed.map((d) => d.id).sort(),
      stale: [...r.stale].sort(),
    });
    await c.query("SAVEPOINT a");
    const moi = tom(await runReassign(c, ["hanoi", "hcmc", "danang"], { log: IM }));
    await c.query("ROLLBACK TO SAVEPOINT a");
    const cu = tom(await runCu(c, ["hanoi", "hcmc", "danang"], { log: IM }));
    assert.equal(moi, cu);
  } finally {
    rmSync(tam, { force: true });
  }
}));

test("PX1-AC-10 chiều đỏ: bỏ kiểm cột thì câu khớp tên gãy khi chưa áp 084", (t) => chuaAp084(t, async (c) => {
  await c.query("SAVEPOINT a");
  await assert.rejects(
    c.query(`SELECT id FROM areas WHERE region_type = 'submarket' AND ${khuVucKhopTen("", true)}`),
    /admin_code/,
    "PX1-AC-10 gãy khi chưa áp 084: column admin_code",
  );
  await c.query("ROLLBACK TO SAVEPOINT a");
}));
