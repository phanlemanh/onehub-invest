// toa-quy-uoc-nhom-fixture.mjs — fixture dùng chung của toa-quy-uoc-nhom.itest.mjs (GCQ2 ghi-suy-ra-tu-quy-uoc-nhom).
// Chỉ gọi trong BEGIN … ROLLBACK trên DB của riêng lượt (oneinvest_suite_*). Khoá nhóm fixture mang tiền tố `gcq2fx<pid>-nhom-`, tên
// nhóm `gcq2fx<pid>-ten-nhom-` để thước soát evidence, stdout, stderr không lộ chúng.
//
// LUẬT FIXTURE (E2): quy ước chỉ vào DB qua `khaiQuyUoc` (lệnh nạp GCQ1) và trạng thái chỉ qua `doQuyUoc` (lệnh đo GCQ1) trên nhãn
// fixture. Tệp này và itest KHÔNG có câu ghi nào nhắm hai bảng quy ước — ca «dò mã fixture» của itest đọc nguồn hai tệp để giữ luật.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { khaiQuyUoc } from "../khai-so-nhom.mjs";
import { textHash } from "../lib/eval-labels.mjs";
import { doQuyUoc } from "../scripts/do-quy-uoc-nhom.mjs";
import { TEST_POST_SQL_T } from "../scripts/test-data-residue.mjs";

export const GOC = join(import.meta.dirname, "..", "..");
const mig = (t) => readFileSync(join(GOC, "db/migrations", t), "utf8");
export const MIG_152 = mig("152_group_writing_conventions.sql");
export const MIG_155 = mig("155_offer_building_quy_uoc.sql");
const MIG_131 = mig("131_ghep_truc_can_tren_tin.sql");

/** Thân offer_building của 131 (khối «4.») — dựng lại view cũ cho ca «DB chưa áp 155». */
export const VIEW_131 = (() => {
  const m = MIG_131.match(/CREATE OR REPLACE VIEW offer_building AS[\s\S]*?FROM xet;/);
  if (!m) throw new Error("fixture: không tìm thấy thân offer_building trong 131");
  return m[0];
})();

/** Bản phá AC-5: bỏ rào chữ bài thắng trong view (khối giữa hai dấu `rao-chu-bai-thang`). */
export const MIG_155_BO_RAO = (() => {
  const s = MIG_155.replace(/-- rao-chu-bai-thang[\s\S]*?-- \/rao-chu-bai-thang/, "AND true");
  if (s === MIG_155) throw new Error("fixture: 155 không còn dấu rao-chu-bai-thang — sửa bản phá");
  return s;
})();

/** Nạp 152 và 155 trong giao dịch của ca (khoá 33033 như mọi test nạp migration — pipeline/CLAUDE.md bẫy 6). */
export async function napMig(c, { co152 = true, co155 = true, mig155 = MIG_155 } = {}) {
  await c.query("SELECT pg_advisory_xact_lock(33033)");
  if (co152) await c.query(MIG_152);
  if (co155) await c.query(mig155);
}

/** Chữ bài «chữ im»: bộ đọc không đọc ra toà, bí danh «tòa R» khớp (cùng khuôn nhóm C của fixture GCQ1). */
export const chuIm = (k) => `Cho thuê căn tòa R đẹp, gọi em lần thứ ${k}`;
/** Quy ước toà của một thẻ: «tòa R» → R2 (v1); `them` thêm bí danh để lên phiên bản. */
export const quyUoc = (cc, them = []) => ({ card_code: cc, bi_danh_toa: [{ viet: "tòa R", toa: "R2" }, ...them] });

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const khoaVatThe = (tienTo, pid, i) => {
  const so = [...String(pid)].map((d) => CROCKFORD[Number(d)]).join("");
  return `${tienTo}_${`GCQ2${so}X${CROCKFORD[i]}`.padEnd(26, "0")}`;
};

/**
 * Dựng fixture:
 *   - dự án P1 (vùng V1, V2 con), P2; toà R2 (V1), R3 (V2), R4 (V1, dùng cho ca «toà nghỉ»), Q2 (P2) — bảng buildings + tên
 *     registry_aliases kind `ten`, để docNguCanh của GCQ1 và danh bạ GCQ2 cùng thấy;
 *   - thẻ đã duyệt A [P1], B [P1], C [P1], D [P1] (D không quy ước), E [P2];
 *   - tin: mượn tin S03 căn hộ có sẵn, thay `post_ids` bằng bài fixture (bài mượn một snapshot thật để không bị gạt là bài thử).
 * @returns {Promise<object>}
 */
