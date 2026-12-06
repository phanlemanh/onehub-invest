// s09-can-dung.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: bước căn cao tầng S09 của lệnh dựng danh bạ vật thể
// (pipeline/danh-ba-vat-the.mjs), chạy SAU bước S16 trong cùng giao dịch và khoá cố vấn (S16 thắng cấu trúc, kế hoạch Task 3).
// Thiết kế docs/superpowers/specs/2026-11-18-nap-s09-can-cao-tang-vao-danh-ba-design.md §5; lời Hỏi-2, Hỏi-3, Hỏi-5 (Mạnh duyệt 26/11).
//   - toà chỉ vào khi có bí danh DA42 `danh-ba-toa/<uuid>` và đã thu trọn mọi tầng gói 1; không thì đếm, không ghi gì;
//   - căn khớp căn có sẵn cùng toà, tầng, số căn (trục S16/S08/S09 của toà, bỏ số 0 đầu), hay căn không trục cùng mã chuẩn hoá →
//     bí danh S09 `danh-ba-can/<uuid căn>`; khớp hai → chờ thẻ;
//   - không khớp ở toà có căn nguồn khác → chờ thẻ, MỘT thẻ mỗi toà (`data_quality`, evidence chỉ khoá vật thể + số đếm); toà chỉ có S09 → đúc trục
//     và căn `mot_loi_khai`; tầng ngoài khuôn → căn không trục.
// Không đúc toà, không xoá, không gộp căn có sẵn. Không chứa tên nguồn hay tên miền thật; không in mã căn, tên toà.
import { chuanHoaTenToa, moiKhoa } from "./danh-ba-vat-the.mjs";
import { khoaMa } from "./s16-danh-muc.mjs";
import { MA_TOA, NGUON_S09 } from "./s09-danh-ba-can.mjs";
import { docDauVaoCan, tachMaCanS09 } from "./s09-can-cao-tang.mjs";

/** Bí danh ma_nguon của căn và trục cao tầng S09 (namespace riêng, chỉ mục duy nhất source+kind+value). */
export const MA_CAN = (canId) => `danh-ba-can/${canId}`;
export const MA_TRUC = (toaId, so) => `danh-ba-truc/${toaId}/${so}`;
/** Mã thẻ căn lệch: một thẻ mỗi toà (Hỏi-2). */
export const TIEN_TO_THE_CAN_LECH = "s09-can-lech:";
export const THE_CAN_LECH = (toaId) => `${TIEN_TO_THE_CAN_LECH}${toaId}`;
export const TIER = "mot_loi_khai"; // Hỏi-3: bậc thấp nhất cho trục và căn đúc mới

/** Bảy phần của AC-10, theo thứ tự xếp (mỗi căn vào đúng một phần). `da_co` = căn đã có bí danh S09 từ lượt trước. */
export const PHAN = Object.freeze(["ma_hong", "toa_chua_noi", "toa_chua_tron", "trung_khoa", "bi_danh", "duc_moi", "cho_the"]);

const bo0 = (s) => String(s ?? "").trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");
const soTruc = (giaTri) => bo0(String(giaTri).split("/").pop());
const duoiMa = (giaTri) => khoaMa(String(giaTri).slice(String(giaTri).indexOf("/") + 1));

/**
 * Xếp căn của MỘT toà (thuần). `co` = trạng thái danh bạ của toà, null khi toà chưa nối.
 * @param {{tron:boolean, can:Array<{canId:string, code:string, tach:any, trung:boolean}>}} toa
 * @param {null | { bk:string, coNguonKhac:boolean, truc:Map<string,string>, theoKhoa:Map<string,Array<{u:string,s09:string|null}>>,
 *   khongTruc:Map<string,Array<{u:string,s09:string|null}>>, daCo:Map<string,string> }} co
 * @returns {Array<{canId:string, phan:string, unitKey?:string, loai?:string, tach?:any}>}
 */
