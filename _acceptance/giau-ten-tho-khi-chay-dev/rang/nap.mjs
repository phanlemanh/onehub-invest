// nap.mjs: dữ liệu thử của HT94, chèn vào cụm dùng một lần đã dựng từ migration. Mọi tên nguồn thật do migration gieo bị thay hay xoá trước khi
// app chạy; ba tên còn lại là tên GIẢ của luat-do.mjs. Tin của Căn giá tốt thấy lần đầu 20 ngày trước, ngoài cửa sổ 7 ngày của Dòng chảy dữ liệu:
// trang ấy hiện nguyên chữ bài, kể cả ở bản sản xuất (ngoài phạm vi), nên không đặt tên giả vào bài nào nó hiện. Cũng để sạch, chuyển sang
// HT95: tên nhóm (trang Thu thập in nguyên văn) và chữ đường của tin ở Căn giá tốt (trang ấy in nguyên văn đường, toà, tầng, khu vực theo tin).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ID } from "./luot.mjs";

const [Z, Q, P] = ["Zorvane", "Quixobel", "Plimtara"];
const NGAY = 86_400_000;
const truoc = (ngay) => new Date(Date.now() - ngay * NGAY).toISOString();

export async function nap(db) {
  const chen = (bang, dong) => { const k = Object.keys(dong); return db.query(`INSERT INTO ${bang} (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(",")})`, Object.values(dong)); };
  await db.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}', note = NULL, match_whole = false, measured_markets = NULL");
  // Dự án gieo sẵn từ migration đứng trước dự án thử theo id, mà React chỉ gửi khoảng mười đối tượng đầu.
  await db.query("DELETE FROM asset_nodes");
  for (const [ma, ten] of [["S01", P], ["S06", Z], ["S07", Q]]) {
    await db.query(`INSERT INTO source_registry (code, label_vi, real_name, source_ids, status, cadence_hours) VALUES ($1, 'Nguồn thử', $2, $3, 'active', 48)
      ON CONFLICT (code) DO UPDATE SET real_name = excluded.real_name, source_ids = excluded.source_ids, status = 'active', cadence_hours = 48`, [ma, ten, [`${ten.toLowerCase()}-thu`]]);
  }

  const M = "vn-thu94", W = { ban: `${M}-ban`, thue: `${M}-thue`, dong: `${M}-dong`, re: `${M}-re` };
  await chen("areas", { id: M, region_type: "market", name: "Thành phố Dấu Thử", country_code: "vn" });
  for (const [k, ten] of [["ban", "Bán"], ["thue", "Thuê"], ["dong", "Dòng"], ["re", "Rẻ"]])
    await chen("areas", { id: W[k], parent_id: M, region_type: "submarket", name: `Phường Dấu ${ten}`, country_code: "vn" });
  await chen("airbnb_snapshots", { snapshot_id: "ht94-s01", city: "thu94", source: `${P.toLowerCase()}-thu`, collected_at: truoc(0.2), manifest: "{}" });
  await chen("airbnb_snapshots", { snapshot_id: "ht94-s03", city: "thu94", source: "s03-thu", collected_at: truoc(0.2), manifest: "{}" });

  // Danh bạ: dự án công khai (tên sạch, một toà sạch, chủ đầu tư và một toà mang tên giả) và dự án chỉ ở Danh bạ (tên giả).
  const nut = (id, name, slug, xa) => chen("asset_nodes", { id, node_type: "project", name, slug, catalog_tier: "xac_minh", aliases: [`biet danh ${Q}`], area_ids: [xa] });
  await nut(ID.duAn, "Dự án Thử Công Khai", "ht94-du-an", W.ban);
  await nut(ID.danhBa, `Dự án Dấu Danh Bạ ${Q}`, "ht94-danh-ba", W.ban);
  const toa = async (n, node, ten) => {
    const key = `bld_${String(n).padStart(26, "0")}`;
    await chen("buildings", { building_key: key, region_node_id: node, upi: `urn:vnre:upi:1:VN:VN-HN:${key}`, iso_region: "VN-HN", catalog_tier: "xac_minh" });
    await chen("registry_aliases", { object_key: key, kind: "ten", value: ten, source: "S08" });
  };
  await toa(1, ID.duAn, "Toà Dấu Dự Án");
  await toa(2, ID.duAn, `Toà ${P}`);
  await toa(3, ID.danhBa, `Toà Dấu Danh Bạ ${P}`);
  await chen("project_links", { source: "S06", source_project_id: "du_an/9401", asset_node_id: ID.duAn, status: "noi", can_cu: "noi-tay" });
  await chen("stg_s08_project", { snapshot_id: "ht94-s01", project_id: "9401", catalog_payload: JSON.stringify({ project_name: "Dự án Thử Công Khai", investor: `Tập đoàn ${P}` }), fetched_at: truoc(1) });
  await chen("s08_project_links", { project_id: "9401", asset_node_id: ID.duAn, status: "noi" });

  const bai = (id, them) => chen("stg_zalo_posts", { post_id: id, snapshot_id: "ht94-s03", group_name: "Nhóm thử", posted_at: truoc(20), captured_at: truoc(1), conversation_id: "cv-ht94", ...them });
  const tin = (offer_id, them) => chen("sale_offer_records", {
    offer_id, source: "S03", kind: "sale", property_type: "apartment", price_vnd: 2_000_000_000, area_m2: 50, price_perm2: 40_000_000, bedrooms: 2, area_id: W.re,
    first_seen: truoc(20), last_seen: truoc(0.1), post_ids: [`p-${offer_id}`], originating_system_key: offer_id, offer_status: "active", confidence: "high", n_reposts: 1, seller_ref: `tk-${offer_id}`, ...them,
  });
  await bai(`p-${ID.ban}`, { text: "bán căn hai phòng ngủ", sender_name: "Người gửi thử", sender_id: "g-1" });
  await tin(ID.ban, { area_id: W.ban, seller_name: `Môi giới ${Z}`, street_raw: `Đường ${Q}`, seller_phone: "+84911000094" });
  await chen("field_assertions", { subject_key: `S03:p-${ID.ban}`, field: "project_node_id", value: String(ID.duAn), evidence_tier: "observed", method: "parser", observed_at: truoc(1) });
  await tin(ID.thue, { kind: "rent_lt", price_vnd: 12_000_000, price_perm2: 240_000, area_id: W.thue, seller_name: `Cho thuê ${Q}`, street_raw: `Phố ${Z}` });
  await tin(ID.dong, { source: "S06", area_id: W.dong, first_seen: truoc(0.5), post_ids: [], seller_name: `Người ${P}` });
  for (const [id, dau, pct] of [[ID.re1, "Dấu người bán", 15], [ID.re2, "Dấu cùng tiêu chí", 12]]) {
    await bai(`p-${id}`, { text: `Dấu chữ bài ${Q} bán căn góc`, sender_name: `${dau} ${Z}`, sender_id: `g-${id}` });
    await tin(id, { seller_name: `${dau} ${Z}`, seller_phone: "+84911000095", street_raw: "Đường Thử" });
    await chen("offer_price_rank", { offer_id: id, kind: "sale", property_type: "apartment", bedrooms: 2, thuoc: "gia-m2", gia_tri: 40_000_000, cap: "du_an", nut: String(ID.duAn), n: 14, trung_vi: 47_000_000, p20: 41_000_000, hang_pct: 10, duoi_trung_vi_pct: pct, nhan: "gia-tot", can_xac_minh: false, run_id: "ht94" });
  }

  await bai("p-nhan", { text: "cho thuê căn một phòng ngủ", sender_name: `Dấu người đăng ${Z}`, sender_id: "g-nhan" });
  await chen("eval_label_items", { lat: "s03-theo-nhom", source_code: "S03", ref_id: "p-nhan", text_hash: "ht94", split: "test", double_label: false, seed: "ht94", stratum: ID.nhom });

  await chen("parties", { party_key: ID.nguoi, source: "S03" });
  await chen("parties", { party_key: ID.daGop, source: "S03", status: "merged", merged_into: ID.nguoi });
  await chen("registry_aliases", { object_key: ID.nguoi, kind: "ten", value: `Dấu môi giới ${Z}`, source: "S03" });
  await chen("registry_aliases", { object_key: ID.nguoi, kind: "tai_khoan_nguon", value: `tk ${Q}`, source: "S03" });
  await chen("registry_aliases", { object_key: ID.daGop, kind: "ten", value: `Dấu đã gộp ${P}`, source: "S03" });
  await chen("party_roles", { party_key: ID.nguoi, role: "nguoi_dang", subject_key: `S03:${ID.re1}`, evidence_tier: "fact", method: "source_field", run_id: "ht94" });
  await chen("party_activity_stats", { party_key: ID.nguoi, source: "S03", n_offers_active: 1, n_offers_unknown: 0, n_offers_retired: 0, n_sale_active: 1, n_rent_active: 0, n_offers_new_30d: 1, first_seen: truoc(20), last_seen: truoc(0.1),
    main_area_id: W.re, main_area_offers: 1, n_areas: 1, active_weeks_13: 1, contact_level: "khong", potential_score: 0.5, potential_evidence: "{}", as_of: truoc(0).slice(0, 10), run_id: "ht94" });

  await chen("dq_check_results", { check_name: "freshness", entity: M, status: "fail", detail: `Dấu kiểm dữ liệu ${Q} trễ, ${Z} đủ`, checked_at: truoc(0.1) });
}

/**
 * Chỉ bản phát triển: mọi câu đọc sổ nguồn chậm thêm 250 ms. Trang chờ nhiều việc cùng lúc thì React chỉ gửi chi tiết của việc xong sau cùng, nên
 * bảng tên có lọt hay không tuỳ nó về trước hay về sau. Cho nó về sau cùng là ca dễ lọt nhất, ở cả hai bản.
 */
export async function lamChamSoNguon(db) {
  await db.query("ALTER TABLE source_registry RENAME TO source_registry_ht94");
  await db.query("CREATE VIEW source_registry AS WITH cho AS MATERIALIZED (SELECT pg_sleep(0.25)) SELECT s.* FROM source_registry_ht94 s, cho");
}

/** Nhật ký tác vụ mà trang Thu thập đọc dòng cuối; `cay` là gốc cây chứa app/. */
export function napNhatKy(cay) {
  const d = path.join(cay, "pipeline/logs");
  mkdirSync(d, { recursive: true });
  for (const [tep, ten] of [["airdna-daily.log", Z], ["launchd-smoke.log", Q], ["launchd-collector-api.log", P]]) writeFileSync(path.join(d, tep), `2026-12-24T01:06:00 Dấu nhật ký ${ten} xong\n`);
}
