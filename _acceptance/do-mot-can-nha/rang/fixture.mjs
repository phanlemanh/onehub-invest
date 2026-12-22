// fixture.mjs — dựng dữ liệu thử cho DO2 (do-mot-can-nha) trong MỘT lược đồ tạm của giao dịch.
// Ba view gắn offer_project, offer_building, offer_unit (suy từ field_assertions) thay bằng bảng cùng cột — chúng là bảng gốc của
// view offer_registry_link; offer_registry_link, registry_buildings, sale_offers dựng lại bằng CHÍNH định nghĩa của DB (không view
// giả), nên câu đếm của DO2 chạy qua đúng view thật. Bên dùng: pipeline/do-mot-can-nha.test.mjs, rang/khu-hoi.mts, rang/dung-thu.mjs.
export const LUOC_DO = "do2_thu";

const BANG_LIKE = ["sale_offer_records", "buildings", "units", "registry_aliases", "eval_label_items", "eval_labels", "review_queue",
  "dq_check_results", "source_registry", "stg_zalo_posts", "areas", "field_assertions", "asset_nodes", "stg_chotot_ads"];

/** Dựng lược đồ thử (gọi trong giao dịch). `coPublic`: thêm public vào search_path (cần cho DO1 của do-hang-ngay); `phien`: search_path
 *  giữ cả phiên (khứ hồi gọi hàm lưu của app, hàm ấy tự BEGIN/COMMIT — chỉ trên cụm dùng một lần). */
export async function dungLuocDo(c, { coPublic = false, tenNguonThat = "TEN_THAT_DO2", phien = false } = {}) {
  const def = async (v) => (await c.query(`SELECT pg_get_viewdef($1::regclass, true) AS d`, [`public.${v}`])).rows[0].d;
  const so = await def("sale_offers"), lk = await def("offer_registry_link"), rb = await def("registry_buildings");
  await c.query(`DROP SCHEMA IF EXISTS ${LUOC_DO} CASCADE; CREATE SCHEMA ${LUOC_DO}`);
  for (const t of BANG_LIKE) await c.query(`CREATE TABLE ${LUOC_DO}.${t} (LIKE public.${t} INCLUDING DEFAULTS)`);
  await c.query(`CREATE TABLE ${LUOC_DO}.offer_project (offer_id text PRIMARY KEY, source text, project_node_id bigint, status text,
    evidence text, catalog_tier text, n_posts int, n_posts_with_project int)`);
  await c.query(`CREATE TABLE ${LUOC_DO}.offer_building (offer_id text PRIMARY KEY, status text, muc text, building_key text, upi text,
    subzone_node_id bigint, n_posts int)`);
  await c.query(`CREATE TABLE ${LUOC_DO}.offer_unit (offer_id text PRIMARY KEY, status text, muc text, building_key text, stack_key text,
    floor text, unit_key text)`);
  await c.query(`CREATE TABLE ${LUOC_DO}.v_toa_nut_vung (building_key text, region_node_id bigint)`);
  await c.query(`CREATE TABLE ${LUOC_DO}.v_toa_l4 (building_key text)`);
  await c.query(`SET ${phien ? "" : "LOCAL "}search_path = ${LUOC_DO}${coPublic ? ", public" : ""}`);
  await c.query(`CREATE VIEW sale_offers AS ${so}`);
  await c.query(`CREATE VIEW offer_registry_link AS ${lk}`);
  await c.query(`CREATE VIEW registry_buildings AS ${rb}`);
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi, match_whole) VALUES ('S90', $1, 'thử', true)`, [tenNguonThat]);
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
    ('vn-thu', NULL, 'market', 'Thị trường thử', 'VN'), ('vn-thu-p1', 'vn-thu', 'submarket', 'Phường Một', 'VN'),
    ('vn-thu-p2', 'vn-thu', 'submarket', 'Phường Hai', 'VN')`);
  await c.query(`INSERT INTO asset_nodes (id, node_type, name, slug, parent_id) VALUES (7, 'project', 'Dự án thử', 'du-an-thu', NULL)`);
}

let dem = 0;
const toaDa = new Set(), trucDa = new Set(), canDa = new Set();
export const datLai = () => { dem = 0; toaDa.clear(); trucDa.clear(); canDa.clear(); };

/**
 * Một tin. muc: 'can' | 'truc' | 'toa' | null (không gắn). toa: tên toà (khoá bld_<tên>), truc: mã trục («05A»), tang: tầng.
 * h: băm SĐT; sdt: SĐT; ten: người đăng; chu: chữ bài đầu; nghi: mốc retired_at; thay: mốc last_seen; can: khoá căn ép (gộp).
 * lyDoNghi: retired_reason; thu: lần thu cuối của tin S06 (stg_chotot_ads.captured_at); v6: lúc luật V6 ghi ngừng rao, v6Rut: lúc rút.
 * Tin nghỉ có nơi gắn mang phát biểu trong field_assertions (như máy thu); rut: mốc phát biểu bị rút (null = còn sống).
 */
