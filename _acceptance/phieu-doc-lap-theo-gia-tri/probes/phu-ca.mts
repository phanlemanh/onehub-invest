// phu-ca.mts — NB13 bảng phủ ca (design doc §2) và E8: chạy luật E1 và dựng lời nhắc thật trên DB máy thu, KẾT NỐI CHỈ ĐỌC,
// không gọi model, không ghi. Chỉ in số — không in giá trị đáp án hay chữ tin. Thoát 1 khi một ngưỡng của AC-8 hụt.
import { createRequire } from "node:module";
const pg = createRequire(new URL("../../../agent/package.json", import.meta.url))("pg");
import { resolveContext } from "../../../agent/src/agents/context-resolver.js";
import { buildEnrichInput } from "../../../agent/src/agents/enrich-text.js";
import { bamLoiNhac, cumTuCanCu, phieuDocLap, xetDocLap } from "../../../agent/src/enrich/ghi-tam/doc-lap.js";

const URL_DOC = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const c = new pg.Client({ connectionString: URL_DOC, options: "-c default_transaction_read_only=on" });
await c.connect();
const { rows: [ro] } = await c.query(`SELECT current_setting('default_transaction_read_only') AS v`);
if (ro.v !== "on") { console.log("FAIL ket noi khong chi doc"); process.exit(1); }

// Cụm luật loại hình viết tay ở đây (không đọc bảng luật của mã): cụm tách từ căn cứ E1 phải nằm trong danh sách này.
const CUM_LUAT = new Set(["chung cư", "căn hộ", "cc", "chcc", "apartment", "condo", "studio", "nhà mặt tiền", "mặt phố", "biệt thự",
  "liền kề", "nhà phố", "nhà riêng", "nhà ngõ", "nhà hẻm", "phòng trọ", "phòng thuê", "nhà trọ", "văn phòng", "mặt bằng kinh doanh",
  "shop house", "đất nền", "nền đất", "lô đất", "bán đất", "đất thổ cư", "thửa đất", "đất ở", "đất vườn", "đất trống", "đất dự án"]);

const SELECT_TIN = `SELECT o.offer_id, z.text, z.group_name FROM sale_offers o
  JOIN LATERAL (SELECT left(s.text, 500) AS text, s.group_name FROM stg_zalo_posts s WHERE s.post_id = ANY(o.post_ids)
                ORDER BY s.captured_at DESC NULLS LAST LIMIT 1) z ON true`;
const { rows } = await c.query(`${SELECT_TIN} WHERE o.source IN ('S03','S05') AND o.kind = 'sale' AND o.confidence IN ('high','medium')
  AND z.text IS NOT NULL AND length(z.text) > 20`);

const dapAnCua = (text: string, ctx: Awaited<ReturnType<typeof resolveContext>>) =>
  ({ tin: text.slice(0, 500), block_raw: [ctx.buildingHint], property_type: [ctx.propertyType, cumTuCanCu(ctx.typeBasis)] });
