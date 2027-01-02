"use client"

import { CheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { fmtInt } from "@/lib/format"
import { seededNeeded } from "@/lib/ops/review-batch-rules"
import type { ChiTietLo } from "@/lib/ops/review-batches"

import { tenGiuaCau } from "./lo-api"

/** Lời ở đầu màn soát: trước khi chốt nói cách làm, sau khi chốt nói kết quả. Bắt thiếu thẻ cài thì chỉ nói số, không chỉ dòng nào sót. */
export function KetQuaSoat({ lo }: { lo: ChiTietLo }) {
  const k = lo.result, o = tenGiuaCau(lo.field)
  if (!k) {
    return (
      <Alert variant="info" data-lo-kq="mo">
        <InfoIcon aria-hidden />
        <AlertTitle className="line-clamp-none">Bấm Sai ở dòng không khớp bài</AlertTitle>
        <AlertDescription>
          Mọi tin ở đây đang trống {o}. {fmtInt(lo.size)} dòng gồm {fmtInt(lo.sample)} dòng {lo.sample === lo.total ? "của lô" : "máy rút ngẫu nhiên"} và vài thẻ cài lỗi, không báo dòng nào.
          {lo.sampleOnly && " Vòng này chỉ ghi các dòng vừa soát, phần còn lại về duyệt từng thẻ."}
        </AlertDescription>
      </Alert>
    )
  }
  if (k.verdict === "pass") {
    return (
      <Alert variant="success" role="status" data-lo-kq="dat">
        <CheckIcon aria-hidden />
        <AlertTitle className="line-clamp-none">Đạt: {fmtInt(k.wrong)} dòng sai trong {fmtInt(lo.sample)}. Bắt được {fmtInt(k.caught)}/{fmtInt(k.seeded)} thẻ cài lỗi.</AlertTitle>
        <AlertDescription>{k.wrong > 0 ? "Dòng sai bị loại khỏi lô, ở lại Hàng duyệt để duyệt riêng." : "Không dòng nào bị loại."}</AlertDescription>
      </Alert>
    )
  }
  if (k.verdict === "again") {
    return (
      <Alert variant="warning" role="status" data-lo-kq="lai">
        <TriangleAlertIcon aria-hidden />
        <AlertTitle className="line-clamp-none">Chưa đủ để chấp thuận: bắt được {fmtInt(k.caught)}/{fmtInt(k.seeded)} thẻ cài lỗi, cần ít nhất {seededNeeded(k.wrong)}.</AlertTitle>
        <AlertDescription>Soát lại một vòng với dòng khác và thẻ cài khác. Dòng đã đánh sai vẫn bị loại khỏi lô.</AlertDescription>
      </Alert>
    )
  }
  return (
    <Alert variant="destructive" role="status" data-lo-kq="tra">
      <TriangleAlertIcon aria-hidden />
      <AlertTitle className="line-clamp-none">{k.wrong >= 3 && lo.sample !== lo.total && !lo.sampleOnly ? `Lô bị trả: ${fmtInt(k.wrong)} dòng sai trong ${fmtInt(lo.sample)}, ngưỡng là 3.` : `Lô bị trả: chỉ bắt được ${fmtInt(k.caught)}/${fmtInt(k.seeded)} thẻ cài lỗi.`}</AlertTitle>
      <AlertDescription>Không giá trị nào được ghi. Các đề xuất ở lại Hàng duyệt và không vào lô mới tới khi máy đọc lại bằng cách đọc khác.</AlertDescription>
    </Alert>
  )
}