export async function tin(c, o = {}) {
  const id = o.id ?? `offer_do2_${String(++dem).padStart(3, "0")}`;
  const post = `p_${id}`;
  const osk = o.thu ? String(990000000 + ++dem) : null; // khoá gốc S06 của tin có dòng stg
  const thay = o.thay ?? new Date().toISOString();
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, price_vnd, area_m2, bedrooms, confidence, first_seen, last_seen, n_reposts,
      post_ids, source, field_provenance, offer_status, seller_phone, seller_phone_hash, seller_name, area_id, retired_at, retired_reason, originating_system_key)
    VALUES ($1, $2, $3, $4, $5, 'medium', $6, $6, 1, ARRAY[$7], $8, '{}', 'active', $9, $10, $11, $12, $13, $14, $15)`,
  [id, o.kind ?? "sale", o.gia ?? 3570000000, o.dt === undefined ? 64.6 : o.dt, o.pn === undefined ? 2 : o.pn, thay, post,
    o.nguon ?? "S03", o.sdt ?? null, o.h ?? null, o.ten ?? null, o.area ?? "vn-thu-p1", o.nghi ?? null, o.lyDoNghi ?? null, osk]);
  if (o.thu) await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id, captured_at)
    VALUES ($1, 12000, 'vn-hanoi', 1010, 's', '{}', 'thu', $2)`, [osk, o.thu]);
  if (o.v6) await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence,
      observed_at, created_at, retracted_at) VALUES ($1, 'offer_status', 'withdrawn', 'inferred', 'e1_rule', '085', $2, $3,
      $4::timestamptz + interval '21 days', $5, $6)`, [`${o.nguon ?? "S03"}:${osk ?? post}`, `khong-thay-lai:${id}`,
    JSON.stringify({ offer_id: id, bang_chung: "khong-thay-lai", n_ngay: 21, lan_thay_cuoi: o.thu ?? thay }), o.thu ?? thay, o.v6, o.v6Rut ?? null]);
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text) VALUES ($1, 'thu', $2)`, [post, o.chu ?? `Bán căn ${id} giá tốt`]);
  if (o.duAn) await c.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status, evidence) VALUES ($1, 'S03', $2, 'mot_du_an', 'bai')`, [id, o.duAn]);
  if (o.nghi && o.duAn) await phatBieu(c, post, o, "project_node_id", String(o.duAn), null);
  if (!o.muc) return id;
  const toa = o.toa ?? "OP1", bk = `bld_${toa.replace(/\W/g, "")}`;
  if (!toaDa.has(bk)) {
    toaDa.add(bk);
    await c.query(`INSERT INTO buildings (building_key, status, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, 'active', 1, $2, 'VN-HN', 'A')`, [bk, `upi_${bk}`]);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S08')`, [bk, toa]);
  }
  await c.query(`INSERT INTO offer_building (offer_id, status, muc, building_key, upi) VALUES ($1, 'gan', 'toa', $2, $3)`, [id, bk, `upi_${bk}`]);
  if (o.nghi) await phatBieu(c, post, o, "universal_property_id", `upi_${bk}`, "ghep-toa-cot");
  if (o.muc === "toa") return id;
  const truc = o.truc ?? "05A", sk = `stk_${bk}_${truc}`;
  if (!trucDa.has(sk)) {
    trucDa.add(sk);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S08')`, [sk, `102/${toa}/${truc}`]);
  }
  const uk = o.muc === "can" ? (o.can ?? `unt_${sk}_${o.tang ?? "12"}`) : null;
  if (uk && !canDa.has(uk)) {
    canDa.add(uk);
    await c.query(`INSERT INTO units (unit_key, status, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1, 'active', $2, $3, $4, $5, 'A')`,
      [uk, bk, sk, o.tang ?? "12", `${sk}:${o.tang ?? "12"}`]);
  }
  await c.query(`INSERT INTO offer_unit (offer_id, status, muc, building_key, stack_key, floor, unit_key) VALUES ($1, 'gan', $2, $3, $4, $5, $6)`,
    [id, o.muc, bk, sk, o.muc === "can" ? (o.tang ?? "12") : null, uk]);
  return id;
}

/** Phát biểu của tin nghỉ: ghi trước lúc nghỉ, `rut` là mốc rút (bước ghép rút phát biểu của tin nghỉ ở đêm kế). */
async function phatBieu(c, post, o, field, value, rule) {
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at, created_at, retracted_at)
    VALUES ($1, $2, $3, 'inferred', 'e1_rule', $4, $5::timestamptz - interval '1 hour', $5::timestamptz - interval '1 hour', $6)`,
  [`${o.nguon ?? "S03"}:${post}`, field, value, rule, o.thay ?? o.nghi, o.rut ?? null]);
}

/** Nhãn người cho một thẻ soát (bản ghi eval_labels, đúng dạng hàm lưu của /ops/labels ghi: field building/stack/floor). */
export async function nhan(c, itemId, o, labeler = "LABELER_DO2_X") {
  for (const f of ["building", "stack", "floor"]) {
    const v = o[f] ?? null;
    await c.query(`INSERT INTO eval_labels (item_id, labeler_id, field, value, not_stated) VALUES ($1, $2, $3, $4, $5)`, [itemId, labeler, f, v, v === null]);
  }
}
