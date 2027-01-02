// nap.mjs: dữ liệu thử của HT95 trên cụm dùng một lần dựng từ migration. Mọi tên nguồn thật do migration gieo bị xoá trước khi app chạy.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cauKy, DAI, GIA, KEP, KHAC, LAT, LAT_NHAP, M2, NGAY, NHAP_KHAC, O, TIN } from "./luot.mjs";

const truoc = (ngay) => new Date(Date.now() - ngay * 86_400_000).toISOString();
const goc = (ten) => cauKy(O.find((x) => x.o === ten), false);
const chenVao = (db) => (bang, dong) => {
  const k = Object.keys(dong);
  return db.query(`INSERT INTO ${bang} (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(",")}) RETURNING *`, Object.values(dong)).then((r) => r.rows[0]);
};
const nguon = (chen, ma, ten, dinhDanh = []) => chen("source_registry", { code: ma, label_vi: "Nguồn thử", real_name: ten, source_ids: dinhDanh });

async function nen(db) {
  const chen = chenVao(db);
  await db.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}', note = NULL, match_whole = false, measured_markets = NULL");
  await db.query("DELETE FROM asset_nodes");
  await chen("areas", { id: "ht95-t", region_type: "market", name: "Thành phố Thử", country_code: "vn" });
  await chen("areas", { id: "ht95-a", parent_id: "ht95-t", region_type: "submarket", name: "Phường Thử", country_code: "vn" });
  await chen("airbnb_snapshots", { snapshot_id: "ht95-zalo-agent", city: "thu95", source: "s03-thu", collected_at: truoc(0.1), manifest: "{}" });
  return chen;
}
const hang = (id, pct) => ({ offer_id: id, kind: "sale", property_type: "apartment", bedrooms: 2, thuoc: "gia-m2", gia_tri: 40_000_000, cap: "phuong", nut: "ht95-a", n: 20, trung_vi: 50_000_000, p20: 41_000_000,
  hang_pct: 10, duoi_trung_vi_pct: pct, nhan: "re-trong-phuong", can_xac_minh: false, run_id: "ht95" });

/** DB chính: đủ 24 ô, hai nhóm trùng tên sau che, bài dài, tên cấy vào mọi cột chữ khác. Trả tên từng cột đã cấy và mã thẻ lượt hai.
 * `cayCot` tắt khi chụp ảnh: số nhà và mã căn giữ nguyên chữ, nên tên cấy ở đó hiện lên ảnh. */
