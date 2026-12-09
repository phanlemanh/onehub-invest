// nhap-nhan.mts — GT9 E11 (AC-11), bước nháp: đọc lại 100 tin mẫu (mau-100.csv của do-may-thu.mjs) bằng MỘT model KHÁC HỌ với model
// đã đọc nhãn gốc, rồi so bốn trường (loại tin, giá, số phòng, diện tích) của tin với lần đọc lại → nháp dung · sai · khong-co.
// Mạnh soát bảng ở Cổng Bằng chứng (GS phán 30/11). Không ghi silver_labels hay bảng dữ liệu nào: chỉ ai_calls (sổ cuộc gọi) và tệp csv.
//
// Luật 6 (sửa đổi 06/11): chỉ ba model Haiku 5.5, GLM-5.3 Flash, DeepSeek V4.1 Flash — danh sách MODEL_DUYET của bộ đọc gộp; model
// khác thì script từ chối trước mọi lời gọi. Gọi qua đúng đường đọc gộp hiện có (hoiGop, Vercel AI Gateway, cờ không giữ dữ liệu).
// Chạy TRÊN MÁY THU (ảnh gốc và DB thật ở đó), từ thư mục agent/:
//   npx tsx --env-file=../.env ../_acceptance/bai-anh-thanh-tin-s03/probes/nhap-nhan.mts [--tran-usd 2] [--chi 3] [--chi-stt 3,7]
//   npx tsx ../_acceptance/bai-anh-thanh-tin-s03/probes/nhap-nhan.mts --tu-kiem      # không gọi model, không nối DB
// Đầu vào: .acceptance-runs/bai-anh-thanh-tin-s03/mau-100.csv. Đầu ra: _acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { MODEL_DUYET } from "../../../agent/src/enrich/doc-gop-s03/cau-hinh.js";
import { hoiGop, type KetQuaGoi } from "../../../agent/src/enrich/doc-gop-s03/doc.js";
import { docTheTheoPost, type The } from "../../../agent/src/enrich/doc-gop-s03/the.js";
import { ghiAiCallQua, uocThe } from "../../../agent/src/enrich/doc-gop-s03/chay.js";
import { PROMPT_VERSION } from "../../../agent/src/enrich/doc-gop-s03/prompt.js";

const ROOT = resolve(import.meta.dirname, "../../..");
// Tệp nằm ngoài gói agent: mượn pg của agent (luật «root repo không có node_modules»).
const pg = createRequire(resolve(ROOT, "agent/package.json"))("pg") as typeof import("pg");
const VAO = resolve(ROOT, ".acceptance-runs/bai-anh-thanh-tin-s03/mau-100.csv");
const RA = resolve(ROOT, "_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv");
const GIA: Record<string, { vao: number; ra: number }> = {
  "anthropic/claude-haiku-5.5": { vao: 0.1, ra: 0.5 },
  "zai/glm-5.3-flash": { vao: 0.15, ra: 0.5 },
  "deepseek/deepseek-v4.1-flash-1017": { vao: 0.3, ra: 1.2 },
};
/** Họ khác của model nhãn gốc: Haiku → GLM; GLM hay DeepSeek → Haiku (GS phán 30/11). */
export const HO_KHAC: Readonly<Record<string, string>> = Object.freeze({
  "anthropic/claude-haiku-5.5": "zai/glm-5.3-flash",
  "zai/glm-5.3-flash": "anthropic/claude-haiku-5.5",
  "deepseek/deepseek-v4.1-flash-1017": "anthropic/claude-haiku-5.5",
});
const LECH_GIA = 0.01;
const LECH_DT = 0.02;

/** Từ chối mọi model ngoài ba mã đã duyệt — gọi trước mọi lời gọi model. */
export function kiemModel(m: string): string {
  if (!(MODEL_DUYET as readonly string[]).includes(m)) {
    throw new Error(`nhap-nhan: từ chối model «${m}» — chỉ ${MODEL_DUYET.join(", ")} (luật 6)`);
  }
  return m;
}
export function modelNhap(goc: string): string {
  kiemModel(goc);
  return kiemModel(HO_KHAC[goc]);
}

type Dong = Record<string, string>;
const v = (k: KetQuaGoi, f: string) => (k.json?.[f as never] as { v?: unknown } | undefined)?.v ?? null;
const so = (x: unknown) => (x === null || x === undefined || x === "" ? null : Number(x));

/** So một trường của tin với lần đọc lại → dung · sai · khong-co. */
export function soTruong(tin: unknown, doc: unknown, lech = 0): "dung" | "sai" | "khong-co" {
  // Ô CSV trống là chuỗi rỗng, model trả «null» thành chữ: cả hai là không có giá trị.
  const rong = (x: unknown) => x === null || x === undefined || (typeof x === "string" && /^(|null)$/i.test(x.trim()));
  const a = rong(tin) ? null : typeof tin === "string" && !/^-?\d+(\.\d+)?$/.test(tin) ? tin : so(tin);
  const b = rong(doc) ? null : typeof doc === "string" && !/^-?\d+(\.\d+)?$/.test(doc) ? doc : so(doc);
  if (a === null && b === null) return "khong-co";
  if (a === null || b === null) return "sai";
  if (typeof a === "number" && typeof b === "number") return a === b || (a !== 0 && Math.abs(b - a) / Math.abs(a) <= lech) ? "dung" : "sai";
  return a === b ? "dung" : "sai";
}

