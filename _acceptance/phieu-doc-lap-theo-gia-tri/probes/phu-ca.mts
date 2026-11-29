// phu-ca.ts — NB13 bảng phủ ca (design doc §2) và E8: chạy luật E1 và dựng lời nhắc thật trên DB máy thu, KẾT NỐI CHỈ ĐỌC,
// không gọi model, không ghi. Chỉ in số. S3 nối thêm phép đếm theo hàm mới và đối chứng cấy (E8).
import { createRequire } from "node:module";
const pg = createRequire(new URL("../../../agent/package.json", import.meta.url))("pg");
import { resolveContext } from "../../../agent/src/agents/context-resolver.js";
import { buildEnrichInput } from "../../../agent/src/agents/enrich-text.js";
import { phieuDocLap } from "../../../agent/src/enrich/ghi-tam/doc-lap.js";
const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on" });
await c.connect();
const { rows } = await c.query(`SELECT o.offer_id, o.source, z.text, z.group_name FROM sale_offers o
  JOIN LATERAL (SELECT left(s.text,500) AS text, s.group_name FROM stg_zalo_posts s WHERE s.post_id = ANY(o.post_ids) ORDER BY s.captured_at DESC NULLS LAST LIMIT 1) z ON true
  WHERE o.source IN ('S03','S05') AND o.kind='sale' AND o.confidence IN ('high','medium') AND z.text IS NOT NULL AND length(z.text) > 20`);
const bien = (v: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}\\p{N}]|$)`, "iu");
const d: Record<string, number> = {};
const cong = (k: string) => { d[k] = (d[k] ?? 0) + 1; };
for (const r of rows) {
  const ctx = await resolveContext(r.group_name, r.text);
  const p = buildEnrichInput(r.text, ctx);
  const i = p.indexOf("\n\nBỐI CẢNH");
  const tin = i < 0 ? p : p.slice(0, i), boiCanh = i < 0 ? "" : p.slice(i);
  cong("tin");
  if (boiCanh) cong("co_boi_canh");
  if (!phieuDocLap(p)) cong("nhan_cu_khong_doc_lap");
  if (ctx.buildingHint) {
    cong("luat_co_toa");
    if (bien(ctx.buildingHint).test(tin)) cong("toa_trong_phan_tin");
    if (bien(ctx.buildingHint).test(boiCanh)) cong("toa_trong_boi_canh");
    if (/tên nhóm/.test(ctx.buildingBasis ?? "")) cong("toa_tu_ten_nhom");
  }
  if (ctx.propertyType) {
    cong("luat_co_loai_" + ctx.propertyType);
    const cum = /«([^»]+)»/.exec(ctx.typeBasis ?? "")?.[1];
    if (/tên nhóm/.test(ctx.typeBasis ?? "")) cong("loai_tu_ten_nhom");
    if (bien(ctx.propertyType).test(boiCanh)) cong("loai_ma_trong_boi_canh");
    if (cum && bien(cum).test(boiCanh)) cong("loai_cum_trong_boi_canh");
    if (cum && bien(cum).test(tin)) cong("loai_cum_trong_phan_tin");
  }
  if (ctx.projectCandidates?.length) cong("co_ung_vien");
  if (ctx.areaHint) cong("co_khu_vuc");
}
console.log(JSON.stringify(d, null, 1));
await c.end();
