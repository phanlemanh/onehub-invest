"use client";

import type { ReactNode } from "react";
import { CheckIcon, CircleHelpIcon, TriangleAlertIcon, XIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { fmtInt, fmtVnDate } from "@/lib/format";
import type { ReviewItem } from "@/lib/ops/review-queue";

import type { ReviewCardParts } from "./review-card";
import { DoneState, NutDapAn, PendingActions, useDecide } from "./review-card";

/** Một bản chữ trong thẻ (agent/src/enrich/gom-mu-s03/ghi.ts `evBan`): chữ đã che SĐT và URL. */
export type BanTheEv = { chu: string; so_lan: number; dau: string; cuoi: string; offer_id: string | null };
/** Evidence thẻ Gom tin: GT4 (hai bản chữ cùng người mà luật gom và Haiku gom mù xếp khác nhau) và DO2 (`gom:do2-…`, cặp nghi
 * tách và cặp cùng căn của pipeline/do-mot-can-nha.mjs). */
export type GomEvidence = { tuan?: string; phia?: string; a?: BanTheEv; b?: BanTheEv };

const PHIA: Record<string, string> = {
  "luat-gop-model-tach": "Luật gộp, máy tách",
  "model-gop-luat-tach": "Máy gộp, luật tách",
  "do2-nghi-tach": "Nghi tách — có thể cùng căn",
  "do2-nghi-gop": "Nghi gộp — có thể khác căn",
};
/** Nhãn phía của thẻ; phía lạ hiện chữ chung, không hiện mã thô. */
export const nhanPhia = (phia: string): string => PHIA[phia] ?? "Phía khác";

function BanChu({ nhan, b }: { nhan: string; b: BanTheEv }) {
  return (
    <div className="flex flex-col gap-2" data-review-gom-ban={nhan}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{nhan}</span>
        <span className="text-muted-foreground text-xs">
          đăng {fmtInt(b.so_lan)} lần · {fmtVnDate(b.dau)} → {fmtVnDate(b.cuoi)}
        </span>
      </div>
      <p className="text-sm whitespace-pre-wrap break-words">{b.chu}</p>
      <span className="text-muted-foreground text-xs break-all">Tin luật: {b.offer_id ?? "—"}</span>
    </div>
  );
}

/** Thẻ «Cùng căn?» của thước gom tuần: người duyệt nói hai bản chữ là một căn hay hai căn. Quyết chỉ ghi vào thẻ (luật 7). */
export function GomCard({ item, render }: { item: ReviewItem; render: (parts: ReviewCardParts) => ReactNode }) {
  const d = useDecide(item);
  const ev = (item.evidence ?? {}) as GomEvidence;
  const du = Boolean(ev.a?.chu && ev.b?.chu);
  const body = (
    <div className="flex flex-col gap-4" data-review-gom>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Cùng căn?</span>
        {ev.phia && <Badge variant="outline" data-review-gom-phia={ev.phia}>{nhanPhia(ev.phia)}</Badge>}
        {ev.tuan && <span className="text-muted-foreground text-xs">Tuần {ev.tuan}</span>}
      </div>
      {du ? (
        <div className="grid gap-4 md:grid-cols-2">
          <BanChu nhan="Bản A" b={ev.a!} />
          <BanChu nhan="Bản B" b={ev.b!} />
        </div>
      ) : (
        <Alert variant="warning" data-review-gom-thieu>
          <TriangleAlertIcon aria-hidden />
          <AlertTitle>Thẻ thiếu chữ bài</AlertTitle>
          <AlertDescription>Không đủ hai bản chữ để so. Lượt tuần kế sẽ dựng lại thẻ nếu cặp còn lệch.</AlertDescription>
        </Alert>
      )}
    </div>
  );
  const actions = item.status !== "pending" ? (
    <DoneState item={item} />
  ) : du ? (
    <PendingActions d={d}>
      <NutDapAn so={1} onClick={() => d.decide("approved")} disabled={d.pending || !d.sanSang("approved")}>
        <CheckIcon data-icon="inline-start" aria-hidden />
        Cùng căn
      </NutDapAn>
      <NutDapAn so={2} variant="outline" onClick={() => d.decide("rejected")} disabled={d.pending || !d.sanSang("rejected")}>
        <XIcon data-icon="inline-start" aria-hidden />
        Khác căn
      </NutDapAn>
      <NutDapAn so={3} variant="outline" onClick={() => d.decide("deferred")} disabled={d.pending || !d.sanSang("deferred")}>
        <CircleHelpIcon data-icon="inline-start" aria-hidden />
        Không biết
      </NutDapAn>
    </PendingActions>
  ) : null;
  return render({ body, actions });
}
