import type { SourceNameEntry } from "@/lib/mask-source-names"
import { hienBiDanh, laMoiGioi, telHref, type NguoiHang } from "@/lib/ops/people"
import { loiGiaiDiem } from "@/lib/ops/people-ho-so"
import type { MoiGioiHang } from "@/lib/ops/people-loc"

import { chuDiem, type HangMoiGioi, type HangNguoi } from "./people-text"

/** Hàng bảng sau khi áp quyền xem và bộ che tên nguồn (phía máy chủ — giá trị bí danh không tới trình duyệt viewer). */
export function hangNguoi(r: NguoiHang, entries: SourceNameEntry[], xem: boolean): HangNguoi {
  const hien = (kind: string, v: string | null) => (v == null ? null : hienBiDanh(kind, v, entries, xem))
  return {
    partyKey: r.partyKey,
    source: r.source,
    soTin: r.soTin,
    soBiDanh: r.soBiDanh,
    moiGioi: laMoiGioi(r.soTin),
    an: !xem,
    ten: hien("ten", r.ten),
    taiKhoan: hien("tai_khoan_nguon", r.taiKhoan),
    sdt: hien(r.sdtKind, r.sdt),
    tel: r.sdt == null ? null : telHref(r.sdtKind, r.sdt, xem),
  }
}

/**
 * Lời giải thích điểm (AC-5): lời của hồ sơ người (NG2) kèm hai thành phần `hoat_dong`, `lien_he` của `potential_evidence`.
 * Chỉ đọc lại số NG1 đã ghi, không tính lại.
 */
export function loiGiaiMoiGioi(score: number | null, ev: Record<string, unknown> | null): string | null {
  const goc = loiGiaiDiem(score, ev)
  if (!goc) return null
  const phan = (k: string, nhan: string) => (ev?.[k] == null || !Number.isFinite(Number(ev[k])) ? null : `${nhan} ${chuDiem(Number(ev[k]))}`)
  const tp = [phan("hoat_dong", "hoạt động"), phan("lien_he", "liên hệ")].filter(Boolean)
  return tp.length ? `${goc} · thành phần: ${tp.join(" · ")}` : goc
}

/** Hàng bảng môi giới (NG3) sau khi áp quyền xem và bộ che tên nguồn ở máy chủ; vai Người xem không nhận mức liên hệ, điểm. */
export function hangMoiGioi(r: MoiGioiHang, entries: SourceNameEntry[], xem: boolean): HangMoiGioi {
  const hien = (kind: string, v: string | null) => (v == null ? null : hienBiDanh(kind, v, entries, xem))
  return {
    partyKey: r.partyKey,
    source: r.source,
    an: !xem,
    ten: hien("ten", r.ten),
    sdt: hien(r.sdtKind, r.sdt),
    tel: r.sdt == null ? null : telHref(r.sdtKind, r.sdt, xem),
    sdtMuc: xem ? r.sdtMuc : null,
    mucLienHe: xem ? r.mucLienHe : null,
    khuChinh: r.khuChinh,
    duAnChinh: r.duAnChinh,
    tinSong: r.tinSong,
    tinMoi30: r.tinMoi30,
    lanCuoi: r.lanCuoi,
    diem: xem ? r.diem : null,
    diemTheoKhu: xem ? r.diemTheoKhu : null,
    loiGiai: xem ? loiGiaiMoiGioi(r.diem, r.diemEvidence) : null,
    coNg1: r.coNg1,
  }
}