export function xepCan(toa, co) {
  return toa.can.map((x) => {
    if (!x.tach.ok) return { canId: x.canId, phan: "ma_hong" };
    if (!co) return { canId: x.canId, phan: "toa_chua_noi" };
    if (!toa.tron) return { canId: x.canId, phan: "toa_chua_tron" };
    if (co.daCo.has(x.canId)) {
      // AC-8: S16 đến sau toà chỉ có S09 — căn S09 đã đúc mà S16 không khớp vẫn ở yên, lên thẻ của toà (không đổi dữ liệu).
      const u = co.daCo.get(x.canId);
      return { canId: x.canId, phan: "da_co", unitKey: u, loai: co.coNguonKhac && co.chiS09?.has(u) ? "chi_s09_con_lai" : undefined };
    }
    if (x.trung) return { canId: x.canId, phan: "trung_khoa" };
    const { tang, so } = x.tach;
    const ung = /* DOT-BIEN:bo-tim-co-san */ [...(co.theoKhoa.get(`${tang}|${so}`) ?? []), ...(co.khongTruc.get(khoaMa(x.code)) ?? [])];
    const khac = [...new Set(ung.filter((v) => v.s09 === null))];
    // căn có sẵn đã mang bí danh S09 của căn khác cùng khoá → trùng khoá (căn trước giữ chỗ, Hỏi-5)
    if (khac.length === 0 && ung.length > 0) return { canId: x.canId, phan: "trung_khoa" };
    if (khac.length === 1) { khac[0].s09 = x.canId; return { canId: x.canId, phan: "bi_danh", unitKey: khac[0].u }; }
    if (khac.length > 1) return { canId: x.canId, phan: "cho_the", loai: "khop_nhieu" };
    if (/* DOT-BIEN:duc-khi-khong-khop */ co.coNguonKhac) {
      const loai = x.tach.ngoaiKhuon ? "tang_ngoai_khuon" : co.truc.has(so) ? "lech_tang" : "khong_co";
      return { canId: x.canId, phan: "cho_the", loai };
    }
    return { canId: x.canId, phan: "duc_moi", tach: x.tach, code: x.code };
  });
}

/**
 * Trạng thái danh bạ của các toà S09 đã có bí danh DA42. Chỉ đọc.
 * @param {import("pg").Client} c
 * @param {Map<string, {can: Array<{canId:string, code:string}>}>} toa đầu vào của bước căn (docDauVaoCan) — cho mã của căn S09 đã đặt
 */