export async function nap(db, idNguoi, cayCot) {
  const chen = await nen(db);
  for (const o of O) await nguon(chen, o.ma, o.ten);
  await nguon(chen, KEP.ma, KEP.ten[0], [KEP.ten[1]]);
  await nguon(chen, DAI.ma, DAI.ten);

  const bai = (id, group_name, text, them = {}) => chen("stg_zalo_posts", { post_id: id, snapshot_id: "ht95-zalo-agent", group_name, text, posted_at: truoc(0.3), captured_at: truoc(0.2), conversation_id: "cv-ht95", ...them });
  const tin = (id, post, gia, them = {}, m2 = M2[id] ?? 60) => chen("sale_offer_records", { offer_id: id, source: "S03", kind: "sale", property_type: "apartment", price_vnd: gia, area_m2: m2, price_perm2: Math.round(gia / m2), bedrooms: 2, area_id: "ht95-a",
    first_seen: truoc(0.3), last_seen: truoc(0.1), post_ids: [post], originating_system_key: id, offer_status: "active", confidence: "high", n_reposts: 1, price_tier: "P1", ...them });

  await bai("p-a", goc("Dòng chảy dữ liệu: tên nhóm ở hồ sơ tin").replace(/^Nhóm /, ""), goc("Dòng chảy dữ liệu: chữ bài"));
  await tin(TIN.a, "p-a", GIA.a, { block_raw: goc("Căn giá tốt: toà ở thẻ căn"), floor_raw: goc("Căn giá tốt: tầng ở thẻ căn"), street_raw: goc("Căn giá tốt: đường ở thẻ căn"), district_raw: goc("Căn giá tốt: khu vực ở thẻ căn") });
  await bai("p-b", goc("Dòng chảy dữ liệu: bảng theo nhóm thu"), "Bán căn bốn phòng ngủ");
  await tin(TIN.b, "p-b", GIA.b, { bedrooms: 4, block_raw: goc("Căn giá tốt: toà ở danh sách") });
  await bai("p-c", goc("Thu thập: tên nhóm"), "Bán căn hai phòng ngủ");
  await tin(TIN.c, "p-c", GIA.c, { block_raw: goc("Căn giá tốt: toà ở căn cùng tiêu chí") });
  for (const [id, pct] of [[TIN.a, 30], [TIN.b, 25], [TIN.c, 20]]) await chen("offer_price_rank", hang(id, pct));
  // Bảng nhóm hiện 10 dòng một trang: bài phụ đi chung nhóm để mọi nhóm phải đo nằm ở trang đầu.
  const chung = goc("Dòng chảy dữ liệu: bảng theo nhóm thu");
  await bai("p-dai", chung, DAI.bai);
  await tin(TIN.dai, "p-dai", GIA.dai);
  for (const [i, t] of KEP.ten.entries()) { await bai(`p-k${i}`, KEP.nhom(t), "Bán căn thử"); await tin(TIN.kep[i], `p-k${i}`, 5_000_000_000 + i * 1e8); }

  const muc = async (lat, ref, them) => Number((await chen("eval_label_items", { lat, source_code: "S03", ref_id: ref, text_hash: `h-${ref}`, split: "dev", double_label: false, seed: "ht95", ...them })).item_id);
  // Mã nhóm do máy cấp lúc chèn.
  const { unit_code: nhom } = await chen("collection_units", { source_code: "S03", group_key: "g-ht95", name: "Nhóm thử", note: goc("Lượt hai: thẻ nhóm") });
  // Nhóm đầu: tên hiện ở ô chọn nhóm là tên của bài thu sau cùng (l2); thẻ đang gắn là l1; lượt hai mở l3.
  await bai("l1", goc("Gắn nhãn: tên nhóm"), goc("Gắn nhãn: chữ bài"), { captured_at: truoc(0.9) });
  await bai("l2", goc("Gắn nhãn: chọn nhóm"), "Bài sau cùng của nhóm", { captured_at: truoc(0.5) });
  await bai("l3", goc("Lượt hai: tên nhóm"), goc("Lượt hai: chữ bài"), { captured_at: truoc(0.8) });
  await bai("l4", goc("Gắn nhãn: bảng trường hợp"), "Bài của nhóm thứ hai");
  await muc(LAT, "l1", { stratum: nhom });
  const xem = await muc(LAT, "l3", { stratum: nhom });
  await muc(LAT, "l2", { stratum: nhom });
  await muc(LAT, "l4", { stratum: "SG-2" });
  for (const [i, t] of KEP.ten.entries()) { await bai(`lk${i}`, KEP.nhom(t), "Bài nhóm kép"); await muc(LAT, `lk${i}`, { stratum: `SG-${3 + i}` }); }
  // Toà khớp, tầng lệch, người bán lệch: dấu khớp hay lệch phải như ở cây không che.
  await tin("offer_ht95_l3", "l3", 6_000_000_000, { block_raw: goc("Lượt hai: toà máy đọc"), floor_raw: goc("Lượt hai: tầng máy đọc"), seller_name: goc("Lượt hai: người bán máy đọc"), first_seen: truoc(40), last_seen: truoc(39) });
  for (const [field, value] of [["building", goc("Lượt hai: toà máy đọc")], ["floor", "tầng 7"], ["seller_name", "chị lan"], ["project", goc("Lượt hai: nhãn đã lưu")], ["property_type", "apartment"]])
    await chen("eval_labels", { item_id: xem, labeler_id: idNguoi, field, value });
  await chen("eval_label_reasons", { item_id: xem, labeler_id: idNguoi, reason: goc("Lượt hai: lý do") });
  await chen("eval_label_cases", { item_id: xem, labeler_id: idNguoi, case_kind: null, note: goc("Lượt hai: ghi chép") });

  const khu = `Khu ${O.find((x) => x.trong).ten}`;
  const TRONG = ["listing_intent", "kind", "property_type", "subzone", "unit_number", "stack", "bedrooms", "bedrooms_plus", "bathrooms", "area_m2", "furnished", "direction_faces", "view", "availability_date", "price_min_vnd", "price_max_vnd",
    "price_basis", "rent_includes", "seller_name", "seller_phone"];
  const o = { ...Object.fromEntries(TRONG.map((f) => [f, null])), multi_unit: "no", project: khu, ...NHAP_KHAC };
  const mucNhap = {};
  for (const [k, ngay] of Object.entries(NGAY)) {
    await bai(`n-${k}`, chung, `Bán căn ${khu} toà ${NHAP_KHAC.building} tầng ${NHAP_KHAC.floor}`);
    mucNhap[k] = await muc(LAT_NHAP, `n-${k}`, { stratum: ngay, draft: JSON.stringify({ hien: "e1", cach_doc: { e1: { trang_thai: "co", o } } }) });
  }
  return { cot: cayCot ? await cayCotKhac(db) : { cot: {}, bo: [] }, xem, nhom, mucNhap };
}

/** Cột không giữ chữ người đăng viết: khoá, mã, trạng thái, trục phân loại (hướng, nội thất, pháp lý là mã sổ từ vựng do máy ghi), số điện
 * thoại đã chuẩn hoá; và cột đã nằm trong 24 ô. Không cấy. */
const KHONG_CAY = { sale_offer_records: ["offer_id", "source", "kind", "property_type", "area_id", "price_tier", "confidence", "offer_status", "originating_system_key", "block_raw", "floor_raw", "street_raw", "district_raw",
    "direction_faces", "furnished", "documents_available", "seller_phone"],
  stg_zalo_posts: ["post_id", "snapshot_id", "text", "group_name", "conversation_id"] };
