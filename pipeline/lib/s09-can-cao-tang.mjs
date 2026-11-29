// s09-can-cao-tang.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba: luật tách mã căn cao tầng S09 (kind can-cao-tang, DATA-CONTRACT v16).
// Hàm thuần, không DB. Thiết kế §0.3 (Hỏi-4, Mạnh duyệt 26/11): toà là toà của item (cấu trúc bản thu, không đọc từ mã); số căn là
// đoạn sau dấu tách cuối («.» hoặc «_»); tầng là đoạn liền trước số căn nếu đúng khuôn tầng, không thì tầng của item.
// Không chứa tên nguồn hay tên miền thật.

/** Khuôn tầng của units.floor: số, có thể một chữ cái sau (12A). */
export const TANG = /^\d+[A-Z]?$/;

const bo0 = (s) => String(s).trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");

/**
 * Tách mã căn S09. `tangItem` là tên tầng của item (meta.tangTen). `code` khác `name` thì vẫn theo `code` (bên gọi đếm riêng).
 * @returns {{ok:true,tang:string,so:string,tangTuMa:boolean,lechItem:boolean,ngoaiKhuon:boolean}|{ok:false,lyDo:"khong-dau-tach"|"so-rong"}}
 */
export function tachMaCanS09(code, { tangItem }) {
  const s = String(code ?? "").trim();
  const i = /* DOT-BIEN:dau-tach */ Math.max(s.lastIndexOf("."), s.lastIndexOf("_"));
  if (i < 0) return { ok: false, lyDo: "khong-dau-tach" };
  const so = bo0(s.slice(i + 1));
  if (!so) return { ok: false, lyDo: "so-rong" };
  const truoc = s.slice(0, i).toUpperCase();
  const doan = bo0(truoc.split(/[.\-_]/).pop() ?? "");
  const tItem = bo0(tangItem ?? "");
  const tangTuMa = /* DOT-BIEN:tang-tu-ma */ TANG.test(doan);
  const tang = tangTuMa ? doan : tItem;
  return { ok: true, tang, so, tangTuMa, lechItem: tangTuMa && TANG.test(tItem) && tang !== tItem, ngoaiKhuon: /* DOT-BIEN:ep-tang-ngoai-khuon */ !TANG.test(tang) };
}

/** Khoá khử trùng của một căn trong danh bạ: toà (building_key), tầng, số căn đã chuẩn hoá. */
export const khoaCan = (buildingKey, tang, so) => `${buildingKey}|${tang}|${so}`;

// ---- Task 2 (AC-1, AC-2): đầu vào bước căn ----
// Trạng thái mỗi tầng gói 1 (v_s09_db_tang của 115) theo mọi bản thu kind can-cao-tang: tốt = có bản code 200 mảng khác rỗng;
// rỗng = chỉ bản code 200 mảng rỗng; lỗi = có bản nhưng không bản nào code 200 mảng; chưa gọi = không bản nào. Cùng điều kiện
// «bản hợp lệ» với view v_s09_db_can_cao_tang của 130 (DA56), nên bản lỗi hay rỗng không đè bản tốt.
export const SQL_TANG_GOI_1 = `
WITH ban AS (
  SELECT source_id,
         bool_or(hop_le AND so > 0) AS tot,
         bool_or(hop_le AND so = 0) AS rong
    FROM (SELECT source_id,
                 COALESCE(payload ->> 'code', payload -> 'meta' ->> 'code', '') = '200' AND jsonb_typeof(payload -> 'data') = 'array' AS hop_le,
                 CASE WHEN jsonb_typeof(payload -> 'data') = 'array' THEN jsonb_array_length(payload -> 'data') END AS so
            FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang') x
   GROUP BY 1)
SELECT g.toa_id, g.du_an_id, g.tang_id,
       CASE WHEN b.source_id IS NULL THEN 'chua-goi' WHEN b.tot THEN 'tot' WHEN b.rong THEN 'rong' ELSE 'loi' END AS trang_thai
  FROM (SELECT DISTINCT toa_id, du_an_id, tang_id FROM v_s09_db_tang) g
  LEFT JOIN ban b ON b.source_id = g.tang_id`;

