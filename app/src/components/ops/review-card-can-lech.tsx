"use client";

import type { ReactNode } from "react";
import { CheckIcon, CircleHelpIcon, InfoIcon, XIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtInt } from "@/lib/format";
import { soLechTheoLoai } from "@/lib/ops/review-can-lech-nhan";
import type { ReviewItem } from "@/lib/ops/review-queue";

import type { ReviewCardParts } from "./review-card";
import { DoneState, NutDapAn, PendingActions, useDecide } from "./review-card";

/** Thẻ «Căn lệch» (DA43 AC-6): tên toà và số căn S09 không khớp, theo loại. Mọi đáp án chỉ ghi trạng thái thẻ và nhật ký. */
export function CanLechCard({ item, render }: { item: ReviewItem; render: (parts: ReviewCardParts) => ReactNode }) {
  const d = useDecide(item);
  const so = soLechTheoLoai(item.evidence ?? {});
  const tong = so.reduce((a, r) => a + r.so, 0);
  const toa = item.buildings ?? [];
  const body = (
    <div className="flex flex-col gap-4" data-review-can-lech>
      <div className="flex flex-col gap-1">
        {toa.length === 0 && <span className="text-sm font-medium">Chưa có tên toà</span>}
        {toa.map((t, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2" data-review-can-lech-toa>
            <span className="text-sm font-medium">{t.name ? `Toà ${t.name}` : "Chưa có tên toà"}</span>
            {t.project && <span className="text-muted-foreground text-xs">{t.project}</span>}
            <Badge variant="outline">S09</Badge>
          </div>
        ))}
      </div>
      <Table data-review-can-lech-bang>
        <TableHeader>
          <TableRow>
            <TableHead>Loại lệch</TableHead>
            <TableHead className="text-right">Số căn</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {so.map((r) => (
            <TableRow key={r.khoa} data-loai={r.khoa}>
              <TableCell className="text-sm">{r.nhan}</TableCell>
              <TableCell className="text-right text-sm tabular-nums">{fmtInt(r.so)}</TableCell>
            </TableRow>
          ))}
          <TableRow data-loai="tong">
            <TableCell className="text-sm font-medium">Tổng</TableCell>
            <TableCell className="text-right text-sm font-medium tabular-nums">{fmtInt(tong)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Alert variant="info" data-review-can-lech-ghi-chu>
        <InfoIcon aria-hidden />
        <AlertTitle>{tong === 0 ? "Toà này không còn căn lệch." : "Bấm nút nào cũng không đổi dữ liệu."}</AlertTitle>
        <AlertDescription>Danh bạ giữ nguyên. Nút chỉ ghi trạng thái thẻ và nhật ký; căn lệch chờ một việc khác xử.</AlertDescription>
      </Alert>
    </div>
  );
  const actions = item.status === "pending" ? (
    <PendingActions d={d}>
      <NutDapAn so={1} onClick={() => d.decide("approved")} disabled={d.pending || !d.sanSang("approved")}>
        <CheckIcon data-icon="inline-start" aria-hidden />
        Đã xem, giữ nguyên dữ liệu
      </NutDapAn>
      <NutDapAn so={2} variant="outline" onClick={() => d.decide("rejected")} disabled={d.pending || !d.sanSang("rejected")}>
        <XIcon data-icon="inline-start" aria-hidden />
        Báo số sai, giữ nguyên dữ liệu
      </NutDapAn>
      <NutDapAn so={3} variant="outline" onClick={() => d.decide("deferred")} disabled={d.pending || !d.sanSang("deferred")}>
        <CircleHelpIcon data-icon="inline-start" aria-hidden />
        Để sau
      </NutDapAn>
    </PendingActions>
  ) : (
    <DoneState item={item} />
  );
  return render({ body, actions });
}
