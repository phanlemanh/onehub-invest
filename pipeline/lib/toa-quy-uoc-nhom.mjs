// toa-quy-uoc-nhom.mjs — hồ sơ _acceptance/ghi-suy-ra-tu-quy-uoc-nhom (GCQ2): tin S03 của nhóm có trường toà quy ước đã bật
// nhận toà (UPI) thành phát biểu suy ra; chữ bài thắng; tắt, đổi phiên bản hay thẻ bác/nghỉ thì rút.
// Thiết kế: design.md §3 D2–D7, D10 · Kế hoạch: docs/superpowers/plans/2026-12-02-ghi-suy-ra-tu-quy-uoc-nhom.md Task 2–3.
//
// Phần THUẦN: `toaTuQuyUoc` (quyết ghi/không + lý do). Khớp bí danh dùng đúng `apQuyUoc` của GCQ1 và bộ đọc `docBoDoc` mà lệnh đo
// GCQ1 đã dùng, để giá trị ghi trùng giá trị đã chạy thử. Tên toà (GCQ1 so theo tên danh bạ đã `chuanChu`) đổi ra UPI qua danh bạ
// của các dự án trên thẻ địa chỉ. Khoá nhóm là tầng A: không vào `evidence`, không vào log — mọi chỗ in ra dùng `card_code`.
import { subjectKey, writeAssertions } from "./assert.mjs";
import { khoaNhomThat } from "./eval-labels.mjs";
import { TAT_CA_NGUON as RULE_GHEP_TOA } from "./ghep-tin-danh-muc.mjs";
import { apQuyUoc, chuanChu, LY_DO as LY_DO_GCQ1, mauNguyenCum } from "./quy-uoc-nhom.mjs";
import { testMarker } from "./test-posts.mjs";
import { ASSERTION_FIELD, ASSERTION_METHOD, EVIDENCE_TIER } from "./vocab.generated.mjs";
import { coBang152 } from "../khai-so-nhom.mjs";
import { docBoDoc } from "../scripts/do-quy-uoc-nhom.mjs";

export const RULE_ID = "quy-uoc-nhom-toa";
export const METHOD_VERSION = "quy-uoc-nhom-toa@1";
/** Hỏi-2 (Mạnh duyệt 02/12): ngoài trạng thái `dat` của GCQ1, tỉ lệ điểm n_dung / n_doi phải ≥ 0,95. Hằng DUY NHẤT. */
export const TI_LE_DIEM_TOI_THIEU = 0.95;

/** Lý do của quyết định (một bài). */
export const LY_DO = Object.freeze({
  ghi: "ghi", chuBaiThang: "chu-bai-thang", traiVung: "trai-vung", tatQuyUoc: "tat-quy-uoc", duoi95: "duoi-95", moHo: "mo-ho",
  khongKhop: "khong-khop", ngoaiLe: "ngoai-le", toaNghi: "toa-nghi", ngoaiDuAn: "ngoai-du-an",
});
/** Lý do rút một phát biểu quy ước đang sống. */
export const LY_DO_RUT = Object.freeze({ tatQuyUoc: "tat-quy-uoc", doiPhienBan: "doi-phien-ban", chuBaiThang: "chu-bai-thang" });

const khong = (ly_do) => ({ ghi: false, ly_do });
/** Trường toà bật theo Hỏi-2: trạng thái `dat` của GCQ1 VÀ tỉ lệ điểm ≥ TI_LE_DIEM_TOI_THIEU. */
export const dangBat = (tt) => tt?.trang_thai === "dat" && tt.n_doi > 0 && tt.n_dung / tt.n_doi >= TI_LE_DIEM_TOI_THIEU;

