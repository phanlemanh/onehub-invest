// ke-thua-chu-dau-tu.mjs — DA15: truyền chủ đầu tư từ dự án, phân khu xuống toà (thiết kế §5).
// tinhKeThua là hàm thuần; chay đọc DB, rút trước rồi ghi sau trong một giao dịch. Chỉ đụng dòng mang RULE_ID của lệnh này.

export const RULE_ID = "ke-thua-chu-dau-tu";
export const NAC_TOI_DA = 16;
export const LY_DO = Object.freeze({
  doi: "ke-thua: giá trị, nút hay phát biểu gốc đã đổi",
  mat: "ke-thua: nút không còn chủ đầu tư",
  lech: "ke-thua: nút có nguồn lệch nhau",
  rieng: "ke-thua: toà có chủ đầu tư riêng",
  toa: "ke-thua: toà đã gộp hay nghỉ",
});

/** So chủ đầu tư như assertion_compare_key của 162: bỏ hoa thường và dấu cách thừa. */
const khoaTen = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Nút cho giá trị của một toà: đi từ nút vùng lên, dừng ở nút đầu có giá trị, nút lệch, hay dự án đầu tiên.
 * @returns {{ nut: number, gia: object } | { lech: true } | null}
 */
function timNut(batDau, nut, giaTri) {
  let id = batDau;
  for (let i = 0; i < NAC_TOI_DA && id != null; i++) {
    const n = nut.get(id);
    if (!n) return null;
    if (!n.nghi) {
      const g = giaTri.get(id);
      if (g?.conflict) return { lech: true };
      if (g?.value != null) return { nut: id, gia: g };
    }
    if (n.node_type === "project") return null;
    id = n.parent_id;
  }
  // hết nấc mà vẫn còn cha: cây có vòng (hay quá sâu) — không đoán
  return id == null ? null : { lech: true };
}

/**
 * @param {object} p
 * @param {{building_key: string, status: string, node_id: number|null}[]} p.toa
 * @param {Map<number, {node_type: string, parent_id: number|null, nghi: boolean, catalog_tier: string|null}>} p.nut
 * @param {Map<number, {value: string|null, conflict: boolean, assertion_ids: number[]}>} p.giaTri chủ đầu tư của nút (v_node_attributes)
 * @param {Map<string, string[]>} p.rieng toà → giá trị chủ đầu tư không phải kế thừa
 * @param {{id: number, building_key: string, value: string, node_id: number, assertion_ids: number[], catalog_tier: string|null}[]} p.dangSong
 */
export function tinhKeThua({ toa, nut, giaTri, rieng, dangSong }) {
  const ghi = [], rut = [], lech = [], mauThuan = [];
  const song = new Map();
  for (const d of dangSong) song.set(d.building_key, [...(song.get(d.building_key) ?? []), d]);
  for (const t of toa) {
    const cu = song.get(t.building_key) ?? [];
    const rutHet = (lyDo) => { for (const d of cu) rut.push({ id: d.id, lyDo }); };
    if (t.status !== "active") { rutHet(LY_DO.toa); continue; }
    const kq = t.node_id == null ? null : timNut(t.node_id, nut, giaTri);
    if (kq?.lech) { lech.push(t.building_key); rutHet(LY_DO.lech); continue; }
    const cuaToa = rieng.get(t.building_key) ?? [];
    if (cuaToa.length) {
      if (kq && cuaToa.some((v) => khoaTen(v) !== khoaTen(kq.gia.value))) mauThuan.push(t.building_key);
      rutHet(LY_DO.rieng);
      continue;
    }
    if (!kq) { rutHet(LY_DO.mat); continue; }
    const moi = {
      building_key: t.building_key, value: kq.gia.value, node_id: kq.nut,
      assertion_ids: [...kq.gia.assertion_ids].sort((a, b) => a - b), catalog_tier: nut.get(kq.nut).catalog_tier ?? null,
    };
    const giong = (d) => d.value === moi.value && d.node_id === moi.node_id && (d.catalog_tier ?? null) === moi.catalog_tier
      && JSON.stringify([...d.assertion_ids].sort((a, b) => a - b)) === JSON.stringify(moi.assertion_ids);
    let giu = false;
    for (const d of cu) {
      if (!giu && giong(d)) giu = true;
      else rut.push({ id: d.id, lyDo: LY_DO.doi });
    }
    if (!giu) ghi.push(moi);
  }
  return { ghi, rut, lech, mauThuan };
}

async function docVao(client) {
  const so = (v) => (v == null ? null : Number(v));
  const toa = (await client.query(
    `SELECT b.building_key, b.status, v.region_node_id FROM buildings b LEFT JOIN v_toa_nut_vung v USING (building_key) ORDER BY 1`,
  )).rows.map((r) => ({ building_key: r.building_key, status: r.status, node_id: so(r.region_node_id) }));
  const nut = new Map((await client.query(
    `SELECT id, node_type, parent_id, catalog_tier, COALESCE((meta ->> 'nghi')::boolean, false) AS nghi FROM asset_nodes`,
  )).rows.map((r) => [Number(r.id), { node_type: r.node_type, parent_id: so(r.parent_id), nghi: r.nghi, catalog_tier: r.catalog_tier }]));
  const giaTri = new Map((await client.query(
    `SELECT node_id, value, conflict, assertion_ids FROM v_node_attributes WHERE field = 'builder_name'`,
  )).rows.map((r) => [Number(r.node_id), { value: r.value, conflict: r.conflict, assertion_ids: r.assertion_ids.map(Number) }]));
  const rieng = new Map(), dangSong = [];
  for (const r of (await client.query(
    `SELECT id, subject_key, value, method, rule_id, evidence FROM field_assertions
      WHERE resource_name = 'Building' AND field = 'builder_name' AND retracted_at IS NULL ORDER BY id`)).rows) {
    if (r.method === "registry_inherit") {
      if (r.rule_id === RULE_ID) {
        dangSong.push({ id: Number(r.id), building_key: r.subject_key, value: r.value, node_id: so(r.evidence?.node_id),
          assertion_ids: (r.evidence?.assertion_ids ?? []).map(Number), catalog_tier: r.evidence?.catalog_tier ?? null });
      }
    } else rieng.set(r.subject_key, [...(rieng.get(r.subject_key) ?? []), r.value]);
  }
  return { toa, nut, giaTri, rieng, dangSong };
}

/** Một lượt. Không `ghi` thì chỉ đếm. Trả số đếm và khoá các toà lệch, mâu thuẫn. */
export async function chay({ client, ghi = false }) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('ke-thua-chu-dau-tu'))");
    const kq = tinhKeThua(await docVao(client));
    if (ghi) {
      for (const r of kq.rut) {
        await client.query("UPDATE field_assertions SET retracted_at = now(), retract_reason = $2 WHERE id = $1", [r.id, r.lyDo]);
      }
      for (const m of kq.ghi) {
        await client.query(
          `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, rule_id, evidence, observed_at)
           VALUES ('Building', $1, 'builder_name', $2, 'inferred', 'registry_inherit', $3, $4, now())`,
          [m.building_key, m.value, RULE_ID, { node_id: m.node_id, assertion_ids: m.assertion_ids, catalog_tier: m.catalog_tier }]);
      }
    }
    await client.query(ghi ? "COMMIT" : "ROLLBACK");
    return { ghi: kq.ghi.length, rut: kq.rut.length, lech: kq.lech, mauThuan: kq.mauThuan, daGhi: ghi };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}
