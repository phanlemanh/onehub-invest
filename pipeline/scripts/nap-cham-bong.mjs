#!/usr/bin/env node
// nap-cham-bong.mjs — NB5: nạp kết quả hai lần đọc của lượt chấm bóng (agent/src/enrich/cham-bong, tệp ket-qua.jsonl) vào bảng enrichment_shadow_reads (195).
//   node pipeline/scripts/nap-cham-bong.mjs --thu [--luot <run_id>] [--thu-muc <thư mục>]    chạy trọn rồi lùi giao dịch, in số
//   node pipeline/scripts/nap-cham-bong.mjs --that [--luot <run_id>]                         ghi
// Không có --luot thì lấy lượt mới nhất. Chỉ ghi đúng bảng ấy; đề xuất, thẻ, tin không đổi. Nạp lại cùng lượt thêm 0 dòng. Chỉ in số đếm, không in chữ bài.
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const THU_MUC = path.join(GOC, "state", "cham-bong-bo-sung-tin");
const GD_MAC_DINH = Object.freeze({ begin: "BEGIN", commit: "COMMIT", rollback: "ROLLBACK" });
/** Thứ tự xét của một đề xuất không nạp được; mỗi đề xuất một lý do. */
export const LY_DO_BO = Object.freeze(["thieu-lan-doc", "da-quyet", "bai-doi-chu"]);

/** Đọc tệp của một lượt: mỗi đề xuất có kết cục thành một bản ghi; dòng không đọc được đếm riêng. */
export function docTep(tep) {
  const dx = new Map();
  let dongHong = 0;
  const cua = (id) => { if (!dx.has(id)) dx.set(id, { doc: [] }); return dx.get(id); };
  for (const l of readFileSync(tep, "utf8").split("\n")) {
    if (!l.trim()) continue;
    let d;
    try { d = JSON.parse(l); } catch { dongHong += 1; continue; }
    if (d?.loai === "doc" && Number.isInteger(d.proposal_id) && (d.lan_doc === 0 || d.lan_doc === 1)) cua(d.proposal_id).doc[d.lan_doc] = d;
    else if (d?.loai === "ket-cuc" && Number.isInteger(d.proposal_id)) cua(d.proposal_id).kc = d;
    else dongHong += 1;
  }
  return { dx, dongHong };
}

const SQL_HIEN = `
SELECT ep.id::int AS id, ep.value, encode(sha256(convert_to(b.text, 'UTF8')), 'hex') AS sha
  FROM enrichment_proposals ep JOIN sale_offers o ON o.offer_id = ep.offer_id
  LEFT JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (o.post_ids) ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) b ON true
 WHERE ep.id = ANY ($1::bigint[]) AND ep.status = 'queued' ORDER BY ep.id`;
const SQL_NAP = `
INSERT INTO enrichment_shadow_reads AS t (proposal_id, prompt_version, run_id, offer_id, field, proposed_value, outcome, value_1, value_2, quote, basis, model_1, model_2, text_sha256, read_at)
SELECT x.proposal_id, x.prompt_version, x.run_id, x.offer_id, x.field, x.proposed_value, x.outcome, x.value_1, x.value_2, x.quote, x.basis, x.model_1, x.model_2, x.text_sha256, x.read_at
  FROM jsonb_to_recordset($1::jsonb) AS x(proposal_id bigint, prompt_version text, run_id text, offer_id text, field text, proposed_value text, outcome text, value_1 text, value_2 text,
       quote text, basis text, model_1 text, model_2 text, text_sha256 text, read_at timestamptz)
ON CONFLICT (proposal_id, prompt_version) DO UPDATE SET run_id = EXCLUDED.run_id, offer_id = EXCLUDED.offer_id, field = EXCLUDED.field, proposed_value = EXCLUDED.proposed_value,
  outcome = EXCLUDED.outcome, value_1 = EXCLUDED.value_1, value_2 = EXCLUDED.value_2, quote = EXCLUDED.quote, basis = EXCLUDED.basis, model_1 = EXCLUDED.model_1, model_2 = EXCLUDED.model_2,
  text_sha256 = EXCLUDED.text_sha256, read_at = EXCLUDED.read_at
  WHERE (t.text_sha256, t.proposed_value) IS DISTINCT FROM (EXCLUDED.text_sha256, EXCLUDED.proposed_value)
     OR ((t.outcome, t.value_1, t.value_2) IS DISTINCT FROM (EXCLUDED.outcome, EXCLUDED.value_1, EXCLUDED.value_2) AND EXCLUDED.read_at > t.read_at)`;