/**
 * Quyết định một bài. Thứ tự xét: tắt (`trang_thai ≠ dat` → tat-quy-uoc; tỉ lệ < 0,95 → duoi-95) → tin đã có toà ghép từ chữ bài
 * (chu-bai-thang) → `apQuyUoc` (ngoại lệ → ngoai-le; bộ đọc đọc toà khác bí danh → chu-bai-thang; không bí danh → khong-khop; bí
 * danh khớp hai toà → mo-ho) → tên toà ra UPI trong các dự án của thẻ (0 → ngoai-du-an, ≥ 2 → mo-ho) → toà nghỉ/gộp (toa-nghi) →
 * tin đã gắn vùng mà toà không thuộc chuỗi vùng (trai-vung) → ghi.
 * @param {{ chu: string, kind?: string|null, coGhepToa?: boolean, vungNode?: string|string[]|null,
 *           boDoc?: { building: string|null, price: string|null, floorBand: string|null, floor?: string|null } }} bai
 *   `coGhepToa`: tin của bài đã có phát biểu toà sống của bốn rule ghép toà; `vungNode`: vùng (id nút) ghép toà đã gắn cho tin;
 *   `boDoc` chỉ cho test — mặc định `docBoDoc(chu)` của GCQ1.
 * @param {{ muc: object, trangThai: { trang_thai: string, n_doi?: number, n_dung?: number }, version: number, content_hash: string }|null} quy
 * @param {{ duAn: string[], upiTheoTen: Map<string, Map<string, { upi: string, status: string, merged_into: string|null,
 *           chuoiVung: (string|number)[] }|{ mo_ho: true }>> }} danhBa  `duAn`: id nút dự án của thẻ (chuỗi)
 * @param {{ _dotBien?: "bo-kiem-ghep-toa"|"bo-kiem-dat"|"bo-kiem-vung"|"bo-kiem-du-an" }} [opts] chỉ cho ca đột biến của test
 * @returns {{ ghi: boolean, upi?: string, viet?: string, ten?: string, ly_do: string }}
 */
export function toaTuQuyUoc(bai, quy, danhBa, { _dotBien } = {}) {
  const tt = quy?.trangThai ?? { trang_thai: "chua_do" };
  if (!quy?.muc) return khong(LY_DO.tatQuyUoc);
  if (_dotBien !== "bo-kiem-dat" && tt.trang_thai !== "dat") return khong(LY_DO.tatQuyUoc);
  if (!(tt.n_doi > 0 && tt.n_dung / tt.n_doi >= TI_LE_DIEM_TOI_THIEU)) return khong(LY_DO.duoi95);
  if (_dotBien !== "bo-kiem-ghep-toa" && bai.coGhepToa) return khong(LY_DO.chuBaiThang);

  const text = String(bai.chu ?? "").normalize("NFC");
  const bd = bai.boDoc ?? docBoDoc(text);
  const kq = apQuyUoc({ chu: text, kind: bai.kind ?? bd.kind ?? null }, bd, quy.muc).building;
  if (kq.ly_do === LY_DO_GCQ1.ngoaiLe) return khong(LY_DO.ngoaiLe);
  if (kq.ly_do === LY_DO_GCQ1.chuBaiThang) return khong(LY_DO.chuBaiThang);
  const doc = bd.building == null ? null : chuanChu(bd.building);
  const khop = (quy.muc.bi_danh_toa ?? [])
    .filter((x) => mauNguyenCum(x.viet).test(text) || (doc != null && chuanChu(x.viet) === doc))
    .sort((a, b) => (a.viet < b.viet ? -1 : a.viet > b.viet ? 1 : 0));
  const toaKhop = [...new Set(khop.map((x) => chuanChu(x.toa)))];
  const ten = kq.gia_tri == null ? null : chuanChu(kq.gia_tri);
  if (ten == null || !toaKhop.includes(ten)) return khong(toaKhop.length >= 2 ? LY_DO.moHo : LY_DO.khongKhop);
  const viet = khop.find((x) => chuanChu(x.toa) === ten).viet;

  const duAnXet = _dotBien === "bo-kiem-du-an" ? [...danhBa.upiTheoTen.keys()] : (danhBa.duAn ?? []).map(String);
  const trung = new Map();
  for (const d of duAnXet) {
    const x = danhBa.upiTheoTen.get(d)?.get(ten);
    if (!x) continue;
    if (x.mo_ho) return khong(LY_DO.moHo);
    trung.set(x.upi, x);
  }
  if (trung.size === 0) return khong(LY_DO.ngoaiDuAn);
  if (trung.size >= 2) return khong(LY_DO.moHo);
  const [toa] = trung.values();
  if (toa.status !== "active" || toa.merged_into != null) return khong(LY_DO.toaNghi);
  const vung = bai.vungNode == null ? [] : [].concat(bai.vungNode).map(String);
  const chuoi = new Set((toa.chuoiVung ?? []).map(String));
  if (_dotBien !== "bo-kiem-vung" && vung.some((v) => !chuoi.has(v))) return khong(LY_DO.traiVung);
  return { ghi: true, upi: toa.upi, viet, ten, ly_do: LY_DO.ghi };
}

