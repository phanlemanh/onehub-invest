// mau.ts — GT4 kiem-dinh-gop-trung AC-2: mẫu bản chữ một tuần ISO, phân tầng người gửi như audit 09–10/11 (m1.py):
// tầng theo số bản chữ trong tuần (nặng ≥30, vừa 10–29, nhẹ 3–9), mỗi tầng tối đa 4 người, mỗi người tối đa 30 bản chữ.
// Chỉ bản chữ có bài trong tin S03 sống; bài thiếu người gửi, bài thử, bài không tin bị loại và đếm. Hạt giống = tuần → tái lập.
import { createHash } from "node:crypto";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { testMarker } from "../../../../pipeline/lib/test-posts.mjs";
import type { Q } from "../doc-gop-s03/the.js";
import { khungTuan } from "./thuan.js";

export type BaiVao = {
  post_id: string; sender_id: string | null; text: string; posted_at: Date; offer_id: string | null; n_reposts_tin: number | null;
  snapshot_id?: string | null; agent_id?: string | null; group_name?: string | null;
};
export type BanChu = {
  ma: string; nguoi: string; sender_id: string; chu: string; so_lan: number; dau: Date; cuoi: Date;
  post_ids: string[]; offer_ids: string[]; bai_tin_max: number;
};
export type Tang = "nang" | "vua" | "nhe";
export const TANG: readonly Tang[] = ["nang", "vua", "nhe"];
export type Mau = {
  tuan: string; ban: BanChu[];
  tang: Record<Tang, { nguoi: number; chon: number }>;
  loai: { thieu_sender: number; bai_thu: number; khong_tin: number };
};

/** Bản chữ: viết thường, bỏ URL, gộp khoảng trắng (như audit). */
export const chuanHoa = (chu: string): string =>
  chu.normalize("NFC").toLowerCase().replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();

const tangCua = (n: number): Tang | null => (n >= 30 ? "nang" : n >= 10 ? "vua" : n >= 3 ? "nhe" : null);

/** PRNG mulberry32 gieo từ băm chuỗi — không dùng Math.random để mẫu tái lập theo tuần. */
export function prng(hat: string): () => number {
  let a = createHash("sha256").update(hat).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tron<T>(ds: T[], r: () => number): T[] {
  const a = [...ds];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function layMau(bai: readonly BaiVao[], tuan: string, o: { moiTang?: number; moiNguoi?: number; hat?: string } = {}): Mau {
  const moiTang = o.moiTang ?? 4, moiNguoi = o.moiNguoi ?? 30;
  const r = prng(o.hat ?? `gom-mu-s03|${tuan}`);
  const loai = { thieu_sender: 0, bai_thu: 0, khong_tin: 0 };
  // (người, bản chữ) → gom bài
  const theoNguoi = new Map<string, Map<string, BaiVao[]>>();
  for (const b of bai) {
    if (testMarker(b)) { loai.bai_thu++; continue; }
    if (!b.sender_id) { loai.thieu_sender++; continue; }
    if (!b.offer_id) { loai.khong_tin++; continue; }
    const chu = chuanHoa(b.text);
    const m = theoNguoi.get(b.sender_id) ?? new Map<string, BaiVao[]>();
    m.set(chu, [...(m.get(chu) ?? []), b]);
    theoNguoi.set(b.sender_id, m);
  }
  const tang = Object.fromEntries(TANG.map((t) => [t, { nguoi: 0, chon: 0 }])) as Mau["tang"];
  const ban: BanChu[] = [];
  let soNguoi = 0;
  for (const t of TANG) {
    const nguoiTang = [...theoNguoi.keys()].filter((s) => tangCua(theoNguoi.get(s)!.size) === t).sort();
    tang[t].nguoi = nguoiTang.length;
    const chon = tron(nguoiTang, r).slice(0, moiTang);
    tang[t].chon = chon.length;
    for (const s of chon) {
      soNguoi++;
      const nguoi = `N${String(soNguoi).padStart(2, "0")}`;
      const cacBan = [...theoNguoi.get(s)!.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      const lay = tron(cacBan, r).slice(0, moiNguoi).map(([chu, ds]) => {
        const t0 = ds.reduce((m, x) => (x.posted_at < m ? x.posted_at : m), ds[0].posted_at);
        const t1 = ds.reduce((m, x) => (x.posted_at > m ? x.posted_at : m), ds[0].posted_at);
        return {
          chu, sender_id: s, so_lan: ds.length, dau: t0, cuoi: t1,
          post_ids: ds.map((x) => x.post_id).sort(),
          offer_ids: [...new Set(ds.map((x) => x.offer_id!))].sort(),
          bai_tin_max: Math.max(0, ...ds.map((x) => x.n_reposts_tin ?? 0)),
        };
      }).sort((a, b) => a.dau.getTime() - b.dau.getTime() || (a.chu < b.chu ? -1 : 1));
      lay.forEach((x, i) => ban.push({ ...x, nguoi, ma: `${nguoi}-${String(i + 1).padStart(2, "0")}` }));
    }
  }
  return { tuan, ban, tang, loai };
}

/** Bài S03 của một tuần ISO kèm tin sống chứa nó (nguồn S03, chưa nghỉ). */
export async function docBaiTuan(q: Q, tuan: string): Promise<BaiVao[]> {
  const { tu, den } = khungTuan(tuan);
  const { rows } = await q.query(
    `WITH t AS (
       SELECT DISTINCT ON (pid) pid, r.offer_id, r.n_reposts FROM sale_offer_records r, unnest(r.post_ids) AS pid
        WHERE r.source = 'S03' AND r.retired_at IS NULL ORDER BY pid, r.offer_id)
     SELECT DISTINCT ON (p.post_id) p.post_id, p.sender_id, p.text, coalesce(p.posted_at, p.captured_at) AS posted_at,
            p.snapshot_id, p.agent_id, p.group_name, t.offer_id, t.n_reposts AS n_reposts_tin
       FROM stg_zalo_posts p
       LEFT JOIN t ON t.pid = p.post_id
      WHERE (p.agent_id IS NULL OR p.agent_id <> 'apify-facebook')
        AND coalesce(p.posted_at, p.captured_at) >= $1 AND coalesce(p.posted_at, p.captured_at) < $2
      ORDER BY p.post_id, p.captured_at DESC`, [tu, den]);
  return rows as BaiVao[];
}
