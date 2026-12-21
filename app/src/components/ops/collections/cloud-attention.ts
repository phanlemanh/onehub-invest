// cloud-attention.ts — VH3: gom việc «Cần chú ý» và phần CHƯA đo được cho trang Thu thập trên máy chủ, từ bản tin máy thu.
// Hàm thuần. Danh sách rỗng chỉ được đọc là «ổn» khi `chuaDo` cũng rỗng.
import { fmtVnDateTime } from "@/lib/format"
import { kenhSong, type CloudOpsView } from "@/lib/ops-cloud"
import { sourceLabel, type SourceRoles } from "@/lib/source-labels"

import { issuesOf, type Issue } from "./attention-list"

/** Tên phần ghi ở đầu khung và ở câu «Chưa đo được». */
function phanChuaDo(cloud: CloudOpsView, s03: string): string[] {
  if (cloud.state === "stale") return ["mọi phần, vì số đã cũ"]
  const out: string[] = []
  if (!cloud.feeds?.length || cloud.nguonCu) out.push("sức khoẻ nguồn")
  const khoa = cloud.lockdown
  if (!khoa || khoa.stale || khoa.layers.some((l) => l.ok === null)) out.push("khoá an toàn")
  if (khoa && khoa.agentTurnsToday === null) out.push("lượt máy tự trả lời")
  if (!cloud.s03 || cloud.s03.stale) out.push(`nhóm S03`)
  if (!cloud.kenhS03) out.push(`kênh ${s03}`)
  // Hai cờ 24 giờ không tự hạ khi ống đã hồi phục nên không thành việc, nhưng còn bật thì chưa kết luận được là ổn.
  if (cloud.kenhS03?.imLang24h) out.push("cảnh báo im lặng của ống S03")
  if (cloud.kenhS03?.lechDanhSach24h) out.push("cảnh báo lệch danh sách của ống S03")
  return out
}

export function viecTrenMayChu(cloud: CloudOpsView, nowMs: number, roles: SourceRoles = {}): { issues: Issue[]; chuaDo: string[] } {
  const s03 = sourceLabel("S03", roles)
  const kenh = cloud.kenhS03
  // Nhóm im tính tới lúc máy thu đo, không tới giờ xem: bản tin cũ không làm nhóm nào «im» thêm.
  const luc = cloud.measuredAt ? Date.parse(cloud.measuredAt) : NaN
  const issues = issuesOf({
    feeds: cloud.feeds ?? [],
    layers: cloud.lockdown?.layers ?? [],
    agentTurnsToday: cloud.lockdown?.agentTurnsToday ?? null,
    zalo: {
      connected: kenh?.connected ?? null,
      uptime24h: kenh?.uptime24h ?? null,
      heartbeatAgeMin: kenh?.heartbeatAgeMin ?? null,
      lastHeartbeatAt: kenh?.lastHeartbeatAt ?? null,
      lastPostAt: kenh?.lastPostAt ?? null,
      silentAlert24h: false,
      driftAlert24h: false,
    },
    groups: cloud.s03?.groups ?? [],
    factsAgeMin: null,
    nowMs: Number.isFinite(luc) ? Math.min(nowMs, luc) : nowMs,
    roles,
  }).map((i) =>
    i.key === "zalo-down"
      ? { ...i, detail: `${kenh?.downSince ? `đứt từ ${fmtVnDateTime(kenh.downSince)} · ` : ""}đăng nhập lại ở cổng Ops trên máy thu` }
      : i,
  )
  if (kenh?.connected && !kenhSong(kenh))
    issues.push({
      key: "zalo-probe",
      title: `Dò kênh ${s03} trễ`,
      detail: kenh.lastHeartbeatAt ? `Tín hiệu sống cuối ${fmtVnDateTime(kenh.lastHeartbeatAt)}` : "Không rõ giờ tín hiệu sống cuối",
      label: "Trễ",
      variant: "warning-light",
      rank: 2,
    })
  return { issues: issues.sort((a, b) => a.rank - b.rank), chuaDo: phanChuaDo(cloud, s03) }
}