// ---------------------------------------------------------------- đọc · ghi · rút (Task 3) ----------------------------------------

const TAG = `JOB WARN [${RULE_ID}]`;

/** DB đã áp 155 chưa: view offer_building có đọc rule quy-uoc-nhom-toa. */
export async function co155(client) {
  const { rows: [r] } = await client.query(
    `SELECT CASE WHEN to_regclass('public.offer_building') IS NULL THEN false
                 ELSE pg_get_viewdef('public.offer_building'::regclass) LIKE '%' || $1 || '%' END AS co`, [RULE_ID]);
  return r.co;
}

/**
 * Danh bạ tên toà → UPI của các dự án: toà (mọi trạng thái, để gọi tên «toa-nghi») có vùng hiệu lực (v_toa_nut_vung) hay vùng gốc
 * thuộc cây của dự án; tên là `registry_aliases` kind `ten` còn sống, so bằng `chuanChu` (cùng cách GCQ1 kiểm toà đích).
 * `chuoiVung` = vùng hiệu lực và mọi nút tổ tiên (để xét «toà trong vùng đã gắn»). Một tên trỏ hai toà trong một dự án → `{ mo_ho }`.
 * @returns {Promise<Map<string, Map<string, object>>>}
 */
export async function docDanhBa(client, duAn) {
  const ra = new Map(duAn.map((d) => [String(d), new Map()]));
  if (!duAn.length) return ra;
  const { rows } = await client.query(
    `WITH RECURSIVE goc AS (SELECT region_node_id AS id FROM v_toa_nut_vung UNION SELECT region_node_id_goc FROM v_toa_nut_vung),
     to_tien AS (
       SELECT n.id AS node_id, n.id AS cur_id, n.parent_id, 0 AS sau FROM asset_nodes n JOIN goc USING (id)
       UNION ALL
       SELECT t.node_id, n.id, n.parent_id, t.sau + 1 FROM to_tien t JOIN asset_nodes n ON n.id = t.parent_id WHERE t.sau < 16),
     chuoi AS (SELECT node_id, array_agg(cur_id) AS ds FROM to_tien GROUP BY node_id)
     SELECT b.upi, b.status, b.merged_into, ce.ds::text[] AS chuoi, (ce.ds || cg.ds)::text[] AS thuoc,
            array_agg(DISTINCT a.value) AS ten
       FROM buildings b
       JOIN v_toa_nut_vung v USING (building_key)
       JOIN chuoi ce ON ce.node_id = v.region_node_id
       JOIN chuoi cg ON cg.node_id = v.region_node_id_goc
       JOIN registry_aliases a ON a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
      WHERE (ce.ds || cg.ds) && $1::bigint[]
      GROUP BY b.upi, b.status, b.merged_into, ce.ds, cg.ds`, [duAn.map(String)]);
  for (const r of rows) {
    const toa = { upi: r.upi, status: r.status, merged_into: r.merged_into, chuoiVung: r.chuoi };
    for (const d of new Set(r.thuoc)) {
      const m = ra.get(d);
      if (!m) continue;
      for (const t of r.ten) {
        const k = chuanChu(t);
        const cu = m.get(k);
        m.set(k, cu && (cu.mo_ho || cu.upi !== toa.upi) ? { mo_ho: true } : toa);
      }
    }
  }
  return ra;
}