function docCsv(t: string): Dong[] {
  const [dau, ...dong] = readFileSync(t, "utf8").trim().split("\n");
  const cot = dau.split(",");
  return dong.map((l) => Object.fromEntries(l.split(",").map((x, i) => [cot[i], x.trim()])));
}

async function tuKiem(): Promise<number> {
  const hong: string[] = [];
  try { kiemModel("openai/gpt-6-luna"); hong.push("model lạ không bị từ chối"); } catch (e) {
    if (!/từ chối model «openai\/gpt-6-luna»/.test((e as Error).message)) hong.push(`thông điệp từ chối sai: ${(e as Error).message}`);
  }
  for (const [goc, kq] of Object.entries(HO_KHAC)) {
    if (modelNhap(goc) !== kq || kq === goc) hong.push(`họ khác của ${goc} sai`);
  }
  if (soTruong(1_000_000_000, 1_005_000_000, LECH_GIA) !== "dung" || soTruong(1_000_000_000, 1_100_000_000, LECH_GIA) !== "sai") hong.push("so giá sai");
  if (soTruong(null, null) !== "khong-co" || soTruong(2, null) !== "sai" || soTruong("sale", "rent_lt") !== "sai") hong.push("so trường sai");
  if (soTruong("", "") !== "khong-co" || soTruong("", "null") !== "khong-co" || soTruong("70.4", "") !== "sai") hong.push("ô trống CSV chấm sai");
  if (hong.length) { console.error(`nhap-nhan tu-kiem: ĐỎ — ${hong.join("; ")}`); return 1; }
  console.log("nhap-nhan tu-kiem: XANH — model lạ bị từ chối, họ khác đúng, so trường đúng");
  return 0;
}

/** Chấm lại bốn cột nháp từ các cột doc_* đã ghi — không gọi model, không nối DB. Dòng đọc lỗi (ô trống) giữ nguyên. */
function chamLai(): number {
  if (!existsSync(RA)) { console.error(`nhap-nhan: thiếu ${RA}`); return 2; }
  const [dau] = readFileSync(RA, "utf8").split("\n");
  const cot = dau.split(",");
  const dong = docCsv(RA).map((r) => {
    if (r.kind_ok === "") return r;
    return { ...r, kind_ok: soTruong(r.kind, r.doc_kind), price_ok: soTruong(r.price_vnd, r.doc_price, LECH_GIA),
      bedrooms_ok: soTruong(r.bedrooms, r.doc_bedrooms), area_ok: soTruong(r.area_m2, r.doc_area, LECH_DT) };
  });
  writeFileSync(RA, [dau, ...dong.map((r) => cot.map((k) => r[k] ?? "").join(","))].join("\n") + "\n");
  console.log(`nhap-nhan: chấm lại ${dong.length} dòng từ cột doc_* — không gọi model`);
  return 0;
}

