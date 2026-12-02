// quy-uoc-nhom-fixture.mjs — fixture dùng chung của quy-uoc-nhom.itest.mjs (GCQ1). Chỉ gọi trong BEGIN … ROLLBACK trên DB của riêng
// lượt (oneinvest_suite_*). Khoá nhóm fixture mang tiền tố `gcq1fx<pid>-nhom-` để test soát stdout không lộ khoá nhóm.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { textHash } from "../lib/eval-labels.mjs";
import { TEST_POST_SQL_T } from "../scripts/test-data-residue.mjs";

export const GOC = join(import.meta.dirname, "..", "..");
export const MIG_152 = readFileSync(join(GOC, "db/migrations/152_group_writing_conventions.sql"), "utf8");

/** Nạp 152 trong giao dịch của ca (giữ khoá 33033 như mọi test nạp migration — pipeline/CLAUDE.md bẫy 6). */
export async function napMig152(c) {
  await c.query("SELECT pg_advisory_xact_lock(33033)");
  await c.query(MIG_152);
}

/**
 * Bài có nhãn của hai nhóm A, B (AC-4) và nhóm C (AC-6, mười sáu bài để toà đạt ở v1). `nhan` theo trường của eval_labels;
 * bài không mang `nhan` là bài không nhãn (chỉ dùng cho nháp).
 * Lớp bài theo bộ đọc (CACH_DOC.parser) đã soát bằng tay trên chữ dưới đây — test đếm độc lập bằng bảng KY_VONG_AC4.
 */
export const BAI = Object.freeze({
  a: [
    { ma: "a1", chu: "Bán căn S1.05.08 2PN view hồ, giá 3,2 tỷ", nhan: { building: "s1", price_min_vnd: "3200000000" } }, // chữ nêu đúng
    { ma: "a2", chu: "Bán căn S2.03.12 2PN giá 3,5 tỷ", nhan: { building: "s2" } },                                      // chữ nêu, quy ước làm sai
    { ma: "a3", chu: "Bán căn s1.05 tầng cao 2PN, liên hệ em", nhan: { building: "s1.05" } },                            // chữ viết riêng có bí danh
    { ma: "a4", chu: "Bán gấp căn tòa A 2PN view hồ giá 2,35", nhan: { building: "s1.05", price_min_vnd: "2350000000" } }, // chữ im, quy ước đúng
    { ma: "a5", chu: "Bán căn tòa A 3PN góc, giá 3,1", nhan: { building: "s2.03", price_min_vnd: "3100000000" } },       // chữ im, quy ước sai
    { ma: "a6", chu: "Bán căn 2PN đẹp, liên hệ xem nhà", nhan: { kind: "sale" } },                                       // không nhãn trường
    { ma: "a7", chu: "Cần bán gấp S105 2PN giá 2,9 tỷ" },                                                                // không nhãn, mã viết tắt
  ],
  b: [
    { ma: "b1", chu: "Cho thuê 1PN R2 full đồ giá 12 bao phí", nhan: { building: "r2", price_min_vnd: "12000000" } },
    { ma: "b2", chu: "Cho thuê căn 2PN tòa R giá 15", nhan: { building: "r2", price_min_vnd: "15000000" } },
    { ma: "b3", chu: "Cho thuê studio R2.10 giá 8 triệu", nhan: { building: "r2", price_min_vnd: "8000000" } },
    { ma: "b4", chu: "Cho thuê 2PN tòa R giá 9, phí dịch vụ riêng", nhan: { building: "r2", price_min_vnd: "9500000" } },
  ],
  c: Array.from({ length: 16 }, (_, i) => ({ ma: `c${i + 1}`, chu: `Cho thuê căn tòa R đẹp, gọi em lần thứ ${i + 1}`, nhan: { building: "r2" } })),
  z: [{ ma: "z1", chu: "Bán căn S1.05 giá 3 tỷ, sổ hồng" }],
});

