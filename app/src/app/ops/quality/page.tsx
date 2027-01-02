import { Suspense } from "react";
import type { Metadata } from "next";

import { S02MarketsTable, CalibrationEmptyLine, CalibrationTable, TruthfulCoverageTable } from "@/components/ops/quality-tables";
import { comparisonRow, coverageRows, s02MarketRows } from "@/components/ops/ma-nguon-hang";
import { DoHangNgay, DoHangNgaySkeleton } from "@/components/ops/quality/do-hang-ngay";
import { MucGan, MucGanSkeleton } from "@/components/ops/quality/muc-gan";
import { DqChecksTable } from "@/components/ops/quality/dq-checks-table";
import { GomMu, GomMuSkeleton } from "@/components/ops/quality/gom-mu";
import { LamGiau, LamGiauSkeleton } from "@/components/ops/quality/lam-giau";
import { LuatDanhBa, LuatDanhBaSkeleton } from "@/components/ops/quality/luat-danh-ba";
import { MotCanNha, MotCanNhaSkeleton } from "@/components/ops/quality/mot-can-nha";
import { SoThuTheoNgay, SoThuTheoNgaySkeleton } from "@/components/ops/collections/so-thu-theo-ngay";
import { PageHeader } from "@/components/page/page-header";
import { RegionError } from "@/components/states/region-error";
import { StatTiles } from "@/components/page/stat-tiles";
import type { StatTile } from "@/components/page/tiers";
import { splitCalibrated } from "@/lib/calibration";
import { latDo, loadDo1, loadMucGan, loaiMucGan, nguonMucGan, type LatDo } from "@/lib/do-hang-ngay";
import { fmtInt } from "@/lib/format";
import { dqSection, loadDqChecks } from "@/lib/dq-checks";
import { getAreaNames, getRulerHealth } from "@/lib/ops-queries";
import { shortAreaName } from "@/lib/market-names";
import { pool } from "@/lib/db";
import { loadGomMu } from "@/lib/ops/quality-gom-mu";
import { loadLamGiau } from "@/lib/ops/quality-lam-giau";
import { loadLuatDanhBa } from "@/lib/ops/quality-luat-danh-ba";
import { loadMotCanNha } from "@/lib/ops/quality-mot-can-nha";
import { getAirdnaComparison, getAirdnaMarkets, getTruthfulCoverage } from "@/lib/queries";
import { sourceLabel } from "@/lib/source-labels";
import { maskSourceNames } from "@/lib/mask-source-names";
import { priceTierLabel } from "@/lib/ops-labels";
import { docSoThuAnToan } from "@/lib/so-thu-theo-ngay";
import { getSourceNameEntries, getSourceRoles } from "@/lib/source-roles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Chất lượng dữ liệu" };

/**
 * /ops/quality — đối chiếu số tự thu với AirDNA. AirDNA chỉ là nguồn hiệu
 * chuẩn (CLAUDE.md, IA rủi ro R1): số của họ CHỈ hiện ở Ops, không ở Invest.
 */
/** DO1: khối «Đo hằng ngày» tải riêng — lỗi hay chậm chỉ ở vùng này, phần còn lại của trang vẫn đứng. */
async function DoHangNgayKhoi({ lat, areaNames }: { lat: LatDo; areaNames: Record<string, string> }) {
  return <DoHangNgay data={await loadDo1(pool)} lat={lat} areaNames={areaNames} />;
}

/** DA14: khung «Mức gắn» tải riêng như khối DO1 — lỗi đọc chỉ thay vùng này bằng Alert + «Thử lại». */
async function MucGanKhoi({ nguon, loai, areaNames }: { nguon: string; loai: string; areaNames: Record<string, string> }) {
  return <MucGan data={await loadMucGan(pool)} nguon={nguon} loai={loai} areaNames={areaNames} />;
}


/** DO3: khối «Làm giàu» tải riêng như khối DO1 — lỗi đọc bảng kiểm chỉ thay vùng này bằng Alert + «Thử lại». */
async function LamGiauKhoi({ lat, areaNames }: { lat: LatDo; areaNames: Record<string, string> }) {
  return <LamGiau data={await loadLamGiau(pool)} lat={lat} areaNames={areaNames} />;
}

/** GT4: khối «Gom tin S03 — thước tuần» tải riêng — lỗi đọc chỉ thay vùng này bằng Alert + «Thử lại». */
async function MotCanNhaKhoi({ lat, areaNames }: { lat: LatDo; areaNames: Record<string, string> }) {
  return <MotCanNha data={await loadMotCanNha(pool)} lat={lat} areaNames={areaNames} />;
}

/** BT34: số thu theo ngày của S02 chỉ hiện ở trang này (luật 5); các nguồn khác ở trang Thu thập. */
async function SoThuS02Khoi({ nowMs }: { nowMs: number }) {
  return <SoThuTheoNgay ketQua={await docSoThuAnToan(pool, nowMs, "s02")} roles={await getSourceRoles()} />;
}
/** Mốc «bây giờ» của request (trang force-dynamic, dựng một lần). */
const requestTime = () => Date.now();

/** LC3: tám kiểm luật danh bạ, mỗi luật một ô. Lỗi đọc nằm trong khối, trang vẫn đứng. */
async function LuatDanhBaKhoi({ nowMs }: { nowMs: number }) {
  return <LuatDanhBa ketQua={await loadLuatDanhBa(pool, nowMs)} />;
}

async function GomMuKhoi() {
  return <GomMu data={await loadGomMu(pool)} />;
}

