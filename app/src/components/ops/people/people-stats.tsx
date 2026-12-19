import { StatTiles } from "@/components/page/stat-tiles"
import { fmtInt } from "@/lib/format"
import type { HangSo } from "@/lib/ops/people-loc"

/**
 * Hàng số của danh sách môi giới (AC-1): năm ô theo thứ tự hợp đồng. Năm số đếm bằng SQL ở máy chủ (`hangSo` của
 * `people-loc.ts`); thành phần này hiện đúng số nhận được, không cộng hay chia lại.
 */
export function PeopleStats({ so, toanBo }: { so: HangSo; toanBo: boolean }) {
  const pham = toanBo ? "trên toàn danh bạ" : "trong tập đang lọc"
  return (
    <section className="flex flex-col gap-3" aria-label="Hàng số môi giới" data-people-hang-so="">
      <StatTiles
        items={[
          { title: "Môi giới", value: fmtInt(so.moiGioi), footer: `Người từ 5 tin sống ${pham}` },
          { title: "Đang hoạt động", value: fmtInt(so.dangHoatDong), footer: "Môi giới có tin mới trong 30 ngày" },
          { title: "Sẵn sàng gọi · số xác minh", value: fmtInt(so.xacMinh), footer: "Môi giới có số gốc còn dùng" },
          { title: "Sẵn sàng gọi · số suy ra", value: fmtInt(so.suyRa), footer: "Môi giới chỉ có số ghi trên tin" },
          { title: "Chưa có số", value: fmtInt(so.chuaCoSo), footer: "Môi giới chưa có số nào" },
        ]}
      />
      {toanBo && <p className="text-muted-foreground text-xs">Năm ô đếm trên toàn danh bạ, không theo bộ lọc.</p>}
    </section>
  )
}
