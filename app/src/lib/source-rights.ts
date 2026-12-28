// source-rights.ts — BT11: quyền dùng của từng nguồn cho các trang Ops. Sổ: `source_rights` của pipeline/mappings.yaml, qua hằng
// máy sinh SOURCE_RIGHTS. Phần thuần, dùng được ở cả component client.
import type { SourceRoles } from "./source-labels"
import { SOURCE_RIGHTS, SOURCE_RIGHTS_BASIS, type SourceRightKind } from "./vocab.generated"

/** Nguồn có tin rao chỉ để hiệu chuẩn (luật 5): số bản ghi của nó chỉ ở /ops/quality, không ở trang Thu thập. */
export function isCalibrationOnly(code: string): boolean {
  const rights: readonly string[] = SOURCE_RIGHTS.find((r) => r.code === code)?.listings ?? []
  return rights.length === 1 && rights[0] === "calibration"
}

export function calibrationOnlyCodes(): string[] {
  return SOURCE_RIGHTS.map((r) => r.code as string).filter(isCalibrationOnly)
}

/** Loại dữ liệu theo thứ tự cột của bảng «Quyền dùng của nguồn». */
export const RIGHT_COLUMNS: readonly { kind: SourceRightKind; label: string }[] = [
  { kind: "listings", label: "Tin rao" },
  { kind: "media", label: "Ảnh tin" },
  { kind: "project_info", label: "Thông tin dự án" },
  { kind: "developer_price", label: "Giá, quỹ căn CĐT" },
  { kind: "aggregate_index", label: "Chỉ số tổng hợp" },
]

export const UNDECLARED_LABEL = "Chưa khai"
const VALUE_LABEL: Record<string, string> = { portal: "Chỉ cổng", api: "Chỉ API", calibration: "Chỉ hiệu chuẩn", internal: "Chỉ nội bộ" }

/** Nhãn một ô quyền; danh sách rỗng là nguồn không có loại dữ liệu ấy. */
export function rightLabel(values: readonly string[]): string {
  if (values.length === 0) return "—"
  if (values.includes("portal") && values.includes("api")) return "Cổng và API"
  return VALUE_LABEL[values[0]] ?? values[0]
}

/** «luat:5» → «Luật 5», «roadmap:84» → «ROADMAP mục 84», «ho-so:<slug>» → «Hồ sơ <slug>». */
export function basisLabel(ref: string): string {
  const [kind, value] = ref.split(":")
  if (kind === "luat") return `Luật ${value}`
  if (kind === "roadmap") return `ROADMAP mục ${value}`
  if (kind === "ho-so") return `Hồ sơ ${value}`
  return ref
}

/** `rights` null = danh mục nguồn có mã này mà sổ quyền chưa khai: không mặt công khai nào nhận. */
export type RightsRow = { code: string; role: string | null; rights: Record<SourceRightKind, readonly string[]> | null; basis: string[] }

/** Mọi mã có trong sổ quyền hoặc trong danh mục nguồn. Chỉ mang mã và vai trò, không bao giờ tên thật (tầng A). */
export function rightsRows(codes: readonly string[], roles: SourceRoles = {}): RightsRow[] {
  const declared = new Map<string, (typeof SOURCE_RIGHTS)[number]>(SOURCE_RIGHTS.map((r) => [r.code, r]))
  return [...new Set([...declared.keys(), ...codes])].sort().map((code) => ({
    code,
    role: roles[code] ?? null,
    rights: declared.get(code) ?? null,
    basis: (SOURCE_RIGHTS_BASIS[code] ?? []).map(basisLabel),
  }))
}