/**
 * Đầu vào của bước (chỉ đọc). Khoá nhóm chỉ nằm trong bộ nhớ để nối bài → thẻ (`khoaCuaThe` chỉ dùng cho ca đột biến của test) —
 * không bao giờ vào dòng ghi hay log.
 * @returns {Promise<{ quyUoc: Map<string, { muc, version, content_hash, trangThai, theSong }>, bai: object[],
 *   danhBa: Map<string, Map<string, object>>, duAnThe: Map<string, string[]>, khoaCuaThe: Map<string, string> }>}
 */
export async function docDauVao(client) {
  const { rows: the } = await client.query(
    `SELECT card_code, group_key, project_node_ids::text[] AS du_an FROM group_address_cards
      WHERE status = 'da_duyet' AND retired_at IS NULL`);
  const theTheoKhoa = new Map(the.map((r) => [khoaNhomThat(r.group_key), r.card_code]));
  const duAnThe = new Map(the.map((r) => [r.card_code, r.du_an ?? []]));
  const khoaCuaThe = new Map(the.map((r) => [r.card_code, r.group_key]));

  const { rows: qu } = await client.query(
    `SELECT DISTINCT ON (g.card_code) g.card_code, g.version, g.content, g.content_hash,
            coalesce(s.trang_thai, 'chua_do') AS trang_thai, coalesce(s.n_doi, 0) AS n_doi, coalesce(s.n_dung, 0) AS n_dung
       FROM group_writing_conventions g
       LEFT JOIN group_writing_convention_status s ON s.card_code = g.card_code AND s.version = g.version AND s.truong = 'building'
      ORDER BY g.card_code, g.version DESC`);
  const quyUoc = new Map(qu.map((r) => [r.card_code, {
    muc: r.content, version: r.version, content_hash: r.content_hash, theSong: duAnThe.has(r.card_code),
    trangThai: { trang_thai: r.trang_thai, n_doi: r.n_doi, n_dung: r.n_dung },
  }]));
  const theCoQuyUoc = new Set([...quyUoc.keys()].filter((cc) => duAnThe.has(cc)));
  const danhBa = await docDanhBa(client, [...new Set([...theCoQuyUoc].flatMap((cc) => duAnThe.get(cc)))]);
  if (!theCoQuyUoc.size) return { quyUoc, bai: [], danhBa, duAnThe, khoaCuaThe };

  // Bài của tin S03 căn hộ đang rao; giữ tin có ít nhất một bài thuộc thẻ có quy ước.
  const { rows: tinBai } = await client.query(
    `SELECT o.offer_id, p.post_id FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
      WHERE o.source = 'S03' AND o.property_type = 'apartment'`);
  const ids = [...new Set(tinBai.map((r) => r.post_id))];
  const { rows: posts } = ids.length ? await client.query(
    `SELECT DISTINCT ON (post_id) post_id, snapshot_id, agent_id, text, group_name, conversation_id FROM stg_zalo_posts
      WHERE post_id = ANY ($1) ORDER BY post_id, captured_at DESC`, [ids]) : { rows: [] };
  const theCuaBai = new Map();
  const chuCuaBai = new Map();
  for (const p of posts) {
    if (testMarker(p) || p.conversation_id == null) continue;
    const cc = theTheoKhoa.get(khoaNhomThat(p.conversation_id));
    if (cc && theCoQuyUoc.has(cc)) { theCuaBai.set(p.post_id, cc); chuCuaBai.set(p.post_id, p.text ?? ""); }
  }
  const tinGiu = new Set(tinBai.filter((r) => theCuaBai.has(r.post_id)).map((r) => r.offer_id));
  const baiTin = tinBai.filter((r) => tinGiu.has(r.offer_id));

  // Phát biểu ghép toà sống trên mọi bài của tin giữ: toà → tin đã có toà từ chữ bài; vùng → vùng đã gắn của tin.
  const { rows: ghep } = baiTin.length ? await client.query(
    `SELECT split_part(subject_key, ':', 2) AS post_id, field, value FROM field_assertions
      WHERE retracted_at IS NULL AND rule_id = ANY ($2::text[]) AND subject_key = ANY ($1::text[])`,
    // Bốn rule ghép toà chỉ ghi hai field: toà (UPI) và vùng (nút) — lọc theo rule là đủ.
    [baiTin.map((r) => subjectKey("S03", r.post_id)), [...RULE_GHEP_TOA]]) : { rows: [] };
  const tinCuaBai = new Map(baiTin.map((r) => [r.post_id, r.offer_id]));
  const coToa = new Set(), vung = new Map();
  for (const g of ghep) {
    const t = tinCuaBai.get(g.post_id);
    if (g.field === ASSERTION_FIELD.universal_property_id) coToa.add(t);
    else vung.set(t, [...new Set([...(vung.get(t) ?? []), g.value])]);
  }
  const bai = baiTin.filter((r) => theCuaBai.has(r.post_id)).map((r) => ({
    post_id: r.post_id, offer_id: r.offer_id, card_code: theCuaBai.get(r.post_id), chu: chuCuaBai.get(r.post_id),
    coGhepToa: coToa.has(r.offer_id), vungNode: vung.get(r.offer_id) ?? null,
  }));
  return { quyUoc, bai, danhBa, duAnThe, khoaCuaThe };
}

