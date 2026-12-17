/**
 * Hồ sơ một dự án trên Invest (DA13, trang-du-an-invest): một dòng của `project_public_profiles` cộng toà và vị trí.
 * Giá trị thiếu là null — trang ghi «Chưa có thông tin», không đoán.
 */
export type ProjectStatusBadge = "dang_mo_ban" | "da_ban_giao"

export type ProjectView = {
  slug: string
  name: string
  ward: { id: string; name: string }
  market: { id: string; name: string; path: string }
  statusBadge: ProjectStatusBadge | null
  investor: string | null
  legalStatus: string | null
  projectScale: string | null
  /** Chữ tiến độ theo nguồn danh mục, nguyên văn. */
  developmentStatusText: string | null
  subzones: string[]
  buildings: string[]
  /** Số tin hiện công khai gắn dự án, theo loại. */
  offerCount: { sale: number; rent: number }
  cdtPrice: { min: number; max: number } | null
  inventory: { total: number; available: number } | null
  /** Ngày bản chụp danh mục chủ đầu tư mới nhất có giá hay quỹ (ISO). */
  catalogAsOf: string | null
}

export const PROJECT_BADGE_LABEL: Record<ProjectStatusBadge, string> = {
  dang_mo_ban: "Đang mở bán",
  da_ban_giao: "Đã bàn giao",
}

export const PROJECT_MISSING = "Chưa có thông tin"