async function cayCotKhac(db) {
  const cot = {}, bo = [];
  let n = 0;
  for (const [bang, khoa] of [["sale_offer_records", ["offer_id", TIN.a]], ["stg_zalo_posts", ["post_id", "p-a"]]]) {
    const { rows } = await db.query("SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND data_type IN ('text', 'character varying') AND is_generated = 'NEVER' ORDER BY ordinal_position", [bang]);
    for (const { c } of rows.filter((r) => !KHONG_CAY[bang].includes(r.c))) {
      const ten = KHAC.cot(n++);
      try { await db.query(`UPDATE ${bang} SET "${c}" = $1 WHERE ${khoa[0]} = $2`, [`${c} ${ten}`, khoa[1]]); cot[`${bang}.${c}`] = ten; } catch { bo.push(`${bang}.${c}`); }
    }
  }
  await nguon(chenVao(db), KHAC.ma, null, Object.values(cot));
  return { cot, bo };
}

/** DB đo tốc độ, cỡ máy thu: 42 tên, 450 tin có bài 1.500 ký tự, 1.000 căn trong bảng giá tốt, 92 nhóm. */
export async function napLon(db) {
  const chen = await nen(db);
  for (let i = 0; i < 42; i++) await nguon(chen, `S${100 + i}`, `Zolmek${KHAC.cot(i).slice(5)}`);
  const ten = `Zolmek${KHAC.cot(7).slice(5)}`;
  await db.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at, conversation_id)
    SELECT 'p' || i, 'ht95-zalo-agent', 'Hội mua bán số ' || (i % 92), left(CASE WHEN i % 30 = 0 THEN $1 || ' ' ELSE '' END || repeat('Bán căn hộ hai phòng ngủ ở toà số ' || i || ', view đẹp, giá tốt. ', 40), 1500),
      now() - i * interval '1 minute', now() - i * interval '1 minute', 'cv' FROM generate_series(1, 1000) i`, [ten]);
  await db.query(`INSERT INTO sale_offer_records (offer_id, source, kind, property_type, price_vnd, area_m2, price_perm2, bedrooms, area_id, first_seen, last_seen, post_ids, originating_system_key, offer_status, confidence, n_reposts, price_tier,
      block_raw, floor_raw, street_raw, district_raw, seller_name)
    SELECT 'offer_l' || i, (ARRAY['S03','S05','S06'])[1 + i % 3], 'sale', 'apartment', 2000000000::bigint + i * 1000000, 50, (2000000000::bigint + i * 1000000) / 50, 2, 'ht95-a', now() - i * interval '1 minute', now() - i * interval '1 minute', ARRAY['p' || i], 'k' || i,
      'active', 'high', 1, 'P1', 'Toà số ' || i, 'Tầng ' || (i % 30), 'Đường số ' || (i % 50), 'Khu số ' || (i % 9), 'Người bán ' || i FROM generate_series(1, 1000) i`);
  await db.query(`INSERT INTO offer_price_rank (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
    SELECT 'offer_l' || i, 'sale', 'apartment', 2, 'gia-m2', 40000000, 'phuong', 'ht95-a', 1000, 60000000, 50000000, 10, 15 + (i % 20), 're-trong-phuong', false, 'ht95' FROM generate_series(1, 1000) i`);
  await db.query(`INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, double_label, seed, stratum)
    SELECT $1, 'S03', 'p' || i, 'h' || i, 'dev', false, 'ht95', 'SG-' || (i % 92) FROM generate_series(1, 460) i`, [LAT]);
  await db.query("ANALYZE");
}

/** Bản cloud của DB chính: chữ không mang tên nguồn, rồi bỏ các bảng mà cloud không có. Gọi sau khi đã sinh bản tin. */
export async function thanhCloud(db, banTin) {
  await db.query("DROP TABLE source_registry CASCADE");
  await db.query("DROP TABLE stg_zalo_posts, media CASCADE");
  await db.query("INSERT INTO ops_heartbeat (id, payload) VALUES ('primary', $1) ON CONFLICT (id) DO UPDATE SET payload = excluded.payload", [banTin]);
}
/** Cho bản cloud: sổ tên trỏ sang tên không có trong chữ nào, để bản tin sinh ra sạch như khi chạy thật. */
export const doiSoTen = (db) => db.query("UPDATE source_registry SET real_name = CASE WHEN real_name IS NULL THEN NULL ELSE 'Khongcotrong' || code END, source_ids = '{}'");

/** Thư mục nhà thử: nhật ký cổng, cấu hình tài khoản. Không trang nào được đọc nhà thật của máy. */
export function napNha(nha) {
  const d = path.join(nha, ".openclaw/logs");
  mkdirSync(d, { recursive: true });
  writeFileSync(path.join(d, "oneinvest-zalo-pipe.log"), "");
  writeFileSync(path.join(nha, ".openclaw/openclaw.json"), JSON.stringify({ channels: { zalouser: { accounts: {} } } }));
}