// Dòng tới đây đã khớp chữ bài và giá trị ĐANG có, nên thắng dòng của chữ cũ dù đọc sớm hơn (bài đổi A→B→A); cùng chữ thì lần đọc mới hơn thắng.

/** Nạp một lượt trong một giao dịch; `that` = false thì lùi. Trả số đếm theo ĐỀ XUẤT, riêng `dongHong` theo dòng tệp. */
export async function nap(c, { tep, that, gd = GD_MAC_DINH }) {
  const { dx, dongHong } = docTep(tep);
  await c.query(gd.begin);
  try {
    const { rows } = await c.query(SQL_HIEN, [[...dx.keys()]]);
    const hien = new Map(rows.map((r) => [r.id, r]));
    const bo = Object.fromEntries(LY_DO_BO.map((k) => [k, 0]));
    const ghi = [];
    for (const [id, { doc: [a, b], kc }] of [...dx].sort((x, y) => x[0] - y[0])) {
      const h = hien.get(id);
      if (!a || !b || !kc?.du_hai || !kc.ket_cuc) bo["thieu-lan-doc"] += 1;
      else if (!h || h.value !== a.value_de_xuat) bo["da-quyet"] += 1;
      else if (h.sha !== kc.text_sha256 || a.text_sha256 !== kc.text_sha256) bo["bai-doi-chu"] += 1;
      else {
        ghi.push({
          proposal_id: id, prompt_version: a.prompt_version, run_id: a.run_id, offer_id: a.offer_id, field: a.field, proposed_value: a.value_de_xuat, outcome: kc.ket_cuc, value_1: a.v, value_2: b.v,
          quote: a.trich, basis: a.can_cu, model_1: a.model, model_2: b.model, text_sha256: kc.text_sha256, read_at: a.luc > b.luc ? a.luc : b.luc,
        });
      }
    }
    const { rowCount } = await c.query(SQL_NAP, [JSON.stringify(ghi)]);
    await c.query(that ? gd.commit : gd.rollback);
    return { tong: dx.size, nap: rowCount, daCo: ghi.length - rowCount, bo, dongHong };
  } catch (e) {
    await c.query(gd.rollback).catch(() => {});
    throw e;
  }
}

/** Lượt mới nhất có tệp kết quả: mã lượt mang giờ nên xếp theo chữ là xếp theo giờ. */
export function luotMoiNhat(thuMuc) {
  return readdirSync(thuMuc).filter((x) => x.startsWith("cb-") && existsSync(path.join(thuMuc, x, "ket-qua.jsonl"))).sort().at(-1) ?? null;
}

async function main(argv) {
  const gia = (ten) => { const i = argv.indexOf(ten); return i >= 0 ? argv[i + 1] : undefined; };
  const that = argv.includes("--that");
  if (that === argv.includes("--thu")) { console.error("cần đúng một trong --thu, --that"); return 2; }
  if (!process.env.DATABASE_URL) { console.error("thiếu DATABASE_URL"); return 2; }
  const thuMuc = gia("--thu-muc") ?? THU_MUC;
  const luot = gia("--luot") ?? (existsSync(thuMuc) ? luotMoiNhat(thuMuc) : null);
  const tep = luot && path.join(thuMuc, luot, "ket-qua.jsonl");
  if (!tep || !existsSync(tep)) { console.error("không thấy tệp kết quả của lượt"); return 2; }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    const k = await nap(c, { tep, that });
    console.log(`lượt ${luot} (${that ? "ghi" : "thử, đã lùi"}): nạp ${k.nap} · đã có ${k.daCo} · bỏ ${LY_DO_BO.map((x) => `${x} ${k.bo[x]}`).join(" · ")} · dòng hỏng ${k.dongHong} · tổng ${k.tong} đề xuất`);
    return 0;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((rc) => { process.exitCode = rc; }, (e) => { console.error(e.message); process.exitCode = 1; });
}