const lyDo: Record<string, number> = {};
let boiCanh = 0, coDapAn = 0, nb10DocLap = 0, moiDocLap = 0, coLoai = 0, coCum = 0, cumDung = 0, macDinhDuAn = 0, cayBat = 0;
for (const r of rows) {
  const ctx = await resolveContext(r.group_name, r.text);
  const p = buildEnrichInput(r.text, ctx);
  if (p.includes("\n\nBỐI CẢNH")) boiCanh++;
  const dapAn = dapAnCua(r.text, ctx);
  const x = xetDocLap(p, dapAn);
  lyDo[x.lyDo] = (lyDo[x.lyDo] ?? 0) + 1;
  const giaTri = [ctx.buildingHint, ctx.propertyType].find((v) => v);
  if (!giaTri) continue;
  coDapAn++;
  if (phieuDocLap(p)) nb10DocLap++;
  if (x.docLap) moiDocLap++;
  // Hai dạng căn cứ loại hình của E1: từ khoá («cụm» trong tin hay tên nhóm) và «luật dự án … mặc định apartment» (không cụm —
  // đáp án chỉ là mã loại, vẫn được soi). Dạng khác là đỏ: phép tách cụm không còn khớp khuôn căn cứ của luật.
  if (ctx.propertyType) {
    coLoai++;
    const b = ctx.typeBasis ?? "";
    if (b.includes("«")) { coCum++; const cum = cumTuCanCu(b); if (cum && CUM_LUAT.has(cum.toLowerCase())) cumDung++; }
    else if (b.startsWith("luật dự án:")) macDinhDuAn++;
  }
  if (xetDocLap(`${p}\n- Gợi ý: ${giaTri}`, dapAn).lyDo.startsWith("gia_tri:")) cayBat++;
}
const n = (k: string) => lyDo[k] ?? 0;
const giaTriN = n("gia_tri:block_raw") + n("gia_tri:property_type");
console.log(`tin ${rows.length}, loi nhac co boi canh ${boiCanh}, tin co dap an luat ${coDapAn}`);
console.log(`ok theo ly do: doc-lap ${n("doc-lap")}, nhan ${n("nhan")}, gia_tri:block_raw ${n("gia_tri:block_raw")}, gia_tri:property_type ${n("gia_tri:property_type")}, khong-tach-duoc ${n("khong-tach-duoc")}, rong ${n("rong")}`);
console.log(`ok khong doc lap vi gia tri ${giaTriN}`);
const loi: string[] = [];
const kiem = (dk: boolean, ok: string, sai: string) => { if (dk) console.log(`ok ${ok}`); else { console.log(`FAIL ${sai}`); loi.push(sai); } };
kiem(n("khong-tach-duoc") === 0, "khong-tach-duoc 0", `khong-tach-duoc ${n("khong-tach-duoc")}`);
kiem(n("rong") === 0, "rong 0", `rong ${n("rong")}`);
kiem(moiDocLap === nb10DocLap - giaTriN, `doc lap bang NB10 tru gia tri ${moiDocLap} = ${nb10DocLap} - ${giaTriN}`, `doc lap ${moiDocLap} khac ${nb10DocLap} - ${giaTriN}`);
kiem(cumDung === coCum, `cum luat tach duoc ${cumDung}/${coCum}`, `cum luat tach duoc ${cumDung}/${coCum}`);
kiem(coCum + macDinhDuAn === coLoai, `can cu loai hinh: tu khoa ${coCum} + mac dinh du an ${macDinhDuAn} = ${coLoai}`, `can cu loai hinh dang la ${coLoai - coCum - macDinhDuAn}`);
kiem(cayBat === coDapAn, `doi chung: cay gia tri vao boi canh bat ${cayBat}/${coDapAn}`, `doi chung cay hut ${cayBat}/${coDapAn}`);

// Đề xuất đã mang doc_lap (lượt đêm sau NB10): dựng lại lời nhắc, so băm, đếm rò theo giá trị trong số khớp.
const { rows: dx } = await c.query(`SELECT DISTINCT ON (ep.offer_id) ep.offer_id, ep.evidence->>'loi_nhac_bam' AS bam, z.text, z.group_name
  FROM enrichment_proposals ep JOIN (${SELECT_TIN}) z ON z.offer_id = ep.offer_id WHERE ep.evidence ? 'doc_lap' ORDER BY ep.offer_id, ep.id`);
let khop = 0, ro2 = 0;
for (const d of dx) {
  const ctx = await resolveContext(d.group_name, d.text ?? "");
  const p = buildEnrichInput(d.text ?? "", ctx);
  if (bamLoiNhac(p) !== d.bam) continue;
  khop++;
  if (!xetDocLap(p, dapAnCua(d.text ?? "", ctx)).docLap) ro2++;
}
console.log(`ok de xuat doc_lap khop bam ${khop}/${dx.length}, ro ${ro2}`);
await c.end();
if (loi.length) process.exit(1);
console.log("PHU CA OK");
