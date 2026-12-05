// danh-ba-fixture.mjs — DN4 danh-ba-len-cloud: cấy đủ ô bảng phủ ca AC-1, AC-2 vào DB của riêng lượt (chép máy thu, đã áp 167).
// Ghi THẲNG và COMMIT (DB lượt bỏ khi lệnh dừng); từ chối mọi DB không phải oneinvest_suite_*. Vật nền lấy từ chính DB lượt (toà, trục,
// căn, bí danh thật); vật thiếu thì cấy (căn merged, toà hỗn hợp, bí danh người, dòng nối, thẻ luật). Toà thành L4 qua đúng đường của view
// v_toa_l4: một phát biểu `property_type = house` của căn (field_assertions → v_unit_thuoc_tinh), không sửa view.
import { randomBytes } from "node:crypto";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const khoa = (tien) => `${tien}_${[...randomBytes(26)].map((b) => CROCKFORD[b % 32]).join("")}`;
const hex64 = () => randomBytes(32).toString("hex");

async function mot(c, sql, p = [], ten = "") {
  const { rows } = await c.query(sql, p);
  if (!rows[0]) throw new Error(`danh-ba-fixture: DB lượt thiếu vật nền — ${ten}`);
  return rows[0];
}

/** Căn `unit_key` thành nhà riêng: phát biểu fact mới nhất của trường property_type. */
async function canNhaRieng(c, unitKey) {
  await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
     VALUES ('Unit', $1, 'property_type', 'house', 'fact', 'source_field', 'dn4-test@1', 'dn4-fixture', '{"ma":"dn4"}', now())`, [unitKey]);
}

/** Toà `o.building_key` thành L4 giữa hai lượt (ô «thành L4 giữa hai lượt tăng dần»). */
export async function lamL4(c, o) {
  await canNhaRieng(c, o.unit_key);
  const { rows } = await c.query("SELECT 1 FROM v_toa_l4 WHERE building_key = $1", [o.building_key]);
  if (!rows.length) throw new Error("danh-ba-fixture: toà cấy căn nhà riêng chưa vào v_toa_l4");
}

/**
 * @param {import("pg").Client} c — DB oneinvest_suite_*
 * @param {{ entries: {code:string, realName:string, wholeOnly?:boolean}[] }} o
 */
export async function cayDanhBa(c, { entries }) {
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_suite_/.test(db)) throw new Error(`danh-ba-fixture: từ chối ghi vào ${db}`);
  // Toà thường có trục và căn active; ba toà khác nhau cho «thường», «hỗn hợp», «thành L4».
  const thuongDs = (await c.query(
    `SELECT b.building_key, s.stack_key, u.unit_key
       FROM buildings b JOIN stacks s ON s.building_key = b.building_key AND s.status = 'active'
       JOIN units u ON u.stack_key = s.stack_key AND u.status = 'active'
      WHERE b.status = 'active' AND b.building_key NOT IN (SELECT building_key FROM v_toa_l4)
        AND (SELECT count(*) FROM units u2 WHERE u2.building_key = b.building_key AND u2.status = 'active') >= 2
      ORDER BY b.building_key, s.stack_key, u.unit_key`)).rows;
  const theoToa = [...new Map(thuongDs.map((r) => [r.building_key, r])).values()];
  if (theoToa.length < 3) throw new Error("danh-ba-fixture: DB lượt cần ít nhất ba toà thường có trục, căn");
  const [thuong, hh, se] = theoToa;
  const l4 = await mot(c, `SELECT v.building_key, u.unit_key FROM v_toa_l4 v JOIN units u USING (building_key) ORDER BY 1, 2 LIMIT 1`, [], "toà L4");

  // Căn merged trong toà thường.
  const merged = { unit_key: khoa("unt") };
  await c.query(`INSERT INTO units (unit_key, status, merged_into, building_key, stack_key, floor, sub_id, catalog_tier)
                 VALUES ($1, 'merged', $2, $3, NULL, NULL, $1, 'mot_loi_khai')`, [merged.unit_key, thuong.unit_key, thuong.building_key]);

  // Toà hỗn hợp: một căn thành nhà riêng, căn còn lại giữ căn hộ.
  await canNhaRieng(c, hh.unit_key);
  const canHo = await mot(c, `SELECT unit_key FROM units WHERE building_key = $1 AND status = 'active' AND unit_key <> $2 ORDER BY 1 LIMIT 1`,
    [hh.building_key, hh.unit_key], "căn hộ của toà hỗn hợp");
  const laL4 = (await c.query("SELECT 1 FROM v_toa_l4 WHERE building_key = $1", [hh.building_key])).rows.length === 1;

  // Bí danh vật thể theo loại khoá, ngoài vật của mọi toà L4 và của toà sẽ thành L4.
  const vatLoai = `SELECT building_key AS k FROM v_toa_l4 UNION ALL SELECT stack_key FROM stacks WHERE building_key IN (SELECT building_key FROM v_toa_l4)
    UNION ALL SELECT unit_key FROM units WHERE building_key IN (SELECT building_key FROM v_toa_l4)
    UNION ALL SELECT $1 UNION ALL SELECT stack_key FROM stacks WHERE building_key = $1 UNION ALL SELECT unit_key FROM units WHERE building_key = $1`;
  const biDanh = {};
  for (const [loai, mau] of [["bld", "^bld_"], ["stk", "^stk_"], ["unt", "^unt_"], ["node", "^node:"]]) {
    const r = (await c.query(`SELECT object_key FROM registry_aliases WHERE object_key ~ $2 AND object_key NOT IN (${vatLoai}) ORDER BY id LIMIT 1`,
      [se.building_key, mau])).rows[0];
    biDanh[loai] = r?.object_key;
    if (!biDanh[loai]) {
      const k = loai === "node" ? `node:${(await mot(c, "SELECT id FROM asset_nodes ORDER BY id LIMIT 1")).id}` : { bld: thuong.building_key, stk: thuong.stack_key, unt: thuong.unit_key }[loai];
      await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S03')`, [k, `dn4 ${loai} ${hex64().slice(0, 8)}`]);
      biDanh[loai] = k;
    }
  }

  // Bí danh người: bốn loại.
  const pty = {};
  for (const kind of ["ten", "sdt", "sdt_bam", "tai_khoan_nguon"]) {
    pty[kind] = khoa("pty");
    const v = kind === "sdt" ? `+849${String(randomBytes(4).readUInt32BE() % 1e8).padStart(8, "0")}` : kind === "sdt_bam" ? hex64().slice(0, 32) : `dn4 ${kind} ${hex64().slice(0, 10)}`;
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, $2, $3, 'S03')`, [pty[kind], kind, v]);
  }

  // Thẻ luật, dòng nối S06/S09 (project_links) và S08 (s08_project_links) × noi/chua_noi.
  const e = entries.find((x) => x.realName.trim().length >= 4 && !x.wholeOnly) ?? entries.find((x) => x.realName.trim().length >= 4);
  if (!e) throw new Error("danh-ba-fixture: sổ tên nguồn của lượt rỗng");
  const theLuat = (await c.query(
    `INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ('S06', $1, $2, 1, 'dn4-test') RETURNING id`,
    [`căn cứ ${e.realName} trang dự án`, hex64()])).rows[0].id;
  const nut = (await mot(c, "SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 1", [], "nút dự án")).id;
  const noi = {};
  for (const [src, ma] of [["S06", "s06"], ["S09", "s09"]]) {
    for (const tt of ["noi", "chua_noi"]) {
      const id = `dn4-${ma}-${tt}-${hex64().slice(0, 6)}`;
      const lyDo = tt === "chua_noi" ? (ma === "s06" ? `chưa có nút, xem ${e.realName}` : "chưa có nút") : null;
      await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, ly_do, rule_id) VALUES ($1, $2, $3, $4, $5, $6)`,
        [src, id, tt === "noi" ? nut : null, tt, lyDo, tt === "noi" ? theLuat : null]);
      noi[`${ma}_${tt}`] = id;
    }
  }
  for (const tt of ["noi", "chua_noi"]) {
    const id = `dn4-s08-${tt}-${hex64().slice(0, 6)}`;
    await c.query(`INSERT INTO s08_project_links (project_id, asset_node_id, status, ly_do) VALUES ($1, $2, $3, $4)`,
      [id, tt === "noi" ? nut : null, tt, tt === "chua_noi" ? "chưa có nút" : null]);
    noi[`s08_${tt}`] = id;
  }

  // Token tên nguồn trong bí danh toà thường (AC-2).
  const biDanhTen = (await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S03') RETURNING id`,
    [thuong.building_key, `Toà A ${e.realName}`])).rows[0].id;
  const tokenO = [
    ["registry_aliases", "value", "id", biDanhTen],
    ["project_links", "ly_do", "source_project_id", noi.s06_chua_noi],
    ["project_link_rules", "can_cu", "id", theLuat],
  ];

  return {
    thuong, l4, merged, honHop: { building_key: hh.building_key, unit_can_ho: canHo.unit_key, laL4 },
    seL4: { building_key: se.building_key, unit_key: se.unit_key }, biDanh, pty, noi, theLuat: String(theLuat), tokenO, tokenMa: e.code,
  };
}