/**
 * Dòng muốn có + lý do rút cho từng dòng sống, từ đầu vào. Hàm thuần.
 * Mức tin: các bài ghi của cùng một tin ra hai UPI khác nhau → không ghi bài nào (`mo-ho`), để view không ra xung đột.
 * @param {{ _dotBien?: "cay-khoa-nhom" }} [opts] chỉ cho ca đối chứng của itest (cấy khoá nhóm vào evidence)
 */
export function tinhDong(vao, { _dotBien } = {}) {
  const quyetDinh = new Map();
  const dem = { the_bat: 0, bai: vao.bai.length, ghi: 0, ly_do: {} };
  for (const q of vao.quyUoc.values()) if (q.theSong && dangBat(q.trangThai)) dem.the_bat++;
  for (const b of vao.bai) {
    const q = vao.quyUoc.get(b.card_code);
    const d = q?.theSong
      ? toaTuQuyUoc(b, q, { duAn: vao.duAnThe.get(b.card_code) ?? [], upiTheoTen: vao.danhBa })
      : khong(LY_DO.tatQuyUoc);
    quyetDinh.set(b.post_id, { ...d, card_code: b.card_code, offer_id: b.offer_id });
  }
  const upiTin = new Map();
  for (const d of quyetDinh.values()) if (d.ghi) upiTin.set(d.offer_id, new Set([...(upiTin.get(d.offer_id) ?? []), d.upi]));
  for (const [p, d] of quyetDinh) {
    if (d.ghi && upiTin.get(d.offer_id).size > 1) quyetDinh.set(p, { ...khong(LY_DO.moHo), card_code: d.card_code, offer_id: d.offer_id });
  }
  const dong = [];
  for (const [post_id, d] of quyetDinh) {
    dem.ly_do[d.ly_do] = (dem.ly_do[d.ly_do] ?? 0) + 1;
    if (!d.ghi) continue;
    dem.ghi++;
    const q = vao.quyUoc.get(d.card_code);
    const evidence = { the: d.card_code, version: q.version, content_hash: q.content_hash, viet: d.viet };
    if (_dotBien === "cay-khoa-nhom") evidence.nhom = vao.khoaCuaThe.get(d.card_code);
    dong.push({
      subject_key: subjectKey("S03", post_id), field: ASSERTION_FIELD.universal_property_id, value: d.upi,
      evidence_tier: EVIDENCE_TIER.inferred, method: ASSERTION_METHOD.e1_rule, method_version: METHOD_VERSION, rule_id: RULE_ID, evidence,
    });
  }
  /** Lý do rút một dòng sống không còn muốn. */
  const lyDoRut = (row) => {
    const q = vao.quyUoc.get(row.evidence?.the);
    if (!q?.theSong) return LY_DO_RUT.tatQuyUoc;
    if (Number(row.evidence?.version) !== q.version) return LY_DO_RUT.doiPhienBan;
    const d = quyetDinh.get(String(row.subject_key).split(":")[1]);
    if (d && (d.ly_do === LY_DO.chuBaiThang || d.ly_do === LY_DO.traiVung)) return LY_DO_RUT.chuBaiThang;
    return LY_DO_RUT.tatQuyUoc;
  };
  return { dong, lyDoRut, quyetDinh, dem };
}