/** Props đúng hình trang của Next (bắt buộc, không mặc định): tham số mặc định làm props có thể là undefined và kiểu
 *  kiểm trang của Next (next-types-plugin cũ) báo TS2344 (CI1). `lat-do` lặp trên URL thì lấy giá trị đầu. */
type QualityPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function QualityPage({ searchParams }: QualityPageProps) {
  const sp = await searchParams;
  const latTho = sp["lat-do"];
  const lat = latDo(Array.isArray(latTho) ? latTho[0] : latTho);
  const mot = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const nguonMg = nguonMucGan(mot("muc-gan"));
  const loaiMg = loaiMucGan(mot("muc-gan-loai"));
  const ruler = await getRulerHealth();
  // ON9: bản mới nhất theo (kiểm, đối tượng) — bảng và số đầu trang cùng một nguồn (dqSection bên dưới).
  const { rows: dqRaw } = await loadDqChecks(pool);
  const { rows: markets } = await pool.query<{ id: string; name: string }>(
    `SELECT id, name FROM areas WHERE region_type = 'market' ORDER BY name`,
  );
  const [comparisons, s02Markets, truthful, roles, names, areaNames] = await Promise.all([
    Promise.all(
      markets.map(async (m) => ({ market: m, data: await getAirdnaComparison(m.id) })),
    ),
    getAirdnaMarkets(),
    getTruthfulCoverage(),
    getSourceRoles(),
    getSourceNameEntries(),
    getAreaNames(),
  ]);
  // ON7: chi tiết DQ là chữ do pipeline ghi — che tên nguồn thật (dòng cũ trong DB); không đọc được tên → ẩn (đóng chặt).
  const dq = dqSection(dqRaw, (d) => maskSourceNames(d, names));
  // ON10: thẻ chỉ cho thị trường có số; header đếm đúng số thẻ; thị trường còn lại gộp một dòng.
  const cal = splitCalibrated(comparisons);

  const tiles: StatTile[] = [
    {
      title: "Phường có thước P2",
      value: `${fmtInt(ruler.phuongWithRuler)} / ${fmtInt(ruler.totalPhuong)}`,
      footer: "Thước giá P2 cần n ≥ 5 tin",
    },
    ...ruler.offersByTier.map((t) => ({
      title: `Tin rao ${priceTierLabel(t.tier).known ? priceTierLabel(t.tier).label : t.tier}`,
      value: fmtInt(t.offers),
      footer: "Ba bậc giá",
    })),
    {
      title: "Người bán",
      value: fmtInt(ruler.sellers),
      footer: `${fmtInt(ruler.gapOffers)} tin có chênh giá câu`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[{ label: "Vận hành", href: "/ops" }, { label: "Chất lượng dữ liệu" }]}
        title="Chất lượng dữ liệu"
        stats={[...dq.stats.labels, cal.label]}
        description={`Đối chiếu số tự thu với ${sourceLabel("S02", roles)} — chỉ nội bộ, không hiện cho nhà đầu tư.`}
      />
      {/* H3-P3: chất lượng thước P2 + phân bố tier (kiến trúc 3 tầng giá) */}
      <StatTiles items={tiles} />
      <RegionError what="số thu theo ngày của S02">
        <Suspense fallback={<SoThuTheoNgaySkeleton />}>
          <SoThuS02Khoi nowMs={requestTime()} />
        </Suspense>
      </RegionError>
      <RegionError what="số đo hằng ngày">
        <Suspense fallback={<DoHangNgaySkeleton />}>
          <DoHangNgayKhoi lat={lat} areaNames={areaNames} />
        </Suspense>
      </RegionError>
      <RegionError what="số mức gắn">
        <Suspense fallback={<MucGanSkeleton />}>
          <MucGanKhoi nguon={nguonMg} loai={loaiMg} areaNames={areaNames} />
        </Suspense>
      </RegionError>
      <RegionError what="số đo làm giàu">
        <Suspense fallback={<LamGiauSkeleton />}>
          <LamGiauKhoi lat={lat} areaNames={areaNames} />
        </Suspense>
      </RegionError>
      <RegionError what="số đo Một Căn Nhà">
        <Suspense fallback={<MotCanNhaSkeleton />}>
          <MotCanNhaKhoi lat={lat} areaNames={areaNames} />
        </Suspense>
      </RegionError>
      <RegionError what="thước gom tuần">
        <Suspense fallback={<GomMuSkeleton />}>
          <GomMuKhoi />
        </Suspense>
      </RegionError>
      <RegionError what="luật cấu trúc danh bạ">
        <Suspense fallback={<LuatDanhBaSkeleton />}>
          <LuatDanhBaKhoi nowMs={requestTime()} />
        </Suspense>
      </RegionError>
      {/* ON9: bản mới nhất của mỗi kiểm theo từng đối tượng (7 ngày) — chữ kiểm/đối tượng/chi tiết theo ON12 */}
      <DqChecksTable rows={dq.rows} areaNames={areaNames} />
      <TruthfulCoverageTable rows={coverageRows(truthful)} roles={roles} />
      {cal.calibrated.map(({ market, data }) => (
        <CalibrationTable key={market.id} marketName={shortAreaName(market.name)} data={comparisonRow(data)} roles={roles} />
      ))}
      <CalibrationEmptyLine names={cal.empty} />
      <S02MarketsTable rows={s02MarketRows(s02Markets)} roles={roles} areaNames={areaNames} />
    </div>
  );
}
