import { open } from "node:fs/promises"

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

/**
 * Nhật ký lúc bấm «Đăng nhập QR». null: chưa có tệp, đọc từ đầu khi nó xuất hiện. "loi": không xem được tệp, bắt đầu ở
 * 1 MB cuối khi xem được.
 */
export type ChoNhatKy = { ino: number; co: number } | null | "loi"

/** Chỗ đang đọc và kết quả tới giờ của MỘT lượt đăng nhập. `docToi` null: chưa biết bắt đầu từ đâu (lúc bấm không xem được). */
export type SoDoc = {
  ino: number | null
  docToi: number | null
  /** Phần cuối chưa trọn dòng của lần đọc trước. */
  du: Buffer
  baiLuc: number | null
  hongLuc: number | null
  loiDoc: boolean
  dangDoc: Promise<void> | null
  byteLanCuoi: number
}

const TRAN_BYTE = 1_048_576
const XUONG_DONG = 0x0a
const RONG = Buffer.alloc(0)

export function moSoDoc(cho: ChoNhatKy): SoDoc {
  const coTep = cho !== null && cho !== "loi"
  return {
    ino: coTep ? cho.ino : null,
    docToi: cho === "loi" ? null : coTep ? cho.co : 0,
    du: RONG,
    baiLuc: null,
    hongLuc: null,
    loiDoc: false,
    dangDoc: null,
    byteLanCuoi: 0,
  }
}

/** Đọc thêm tối đa 1 MB nhật ký vào `so`. Không ném; hai lời gọi cùng lúc dùng chung một lần đọc. */
export function docTiep(duong: string, so: SoDoc, moc: number, accountId: string): Promise<void> {
  if (so.dangDoc) return so.dangDoc
  const viec = docMotKhuc(duong, so, moc, accountId)
    .then(
      () => {
        so.loiDoc = false
      },
      (e: NodeJS.ErrnoException) => {
        // Chưa từng có nhật ký thì chỉ là chưa có bài; tệp đang có mà vắng hay cấm đọc mới là lỗi.
        so.loiDoc = !(e.code === "ENOENT" && so.ino === null && so.docToi === 0)
      },
    )
    .finally(() => {
      so.dangDoc = null
    })
  so.dangDoc = viec
  return viec
}

async function docMotKhuc(duong: string, so: SoDoc, moc: number, accountId: string): Promise<void> {
  so.byteLanCuoi = 0
  if (so.baiLuc !== null) return
  const fh = await open(duong, "r")
  try {
    const st = await fh.stat()
    const co = st.size
    if (so.docToi === null) so.docToi = Math.max(0, co - TRAN_BYTE)
    else if ((so.ino !== null && st.ino !== so.ino) || co < so.docToi) {
      so.docToi = 0
      so.du = RONG
    }
    so.ino = st.ino
    const can = Math.min(TRAN_BYTE, co - so.docToi)
    if (can <= 0) return
    const { bytesRead, buffer } = await fh.read(Buffer.alloc(can), 0, can, so.docToi)
    so.byteLanCuoi = bytesRead
    so.docToi += bytesRead

    // Tách theo byte rồi mới giải mã từng dòng trọn: chỗ cắt có thể rơi giữa một chữ tiếng Việt.
    const khuc = Buffer.concat([so.du, buffer.subarray(0, bytesRead)])
    let dau = 0
    for (let cuoi = khuc.indexOf(XUONG_DONG); cuoi !== -1; cuoi = khuc.indexOf(XUONG_DONG, dau)) {
      const kq = soiDong(khuc.toString("utf8", dau, cuoi), accountId)
      dau = cuoi + 1
      if (!kq || kq.luc < moc - NOI_TRUOC_MOC_MS) continue
      if (kq.loai === "vao-kho") so.baiLuc = Math.min(so.baiLuc ?? kq.luc, kq.luc)
      else so.hongLuc = Math.min(so.hongLuc ?? kq.luc, kq.luc)
    }
    so.du = khuc.subarray(dau)
    if (so.du.length > TRAN_BYTE) so.du = RONG // một «dòng» dài hơn 1 MB không phải dòng của hook
  } finally {
    await fh.close()
  }
}
