#!/usr/bin/env node
// noi-du-an-s09-luat.mjs — DA66 the-luat-s09-theo-mau-bam: biến thẻ luật S09 (dự án S09 trùng tên đúng một dự án có sẵn) thành một dòng
// project_link_rules mà Mạnh xem trước khi áp; luật chỉ phủ đúng tập cặp mang băm đã xem (ROADMAP §3 mục 44 Hỏi-1, Hỏi-3 Cổng Phạm vi
// 29/11 «CLI theo khuôn S08/S16»).
//   node noi-du-an-s09-luat.mjs --the [<tệp>]                    dựng thẻ (READ ONLY), dòng cuối «băm: <hex>»; tệp (tuỳ chọn) nhận cặp
//   node noi-du-an-s09-luat.mjs --ap --bam <hex> --nguoi <tên>   áp đúng thẻ đã xem (băm lệch → không ghi gì)
//   node noi-du-an-s09-luat.mjs --dao <rule_id> --nguoi <tên>    đảo: dòng nối của luật về chua_noi/dao-luat (giữ nút), thẻ về pending
// Thẻ dựng bằng đúng hàm của bộ dựng (lib/s09-dung.mjs theLuatS09). Toà của dự án mới nối vào lượt dựng kế (danh-ba-vat-the.mjs).
// stdout chỉ in số đếm và băm, không in mã hay tên dự án. Áp lên DB máy thu là lời riêng của Mạnh kèm băm.
import { realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { CAN_CU_LUAT_S09, NGUON_S09 } from "./lib/s09-danh-ba-can.mjs";
import { theLuatS09, theMuc } from "./lib/s09-dung.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
export const LY_DO_DAO = "dao-luat";

async function moGiaoDich(client, giaoDich, { chiDoc = false } = {}) {
  if (giaoDich === "ngoai") await client.query("SAVEPOINT ns9_gd");
  else await client.query(chiDoc ? "BEGIN READ ONLY" : "BEGIN");
}
async function dongGiaoDich(client, giaoDich, ok) {
  if (giaoDich === "ngoai") await client.query(ok ? "RELEASE SAVEPOINT ns9_gd" : "ROLLBACK TO SAVEPOINT ns9_gd");
  else await client.query(ok ? "COMMIT" : "ROLLBACK");
}

/** Thẻ luật hiện tại trong một giao dịch READ ONLY. */
export async function dungTheLuatS09(client, { giaoDich = "rieng", noi } = {}) {
  await moGiaoDich(client, giaoDich, { chiDoc: true });
  let ok = false;
  try {
    const the = await theLuatS09(client, noi ? { noi } : {});
    ok = true;
    return the;
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

/**
 * Áp thẻ luật đúng băm. `khongDoi` khi một luật CHƯA ĐẢO đã mang băm ấy, hoặc thẻ không còn cặp nào.
 * Băm lệch thẻ hiện tại → ném «bam-lech», không ghi gì.
 * @returns {Promise<{rule_id:number|null, khongDoi:boolean, so:number}>}
 */
export async function apTheLuatS09(client, { bam, nguoi, giaoDich = "rieng", noi } = {}) {
  if (!/^[0-9a-f]{64}$/.test(String(bam ?? ""))) throw new Error("bam-sai-khuon: cần --bam <64 hex>");
  if (!String(nguoi ?? "").trim()) throw new Error("thieu-nguoi: cần --nguoi <tên>");
  await moGiaoDich(client, giaoDich);
  let ok = false;
  try {
    await client.query("LOCK TABLE project_link_rules IN SHARE ROW EXCLUSIVE MODE");
    await client.query("LOCK TABLE project_links IN SHARE ROW EXCLUSIVE MODE");
    const { rows: daAp } = await client.query(
      "SELECT id::int AS id FROM project_link_rules WHERE source = $1 AND can_cu = $2 AND mau_bam = $3 AND dao_at IS NULL",
      [NGUON_S09, CAN_CU_LUAT_S09, bam]);
    if (daAp.length) { ok = true; return { rule_id: daAp[0].id, khongDoi: true, so: 0 }; }
    const the = await theLuatS09(client, noi ? { noi } : {});
    if (the.bam !== bam) throw new Error(`bam-lech: thẻ hiện tại ${the.bam ?? "(không có cặp nào)"}, băm khai ${bam} — dựng thẻ mới rồi xem lại`);
    const ten = String(nguoi).trim();
    const { rows: [luat] } = await client.query(
      "INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ($1, $2, $3, $4, $5) RETURNING id::int AS id",
      [NGUON_S09, CAN_CU_LUAT_S09, bam, the.so_ma, ten]);
    // Thẻ là nguồn tập phủ của luật (docLuatS09): bảo đảm có thẻ đúng băm rồi ghi người duyệt.
    await theMuc(client, the.item_id, the.title, the.evidence);
    await client.query(
      `UPDATE review_queue SET status = 'approved', decided_by = $2, decided_at = now(), decision_note = $3
        WHERE item_type = 'entity_match' AND item_id = $1`, [the.item_id, ten, `luật #${luat.id}`]);
    for (const x of the.cap) {
      await client.query(
        `INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id, updated_at)
         VALUES ($1, $2, $3, 'noi', 'the-luat', NULL, $4, now())
         ON CONFLICT (source, source_project_id) DO UPDATE SET asset_node_id = EXCLUDED.asset_node_id, status = 'noi',
           can_cu = 'the-luat', ly_do = NULL, rule_id = EXCLUDED.rule_id, updated_at = now()`,
        [NGUON_S09, x.du_an_id, x.node_id, luat.id]);
    }
    ok = true;
    return { rule_id: luat.id, khongDoi: false, so: the.cap.length };
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

/**
 * Đảo một luật S09: dòng nối của luật về chua_noi/dao-luat, GIỮ asset_node_id và rule_id để truy; thẻ của luật về pending kèm ghi
 * chú. Lượt dựng kế xếp lại các dự án ấy (luật đảo không phủ cặp nào); `--ap` cùng băm sau đảo tạo luật mới.
 */
export async function daoTheLuatS09(client, { ruleId, nguoi, giaoDich = "rieng" } = {}) {
  if (!String(nguoi ?? "").trim()) throw new Error("thieu-nguoi: cần --nguoi <tên>");
  await moGiaoDich(client, giaoDich);
  let ok = false;
  try {
    const { rows: [luat] } = await client.query(
      "SELECT id::int AS id, source, can_cu, mau_bam, dao_at FROM project_link_rules WHERE id = $1 FOR UPDATE", [ruleId]);
    if (!luat || luat.source !== NGUON_S09 || luat.can_cu !== CAN_CU_LUAT_S09) throw new Error(`luat-khong-co: ${ruleId}`);
    if (luat.dao_at) throw new Error(`da-dao: luật ${ruleId} đã đảo`);
    const { rowCount: so } = await client.query(
      `UPDATE project_links SET status = 'chua_noi', ly_do = $3, updated_at = now()
        WHERE source = $1 AND rule_id = $2 AND status = 'noi'`, [NGUON_S09, ruleId, LY_DO_DAO]);
    const ten = String(nguoi).trim();
    await client.query("UPDATE project_link_rules SET dao_by = $2, dao_at = now() WHERE id = $1", [ruleId, ten]);
    await client.query(
      `UPDATE review_queue SET status = 'pending', decided_by = NULL, decided_at = NULL, decision_note = $2
        WHERE item_type = 'entity_match' AND evidence ->> 'mau_bam' = $1 AND status = 'approved'`,
      [luat.mau_bam, `luật #${ruleId} đã đảo bởi ${ten}`]);
    ok = true;
    return { so };
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

/** Dòng đếm của thẻ (không mã, không tên). */
export const dongDem = (t) =>
  `luật S09 ${t.dem.luat} · cặp trùng tên ${t.dem.trung_ten} · cặp phủ ${t.dem.phu} · cặp thẻ mới ${t.dem.moi} · thẻ pending ${t.dem.cho}`;

// ---- CLI ----
function thamSo(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--ap") a.ap = true;
    else if (k === "--the") a.the = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else if (["--bam", "--nguoi", "--dao"].includes(k)) a[k.slice(2)] = argv[++i];
  }
  return a;
}

async function main(argv) {
  const a = thamSo(argv);
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    if (a.the) {
      const t = await dungTheLuatS09(client);
      for (const w of t.canhBao) console.log(`cảnh báo: ${w}`);
      console.log(dongDem(t));
      if (typeof a.the === "string") { writeFileSync(a.the, JSON.stringify({ item_id: t.item_id, bam: t.bam, cap: t.cap }, null, 2) + "\n"); console.log(`cặp → ${a.the}`); }
      console.log(`băm: ${t.bam ?? "-"}`);
    } else if (a.ap) {
      const kq = await apTheLuatS09(client, { bam: a.bam, nguoi: a.nguoi });
      console.log(kq.khongDoi ? `đã áp, không đổi${kq.rule_id ? ` (luật #${kq.rule_id})` : ""}` : `đã áp luật #${kq.rule_id}: ${kq.so} dự án nối`);
    } else if (a.dao) {
      const kq = await daoTheLuatS09(client, { ruleId: Number(a.dao), nguoi: a.nguoi });
      console.log(`đã đảo luật #${a.dao}: ${kq.so} dòng nối về chưa nối`);
    } else {
      console.error("dùng: --the [<tệp>] | --ap --bam <hex> --nguoi <tên> | --dao <rule_id> --nguoi <tên>");
      process.exitCode = 2;
    }
  } finally {
    await client.end();
  }
}

// So bằng realpath: launchd gọi qua symlink ~/dev/one-invest.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