/** JSON có khoá sắp xếp, để so evidence đọc từ jsonb với evidence vừa tính (khuôn ghiGan của PL20). */
const chuanJson = (x) => (Array.isArray(x) ? x.map(chuanJson)
  : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => [k, chuanJson(x[k])])) : x);
const khoaDong = (d) => JSON.stringify([d.subject_key, d.field, String(d.value), d.method, d.rule_id, chuanJson(d.evidence ?? {})]);

/**
 * Đưa dòng sống của rule `quy-uoc-nhom-toa` về đúng `dong`: rút dòng không còn muốn (lý do theo `lyDoRut`), chèn dòng mới, trong
 * một giao dịch có khoá tư vấn `quy-uoc-nhom-toa` và trần 60 giây (khuôn ghiGan). Lượt khác giữ khoá → bỏ lượt, không rút gì.
 * Chỉ ghi field `universal_property_id` của đúng rule này.
 * @param {{ lyDoRut?: (row) => string, trongGiaoDich?: boolean, _dotBien?: "khong-rut-khi-tat" }} [opts]
 *   `trongGiaoDich`: chạy trong SAVEPOINT của giao dịch người gọi (itest); `_dotBien` chỉ cho ca đột biến của itest.
 * @returns {Promise<{ chen: number, rut: number, rut_theo: Record<string, number>, bo_luot?: boolean }>}
 */
export async function ghiToaQuyUoc(client, dong, { lyDoRut = () => LY_DO_RUT.tatQuyUoc, trongGiaoDich = false, _dotBien } = {}) {
  if (dong.some((d) => d.rule_id !== RULE_ID || d.field !== ASSERTION_FIELD.universal_property_id)) {
    throw new Error(`ghiToaQuyUoc: chỉ ghi field universal_property_id rule ${RULE_ID}`);
  }
  const [mo, xong, lui] = trongGiaoDich
    ? ["SAVEPOINT toa_quy_uoc", "RELEASE SAVEPOINT toa_quy_uoc", "ROLLBACK TO SAVEPOINT toa_quy_uoc"]
    : ["BEGIN", "COMMIT", "ROLLBACK"];
  await client.query(mo);
  try {
    if (!trongGiaoDich) await client.query("SET LOCAL statement_timeout = '60s'");
    const { rows: [{ duoc }] } = await client.query(`SELECT pg_try_advisory_xact_lock(hashtext($1)) AS duoc`, [RULE_ID]);
    if (!duoc) {
      await client.query(lui);
      return { chen: 0, rut: 0, rut_theo: {}, bo_luot: true };
    }
    const { rows: song } = await client.query(
      `SELECT id, subject_key, field, value, method, rule_id, evidence FROM field_assertions WHERE retracted_at IS NULL AND rule_id = $1`,
      [RULE_ID]);
    const muon = new Map(dong.map((d) => [khoaDong(d), d]));
    const daCo = new Set();
    const rutTheo = new Map();
    for (const d of song) {
      const k = khoaDong(d);
      if (muon.has(k) && !daCo.has(k)) { daCo.add(k); continue; }
      const lyDo = lyDoRut(d);
      if (_dotBien === "khong-rut-khi-tat" && lyDo === LY_DO_RUT.tatQuyUoc) continue;
      rutTheo.set(lyDo, [...(rutTheo.get(lyDo) ?? []), d.id]);
    }
    for (const [lyDo, ids] of rutTheo) {
      await client.query(
        `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = $2 WHERE id = ANY ($1::bigint[]) AND rule_id = $3`,
        [ids, lyDo, RULE_ID]);
    }
    const { inserted } = await writeAssertions(client, [...muon].filter(([k]) => !daCo.has(k)).map(([, d]) => d));
    await client.query(xong);
    const rut_theo = Object.fromEntries([...rutTheo].map(([k, v]) => [k, v.length]));
    return { chen: inserted, rut: Object.values(rut_theo).reduce((a, b) => a + b, 0), rut_theo };
  } catch (e) {
    await client.query(lui).catch(() => {});
    throw e;
  }
}