export const SQL_CAN = `SELECT du_an_id, toa_id, tang_id, tang_ten, can_id, ma, ten FROM v_s09_db_can_cao_tang`;

/**
 * Gom đầu vào bước căn từ hai tập dòng (thuần, để bộ đếm và test dùng chung luật xếp): toà trọn khi mọi tầng gói 1 là tốt hay rỗng.
 * Căn trùng khoá (toà, tầng, số) trong toà: căn uuid nhỏ nhất đi tiếp (Hỏi-5), còn lại đánh dấu `trung`.
 * @param {Array<{toa_id,du_an_id,tang_id,trang_thai}>} tangs  @param {Array<{du_an_id,toa_id,tang_id,tang_ten,can_id,ma,ten}>} cans
 */
export function gomDauVaoCan(tangs, cans) {
  const toa = new Map();
  const lay = (id) => {
    let t = toa.get(id);
    if (!t) toa.set(id, (t = { tron: true, lyDo: undefined, duAnId: null, can: [] }));
    return t;
  };
  const dem = { du_an: 0, toa: 0, tang_tot: 0, tang_rong: 0, tang_loi: 0, tang_chua_goi: 0, can: 0, tach_duoc: 0, ma_hong: 0,
    khoa_duy_nhat: 0, trung_khoa: 0, code_khac_name: 0, tang_ma_khac_item: 0, ngoai_khuon: 0 };
  const coGoi1 = new Set();
  for (const r of tangs) {
    const t = lay(r.toa_id); t.duAnId ??= r.du_an_id; coGoi1.add(r.toa_id);
    if (r.trang_thai === "tot") dem.tang_tot++;
    else if (r.trang_thai === "rong") dem.tang_rong++;
    else {
      const chuaGoi = r.trang_thai === "chua-goi";
      if (chuaGoi) dem.tang_chua_goi++; else dem.tang_loi++;
      if (/* DOT-BIEN:chua-goi-la-tron */ true) {
        t.tron = false;
        t.lyDo = chuaGoi ? "tang-chua-goi" : (t.lyDo ?? "tang-loi"); // chưa gọi thắng lỗi: làn thu phải gọi trước
      }
    }
  }
  const khoa = new Map();
  for (const r of /* DOT-BIEN:chon-theo-thu-tu */ [...cans].sort((a, b) => (a.can_id < b.can_id ? -1 : a.can_id > b.can_id ? 1 : 0))) {
    const t = lay(r.toa_id); t.duAnId ??= r.du_an_id;
    if (!coGoi1.has(r.toa_id) && t.tron) { t.tron = false; t.lyDo = "khong-ds-tang"; }
    dem.can++;
    if ((r.ma ?? "") !== (r.ten ?? "")) dem.code_khac_name++;
    const x = tachMaCanS09(r.ma, { tangItem: r.tang_ten });
    const can = { canId: r.can_id, code: r.ma, name: r.ten, tangId: r.tang_id, tangItem: r.tang_ten, tach: x, trung: false };
    if (!x.ok) dem.ma_hong++;
    else {
      dem.tach_duoc++;
      if (x.lechItem) dem.tang_ma_khac_item++;
      if (x.ngoaiKhuon) dem.ngoai_khuon++;
      const k = khoaCan(r.toa_id, x.tang, x.so);
      if (khoa.has(k)) { can.trung = true; dem.trung_khoa++; } else { khoa.set(k, r.can_id); dem.khoa_duy_nhat++; }
    }
    t.can.push(can);
  }
  dem.toa = toa.size;
  dem.du_an = new Set([...toa.values()].map((t) => t.duAnId)).size;
  return { toa, dem };
}

/** Đọc đầu vào bước căn từ DB (view 130 của DA56 + view tầng 115 của DA42). Chỉ đọc. @param {import("pg").Client} c */
export async function docDauVaoCan(c) {
  const [{ rows: tangs }, { rows: cans }] = [await c.query(SQL_TANG_GOI_1), await c.query(SQL_CAN)];
  return gomDauVaoCan(tangs, cans);
}
