/**
 * Bài S03 đầu tiên sau một lần đăng nhập QR (VH6): đọc nhật ký của hook `oneinvest-zalo-pipe`, trả trạng thái cho
 * trang Nguồn. Chỉ đọc; không giữ hay trả tên nhóm, tên người đăng.
 * Vì sao đọc dòng bài chứ không đọc nhịp tim, và vì sao hạn là 10 hay 30 phút: thiết kế
 * docs/superpowers/specs/2026-12-30-kiem-sau-dang-nhap-s03-design.md.
 */

export type MaTrangThai =
  | "sinh-ma"
  | "cho-quet"
  | "ma-het-han"
  | "chua-co-ma"
  | "chua-dang-nhap"
  | "cho-bai"
  | "co-bai"
  | "qua-han"
  | "khong-vao-kho"
  | "mat-noi"
  | "khong-doc-duoc"

/** Giờ là ISO UTC. `luc`: giờ bài vào kho (co-bai) hoặc giờ bài tới máy mà không vào kho. `nhacLuc`: giờ trang sẽ nhắc. */
export type TrangThaiDangNhap = {
  ma: MaTrangThai
  dangNhapLuc: string | null
  luc: string | null
  han: 10 | 30 | null
  nhacLuc: string | null
}

const PHUT = 60_000
/** Gateway chạy lại kênh trước khi lệnh đăng nhập thoát, nên bài trong 30 giây trước mốc cũng là bài của lần này. */
export const NOI_TRUOC_MOC_MS = 30_000
const XET_MAT_NOI_MS = 60_000

/**
 * Một dòng nhật ký của `accountId`: bài vào kho, bài tới máy mà chưa vào kho, hay không liên quan (null).
 * Tên nhóm và tên người đăng nằm nguyên trong dòng và do người ngoài đặt, nên đoạn mang mã tài khoản phải có đúng MỘT
 * lần; dòng mơ hồ thì bỏ, bài kế sẽ tính.
 */
export function soiDong(dong: string, accountId: string): { luc: number; loai: "vao-kho" | "chua-vao-kho" } | null {
  const dau = /^(\d{4}-\d\d-\d\dT[\d:.]+Z) /.exec(dong)
  if (!dau) return null
  const luc = Date.parse(dau[1])
  if (Number.isNaN(luc)) return null
  const noi = dong.slice(dau[0].length)

  if (noi.startsWith("spool +1 ") || noi.startsWith("post-error ")) {
    // `account=` đứng cuối dòng, tên nhóm không bao giờ đứng sau nó.
    return / account=(\S+)$/.exec(noi)?.[1] === accountId ? { luc, loai: "chua-vao-kho" } : null
  }

  if (!noi.startsWith("post 202 ")) return null
  const doan = [...noi.matchAll(/ account=(\S*) kev=off by=/g)]
  if (doan.length !== 1 || doan[0][1] !== accountId) return null
  const nhan = soBaiMoi(noi.slice("post 202 ".length, noi.indexOf(" group=")))
  if (!(nhan >= 1)) return null
  return { luc, loai: "vao-kho" }
}

function soBaiMoi(than: string): number {
  try {
    return Number((JSON.parse(than) as { accepted?: unknown } | null)?.accepted)
  } catch {
    return Number.NaN
  }
}

/** Ban đêm nhóm vắng: 8,2% lần phải chờ quá 10 phút mới có bài kế, quá 30 phút thì không lần nào (21 ngày nhật ký). */
export function hanPhut(mocMs: number): 10 | 30 {
  const gioVn = new Date(mocMs + 7 * 60 * PHUT).getUTCHours()
  return gioVn >= 7 && gioVn < 22 ? 10 : 30
}

/** Trạng thái sau khi lệnh đăng nhập thoát 0 lúc `moc`. Nhiều điều cùng đúng thì theo đúng thứ tự các nhánh dưới. */
export function trangThaiSauDangNhap(v: {
  moc: number
  baiLuc: number | null
  hongLuc: number | null
  loiDoc: boolean
  /** null: không biết (gateway không trả lời). */
  kenh: boolean | null
  now: number
}): TrangThaiDangNhap {
  const han = hanPhut(v.moc)
  const nhac = v.moc + han * PHUT
  const ra = (ma: MaTrangThai, luc: number | null = null): TrangThaiDangNhap => ({
    ma,
    dangNhapLuc: new Date(v.moc).toISOString(),
    luc: luc === null ? null : new Date(luc).toISOString(),
    han,
    nhacLuc: new Date(nhac).toISOString(),
  })
  if (v.baiLuc !== null) return ra("co-bai", v.baiLuc)
  if (v.loiDoc) return ra("khong-doc-duoc")
  if (v.hongLuc !== null) return ra("khong-vao-kho", v.hongLuc)
  if (v.kenh === false && v.now - v.moc > XET_MAT_NOI_MS) return ra("mat-noi")
  if (v.now > nhac) return ra("qua-han")
  return ra("cho-bai")
}
