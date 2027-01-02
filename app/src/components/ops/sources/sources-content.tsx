import Link from "next/link";

import { LocalOnlyAlert } from "@/components/ops/local-only-alert";
import { RegistryTable, type RegistryRow } from "@/components/ops/sources/registry-table";
import { RightsTable } from "@/components/ops/sources/rights-table";
import { SoDonVi } from "@/components/ops/sources/so-don-vi";
import { CollectorAccounts, CollectorGroups } from "@/components/ops/sources/phan-quan-tri";
import type { GroupRow } from "@/components/ops/sources/source-groups";
import { PageHeader } from "@/components/page/page-header";
import { docNhomThu } from "@/lib/che-do-thu";
import { homNayVN } from "@/lib/che-do-thu-luat";
import { pool } from "@/lib/db";
import { localOnlyTable } from "@/lib/ops-queries";
import { rightsRows } from "@/lib/source-rights";
import { docDanhMuc, docSoDonVi, type DanhMuc, type DonViRow } from "@/lib/so-don-vi";

const crumbs = [{ label: "Vận hành", href: "/ops" }, { label: "Nguồn dữ liệu" }];

/**
 * Máy chủ không có danh mục: vai trò lấy từ bản tin máy thu, đọc thẳng ở đây. Không đi qua `getSourceRoles`: đường ấy kéo theo hàm nạp
 * bảng tên nguồn, trong khi bảng quyền chỉ cần mã và vai trò. Chưa có bản tin hay đọc lỗi thì cột Vai trò là «—».
 */
async function rolesFromHeartbeat(): Promise<Record<string, string>> {
  try {
    const { rows } = await pool.query<{ runs: { code: string; label_vi: string | null }[] | null }>(
      "SELECT payload->'sourceRuns' AS runs FROM ops_heartbeat WHERE id = 'primary'",
    );
    return Object.fromEntries((rows[0]?.runs ?? []).flatMap((r) => (r.label_vi ? [[r.code, r.label_vi]] : [])));
  } catch (e) {
    console.error("[ops/sources] không đọc được vai trò nguồn từ bản tin:", e);
    return {};
  }
}

/**
 * Nội dung /ops/sources sau bước kiểm admin (page.tsx). Bảng giải mã mã↔tên thật (source_registry) là tầng A, chỉ có
 * ở máy local: vắng bảng (cloud) thì dừng ở thông báo có tên thay vì ném 42P01 (sự cố prod 24/10, audit OPS-2).
 */
export async function SourcesContent() {
  if (await localOnlyTable("source_registry")) {
    const roles = await rolesFromHeartbeat();
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title="Nguồn dữ liệu" stats={["Chỉ quản trị ở máy thu"]} description="Quản trị nguồn: tài khoản thu, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ." />
        <RightsTable rows={rightsRows(Object.keys(roles), roles)} />
        <LocalOnlyAlert title="Nguồn dữ liệu chỉ quản trị ở máy thu">
          Bảng giải mã mã nguồn và nhóm thu là tầng A nên không lên máy chủ. Quản trị ở cổng Ops trên máy thu.
        </LocalOnlyAlert>
      </div>
    );
  }

  // cloud không có source_groups/stg (tier A local-only) — render rỗng
  let groupRows: GroupRow[] = [];
  try {
    groupRows = await docNhomThu();
  } catch { /* cloud: bảng vắng — đúng thiết kế PII */ }
  // PL12 sổ đơn vị thu: chưa có bảng sổ (chưa áp 048) thì không vẽ khu sổ; DB lỗi thì vùng lỗi có Thử lại, trang vẫn đứng.
  let soRows: DonViRow[] | null = null;
  let danhMuc: DanhMuc = { markets: [], projects: [] };
  let soLoi = false;
  try {
    soRows = await docSoDonVi();
    if (soRows) danhMuc = await docDanhMuc();
  } catch {
    soLoi = true;
  }
  // Đọc danh mục lỗi: bảng quyền vẫn dựng từ sổ (cột Vai trò «—»), chỗ danh mục hiện lỗi có Thử lại.
  let rows: RegistryRow[] | null = null;
  try {
    ({ rows } = await pool.query<RegistryRow>(
      `SELECT code, real_name, label_vi, status, since::text, retired_at::text
       FROM source_registry ORDER BY code`,
    ));
  } catch (e) {
    console.error("[ops/sources] không đọc được source_registry:", e); // màn hiện lỗi có Thử lại (rows null)
  }
  const roles = Object.fromEntries((rows ?? []).map((r) => [r.code, r.label_vi]));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={crumbs}
        title="Nguồn dữ liệu"
        stats={[...(rows ? [`${rows.length} mã nguồn`] : []), `${groupRows.length} nhóm thu`]}
        description="Quản trị nguồn: tài khoản Zalo, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ."
        actions={
          <Link prefetch={false} href="/ops/collections" className="text-muted-foreground hover:text-foreground text-sm underline transition-colors">
            Xem luồng ở Thu thập
          </Link>
        }
      />
      <RightsTable rows={rightsRows(Object.keys(roles), roles)} />
      <RegistryTable rows={rows} />
      <CollectorAccounts isCloud={process.env.VERCEL === "1"} />
      <CollectorGroups initial={groupRows} homNay={homNayVN(new Date())} />
      {soRows !== null || soLoi ? <SoDonVi rows={soRows ?? []} danhMuc={danhMuc} loi={soLoi} /> : null}
    </div>
  );
}
