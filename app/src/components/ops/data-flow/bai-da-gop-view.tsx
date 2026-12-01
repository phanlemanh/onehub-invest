import type { KetQuaBaiDaGop } from "@/lib/ops/bai-da-gop"
import { fmtInt, fmtVnDateTime } from "@/lib/format"

/** Câu trên màn (GT7 AC-4, AC-7) — test ghim nguyên văn. */
export const CAU_KHONG_QUYEN = "Chữ bài chỉ hiện cho vai Vận hành."
export const CAU_CLOUD = "Bài đã gộp chỉ có ở máy thu."

const ngay = (iso: string | null) => (iso ? fmtVnDateTime(iso) : "—")

/** Phần trình bày, thuần theo props (test dựng thẳng). */
export function BaiDaGopView({ kq }: { kq: KetQuaBaiDaGop }) {
  if (kq.trangThai === "cloud") return <p className="text-muted-foreground text-sm">{CAU_CLOUD}</p>
  if (kq.trangThai === "khongQuyen") {
    const d = kq.dem
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm tabular-nums">
          {fmtInt(d.nBai)} bài · {fmtInt(d.nBanChu)} bản chữ · {fmtInt(d.nNhom)} nhóm
        </p>
        <p className="text-muted-foreground text-sm">{CAU_KHONG_QUYEN}</p>
      </div>
    )
  }
  const d = kq.du
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm tabular-nums" data-dong="tong">
        {fmtInt(d.nBai)} bài · {fmtInt(d.nBanChu)} bản chữ · {fmtInt(d.nNhom)} nhóm
      </p>
      {d.khoa ? (
        <p className="text-muted-foreground text-xs" data-dong="khoa">
          Khoá gom (theo khoá hiện tại): {d.khoa.loai} · phường {d.khoa.phuong} · giá {d.khoa.gia} · {d.khoa.dienTich} m² · {d.khoa.pn} PN
        </p>
      ) : null}
      {d.nBai === 0 ? (
        <p className="text-muted-foreground text-sm">Không tìm thấy bài của tin trong bảng nạp.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {d.banChu.map((b, i) => (
            <li key={i} className="flex flex-col gap-1" data-dong="ban-chu">
              <p className="text-muted-foreground text-xs tabular-nums">
                {fmtInt(b.lan)} lần · {b.soNhom > 0 ? `${fmtInt(b.soNhom)} nhóm: ${b.nhom.join(", ")}${b.soNhom > b.nhom.length ? "…" : ""}` : "không tên nhóm"} ·{" "}
                {ngay(b.tu)} → {ngay(b.toi)}
              </p>
              <blockquote className="border-s-2 ps-3 text-sm break-words whitespace-pre-wrap">{b.chu}</blockquote>
            </li>
          ))}
        </ol>
      )}
      {d.conLai > 0 ? (
        <p className="text-muted-foreground text-xs tabular-nums" data-dong="con-lai">
          còn {fmtInt(d.conLai)} bản chữ
        </p>
      ) : null}
    </div>
  )
}