async function main(argv: string[]): Promise<number> {
  if (argv.includes("--tu-kiem")) return tuKiem();
  if (argv.includes("--cham-lai")) return chamLai();
  const tranUsd = Number(argv[argv.indexOf("--tran-usd") + 1] ?? 2) || 2;
  const chi = argv.includes("--chi") ? Number(argv[argv.indexOf("--chi") + 1]) : Infinity;
  if (!existsSync(VAO)) { console.error(`nhap-nhan: thiếu ${VAO} — chạy probes/do-may-thu.sh trên máy thu trước`); return 2; }
  // --chi-stt 3,7: chỉ đọc lại các dòng đó (vd. dòng đọc lỗi) rồi ghép vào bảng nháp đã có, giữ nguyên các dòng khác.
  const chiStt = argv.includes("--chi-stt") ? new Set(argv[argv.indexOf("--chi-stt") + 1].split(",")) : null;
  if (chiStt && !existsSync(RA)) { console.error(`nhap-nhan: --chi-stt cần ${RA} có sẵn`); return 2; }
  const mau = docCsv(VAO).filter((r) => !chiStt || chiStt.has(r.stt)).slice(0, chi);
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    // Model nhãn gốc của từng tin: nhãn dg3 của bài đầu tiên trong tin.
    const goc = new Map<string, string>();
    for (const r of mau) {
      const bai = r.post_ids.split(" ").filter(Boolean);
      let { rows } = await c.query<{ model: string }>(
        `SELECT model FROM silver_labels WHERE source_code = 'S03' AND prompt_version = $1 AND post_id = ANY($2) ORDER BY labeled_at LIMIT 1`,
        [PROMPT_VERSION, bai]);
      // Mô-đun cũng gán nhãn qua ảnh trùng băm của bài khác (nhanBam trong bai-anh-thanh-tin.mjs): tra nhãn trên bài cùng băm tệp.
      if (!rows[0]) ({ rows } = await c.query<{ model: string }>(
        `WITH bam AS (
           SELECT DISTINCT f->>'sha256' AS h FROM stg_zalo_posts s, jsonb_array_elements(s.media_files) f
            WHERE s.post_id = ANY($2) AND jsonb_typeof(s.media_files) = 'array' AND f->>'sha256' IS NOT NULL),
         bai_cung AS (
           SELECT DISTINCT s.post_id FROM stg_zalo_posts s, jsonb_array_elements(s.media_files) f
            WHERE jsonb_typeof(s.media_files) = 'array' AND f->>'sha256' IN (SELECT h FROM bam))
         SELECT model FROM silver_labels WHERE source_code = 'S03' AND prompt_version = $1
            AND post_id IN (SELECT post_id FROM bai_cung) ORDER BY labeled_at LIMIT 1`,
        [PROMPT_VERSION, bai]));
      if (!rows[0]) throw new Error(`nhap-nhan: tin ${r.offer_id} không có nhãn ${PROMPT_VERSION} (kể cả qua ảnh trùng băm)`);
      // silver_labels ghi mã model kèm đường gọi («gateway:anthropic/…»); danh sách duyệt dùng mã trần.
      goc.set(r.offer_id, rows[0].model.replace(/^gateway:/, ""));
    }
    const the = new Map<string, The>();
    for (const r of mau) {
      const ds = await docTheTheoPost(c, r.post_ids.split(" ").filter(Boolean));
      const t = ds.find((x) => x.anh.length) ?? ds[0];
      if (!t) throw new Error(`nhap-nhan: tin ${r.offer_id} không dựng được thẻ`);
      the.set(r.offer_id, t);
    }
    const uoc = mau.reduce((s, r) => s + uocThe(the.get(r.offer_id)!, GIA[modelNhap(goc.get(r.offer_id)!)]), 0);
    console.log(`nhap-nhan: ${mau.length} tin · ước ${uoc.toFixed(3)} USD · trần ${tranUsd} USD`);
    if (uoc > tranUsd) { console.error("nhap-nhan: ước vượt trần — dừng trước lời gọi đầu"); return 3; }

    const ghi = ghiAiCallQua(c);
    const ra = ["stt,offer_id,bam,post_ids,kind,price_vnd,bedrooms,area_m2,kind_ok,price_ok,bedrooms_ok,area_ok,ghi_chu,model_goc,model_nhap,prompt_version,doc_kind,doc_price,doc_bedrooms,doc_area"];
    let usd = 0;
    for (const r of mau) {
      const m = modelNhap(goc.get(r.offer_id)!);
      const k = await hoiGop({ gateway: m, duong: "gateway", gia: GIA[m], the: the.get(r.offer_id)!, recordCall: ghi, trace: `gt9-nhap-nhan:${r.offer_id}` });
      usd += k.usd;
      const dk = v(k, "kind"), dg = v(k, "price_min_vnd"), dp = v(k, "bedrooms"), dd = v(k, "area_m2");
      const loi = k.json_ok ? "" : `doc-loi:${k.error_kind ?? "json"}`;
      ra.push([r.stt, r.offer_id, r.bam, r.post_ids, r.kind, r.price_vnd, r.bedrooms, r.area_m2,
        loi ? "" : soTruong(r.kind, dk), loi ? "" : soTruong(r.price_vnd, dg, LECH_GIA),
        loi ? "" : soTruong(r.bedrooms, dp), loi ? "" : soTruong(r.area_m2, dd, LECH_DT),
        loi || "nhap-may", goc.get(r.offer_id), m, PROMPT_VERSION, dk ?? "", dg ?? "", dp ?? "", dd ?? ""].join(","));
      if (usd > tranUsd) { console.error(`nhap-nhan: chạm trần ${tranUsd} USD ở tin ${r.stt} — dừng`); break; }
    }
    if (chiStt) {
      const moi = new Map(ra.slice(1).map((l) => [l.split(",")[0], l]));
      const cu = readFileSync(RA, "utf8").trim().split("\n");
      writeFileSync(RA, [cu[0], ...cu.slice(1).map((l) => moi.get(l.split(",")[0]) ?? l)].join("\n") + "\n");
    } else writeFileSync(RA, ra.join("\n") + "\n");
    console.log(`nhap-nhan: ghi ${ra.length - 1} dòng nháp vào ${RA} · ${usd.toFixed(3)} USD — ô trống (đọc lỗi) chờ người chấm`);
    return 0;
  } finally {
    await c.end();
  }
}

process.exit(await main(process.argv.slice(2)));