export async function docCoSan(c, toa) {
  // Căn không trục chỉ có S09 không mang mã nguồn khác: mã lấy từ đầu vào, để lượt sau vẫn thấy căn ấy trong bảng khoá (AC-8, vòng 2 t6).
  const maS09 = new Map();
  for (const t of toa.values()) for (const x of t.can) maS09.set(x.canId, x.code);
  const { rows: bd } = await c.query(
    `SELECT substring(a.value FROM 13) AS toa_id, a.object_key AS bk FROM registry_aliases a JOIN buildings b ON b.building_key = a.object_key
      WHERE a.retired_at IS NULL AND a.source = $1 AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-toa/%' AND b.status = 'active'`, [NGUON_S09]);
  const bks = bd.map((r) => r.bk);
  const { rows: us } = await c.query(
    `SELECT u.unit_key, u.building_key, u.floor, u.stack_key,
            array_agg(a.value) FILTER (WHERE a.kind = 'ma_nguon' AND a.source <> $2) AS ma_khac,
            max(a.value) FILTER (WHERE a.kind = 'ma_nguon' AND a.source = $2 AND a.value LIKE 'danh-ba-can/%') AS ma_s09,
            bool_or(a.kind = 'ma_nguon' AND a.source <> $2) AS co_khac
       FROM units u LEFT JOIN registry_aliases a ON a.object_key = u.unit_key AND a.retired_at IS NULL
      WHERE u.status = 'active' AND u.building_key = ANY($1) GROUP BY 1, 2, 3, 4`, [bks, NGUON_S09]);
  const { rows: ss } = await c.query(
    `SELECT s.stack_key, s.building_key, array_agg(a.value) AS ma FROM stacks s
       JOIN registry_aliases a ON a.object_key = s.stack_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
      WHERE s.status = 'active' AND s.building_key = ANY($1) GROUP BY 1, 2`, [bks]);
  // Một toà danh bạ có thể mang nhiều mã toà S09 (DB máy thu 01/12: một toà, hai mã, 464 căn). Trạng thái đánh theo bk, mọi mã của toà
  // trỏ chung một trạng thái — căn của mọi mã khớp vào cùng toà (GS phán 01/12; trước đây mã sau đè mã trước, căn của mã kia rơi «toà
  // chưa nối»). Hai căn S09 khác mã toà cùng tầng/số: căn đúc trước giữ chỗ, căn sau đi phần «trùng khoá» (S4-r1, xem nhánh duc_moi).
  const theoBk = new Map();
  for (const r of bd) if (!theoBk.has(r.bk)) theoBk.set(r.bk, { bk: r.bk, coNguonKhac: false, truc: new Map(), theoKhoa: new Map(),
    khongTruc: new Map(), daCo: new Map(), chiS09: new Set() });
  const soCuaTruc = new Map();
  for (const s of ss) {
    const t = theoBk.get(s.building_key);
    const sos = new Set(s.ma.map(soTruc));
    soCuaTruc.set(s.stack_key, sos);
    for (const so of sos) if (!t.truc.has(so)) t.truc.set(so, s.stack_key);
  }
  const them = (m, k, v) => m.set(k, [...(m.get(k) ?? []), v]);
  for (const u of us) {
    const t = theoBk.get(u.building_key);
    if (u.co_khac) t.coNguonKhac = true;
    const s09 = u.ma_s09 ? u.ma_s09.slice("danh-ba-can/".length) : null;
    if (s09) { t.daCo.set(s09, u.unit_key); if (!u.co_khac) t.chiS09.add(u.unit_key); }
    const v = { u: u.unit_key, s09 };
    if (u.stack_key && u.floor != null) for (const so of soCuaTruc.get(u.stack_key) ?? []) them(t.theoKhoa, `${bo0(u.floor)}|${so}`, v);
    else {
      const ma = (u.ma_khac ?? []).map(duoiMa);
      if (/* DOT-BIEN:bo-nap-khong-truc */ s09 && maS09.has(s09)) ma.push(khoaMa(maS09.get(s09)));
      for (const m of new Set(ma)) them(t.khongTruc, m, v);
    }
  }
  return new Map(bd.map((r) => [r.toa_id, theoBk.get(r.bk)]));
}

/**
 * AC-8 (thứ tự nguồn): căn chỉ mang bí danh S09 cao tầng của các toà — để bước S16 đến sau khớp thành bí danh thay vì đúc căn thứ
 * hai. Khoá như bước S09: `tầng|số` (căn có trục) và mã căn S09 chuẩn hoá (cho căn không trục của S16). Chỉ đọc.
 * @param {import("pg").Client} c @param {string[]} bks
 * Căn đã khớp phải gỡ bằng `go(unit_key)`: gỡ CẢ khoá lẫn mã của nó, không thì căn S16 sau khớp lại căn ấy qua mục còn sót (vòng 2 t10).
 * @returns {Promise<Map<string, {theoKhoa: Map<string,string>, theoMa: Map<string,string>, go: (u:string)=>void}>>}
 */