/**
 * Bước trong lượt nạp S03, chạy SAU bước ghép toà PL20. Không bao giờ ném: lỗi thành đúng một dòng `JOB WARN [quy-uoc-nhom-toa]`.
 * Thiếu 152 hay 155 → đúng một dòng «bỏ qua» có lý do. Bảng 152 còn trường toà bật mà bộ đọc thấy 0 quy ước bật → nghi đọc lỗi, giữ
 * nguyên dữ liệu (không rút trọn) — Review Focus 5.
 * @param {{ log?: (s: string) => void, out?: (s: string) => void, trongGiaoDich?: boolean,
 *           _docDauVao?: (client) => Promise<object>, _dotBien?: string }} [opts] `_docDauVao`, `_dotBien` chỉ cho itest
 * @returns {Promise<object|undefined>} kết quả ghi (cho itest), undefined khi bỏ qua hay lỗi
 */
export async function buocToaQuyUoc(client, { log = console.warn, out = console.log, trongGiaoDich = false, _docDauVao = docDauVao, _dotBien } = {}) {
  try {
    if (!(await coBang152(client))) return void log(`${RULE_ID}: bỏ qua — chưa áp migration 152 (bảng quy ước GCQ1)`);
    if (!(await co155(client))) return void log(`${RULE_ID}: bỏ qua — chưa áp migration 155 (offer_building chưa nhận quy ước)`);
    const vao = await _docDauVao(client);
    const soDatDoc = [...vao.quyUoc.values()].filter((q) => q.trangThai.trang_thai === "dat").length;
    const { rows: [{ n }] } = await client.query(`SELECT count(*)::int AS n FROM v_quy_uoc_dang_bat WHERE truong = 'building'`);
    if (n > 0 && soDatDoc === 0) {
      return void log(`${TAG} bảng 152 có ${n} trường toà bật mà bộ đọc thấy 0 — nghi đọc lỗi, giữ nguyên dữ liệu`);
    }
    const { dong, lyDoRut, dem } = tinhDong(vao, { _dotBien: _dotBien === "cay-khoa-nhom" ? _dotBien : undefined });
    const r = await ghiToaQuyUoc(client, dong, {
      lyDoRut, trongGiaoDich, _dotBien: _dotBien === "khong-rut-khi-tat" ? _dotBien : undefined,
    });
    if (r.bo_luot) return void log(`${TAG} lượt khác đang ghi, bỏ lượt này`);
    out(`${RULE_ID}: ${dem.the_bat} thẻ bật toà · ${dem.ghi}/${dem.bai} bài ghi · chèn ${r.chen} · rút ${r.rut} `
      + `${JSON.stringify(r.rut_theo)} · lý do ${JSON.stringify(dem.ly_do)}`);
    return { ...r, dem };
  } catch (e) {
    log(`${TAG} ${e.message}`);
    return undefined;
  }
}
