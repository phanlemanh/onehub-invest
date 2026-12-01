/**
 * Ngăn «Bài đã gộp» của hồ sơ tin S03 (GT7 `ngan-bai-da-gop`): tin gồm những bản chữ nào. Bản chữ = nhóm bài cùng chữ sau `normText` —
 * bản chép một dòng của pipeline/lib/norm-text.mjs (app không import pipeline; test so hai bản trên bài thật). Đo 01/12: chuẩn hoá bằng
 * SQL lệch bộ đọc 265/3.000 bài nên gom ở đây, bằng JS. Chữ che SĐT (`cheSdt`) TRƯỚC khi rời máy chủ; chỉ máy thu, chỉ vai Vận hành.
 */
import { cheSdt } from "@/lib/ops/che-sdt"

/** Bản chép của `normText` (pipeline/lib/norm-text.mjs) — giữ y hệt, test GT7-AC-2 so hai bản. */
export const normText = (text: string | null | undefined): string =>
  (text ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()

export const SO_BAN_CHU_TOI_DA = 20
export const CHU_TOI_DA = 600

export type BaiTho = { postId: string; text: string | null; group: string | null; postedAt: string | null }

export type BanChu = { chu: string; lan: number; nhom: string[]; soNhom: number; tu: string | null; toi: string | null }

export type KhoaGom = { loai: string; phuong: string; gia: string; dienTich: string; pn: string }

export type BaiDaGop = {
  nBai: number
  nBanChu: number
  nNhom: number
  banChu: BanChu[]
  conLai: number
  khoa: KhoaGom | null
}

export type KetQuaBaiDaGop =
  | { trangThai: "du"; du: BaiDaGop }
  | { trangThai: "khongQuyen"; dem: Pick<BaiDaGop, "nBai" | "nBanChu" | "nNhom"> }
  | { trangThai: "cloud" }

const minIso = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a < b ? a : b)
const maxIso = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a > b ? a : b)

/** Gom bài thô thành bản chữ — hàm thuần, chưa che (che ở `docBaiDaGop`). Xếp theo số lần đăng giảm dần, rồi ngày đầu tăng dần. */
export function gomBanChu(bai: BaiTho[]): Omit<BaiDaGop, "khoa"> & { tatCa: BanChu[] } {
  const theoKhoa = new Map<string, { mau: BaiTho; lan: number; nhom: Map<string, number>; tu: string | null; toi: string | null }>()
  const moiNhom = new Set<string>()
  for (const b of bai) {
    const k = normText(b.text)
    const g = theoKhoa.get(k) ?? { mau: b, lan: 0, nhom: new Map(), tu: null, toi: null }
    g.lan += 1
    if (b.group) {
      g.nhom.set(b.group, (g.nhom.get(b.group) ?? 0) + 1)
      moiNhom.add(b.group)
    }
    if (b.postedAt && (g.tu === null || b.postedAt < g.tu)) g.mau = b
    g.tu = minIso(g.tu, b.postedAt)
    g.toi = maxIso(g.toi, b.postedAt)
    theoKhoa.set(k, g)
  }
  const tatCa: BanChu[] = [...theoKhoa.values()]
    .map((g) => ({
      chu: g.mau.text ?? "",
      lan: g.lan,
      nhom: [...g.nhom.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([n]) => n),
      soNhom: g.nhom.size,
      tu: g.tu,
      toi: g.toi,
    }))
    .sort((a, b) => b.lan - a.lan || String(a.tu).localeCompare(String(b.tu)))
  return {
    nBai: bai.length,
    nBanChu: tatCa.length,
    nNhom: moiNhom.size,
    banChu: tatCa.slice(0, SO_BAN_CHU_TOI_DA),
    conLai: Math.max(0, tatCa.length - SO_BAN_CHU_TOI_DA),
    tatCa,
  }
}

type DongTin = { kind: string | null; phuong_raw: string | null; price_vnd: unknown; price_perm2: unknown; area_m2: unknown; bedrooms: unknown }

/** Các phần đọc được của khoá gom hiện tại (`repostKey` của bộ đọc: loại · phường · giá · diện tích · phòng ngủ); thiếu → «?». */
export function khoaGom(t: DongTin): KhoaGom {
  const chu = (v: unknown) => (v === null || v === undefined || v === "" ? "?" : String(v))
  return {
    loai: chu(t.kind),
    phuong: chu(t.phuong_raw),
    gia: chu(t.price_vnd ?? t.price_perm2),
    dienTich: chu(t.area_m2),
    pn: chu(t.bedrooms),
  }
}

export type TruyVan = (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>

/** Bài của một tin S03 — bản chụp mới nhất mỗi post_id (cùng luật với 600_data_flow.sql), bỏ bài của S05. */
export const SQL_BAI_CUA_TIN = `
  SELECT DISTINCT ON (z.post_id) z.post_id, z.text, z.group_name, z.posted_at::text AS posted_at
  FROM sale_offers o
  JOIN stg_zalo_posts z ON z.post_id = ANY (o.post_ids)
  WHERE o.offer_id = $1 AND o.source = 'S03' AND z.agent_id IS DISTINCT FROM 'apify-facebook'
  ORDER BY z.post_id, z.captured_at DESC`

export const SQL_TIN = `SELECT kind, phuong_raw, price_vnd, price_perm2, area_m2, bedrooms FROM sale_offers WHERE offer_id = $1 AND source = 'S03'`

/**
 * Đọc ngăn của một tin. Cloud → không câu nào chạm bảng bài. Vai dưới Vận hành → chỉ số đếm, không chữ. Vai Vận hành → bản chữ đã che SĐT.
 */
export async function docBaiDaGop(
  offerId: string,
  o: { query: TruyVan; mode: "local" | "cloud"; xem: boolean },
): Promise<KetQuaBaiDaGop> {
  if (o.mode === "cloud") return { trangThai: "cloud" }
  const [bai, tin] = await Promise.all([o.query(SQL_BAI_CUA_TIN, [offerId]), o.query(SQL_TIN, [offerId])])
  const g = gomBanChu(
    bai.rows.map((r) => ({
      postId: String(r.post_id),
      text: (r.text as string | null) ?? null,
      group: (r.group_name as string | null) ?? null,
      postedAt: (r.posted_at as string | null) ?? null,
    })),
  )
  if (!o.xem) return { trangThai: "khongQuyen", dem: { nBai: g.nBai, nBanChu: g.nBanChu, nNhom: g.nNhom } }
  return {
    trangThai: "du",
    du: {
      nBai: g.nBai,
      nBanChu: g.nBanChu,
      nNhom: g.nNhom,
      // Che trên chữ ĐỦ rồi mới cắt: cắt trước thì SĐT nằm vắt qua mốc 600 lọt một phần.
      banChu: g.banChu.map((b) => ({ ...b, chu: cheSdt(b.chu).slice(0, CHU_TOI_DA) })),
      conLai: g.conLai,
      khoa: tin.rows[0] ? khoaGom(tin.rows[0] as DongTin) : null,
    },
  }
}
