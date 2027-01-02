// dem-rieng.mjs — DO5: đếm căn của thang bậc bằng đường riêng, để so với unit_data_level(). Đọc thẳng field_assertions, buildings, asset_nodes,
// stacks, units, sale_offer_records rồi tính bằng JS. KHÔNG đọc offer_unit, offer_building hay hàm bậc nào. Chỉ đọc.
const TOA = new Set(["ghep-toa-cot", "ghep-toa-cot-chuan", "ghep-toa-chu-model", "ghep-toa-model"]);
const CAN = ["ghep-can-truc", "ghep-can-ma", "ghep-can-truc-tang"];
const LOI = ["kind", "property_type", "price_vnd", "area_m2", "area_id"];
const bo0 = (s) => String(s).replace(/^0+(?=[0-9])/, "");

/** Map unit_key → { bac, loai, tin: [offer_id đã xếp] }. */
export async function demRieng(c) {
  const q = async (sql, p = []) => (await c.query(sql, p)).rows;
  const tin = await q(`SELECT offer_id, post_ids, kind, property_type, price_vnd::float8 AS gia, area_m2::float8 AS dt, area_id, field_provenance AS xx, offer_status,
      last_seen >= now() - interval '7 days' AS tuoi, first_seen FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`);
  const pb = new Map();
  for (const r of await q(`SELECT substr(subject_key, 5) AS bai, field, value, rule_id, evidence ->> 'unit' AS unit FROM field_assertions
      WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%' AND field IN ('universal_property_id', 'subzone_node_id', 'universal_property_sub_id')`)) {
    if (!pb.has(r.bai)) pb.set(r.bai, []);
    pb.get(r.bai).push(r);
  }
  const toa = new Map((await q("SELECT upi, building_key FROM buildings WHERE status = 'active'")).map((r) => [r.upi, r.building_key]));
  const vungToa = new Map((await q("SELECT building_key, region_node_id::text AS n FROM v_toa_nut_vung")).map((r) => [r.building_key, r.n]));
  const cha = new Map((await q("SELECT id::text AS id, parent_id::text AS p FROM asset_nodes")).map((r) => [r.id, r.p]));
  const truc = new Map((await q("SELECT stack_key, building_key FROM stacks WHERE status = 'active'")).map((r) => [r.stack_key, r.building_key]));
  const can = new Set(), theoTang = new Map();
  for (const r of await q("SELECT unit_key, stack_key, floor FROM units WHERE status = 'active'")) {
    can.add(r.unit_key);
    if (r.stack_key && r.floor) { const k = `${r.stack_key}:${bo0(r.floor)}`; theoTang.set(k, [...(theoTang.get(k) ?? []), r.unit_key]); }
  }
  const phuong = new Set((await q("SELECT id FROM areas WHERE region_type = 'submarket'")).map((r) => r.id));
  const ghiTam = new Set((await q("SELECT offer_id FROM enrichment_proposals WHERE field = 'property_type' AND status = 'applied' AND ghi_tam")).map((r) => r.offer_id));

  const canCua = (t) => {
    const ds = (t.post_ids ?? []).flatMap((b) => pb.get(b) ?? []);
    const chu = ds.some((r) => r.field === "universal_property_id" && TOA.has(r.rule_id));
    const upis = new Set(ds.filter((r) => r.field === "universal_property_id" && toa.has(r.value) && (TOA.has(r.rule_id) || (r.rule_id === "quy-uoc-nhom-toa" && !chu))).map((r) => r.value));
    if (upis.size !== 1) return null;
    const b = toa.get([...upis][0]);
    const vung = ds.filter((r) => r.field === "subzone_node_id" && TOA.has(r.rule_id)).map((r) => r.value);
    if (vung.length) {
      const chuoi = new Set();
      for (let n = vungToa.get(b), i = 0; n && i <= 16; n = cha.get(n), i++) chuoi.add(n);
      if (!vung.every((v) => chuoi.has(v))) return null;
    }
    const ct = ds.filter((r) => r.field === "universal_property_sub_id" && CAN.includes(r.rule_id)).map((r) => ({ truc: r.value.split(":")[0], tang: r.value.split(":")[1], unit: r.unit }))
      .filter((r) => truc.has(r.truc));
    const ts = new Set(ct.map((r) => r.truc));
    if (ts.size !== 1 || truc.get([...ts][0]) !== b) return null;
    const coTang = ct.filter((r) => r.tang !== "*");
    const tangs = new Set(coTang.map((r) => r.tang)), ma = new Set(coTang.map((r) => r.unit).filter(Boolean));
    if (tangs.size !== 1 || ma.size > 1) return null;
    if (ma.size === 1) return can.has([...ma][0]) ? [...ma][0] : null;
    const cung = theoTang.get(`${[...ts][0]}:${[...tangs][0]}`) ?? [];
    return cung.length === 1 ? cung[0] : null;
  };
  const nhom = new Map();
  for (const t of tin) {
    if (!t.kind || !t.property_type || t.property_type === "unknown" || !(t.gia > 0) || !(t.dt > 0) || !phuong.has(t.area_id) || ghiTam.has(t.offer_id)) continue;
    const u = canCua(t);
    if (u) nhom.set(u, [...(nhom.get(u) ?? []), t]);
  }
  const ids = [...nhom.values()].flat().map((t) => t.offer_id);
  const moc = new Map((await q(`SELECT resource_record_key AS k, count(*)::int AS n FROM history_transactional
    WHERE change_type IN ('new_listing', 'price_change') AND resource_record_key = ANY ($1) GROUP BY 1`, [ids])).map((r) => [r.k, r.n]));
  const ra = new Map();
  for (const [u, ds] of nhom) {
    const giaN = ds.reduce((s, t) => s + (moc.get(t.offer_id) ?? 0), 0);
    const bac = Math.max(...ds.map((t) => {
      if (!LOI.every((k) => String(t.xx?.[k]?.measured) === "true" || t.xx?.[k]?.tier === "fact")) return 3;
      return t.offer_status === "active" && t.tuoi && (giaN >= 2 || ds.length >= 2) ? 5 : 4;
    }));
    const dau = [...ds].sort((a, b) => a.first_seen - b.first_seen || (a.offer_id < b.offer_id ? -1 : 1))[0];
    ra.set(u, { bac: `B${bac}`, loai: dau.property_type, tin: ds.map((t) => t.offer_id).sort() });
  }
  return ra;
}

/** Căn theo hàm đang chạy, cùng khuôn với demRieng. */
export async function demHam(c) {
  const { rows } = await c.query("SELECT unit_key, data_level, property_type, offer_ids FROM unit_data_level()");
  return new Map(rows.map((r) => [r.unit_key, { bac: r.data_level, loai: r.property_type, tin: [...r.offer_ids].sort() }]));
}

/** Căn lệch giữa hai bên, mỗi căn một dòng. */
export function lechCan(ham, rieng) {
  const ra = [];
  for (const k of [...new Set([...ham.keys(), ...rieng.keys()])].sort()) {
    const a = JSON.stringify(ham.get(k) ?? null), b = JSON.stringify(rieng.get(k) ?? null);
    if (a !== b) ra.push(`căn lệch ${k}: hàm ${a} · đếm riêng ${b}`);
  }
  return ra;
}

export const theoBac = (m) => {
  const ra = {};
  for (const x of m.values()) ra[`${x.bac} ${x.loai}`] = (ra[`${x.bac} ${x.loai}`] ?? 0) + 1;
  return Object.fromEntries(Object.entries(ra).sort());
};
