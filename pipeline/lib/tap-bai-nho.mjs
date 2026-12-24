// tap-bai-nho.mjs — CHỈ CHO TEST VÀ THƯỚC (HT83, hồ sơ rut-ngan-hai-bo-test-dai). Trong giao dịch sẽ ROLLBACK: dựng một bản riêng của
// stg_zalo_posts chỉ có tập bài cần cho ca, đứng trước public trong search_path, nên bộ nạp S03, S05 đọc tập ấy thay vì cả kho
// hơn 500 nghìn bài. Mã bộ nạp không đổi. Kho thật không bị đọc hay ghi sau khi dựng xong: `kiemBangThat` đo bằng bộ đếm của DB.
import assert from "node:assert/strict";

import { TEST_POST_SQL_T } from "../scripts/test-data-residue.mjs";
import { luocDoRieng } from "./luoc-do-rieng.mjs";

const KENH = { S03: "agent_id IS DISTINCT FROM 'apify-facebook'", S05: "agent_id = 'apify-facebook'" };
/** 2.000 bài mỗi kênh, chọn theo băm mã bài: cùng kho thì lần nào cũng ra cùng tập. Lấy chung hai kênh thì gần như không có bài S05. */
const SO_BAI_MAU = 2000;
const mau = (dk) => `(t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts WHERE ${dk} ORDER BY md5(post_id), snapshot_id LIMIT ${SO_BAI_MAU})`;

/** Tập của test-posts: mọi bài thử đang có trong kho, cộng bài mẫu của mỗi kênh. */
export const CHON_TEST_POSTS = `(${TEST_POST_SQL_T}) OR ${Object.values(KENH).map(mau).join(" OR ")}`;
/** Bài có mã ở $1 và mọi bài cùng nhóm với chúng. */
export const CHON_CUNG_NHOM = `t.post_id = ANY($1) OR t.conversation_id IN (SELECT conversation_id FROM public.stg_zalo_posts WHERE post_id = ANY($1))`;

/** Lý do nghỉ, đúng biểu thức của reconcile_stale_offers (migration 101): tin không mang khoá đời mới thì là đổi khoá. */
const LY_DO = `CASE WHEN o.originating_system_key IS NOT NULL
    AND o.offer_id = 'offer_' || substr(encode(digest(o.source || '|' || o.originating_system_key, 'sha256'), 'hex'), 1, 16)
  THEN 'het_trong_luot' ELSE 'doi_khoa' END`;

/** Bộ đếm của giao dịch này trên bảng bài thật: dòng đã đọc, thêm, sửa, xoá. Không đọc bảng. */
export async function demBangThat(c) {
  const { rows: [r] } = await c.query(
    `SELECT (coalesce(seq_tup_read, 0) + coalesce(idx_tup_fetch, 0))::bigint AS doc, n_tup_ins AS them, n_tup_upd AS sua, n_tup_del AS xoa
       FROM pg_stat_xact_all_tables WHERE relid = 'public.stg_zalo_posts'::regclass`);
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)]));
}
const soDongThat = async (c) => (await c.query("SELECT count(*)::int AS n FROM public.stg_zalo_posts")).rows[0].n;

/**
 * Dựng tập bài trong giao dịch đang mở của `c`, rồi cho nghỉ các tin S03, S05 không có bài nào trong tập. Bước cho nghỉ là bắt buộc: để bộ nạp
 * tự làm thì với mỗi tin vắng lượt nó quét lại mọi tin sống tìm tin kế (khoảng 14 nghìn tin, 195–462 giây). Tin không có bài nào trong tập
 * thì bộ nạp không bao giờ tìm ra tin kế, nên câu gộp để lại cùng trạng thái tin (đã so từng cột).
 * @param {import("pg").Client} c
 * @param {{ chon: string, thamSo?: unknown[], tienTo?: string }} o `chon`: vị từ SQL trên bí danh `t` của bảng bài thật
 * @returns {Promise<{ sc: string, bai: { S03: number, S05: number }, nghi: number, soDong: number, dem: object }>}
 */
export async function dungTapBai(c, { chon, thamSo = [], tienTo = "tb" }) {
  const soDong = await soDongThat(c);
  const sc = await luocDoRieng(c, ["stg_zalo_posts"], { tienTo });
  await c.query(`INSERT INTO ${sc}.stg_zalo_posts SELECT t.* FROM public.stg_zalo_posts t WHERE ${chon}`, thamSo);
  await c.query(`ANALYZE ${sc}.stg_zalo_posts`);
  const { rows: [bai] } = await c.query(
    `SELECT ${Object.entries(KENH).map(([ma, dk]) => `count(*) FILTER (WHERE ${dk})::int AS "${ma}"`).join(", ")} FROM ${sc}.stg_zalo_posts`);
  for (const [ma, n] of Object.entries(bai)) if (!n) throw new Error(`tap-bai-nho: tập không có bài kênh ${ma}, bộ nạp sẽ dừng vì lượt nạp rỗng`);
  const { rowCount: nghi } = await c.query(
    `UPDATE sale_offer_records o SET retired_at = now(), retired_reason = ${LY_DO}
      WHERE o.source IN ('S03', 'S05') AND o.retired_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) u JOIN ${sc}.stg_zalo_posts t ON t.post_id = u)`);
  return { sc, bai, nghi, soDong, dem: await demBangThat(c) };
}

/** Phần chênh của bộ đếm bảng bài thật kể từ lúc dựng xong `tap`. Bộ đếm cộng cả phần đã lùi về SAVEPOINT, nên ghi rồi lùi vẫn thấy. */
export async function chenhBangThat(c, tap) {
  const nay = await demBangThat(c);
  return Object.fromEntries(Object.keys(nay).map((k) => [k, nay[k] - tap.dem[k]]));
}

/** Đỏ khi bảng bài thật bị đọc, thêm, sửa, xoá hay TRUNCATE (số dòng đổi) kể từ lúc dựng xong `tap`. Trả phần chênh của bộ đếm. */
export async function kiemBangThat(c, tap) {
  const chenh = await chenhBangThat(c, tap);
  assert.equal(chenh.doc, 0, `bảng bài thật bị đọc ${chenh.doc} dòng sau khi dựng tập`);
  assert.deepEqual([chenh.them, chenh.sua, chenh.xoa], [0, 0, 0], `bảng bài thật bị ghi: thêm ${chenh.them}, sửa ${chenh.sua}, xoá ${chenh.xoa} dòng`);
  assert.equal(await soDongThat(c), tap.soDong, "bảng bài thật đổi số dòng trong ca");
  return chenh;
}
