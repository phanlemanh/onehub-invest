// hang-toa.tsx — CG11 gia-tot-cap-toa: phần màn của hạng cấp toà / phân khu (bảng offer_price_rank_toa, chỉ máy thu).
// Hai phần: khối «Hạng cấp toà» trên trang một căn, và nội dung /ops/deals?building= | ?subzone= (kèm &floor=a-b).
// Bảng vắng (Ops trên cloud) → khối không hiện, danh sách rỗng; không lỗi. Nhãn lấy từ CONTEXT.md.
import Link from "next/link";
import { InfoIcon } from "lucide-react";

import { layTinCungCanToa } from "@/app/ops/deals/actions";
import { DealsGrid } from "@/components/ops/deals-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { dealHang, dealTheoVai } from "@/lib/deals";
import { getDealsToa } from "@/lib/deals-toa";
import { cauHangToa, type DealChiTiet, type HangToa } from "@/lib/deals-chi-tiet";
import { loadPendingUnitMatches } from "@/lib/ops/review-cho-ghep";

/**
 * Khối hạng cấp toà / phân khu của một căn (ST-can-hang-toa, ST-can-hang-lui); tin không có dòng → không hiện gì. Nhận dữ liệu đã đọc
 * (getHangToa ở trang) — khối tự tải sẽ treo lượt dựng đồng bộ của trang một căn (ca OD1-AC-9).
 */