/** Quy ước v1 của ba nhóm có bài nhãn (mã thẻ điền khi dựng). */
export const quyUocA = (cc) => ({
  card_code: cc,
  bi_danh_toa: [{ viet: "tòa A", toa: "S1.05" }, { viet: "S1.05", toa: "S1.05" }, { viet: "S2", toa: "S2.03" }],
  gia: { ban_so_tron: "ty" },
});
export const quyUocB = (cc) => ({ card_code: cc, bi_danh_toa: [{ viet: "tòa R", toa: "R2" }], gia: { thue_so_tron: "trieu" } });
export const quyUocC = (cc, toa = "R2") => ({ card_code: cc, bi_danh_toa: [{ viet: "tòa R", toa }] });

/**
 * Dựng fixture: hai dự án (P1: S1.05, S2.03 · P2: R2), thẻ A [P1] · B [P1, P2] · C [P1, P2] · Z [] đã duyệt; N nháp; X bác; R nghỉ.
 * Bài S03 mượn một snapshot thật (không dấu thử) để loadStgPosts không gạt; nhãn ở lát riêng của lượt.
 */
export async function dungFixture(c) {
  const T = `gcq1fx${process.pid}`;
  const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
  const { rows: [snap] } = await c.query(`SELECT snapshot_id FROM stg_zalo_posts t WHERE NOT (${TEST_POST_SQL_T}) LIMIT 1`);
  if (!snap?.snapshot_id) throw new Error("fixture: DB thử không có snapshot thật nào để mượn");
  const duAn = async (s) => Number((await mot(
    `INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $1) RETURNING id`, [`${T}-${s}`])).id);
  const P1 = await duAn("p1"), P2 = await duAn("p2");
  const toa = async (ten, cha) => mot(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('building', $1, $2, $3) RETURNING id`, [ten, `${T}-${ten}`, cha]);
  await toa("S1.05", P1);
  await toa("S2.03", P1);
  await toa("R2", P2);
  const khoa = Object.fromEntries(["a", "b", "c", "z", "n", "x", "r"].map((k) => [k, `${T}-nhom-${k}`]));
  const the = async (k, status, du, nghi = false) => (await mot(
    `INSERT INTO group_address_cards (group_key, status, project_node_ids, retired_at, retired_reason)
     VALUES ($1, $2, $3::bigint[], CASE WHEN $4 THEN now() END, CASE WHEN $4 THEN 'nhom-roi-tap-nhap' END) RETURNING card_code`,
    [khoa[k], status, du, nghi])).card_code;
  const cc = {
    a: await the("a", "da_duyet", [P1]), b: await the("b", "da_duyet", [P1, P2]), c: await the("c", "da_duyet", [P1, P2]),
    z: await the("z", "da_duyet", []), n: await the("n", "nhap", [P1]), x: await the("x", "bac", [P1]), r: await the("r", "nhap", [P1], true),
  };
  const lat = `${T}-lat`;
  const post = {};
  for (const [k, ds] of Object.entries(BAI)) {
    for (const b of ds) {
      const pid = `${T}-${b.ma}`;
      post[b.ma] = pid;
      await c.query(
        `INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, conversation_id, captured_at) VALUES ($1, $2, $3, $4, now())`,
        [pid, snap.snapshot_id, b.chu, khoa[k]]);
      if (!b.nhan) continue;
      const { item_id } = await mot(
        `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed) VALUES ($1, 'S03', $2, $3, 'test', 'gcq1')
         RETURNING item_id`, [lat, pid, textHash(b.chu)]);
      for (const [field, value] of Object.entries(b.nhan)) {
        await c.query(`INSERT INTO eval_labels (item_id, labeler_id, field, value) VALUES ($1, 'gcq1-fx', $2, $3)`, [item_id, field, value]);
      }
    }
  }
  return { T, P1, P2, khoa, cc, lat, post, tienToKhoa: `${T}-nhom-` };
}
