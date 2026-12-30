#!/usr/bin/env node
// gieo-gia.mjs — dữ liệu GIẢ cho lượt thử E7 và E10 trên cụm PostGIS dùng một lần. Từ chối mọi DB ở cổng 5433 và mọi DB không phải DB của lượt.
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { buocTongHopNguoi } from "../../../pipeline/lib/tong-hop-nguoi.mjs";

const pg = createRequire(fileURLToPath(new URL("../../../pipeline/package.json", import.meta.url)))("pg");
const u = new URL(process.env.DATABASE_URL ?? "postgres://x/x");
if (u.hostname !== "127.0.0.1" || u.port === "5433" || !u.pathname.startsWith("/oneinvest_suite_ng5e")) { console.error("gieo-gia: không phải cụm dùng một lần, dừng"); process.exit(2); }
const c = new pg.Client({ connectionString: u.href });
await c.connect();
const K = (n) => `pty_01GA${"X".repeat(21)}${n}`;
const NGUOI = [[1, "S06", "Người Giả Một", 6], [2, "S06", "Người Giả Hai", 3], [3, "S05", "Người Giả Ba", 1], [4, "S03", "Người Giả Bốn", 2]];
let so = 0;
for (const [i, nguon, ten, soTin] of NGUOI) {
  await c.query("INSERT INTO parties (party_key, source) VALUES ($1, $2)", [K(i), nguon]);
  for (const [kind, value] of [["ten", ten], ["tai_khoan_nguon", `9000000${i}`], ["sdt", `+8490000000${i}`]])
    await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, $2, $3, $4)", [K(i), kind, value, nguon]);
  await c.query(`INSERT INTO party_contacts (party_key, kind, value, evidence_tier, method, rule_id, run_id) VALUES ($1, 'sdt', $2, 'observed', 'parser', 'so_tren_tin', 'ng5-gia')`, [K(i), `+8490000001${i}`]);
  for (let k = 0; k < soTin; k++) {
    const id = `ng5-gia-${++so}`;
    await c.query(
      `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, offer_status, first_seen, last_seen, source, originating_system_key, seller_phone)
       VALUES ($1, 'sale', 'apartment', 3000000000, 60, 'active', now() - interval '3 days', now(), $2, $1, $3)`, [id, nguon, `+8490000000${i}`]);
    await c.query(`INSERT INTO party_roles (party_key, role, subject_key, evidence_tier, method, run_id) VALUES ($1, 'nguoi_dang', $2, 'fact', 'source_field', 'ng5-gia')`, [K(i), `${nguon}:${id}`]);
  }
}
// Tên nguồn BỊA, sinh lúc chạy (viết sẵn trong kho thì tier-a-names.mjs bỏ khỏi danh sách soát): nằm trong sổ nguồn và trong một bí danh đã nghỉ, nên
// E7 phải che nó trước khi gửi, và chup-e10.mjs dùng nó làm ca đối chứng đỏ.
// Từ đầu của tên nguồn cũng bị che (nameVariants), nên phải là từ vô nghĩa: «Nguồn …» che nhầm cả mã loại tai_khoan_nguon.
const BIA = `Zibatu ${randomBytes(4).toString("hex")}`;
await c.query("INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S07', $1, 'Nguồn giả') ON CONFLICT (code) DO UPDATE SET real_name = excluded.real_name", [BIA]);
await c.query("INSERT INTO registry_aliases (object_key, kind, value, source, retired_at) VALUES ($1, 'ten', $2, 'S05', now())", [K(3), `Người ${BIA}`]);
// Một số S06 đã gộp vào người 1 rồi người 2 cũng dùng (NG0 AC-3): dem-nguoi.mjs phải đếm đúng một ca, chup-e10.sh so nguyên dòng.
const CHUNG = "+84900000005";
await c.query("INSERT INTO parties (party_key, source, status, merged_into) VALUES ($1, 'S06', 'merged', $2)", [K(5), K(1)]);
await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'sdt', $2, 'S06')", [K(5), CHUNG]);
await c.query("INSERT INTO registry_events (object_key, kind, related_keys, reason, changed_by) VALUES ($1, 'gop', ARRAY[$2], 'sdt-mot-mot S06', 'ng5-gia')", [K(5), K(1)]);
for (const [offer, tk] of [["ng5-gia-1", "90000001"], ["ng5-gia-7", "90000002"]])
  await c.query(`UPDATE sale_offer_records SET seller_ref = $2, seller_phone = $3, field_provenance = '{"seller_phone":{"rule_id":"s06-so-tren-tin"}}'::jsonb WHERE offer_id = $1`, [offer, `ct:${tk}`, CHUNG]);
await c.query("INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('data_quality', 'nguoi:S06:ng5gia', 'Gộp Người? (giả)', $1)", [JSON.stringify({ source: "S06", thanh_vien: [`sdt:${CHUNG}`, "tk:90000001", "tk:90000002"] })]);
await buocTongHopNguoi(c, { runId: "ng5-gia", log: () => {} });
console.log(`gieo-gia: ${NGUOI.length} người, ${so} tin (dữ liệu giả)`);
await c.end();