export function KhoiHangToa({ h, d }: { h: HangToa | null; d: Pick<DealChiTiet, "propertyType"> }) {
  if (!h) return null;
  const tieuDe = h.cap === "phan_khu" ? "Hạng cấp phân khu" : h.cap === "toa" ? "Hạng cấp toà" : "Hạng cấp toà chưa có";
  const href = h.cap === "toa" && h.buildingKey ? `/ops/deals?building=${encodeURIComponent(h.buildingKey)}`
    : h.cap === "phan_khu" && h.subzoneId ? `/ops/deals?subzone=${encodeURIComponent(h.subzoneId)}` : null;
  return (
    <Card data-hang-toa={h.cap ?? "lui"}>
      <CardHeader>
        <CardTitle>{tieuDe}</CardTitle>
        <CardDescription>{cauHangToa(h, d)}</CardDescription>
      </CardHeader>
      {(h.nhan === "gia-tot" || href) && (
        <CardContent className="flex flex-wrap items-center gap-2">
          {h.nhan === "gia-tot" && <Badge variant="success-light">Giá tốt</Badge>}
          {href && (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link prefetch={false} href={href} />}>
              {h.cap === "toa" ? `Xem căn giá tốt của toà ${h.tenToa ?? ""}`.trim() : `Xem căn giá tốt của phân khu ${h.tenPhanKhu ?? ""}`.trim()}
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}

/** Nút bỏ lọc toà / phân khu. */
function BoLocToa({ nhan }: { nhan: string }) {
  return <Button variant="outline" nativeButton={false} render={<Link prefetch={false} href="/ops/deals" />}>{nhan}</Button>;
}

/** Ô nhập dải tầng: form GET giữ toà / phân khu trên URL. */
function LocTang({ building, subzone, floor }: { building: string | null; subzone: string | null; floor: string | null }) {
  return (
    <form method="get" action="/ops/deals" className="flex flex-wrap items-center gap-2" data-loc-tang>
      {building && <input type="hidden" name="building" value={building} />}
      {subzone && <input type="hidden" name="subzone" value={subzone} />}
      <label htmlFor="loc-tang" className="text-muted-foreground text-sm">Dải tầng</label>
      <Input id="loc-tang" name="floor" defaultValue={floor ?? ""} placeholder="10-20" className="w-32" inputMode="numeric" />
      <Button type="submit" variant="outline">Lọc</Button>
      {floor && (
        <Button variant="ghost" nativeButton={false}
          render={<Link prefetch={false} href={`/ops/deals?${building ? `building=${encodeURIComponent(building)}` : `subzone=${encodeURIComponent(subzone ?? "")}`}`} />}>
          Bỏ lọc tầng
        </Button>
      )}
    </form>
  );
}

/**
 * /ops/deals?building= | ?subzone= (CG11): căn xếp hạng trong một toà hay một phân khu, mỗi căn một dòng; lọc dải tầng ẩn căn
 * chưa rõ tầng và nói số căn ẩn. Bảy trạng thái của design §Đặc tả UX (ST-deals-toa-*).
 */
export async function DealsToaContent({ xemNoiDung, building, subzone, floor, floorSai }:
  { xemNoiDung: boolean; building: string | null; subzone: string | null; floor: { tu: number; den: number } | null; floorSai: boolean }) {
  const kq = await getDealsToa({ building, subzone, floor });
  const capChu = building ? "toà" : "phân khu";
  const chuFloor = floor ? (floor.tu === floor.den ? `${floor.tu}` : `${floor.tu}-${floor.den}`) : null;
  if (!kq.ten) {
    return (
      <Empty className="border" data-deals-toa-la>
        <EmptyHeader>
          <EmptyTitle>Không tìm thấy {capChu}</EmptyTitle>
          <EmptyDescription>Mã {capChu} trên đường dẫn không có trong danh bạ, hoặc máy này chưa có hạng cấp toà.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><BoLocToa nhan={`Bỏ lọc ${capChu}`} /></EmptyContent>
      </Empty>
    );
  }
  const loc = <LocTang building={building} subzone={subzone} floor={chuFloor} />;
  const canhBaoTang = floorSai && (
    <Alert variant="warning" data-tang-sai>
      <InfoIcon aria-hidden="true" />
      <AlertTitle>Dải tầng không hợp lệ</AlertTitle>
      <AlertDescription>Nhập «a-b» hay «a», số 0–99, a không lớn hơn b. Danh sách đang không lọc tầng.</AlertDescription>
    </Alert>
  );
  if (kq.rows.length === 0 && !floor) {
    return (
      <div className="flex flex-col gap-4">
        {canhBaoTang}
        <Empty className="border" data-deals-toa-chua-du>
          <EmptyHeader>
            <EmptyTitle>{building ? "Toà chưa đủ căn để xếp hạng" : "Phân khu chưa đủ căn để xếp hạng"}</EmptyTitle>
            <EmptyDescription>
              {kq.ten}{kq.tenDuAn ? ` (${kq.tenDuAn})` : ""} chưa có nhóm nào đủ 10 căn cùng loại. Căn của {capChu} này được so ở phân khu hay dự án.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex flex-row flex-wrap justify-center gap-2">
            {kq.phanKhu && (
              <Button variant="outline" nativeButton={false} render={<Link prefetch={false} href={`/ops/deals?subzone=${encodeURIComponent(kq.phanKhu.id)}`} />}>
                Xem phân khu {kq.phanKhu.ten}
              </Button>
            )}
            {kq.duAnId && (
              <Button variant="outline" nativeButton={false} render={<Link prefetch={false} href={`/ops/deals?project=${encodeURIComponent(kq.duAnId)}`} />}>
                Xem dự án {kq.tenDuAn ?? ""}
              </Button>
            )}
            {!kq.phanKhu && !kq.duAnId && <BoLocToa nhan="Xem cả danh sách" />}
          </EmptyContent>
        </Empty>
      </div>
    );
  }
  if (kq.rows.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {loc}
        <Empty className="border" data-deals-toa-loc-tang-rong>
          <EmptyHeader>
            <EmptyTitle>Không căn nào biết tầng trong dải {chuFloor}</EmptyTitle>
            <EmptyDescription>{kq.anVi} căn ẩn vì chưa rõ tầng.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" nativeButton={false}
              render={<Link prefetch={false} href={`/ops/deals?${building ? `building=${encodeURIComponent(building)}` : `subzone=${encodeURIComponent(subzone ?? "")}`}`} />}>
              Bỏ lọc tầng
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }
  const rows = kq.rows.map((d) => dealHang(dealTheoVai(d, { lienHe: xemNoiDung, noiDung: xemNoiDung }), { xemNoiDung, mayThu: kq.mayThu }));
  const choGhep = await loadPendingUnitMatches(rows.map((d) => d.offerId));
  return (
    <div className="flex flex-col gap-4" data-deals-toa-co-hang>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="info-light">{building ? "Hạng cấp toà" : "Hạng cấp phân khu"}</Badge>
        {floor && <span className="text-muted-foreground text-sm" data-an-vi>{kq.anVi} căn ẩn vì chưa rõ tầng</span>}
      </div>
      {canhBaoTang}
      {loc}
      <DealsGrid rows={rows} xemNoiDung={xemNoiDung} mayThu={kq.mayThu} choGhep={choGhep}
        taiTinCungCan={layTinCungCanToa.bind(null, building ? "toa" : "phan_khu", (building ?? subzone)!)} />
    </div>
  );
}

/** Tên toà / phân khu cho tiêu đề trang (null khi khoá lạ). */
export async function tenToaPhanKhu(building: string | null, subzone: string | null): Promise<{ ten: string; tenDuAn: string | null } | null> {
  const kq = await getDealsToa({ building, subzone, floor: null });
  return kq.ten ? { ten: kq.ten, tenDuAn: kq.tenDuAn } : null;
}