export async function dungFixture(c) {
  const T = `gcq2fx${process.pid}`;
  const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
  const { rows: [snap] } = await c.query(`SELECT snapshot_id FROM stg_zalo_posts t WHERE NOT (${TEST_POST_SQL_T}) LIMIT 1`);
  if (!snap?.snapshot_id) throw new Error("fixture: DB thử không có snapshot thật nào để mượn");
  const nut = async (loai, ten, cha = null) => String((await mot(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ($1, $2, $3, $4) RETURNING id`, [loai, ten, `${T}-${ten}`, cha])).id);
  const P1 = await nut("project", `${T}-p1`), P2 = await nut("project", `${T}-p2`);
  const V1 = await nut("subzone", `${T}-v1`, P1), V2 = await nut("subzone", `${T}-v2`, P1);
  let soToa = 0;
  const toa = async (ten, vung) => {
    const key = khoaVatThe("bld", process.pid, soToa++);
    const { upi } = await mot(
      `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
       VALUES ($1, $2, 'urn:onehub:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh') RETURNING upi`, [key, vung]);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S16')`, [key, ten]);
    return { key, upi, vung };
  };
  const toaCua = { R2: await toa("R2", V1), R3: await toa("R3", V2), R4: await toa("R4", V1), Q2: await toa("Q2", P2) };

  const khoa = Object.fromEntries(["a", "b", "c", "d", "e"].map((k) => [k, `${T}-nhom-${k}`]));
  const tenNhom = Object.fromEntries(Object.keys(khoa).map((k) => [k, `${T}-ten-nhom-${k}`]));
  const the = async (k, du) => (await mot(
    `INSERT INTO group_address_cards (group_key, status, project_node_ids) VALUES ($1, 'da_duyet', $2::bigint[]) RETURNING card_code`,
    [khoa[k], du])).card_code;
  const cc = { a: await the("a", [P1]), b: await the("b", [P1]), c: await the("c", [P1]), d: await the("d", [P1]), e: await the("e", [P2]) };

  // Bài S03 của nhóm (tên nhóm fixture đi kèm để thước soát lộ tên nhóm). Không dấu thử: snapshot thật, agent rỗng.
  const bai = async (k, ma, chu) => {
    const pid = `${T}-${ma}`;
    await c.query(
      `INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, conversation_id, group_name, captured_at) VALUES ($1, $2, $3, $4, $5, now())`,
      [pid, snap.snapshot_id, chu, khoa[k], tenNhom[k]]);
    return pid;
  };

  // Tin mượn: tin S03 căn hộ có sẵn, thay toàn bộ bài bằng bài fixture.
  const { rows: muon } = await c.query(
    `SELECT offer_id FROM sale_offers WHERE source = 'S03' AND property_type = 'apartment' ORDER BY offer_id LIMIT 40`);
  if (muon.length < 20) throw new Error("fixture: DB thử thiếu tin S03 căn hộ để mượn (cần 20)");
  let soTin = 0;
  const tin = async (...posts) => {
    const { offer_id } = muon[soTin++];
    await c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [offer_id, posts]);
    return offer_id;
  };

  return { T, P1, P2, V1, V2, toa: toaCua, khoa, tenNhom, cc, snap: snap.snapshot_id, bai, tin, tienToKhoa: `${T}-nhom-`, tienToTen: `${T}-ten-nhom-` };
}

/** Ghi một phát biểu toà/vùng cấy tay (ghép toà giả lập, hay quy ước cấy cho ca view). Không đụng bảng quy ước. */
export const ghiPhatBieu = (c, post, field, value, { rule_id = "ghep-toa-cot", evidence = { nguon: "cot", ten: "thu" } } = {}) => c.query(
  `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   VALUES ('Property', $1, $2, $3, 'inferred', 'e1_rule', $4, $5, $6::jsonb, now())`,
  [`S03:${post}`, field, value, rule_id === "quy-uoc-nhom-toa" ? "quy-uoc-nhom-toa@1" : "ghep-toa@1", rule_id, JSON.stringify(evidence)]);

let tam = null;
/** Tệp quy ước tạm cho khaiQuyUoc (ngoài cây kho). */
export function tepQuyUoc(noiDung) {
  tam ??= mkdtempSync(join(tmpdir(), "gcq2-itest-"));
  const f = join(tam, `q${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(f, JSON.stringify(noiDung));
  return f;
}

/** Nạp quy ước bằng lệnh nạp GCQ1. Lỗi kiểm → ném (fixture hỏng). */
export async function napQuyUoc(c, muc) {
  const kq = await khaiQuyUoc(c, tepQuyUoc({ quy_uoc: muc }), { ghi: true, out: () => {} });
  if (kq.loi.length) throw new Error(`fixture: quy ước không qua kiểm GCQ1: ${kq.loi.join("; ")}`);
  return kq;
}

/** Nhãn toà cho n bài «chữ im» của một nhóm (lát riêng của lượt) — nguyên liệu cho lệnh đo GCQ1. Trả item_id. */
export async function ganNhan(c, f, k, n, nhanToa, { tu = 1 } = {}) {
  const ids = [];
  for (let i = tu; i < tu + n; i++) {
    const chu = chuIm(`${k}${i}`);
    const pid = await f.bai(k, `nhan-${k}${i}`, chu);
    const { rows: [{ item_id }] } = await c.query(
      `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed) VALUES ($1, 'S03', $2, $3, 'test', 'gcq2')
       RETURNING item_id`, [`${f.T}-lat`, pid, textHash(chu)]);
    await c.query(`INSERT INTO eval_labels (item_id, labeler_id, field, value) VALUES ($1, 'gcq2-fx', 'building', $2)`, [item_id, nhanToa]);
    ids.push(item_id);
  }
  return ids;
}

/** Đo bằng lệnh đo GCQ1 (ghi trạng thái qua chính lệnh ấy). */
export const doThe = (c, the) => doQuyUoc(c, { log: () => {}, chiThe: the, runId: `gcq2-itest-${Date.now()}` });
