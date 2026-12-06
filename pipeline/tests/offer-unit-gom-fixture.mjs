// offer-unit-gom-fixture.mjs — tin giả phủ tám ô của view offer_unit (hồ sơ offer-unit-gom-mot-lan, AC-1 phần a).
// Dùng trên DB trống dựng từ migration, trong một giao dịch của bên gọi (bên gọi ROLLBACK). Mỗi ô một tin S03; tin nào cũng
// gắn toà qua phát biểu ghep-toa-cot nên có dòng ở offer_building mức toà, rồi phát biểu trục, căn quyết ô.

/** Tám ô viết trước, cùng kết quả view phải ra: [status, muc, có unit_key hay không]. */
export const KY_VONG = {
  toa: ["gan", "toa", false],
  truc: ["gan", "truc", false],
  "can-ma-phat-bieu": ["gan", "can", true],
  "can-tra-tang": ["gan", "can", true],
  "nhieu-can": ["gan", "truc", false],
  "xung-dot-toa-khac": ["xung_dot", "toa", false],
  "hai-truc": ["xung_dot", "toa", false],
  "tang-lech": ["gan", "truc", false],
};
export const TAM_O = Object.keys(KY_VONG);

/** Khoá danh bạ giả đúng khuôn ULID (Crockford, không I L O U): tiền tố + 26 ký tự. */
const khoa = (tien, n) => `${tien}_QG${String(n).padStart(24, "0")}`;

/**
 * Nạp tin giả. Trả { o: {tên ô → offer_id}, can: {tên ô → unit_key mong đợi} }.
 * @param {import("pg").Client} c
 */
export async function napFixture(c) {
  const q = (sql, p = []) => c.query(sql, p);
  const [{ id: vung }] = (await q(
    `INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'OUG thử', 'oug-thu') RETURNING id`)).rows;
  const toa = [khoa("bld", 1), khoa("bld", 2)];
  for (const b of toa) {
    await q(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
             VALUES ($1, $2, 'urn:onehub:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [b, vung]);
  }
  const upi = (b) => `urn:onehub:upi:1:VN:VN-HN:${b}`;
  // S1, S2 thuộc toà 1; S3 thuộc toà 2.
  const [s1, s2, s3] = [khoa("stk", 1), khoa("stk", 2), khoa("stk", 3)];
  for (const [s, b] of [[s1, toa[0]], [s2, toa[0]], [s3, toa[1]]]) {
    await q(`INSERT INTO stacks (stack_key, building_key, catalog_tier) VALUES ($1, $2, 'xac_minh')`, [s, b]);
  }
  // Tầng 5 của S1 có đúng một căn; tầng 7 có hai căn; căn U3 chỉ biết qua mã (không trục, không tầng).
  const [u5, u7a, u7b, u3] = [khoa("unt", 1), khoa("unt", 2), khoa("unt", 3), khoa("unt", 4)];
  const themCan = (u, s, f) => q(
    `INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier)
     VALUES ($1, $2, $3, $4, COALESCE($3 || ':' || $4, $1), 'xac_minh')`, [u, toa[0], s, f]);
  await themCan(u5, s1, "5");
  await themCan(u7a, s1, "7");
  await themCan(u7b, s1, "7");
  await themCan(u3, null, null);

  const ghi = (bai, field, value, rule_id, evidence = {}) => q(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
     VALUES ('Property', $1, $2, $3, 'inferred', 'e1_rule', 'oug@1', $4, $5, now())`,
    [`S03:${bai}`, field, value, rule_id, evidence]);
  const o = {};
  /** Một tin ở toà 1, mỗi phần tử của phatBieu là một bài: null (chỉ có toà) hay [giá trị trục:tầng, rule_id, evidence]. */
  const tin = async (ten, ...phatBieu) => {
    const id = `oug-${ten}`;
    const bai = phatBieu.map((_, i) => `${id}-${i + 1}`);
    await q(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source)
             VALUES ($1, 'sale', now(), now(), $2, 'S03')`, [id, bai]);
    for (const [i, pb] of phatBieu.entries()) {
      await ghi(bai[i], "universal_property_id", upi(toa[0]), "ghep-toa-cot");
      if (pb) await ghi(bai[i], "universal_property_sub_id", pb[0], pb[1], pb[2] ?? {});
    }
    o[ten] = id;
  };
  await tin("toa", null);
  await tin("truc", [`${s1}:*`, "ghep-can-truc"]);
  await tin("can-ma-phat-bieu", [`${s1}:9`, "ghep-can-ma", { unit: u3 }]);
  await tin("can-tra-tang", [`${s1}:5`, "ghep-can-truc-tang"]);
  await tin("nhieu-can", [`${s1}:7`, "ghep-can-truc-tang"]);
  await tin("xung-dot-toa-khac", [`${s3}:*`, "ghep-can-truc"]);
  await tin("hai-truc", [`${s1}:*`, "ghep-can-truc"], [`${s2}:*`, "ghep-can-truc"]);
  await tin("tang-lech", [`${s1}:5`, "ghep-can-truc-tang"], [`${s1}:6`, "ghep-can-truc-tang"]);
  return { o, can: { "can-ma-phat-bieu": u3, "can-tra-tang": u5 } };
}
