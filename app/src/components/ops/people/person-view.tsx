import Link from "next/link"
import { CircleAlertIcon } from "lucide-react"

import { LocalOnlyAlert } from "@/components/ops/local-only-alert"
import { PageHeader } from "@/components/page/page-header"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import type { SourceNameEntry } from "@/lib/mask-source-names"
import type { TrangThaiLoc } from "@/lib/ops/people-ho-so"

import { PersonBody } from "./person-body"
import { VungBangChung } from "./person-bang-chung"

export type PersonProps =
  | { mode: "cloud"; partyKey: string }
  | {
      mode: "local"
      partyKey: string
      source: string
      status: string
      statusLabel: string
      xem: boolean
      entries: SourceNameEntry[]
      loc: { tt: TrangThaiLoc; trang: number }
    }
  | {
      mode: "merged"
      partyKey: string
      source: string
      statusLabel: string
      nguoiCuoi: string
      xem: boolean
      entries: SourceNameEntry[]
    }

const DESCRIPTION = "Liên hệ, vùng hoạt động, tin, lịch sử, chân dung và bằng chứng của một người. Chỉ đọc."

/** /ops/people/[partyKey] — hồ sơ 360 một người (NG2): đầu trang rồi thân dùng chung `PersonBody`. */
export function PersonView(props: PersonProps) {
  const crumbs = [{ label: "Vận hành", href: "/ops" }, { label: "Danh bạ người", href: "/ops/people" }, { label: props.partyKey }]
  if (props.mode === "cloud") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title="Hồ sơ người" stats={[]} description={DESCRIPTION} />
        <LocalOnlyAlert title="Chỉ ở máy thu">
          Danh bạ người chỉ nằm ở máy thu, không lên máy chủ. Mở cổng Ops trên máy thu để xem.
        </LocalOnlyAlert>
      </div>
    )
  }
  if (props.mode === "merged") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title="Hồ sơ người" stats={[props.source, props.statusLabel]} description={DESCRIPTION} />
        <Alert variant="info" data-ho-so-da-gop={props.nguoiCuoi}>
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Đã gộp vào {props.nguoiCuoi}</AlertTitle>
          <AlertDescription>
            <p>Khoá này đã gộp vào một người khác. Hồ sơ đầy đủ ở người cuối; dưới đây chỉ còn bằng chứng của khoá này.</p>
          </AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/ops/people/${props.nguoiCuoi}`} />}>
              Mở người cuối
            </Button>
          </AlertAction>
        </Alert>
        <VungBangChung partyKey={props.partyKey} xem={props.xem} entries={props.entries} />
      </div>
    )
  }
  const { partyKey, source, status, statusLabel, xem, entries, loc } = props
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={crumbs}
        title="Hồ sơ người"
        stats={[source, ...(status === "active" ? [] : [statusLabel])]}
        description={DESCRIPTION}
      />
      <PersonBody partyKey={partyKey} source={source} xem={xem} entries={entries} loc={loc} />
    </div>
  )
}