function bangChiS09() {
  const t = { theoKhoa: new Map(), theoMa: new Map(),
    go(u) { for (const m of [t.theoKhoa, t.theoMa]) for (const [k, v] of m) if (v === u) m.delete(k); } };
  return t;
}
export async function canChiS09TheoToa(c, bks) {
  const ra = new Map();
  if (!bks.length || !(await c.query("SELECT to_regclass('public.v_s09_db_can_cao_tang') AS t")).rows[0].t) return ra;
  const { rows } = await c.query(
    `SELECT u.unit_key, u.building_key, v.ma, v.tang_ten FROM units u
       JOIN registry_aliases a ON a.object_key = u.unit_key AND a.retired_at IS NULL AND a.source = $2 AND a.kind = 'ma_nguon'
                              AND a.value LIKE 'danh-ba-can/%'
       JOIN v_s09_db_can_cao_tang v ON v.can_id = substring(a.value FROM 13)
      WHERE u.status = 'active' AND u.building_key = ANY($1)
        AND NOT EXISTS (SELECT 1 FROM registry_aliases o WHERE o.object_key = u.unit_key AND o.retired_at IS NULL AND o.kind = 'ma_nguon'
                          AND o.source <> $2)`, [bks, NGUON_S09]);
  for (const r of rows) {
    const x = tachMaCanS09(r.ma, { tangItem: r.tang_ten });
    if (!x.ok) continue;
    let t = ra.get(r.building_key);
    if (!t) ra.set(r.building_key, (t = bangChiS09()));
    if (!x.ngoaiKhuon) t.theoKhoa.set(`${x.tang}|${x.so}`, r.unit_key);
    t.theoMa.set(khoaMa(r.ma), r.unit_key);
  }
  return ra;
}
export const boSo0 = bo0;

/**
 * AC-8 (thứ tự nguồn, vòng 2 t15): toà, trục, căn chỉ có S09 theo khu — đầu vào s09TheoKhu của keHoachDung, để S08 đến sau dùng lại thay
 * vì đúc toà và căn thứ hai. Toà: có bí danh S09 gói 1, chưa mang mã S08 hay S16, tên chuẩn hoá là duy nhất trong khu. Không đọc view căn.
 * @param {import("pg").Client} c @param {number[]} khuIds
 * @returns {Promise<Map<number, {toa: Map<string,string>, truc: Map<string,string>, can: Map<string,string>}>>}
 */
export async function napS09TheoKhu(c, khuIds) {
  const ra = new Map();
  const { rows: toa } = await c.query(
    `SELECT b.building_key, COALESCE(CASE WHEN n.node_type = 'project' THEN n.id END, CASE WHEN p.node_type = 'project' THEN p.id END, p.parent_id)::int AS khu,
            bool_or(a.kind = 'ma_nguon' AND a.source <> $1) AS co_khac,
            array_remove(array_agg(DISTINCT a.value) FILTER (WHERE a.kind = 'ten'), NULL) AS ten
       FROM buildings b JOIN asset_nodes n ON n.id = b.region_node_id LEFT JOIN asset_nodes p ON p.id = n.parent_id
       JOIN registry_aliases a ON a.object_key = b.building_key AND a.retired_at IS NULL
      WHERE b.status = 'active'
      GROUP BY 1, 2 HAVING bool_or(a.source = $1 AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-toa/%') ORDER BY 1`, [NGUON_S09]);
  const trung = new Set();
  const khuCua = new Map();
  for (const r of toa) {
    if (!khuIds.includes(r.khu)) continue;
    const m = ra.get(r.khu) ?? { toa: new Map(), truc: new Map(), can: new Map() };
    ra.set(r.khu, m);
    khuCua.set(r.building_key, r.khu);
    if (r.co_khac) continue;
    for (const ten of new Set((r.ten ?? []).map(chuanHoaTenToa))) {
      if (m.toa.has(ten)) trung.add(`${r.khu}|${ten}`);
      m.toa.set(ten, r.building_key);
    }
  }
  for (const k of trung) { const i = k.indexOf("|"); ra.get(Number(k.slice(0, i))).toa.delete(k.slice(i + 1)); }
  const bks = [...khuCua.keys()];
  if (!bks.length) return ra;
  const { rows: ss } = await c.query(
    `SELECT s.stack_key, s.building_key, a.value FROM stacks s JOIN registry_aliases a ON a.object_key = s.stack_key AND a.retired_at IS NULL
        AND a.source = $2 AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-truc/%'
      WHERE s.status = 'active' AND s.building_key = ANY($1) ORDER BY a.value`, [bks, NGUON_S09]);
  const soCua = new Map();
  for (const s of ss) {
    const m = ra.get(khuCua.get(s.building_key));
    const so = soTruc(s.value);
    soCua.set(s.stack_key, so);
    if (!m.truc.has(`${s.building_key}|${so}`)) m.truc.set(`${s.building_key}|${so}`, s.stack_key);
  }
  const { rows: us } = await c.query(
    `SELECT u.unit_key, u.building_key, u.stack_key, u.floor FROM units u
      WHERE u.status = 'active' AND u.building_key = ANY($1) AND u.stack_key IS NOT NULL AND u.floor IS NOT NULL
        AND EXISTS (SELECT 1 FROM registry_aliases a WHERE a.object_key = u.unit_key AND a.retired_at IS NULL AND a.source = $2 AND a.kind = 'ma_nguon')
        AND NOT EXISTS (SELECT 1 FROM registry_aliases o WHERE o.object_key = u.unit_key AND o.retired_at IS NULL AND o.source <> $2 AND o.kind = 'ma_nguon')
      ORDER BY u.unit_key`, [bks, NGUON_S09]);
  for (const u of us) {
    if (!soCua.has(u.stack_key)) continue;
    const k = `${u.building_key}|${bo0(u.floor)}|${soCua.get(u.stack_key)}`;
    const m = ra.get(khuCua.get(u.building_key)).can;
    if (!m.has(k)) m.set(k, u.unit_key);
  }
  return ra;
}

