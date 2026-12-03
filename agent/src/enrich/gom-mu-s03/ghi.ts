// ghi.ts — GT4 kiem-dinh-gop-trung AC-5: ghi số tuần vào dq_check_results ('gt4-gom-mu', entity gop-nham | tach-nham) và thẻ cặp
// lệch vào review_queue (data_quality, mã gom:<tuần>:<bài A>|<bài B>). Không chạm tin (luật 7). Thẻ đã có (mọi trạng thái)
// thì không thêm lại.
import type { Q } from "../doc-gop-s03/the.js";
import type { BanChu } from "./mau.js";
import type { CapLech, SoSanh } from "./so-sanh.js";
import { cheSdt } from "./thuan.js";

export const CHECK = "gt4-gom-mu";
export type BanTheEv = { chu: string; so_lan: number; dau: string; cuoi: string; offer_id: string | null };
export type GomEvidence = { tuan: string; phia: CapLech["phia"]; a: BanTheEv; b: BanTheEv };

const evBan = (b: BanChu): BanTheEv => ({
  chu: cheSdt(b.chu), so_lan: b.so_lan, dau: b.dau.toISOString(), cuoi: b.cuoi.toISOString(), offer_id: b.offer_ids[0] ?? null,
});

/** Mã thẻ: hai bài đại diện xếp theo chuỗi để cặp (A, B) và (B, A) cùng một mã. */
export function maThe(tuan: string, c: CapLech): string {
  const [x, y] = [c.a.post_ids[0], c.b.post_ids[0]].sort();
  return `gom:${tuan}:${x}|${y}`;
}

export async function tuanDaCo(q: Q, tuan: string): Promise<boolean> {
  const { rows } = await q.query(
    `SELECT 1 FROM dq_check_results WHERE check_name = $1 AND detail::jsonb ->> 'tuan' = $2 LIMIT 1`, [CHECK, tuan]);
  return rows.length > 0;
}

export async function ghiTuan(q: Q, o: {
  tuan: string; so: SoSanh; the: CapLech[]; model: string; soLoi: number; usd: number; lapTuan: boolean; tranThe: number; mau: Record<string, unknown>;
}): Promise<{ dong: number; the: number }> {
  if (o.lapTuan) await q.query(`DELETE FROM dq_check_results WHERE check_name = $1 AND detail::jsonb ->> 'tuan' = $2`, [CHECK, o.tuan]);
  const chung = { tuan: o.tuan, model: o.model, so_loi: o.soLoi, usd: Number(o.usd.toFixed(6)), so_the: o.the.length, mau: o.mau };
  for (const [entity, x] of [["gop-nham", o.so.gopNham], ["tach-nham", o.so.tachNham]] as const) {
    await q.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (clock_timestamp(), $1, $2, 'pass', $3)`,
      [CHECK, entity, JSON.stringify({ ...chung, k: x.k, n: x.n, ti_le: x.n ? x.k / x.n : null, thap: x.thap, cao: x.cao })]);
  }
  // Trần thẻ tính cho cả tuần: thẻ của lượt trước (--lap-tuan giữ lại) trừ vào trần.
  const { rows: [co] } = await q.query(`SELECT count(*)::int AS n FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE $1`, [`gom:${o.tuan}:%`]);
  const con = o.tranThe - Number(co.n);
  let the = 0;
  for (const c of o.the) {
    if (the >= con) break;
    const ev: GomEvidence = { tuan: o.tuan, phia: c.phia, a: evBan(c.a), b: evBan(c.b) };
    const tieuDe = c.phia === "luat-gop-model-tach" ? "Gom tin S03: luật gộp, model tách" : "Gom tin S03: model gộp, luật tách";
    const { rowCount } = await q.query(
      `INSERT INTO review_queue (item_type, item_id, title, evidence)
       SELECT 'data_quality', $1, $2, $3::jsonb
        WHERE NOT EXISTS (SELECT 1 FROM review_queue WHERE item_type = 'data_quality' AND item_id = $1)`,
      [maThe(o.tuan, c), tieuDe, JSON.stringify(ev)]);
    the += rowCount ?? 0;
  }
  return { dong: 2, the };
}