/** Số lệch theo loại trên thẻ (evidence chỉ khoá vật thể + số đếm). */
const soThe = (l) => ({ so_lech_tang: l.lech_tang, so_khong_co: l.khong_co, so_khop_nhieu: l.khop_nhieu,
  so_tang_ngoai_khuon: l.tang_ngoai_khuon, so_chi_s09_con_lai: l.chi_s09_con_lai });

/**
 * Thẻ căn lệch của một toà (GS phán 03/12, lối B): loại `data_quality` như thẻ Người (HD17) — thẻ Ghép căn đang chờ bị đóng băng (V7)
 * nên người không thấy. Chưa có thẻ (mọi trạng thái) → thêm; thẻ đang chờ → số theo lượt này; thẻ đã quyết → giữ nguyên (vòng 2 t8).
 * @returns {Promise<{moi:number, capNhat:number}>}
 */
export async function ghiTheCanLech(c, itemId, evidence) {
  const ev = JSON.stringify(evidence);
  const moi = (await c.query(
    `INSERT INTO review_queue (item_type, item_id, title, evidence)
     SELECT /* DOT-BIEN:loai-the */ 'data_quality', $1, 'S09: căn cao tầng không khớp căn có sẵn của toà', $2::jsonb
      WHERE NOT EXISTS (SELECT 1 FROM review_queue WHERE item_type = 'data_quality' AND item_id = $1)`, [itemId, ev])).rowCount;
  if (moi) return { moi, capNhat: 0 };
  const capNhat = /* DOT-BIEN:bo-cap-nhat-the */ (await c.query(
    `UPDATE review_queue SET evidence = $2::jsonb
      WHERE item_type = 'data_quality' AND item_id = $1 AND status = 'pending' AND evidence IS DISTINCT FROM $2::jsonb`, [itemId, ev])).rowCount;
  return { moi: 0, capNhat };
}

/** Thẻ đang chờ của toà không còn căn lệch → số về 0 (thẻ vẫn chờ người, không tự đóng). */
async function veKhongTheHetLech(c, conLech) {
  const khong = JSON.stringify(soThe({ lech_tang: 0, khong_co: 0, khop_nhieu: 0, tang_ngoai_khuon: 0, chi_s09_con_lai: 0 }));
  return (await c.query(
    `UPDATE review_queue SET evidence = evidence || $3::jsonb
      WHERE item_type = 'data_quality' AND status = 'pending' AND item_id LIKE $1 || '%' AND NOT (item_id = ANY($2::text[]))
        AND NOT (evidence @> $3::jsonb)`, [TIEN_TO_THE_CAN_LECH, conLech, khong])).rowCount;
}

async function chenBiDanh(c, ds) {
  let n = 0;
  for (let i = 0; i < ds.length; i += 5000) {
    const lo = ds.slice(i, i + 5000);
    n += (await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source)
       SELECT k, 'ma_nguon', v, $3 FROM unnest($1::text[], $2::text[]) AS x(k, v)`, [lo.map((b) => b.k), lo.map((b) => b.v), NGUON_S09])).rowCount;
  }
  return n;
}

/**
 * Bước căn S09. @param {import("pg").Client} c — đang trong giao dịch của dung()
 * @returns {Promise<Record<string, number|string>>} bảy phần + da_co, the_moi, truc_moi, moc, khoa_moi
 */
/** Mốc của bước trong danh_ba_moc (144). */
export const BUOC_MOC = "s09-can";
// Dữ liệu vào mới nhất của bước: bản thu căn cao tầng (fetched_at) hoặc bí danh toà S09 của DA42 (toà mới vào danh bạ, vd sau thẻ luật).
export const SQL_VAO_MOI_NHAT = `SELECT greatest(
  (SELECT max(fetched_at) FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang'),
  (SELECT max(first_seen) FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-toa/%' AND retired_at IS NULL)) AS t`;

// S4-r1 (AC-8, migration 150): dấu vân tay NỘI DUNG của dữ liệu vào — đếm, không theo giờ. Bản thu cũ nạp muộn (fetched_at trước mốc) vẫn
// đổi số dòng; căn S16/S08 mới vào toà S09 (bước S16 chạy ngay trước, cùng giao dịch) đổi số bí danh nguồn khác. Bước đêm bỏ qua chỉ khi
// dấu bằng dấu lượt trước. Retire rồi thêm cùng số được max(first_seen) bắt.
const TOA_S09 = `SELECT object_key FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-toa/%' AND retired_at IS NULL`;
// Dòng `tang` của gói 1 cũng vào dấu (vòng 2 t7): danh sách tầng quyết định toà đã trọn hay chưa, nên bù tầng cũng là dữ liệu mới.
export const SQL_DAU_VAO = `SELECT concat_ws('|',
  (SELECT count(*) FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang'),
  /* DOT-BIEN:bo-dau-tang */ (SELECT count(*) FROM stg_s09_danh_ba WHERE kind = 'tang'),
  /* DOT-BIEN:bo-toa-moi */ (SELECT count(*) || ':' || COALESCE(max(first_seen)::text, '') FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon'
     AND value LIKE 'danh-ba-toa/%' AND retired_at IS NULL),
  (SELECT count(*) || ':' || COALESCE(max(a.first_seen)::text, '') FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key
     WHERE a.kind = 'ma_nguon' AND a.source <> 'S09' AND a.retired_at IS NULL AND u.status = 'active' AND u.building_key IN (${TOA_S09}))) AS dau`;

export async function buocS09Can(c, { log = console.log, taoKhoa = (t) => moiKhoa(t), lanDau = false, dem = false } = {}) {
  if (!(await c.query("SELECT to_regclass('public.v_s09_db_can_cao_tang') AS t")).rows[0].t) {
    log("danh-ba-vat-the: S09 căn bỏ qua — DB chưa áp 130");
    return { bo_qua: "chua-ap-130" };
  }
  // Gộp khác áp: lượt dựng đêm chạy mã từ main trên DB máy thu đã có 130. Lần đầu (chưa căn nào mang bí danh S09 cao tầng) chỉ chạy
  // khi lệnh tay khai --s09-can-lan-dau theo hồ sơ áp; bước đêm không tự dựng lần đầu.
  if (!lanDau && !(await c.query(`SELECT 1 FROM registry_aliases WHERE source = $1 AND kind = 'ma_nguon' AND value LIKE 'danh-ba-can/%' LIMIT 1`,
    [NGUON_S09])).rowCount) {
    log("danh-ba-vat-the: S09 căn bỏ qua — chưa dựng lần đầu (lệnh tay --s09-can-lan-dau)");
    return { bo_qua: "chua-dung-lan-dau" };
  }
  // AC-8 bước đêm: không có bản thu mới và không có toà S09 mới hơn mốc → không đọc view căn. Chưa áp 144 thì chạy như lệnh tay.
  const coMoc = (await c.query("SELECT to_regclass('public.danh_ba_moc') AS t")).rows[0].t;
  const vao = coMoc ? (await c.query(SQL_VAO_MOI_NHAT)).rows[0].t : null;
  // 150 đã áp → rào theo dấu vân tay; chưa áp → rào theo mốc giờ của 144 như trước.
  const coDau = coMoc ? (await c.query(`SELECT 1 FROM information_schema.columns WHERE table_name = 'danh_ba_moc' AND column_name = 'dau'
                                         AND table_schema = ANY (current_schemas(false))`)).rowCount > 0 : false;
  const dau = coDau ? (await c.query(SQL_DAU_VAO)).rows[0].dau : null;
  if (dem && coMoc) {
    const cu = (await c.query(`SELECT moc, moc > now() + interval '1 year' AS tat${coDau ? ", dau" : ""} FROM danh_ba_moc WHERE buoc = $1`,
      [BUOC_MOC])).rows[0] ?? null;
    // Công tắc tắt của hồ sơ áp mục 3a: mốc ở tương lai xa (2999). Xét TRƯỚC dấu vân tay — dấu đổi cũng không bật lại bước (vòng 2 t5).
    if (/* DOT-BIEN:bo-tat */ cu?.tat) {
      log("danh-ba-vat-the: S09 căn bỏ qua — bước đêm đang tắt (mốc ở tương lai xa)");
      return { bo_qua: "da-tat" };
    }
    const khongMoi = coDau ? Boolean(cu?.dau) && cu.dau === dau : Boolean(cu?.moc && vao && vao <= cu.moc);
    if (/* DOT-BIEN:bo-moc */ khongMoi) {
      log("danh-ba-vat-the: S09 căn bỏ qua — không có bản thu, toà hay căn nguồn khác mới từ lượt trước");
      return { bo_qua: "khong-co-gi-moi" };
    }
  }
  const { toa } = await docDauVaoCan(c);
  const coSan = await docCoSan(c, toa);
  const ra = Object.fromEntries([...PHAN, "da_co", "the_moi", "the_cap_nhat", "truc_moi", "toa_the"].map((k) => [k, 0]));
  const biDanh = [], trucMoi = [], canMoi = [], coThe = [];
  for (const [toaId, t] of [...toa].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const co = coSan.get(toaId) ?? null;
    const xep = xepCan(t, co);
    const lech = { khop_nhieu: 0, lech_tang: 0, khong_co: 0, tang_ngoai_khuon: 0, chi_s09_con_lai: 0 };
    for (const x of xep) {
      ra[x.phan]++;
      if (x.phan === "bi_danh") { biDanh.push({ k: x.unitKey, v: MA_CAN(x.canId) }); co.daCo.set(x.canId, x.unitKey); }
      else if (x.phan === "cho_the" || (x.phan === "da_co" && x.loai)) lech[x.loai]++;
      else if (x.phan === "duc_moi") {
        const key = taoKhoa("unt");
        const { tang, so, ngoaiKhuon } = x.tach;
        let skey = null;
        if (!ngoaiKhuon) {
          skey = co.truc.get(so);
          if (!skey) {
            skey = taoKhoa("stk");
            co.truc.set(so, skey);
            trucMoi.push({ key: skey, b: co.bk });
            biDanh.push({ k: skey, v: MA_TRUC(toaId, so) });
          }
        }
        canMoi.push({ key, b: co.bk, s: skey, f: ngoaiKhuon ? null : tang });
        biDanh.push({ k: key, v: MA_CAN(x.canId) });
        co.daCo.set(x.canId, key);
        // S4-r1 (AC-5): căn vừa đúc vào bảng khoá của toà — toà mang hai mã toà S09 thì căn cùng tầng/số của mã sau thấy căn này
        // (đã mang bí danh S09) và đi phần «trùng khoá», không đúc căn thứ hai cùng trục, cùng tầng.
        const v = { u: key, s09: x.canId };
        if (!ngoaiKhuon) co.theoKhoa.set(`${tang}|${so}`, [...(co.theoKhoa.get(`${tang}|${so}`) ?? []), v]);
        else co.khongTruc.set(khoaMa(x.code), [...(co.khongTruc.get(khoaMa(x.code)) ?? []), v]);
      }
    }
    const soLech = Object.values(lech).reduce((a, b) => a + b, 0);
    if (soLech > 0) {
      ra.toa_the++;
      coThe.push(THE_CAN_LECH(toaId));
      const g = await ghiTheCanLech(c, THE_CAN_LECH(toaId), { nguon: NGUON_S09, loai: "can-lech", building_keys: [co.bk], ...soThe(lech) });
      ra.the_moi += g.moi;
      ra.the_cap_nhat += g.capNhat;
    }
  }
  ra.the_cap_nhat += await veKhongTheHetLech(c, coThe);
  if (trucMoi.length) {
    await c.query(`INSERT INTO stacks (stack_key, building_key, catalog_tier) SELECT k, b, $3 FROM unnest($1::text[], $2::text[]) AS x(k, b)`,
      [trucMoi.map((s) => s.key), trucMoi.map((s) => s.b), TIER]);
  }
  for (let i = 0; i < canMoi.length; i += 5000) {
    const lo = canMoi.slice(i, i + 5000);
    await c.query(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier)
                   SELECT k, b, s, f, CASE WHEN s IS NULL THEN k ELSE s || ':' || f END, $5
                     FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS x(k, b, s, f)`,
      [lo.map((u) => u.key), lo.map((u) => u.b), lo.map((u) => u.s), lo.map((u) => u.f), TIER]);
  }
  await chenBiDanh(c, biDanh);
  if (coMoc && (vao || coDau)) {
    // dấu ghi lại SAU khi ghi căn và bí danh của chính lượt (không đổi các số đếm: bí danh S09 cao tầng không vào dấu).
    await c.query(`INSERT INTO danh_ba_moc (buoc, moc${coDau ? ", dau" : ""}) VALUES ($1, COALESCE($2::timestamptz, now())${coDau ? ", $3" : ""})
                   ON CONFLICT (buoc) DO UPDATE SET moc = greatest(danh_ba_moc.moc, EXCLUDED.moc), cap_nhat = now()${coDau ? ", dau = EXCLUDED.dau" : ""}`,
      coDau ? [BUOC_MOC, vao, dau] : [BUOC_MOC, vao]);
  }
  ra.truc_moi = trucMoi.length;
  ra.khoa_moi = trucMoi.length + canMoi.length;
  ra.moc = (await c.query("SELECT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') AS t")).rows[0].t;
  log(`danh-ba-vat-the: S09 căn ${PHAN.map((k) => `${k} ${ra[k]}`).join(" · ")} · đã có ${ra.da_co} · trục mới ${ra.truc_moi} · thẻ ${ra.the_moi}/${ra.toa_the} toà, cập nhật ${ra.the_cap_nhat}`);
  return ra;
}

export { MA_TOA };
