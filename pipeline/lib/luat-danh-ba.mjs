// luat-danh-ba.mjs — LC3: tám kiểm luật cấu trúc danh bạ (L1–L8). Chữ luật ở một chỗ: docs/architecture/mo-hinh-danh-ba-du-an.md §3.2.
// Cách đếm từng luật: docs/superpowers/specs/2026-12-30-kiem-luat-cau-truc-hang-dem-design.md §3. Đổi cách đếm của luật nào thì tăng `ban` của luật ấy.
// Mọi câu chỉ đọc. Lệnh chạy và ghi: pipeline/do-luat-danh-ba.mjs. Câu đếm độc lập để so: _acceptance/kiem-luat-cau-truc-hang-dem/dem/dem-so.sql.
import { createHash } from "node:crypto";

/** Theo thứ tự chạy: câu nhẹ trước, hết giờ thì mất luật nặng. `ban` là số bản của cách đếm. */
export const LUAT = Object.freeze([
  { ma: "L1", ban: 1 }, { ma: "L5", ban: 1 }, { ma: "L3", ban: 1 }, { ma: "L2", ban: 1 },
  { ma: "L6", ban: 1 }, { ma: "L4", ban: 1 }, { ma: "L7", ban: 1 }, { ma: "L8", ban: 1 },
]);
/** Vì sao một luật không đo được: chỉ những câu này, không bao giờ chữ lỗi của DB. */
export const LY_DO = Object.freeze({
  thieuBang: "thiếu bảng",
  khongVat: "không có vật nào để xét",
  khongKhai: "lần thu mới nhất của nguồn không khai cao hay thấp tầng",
  rongPhanKhu: "danh sách phân khu hay toà của nguồn đang rỗng",
  cauHong: "câu đếm hỏng",
  hetGio: "hết giờ",
});
export const bamKhoa = (k) => createHash("sha256").update(k).digest("hex").slice(0, 8);

// ---------------------------------------------------------------- cũ và mới

/** Khoá cũ của L7 sống theo tin: tin cuối hết hạn thì khoá mất dù cây chưa sửa, nên phải vắng ngần này đêm đo được liền nhau mới coi là hết. */
const DEM_VANG_L7 = 7;
/** Ngày 02/12 L8 đã là 0: vi phạm ở đêm đầu là mới. */
const BAT_DAU_RONG = new Set(["L8"]);
/** Lối kia của Hỏi-1: luật mà bảng luật cho đỏ khi còn vi phạm, không phân biệt cũ mới. */
const DO_KHI_CON = new Set(["L1", "L4", "L5", "L6", "L7", "L8"]);

/**
 * Xét một đêm của một luật. `khoa`: [{ k, ten, rong? }], hay null khi không đo được; `rong` là khoá không bao giờ thành «đã biết» ở đêm lập mốc.
 * `truoc`: { ban, da_biet, vang } của lần đo trước, hay null. Trả `daBiet` (băm) null khi luật chưa lập mốc lần nào.
 */
export function xetDem({ ma, ban, khoa, truoc, theoChu = false }) {
  const coMoc = Array.isArray(truoc?.da_biet);
  // Không đo được thì mang nguyên mốc cũ, kể cả số bản: đổi cách đếm đúng đêm hỏng thì đêm đo được kế tiếp mới lập lại.
  if (khoa === null) return { status: "skip", moi: [], daBiet: coMoc ? truoc.da_biet : null, vang: truoc?.vang ?? {}, lapLai: false, ban: coMoc ? truoc.ban : ban };
  const lapMoc = !coMoc || truoc.ban !== ban;
  const coRong = (x) => x.rong === true || BAT_DAU_RONG.has(ma);
  const biet = new Set(lapMoc ? khoa.filter((x) => !coRong(x)).map((x) => bamKhoa(x.k)) : truoc.da_biet);
  const moi = khoa.filter((x) => !biet.has(bamKhoa(x.k)));
  const coMat = new Set(khoa.map((x) => bamKhoa(x.k)));
  const vang = {};
  const daBiet = [...biet].filter((h) => {
    if (coMat.has(h)) return true;
    if (ma !== "L7") return false;
    const n = (lapMoc ? 0 : (truoc.vang?.[h] ?? 0)) + 1;
    if (n >= DEM_VANG_L7) return false;
    vang[h] = n;
    return true;
  }).sort();
  const status = !khoa.length ? "pass" : moi.length || (theoChu && DO_KHI_CON.has(ma)) ? "fail" : "warn";
  return { status, moi, daBiet, vang, lapLai: coMoc && lapMoc, ban };
}

// ---------------------------------------------------------------- bốn luật đọc cây: L1, L2, L3, L5

/** Tên để so lồng nhau (L2): chữ thường, mọi dấu câu thành một khoảng trắng, giữ dấu tiếng Việt, có khoảng trắng hai đầu để khớp trọn từ. */
const chuanL2 = (t) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/** Tên để so trùng (L5): bỏ dấu, bỏ «The» đầu, bỏ khoảng trắng và gạch. */
const chuanL5 = (t) => t.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
const LOAI_HINH = "thấp tầng|cao tầng|shophouse|low.?rise|high.?rise";
const RE_HAU_TO = new RegExp(`[_ (](?:${LOAI_HINH})[)]?\\s*$`, "iu");
const RE_CO_CHU = new RegExp(LOAI_HINH, "iu");
const RE_LOAI_HANG = /^\s*(?:TMDV[0-9]*|Parking zone|Nhà để xe|Technopark)\s*$/iu;
/** Tên kết bằng loại hình (L3). Chữ tắt CT, TT phải viết hoa. */
const hauTo = (t) => /[_ ](?:CT|TT)[0-9]*\s*$/u.test(t) || RE_HAU_TO.test(t);

const theoTen = (a, b) => a.ten.localeCompare(b.ten, "vi") || (a.k < b.k ? -1 : 1);
const cap = (a, b) => (BigInt(a.id) < BigInt(b.id) ? `${a.id}|${b.id}` : `${b.id}|${a.id}`);

/** Dự án gần nhất phía trên một nút, kể cả chính nó. Cây có vòng hay đứt thì null. */
function timDuAn(theoId) {
  const nho = new Map();
  return (id) => {
    if (nho.has(id)) return nho.get(id);
    let n = theoId.get(id), sau = 0;
    while (n && n.node_type !== "project" && sau++ < 16) n = n.parent_id === null ? undefined : theoId.get(n.parent_id);
    const ra = n?.node_type === "project" ? n.id : null;
    nho.set(id, ra);
    return ra;
  };
}

/** Bốn luật đếm được từ cây dự án, phân khu. `nut`: mọi nút, gồm nút nghỉ: { id, node_type, name, parent_id, aliases, nghi }. */
export function demCay(nutTho) {
  // Cùng một tên có thể được lưu kiểu dấu liền hay dấu rời: gộp về dấu liền trước khi so.
  const nut = nutTho.map((n) => ({ ...n, name: n.name.normalize("NFC") }));
  const theoId = new Map(nut.map((n) => [n.id, n]));
  const song = nut.filter((n) => !n.nghi);

  const l1 = song.filter((n) => n.node_type === "building").map((n) => ({ k: `nut:${n.id}`, ten: n.name }));

  const goc = song.filter((n) => n.node_type === "project" && n.parent_id === null)
    .map((n) => { const c = chuanL2(n.name); return { id: n.id, ten: n.name, c, tu: c.trim().split(" ").length }; });
  const l2 = [];
  let trungYHet = 0;
  for (const a of goc) {
    for (const b of goc) {
      const trung = a.c === b.c;
      if (a.id === b.id || (trung && BigInt(a.id) > BigInt(b.id)) || !b.c.includes(a.c)) continue;
      if (a.tu < 2 && !trung) continue;
      if (trung) trungYHet++;
      l2.push({ k: `cap:${cap(a, b)}`, ten: trung ? `${a.ten} (trùng tên)` : `${a.ten} trong ${b.ten}` });
    }
  }

  const coTen = song.filter((n) => n.node_type === "project" || n.node_type === "subzone");
  const l3 = coTen.filter((n) => hauTo(n.name));

  const duAnCua = timDuAn(theoId);
  const nhom = new Map(); // dự án + tên đã chuẩn hoá → các nút
  let xetL5 = 0;
  for (const n of song) {
    if (n.node_type === "project") continue;
    const du = duAnCua(n.id);
    if (du === null) continue;
    xetL5++;
    for (const c of new Set([n.name, ...(n.aliases ?? [])].map(chuanL5))) {
      if (!c) continue;
      const o = `${du}|${c}`;
      if (!nhom.has(o)) nhom.set(o, []);
      nhom.get(o).push(n);
    }
  }
  const l5 = new Map();
  for (const [o, ds] of nhom) {
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const k = `cap:${cap(ds[i], ds[j])}`;
      const [a, b] = [ds[i].name, ds[j].name].sort((x, y) => x.localeCompare(y, "vi"));
      if (!l5.has(k)) l5.set(k, { k, ten: `${a === b ? a : `${a}, ${b}`} (${theoId.get(o.split("|")[0]).name})` });
    }
  }

  return {
    L1: { khoa: l1.sort(theoTen), daXet: song.length, phu: {} },
    L2: { khoa: l2.sort(theoTen), daXet: goc.length, phu: { trung: trungYHet } },
    L3: {
      khoa: l3.map((n) => ({ k: `nut:${n.id}`, ten: n.name })).sort(theoTen), daXet: coTen.length,
      phu: {
        phan_khu: l3.filter((n) => n.node_type === "subzone").length,
        can_xet: coTen.filter((n) => RE_CO_CHU.test(n.name) && !hauTo(n.name)).length,
        loai_hang: coTen.filter((n) => n.node_type === "subzone" && RE_LOAI_HANG.test(n.name)).length,
      },
    },
    L5: { khoa: [...l5.values()].sort(theoTen), daXet: xetL5, phu: {} },
  };
}

// ---------------------------------------------------------------- bốn luật đọc bảng: L4, L6, L7, L8

/** Câu nào cũng mở đầu bằng tên luật, để nhật ký DB và ca thử biết câu của ai. */
const SQL = {
  cay: `/* luat-danh-ba:cay */ SELECT id::text AS id, node_type, name, parent_id::text AS parent_id, aliases, COALESCE((meta ->> 'nghi')::boolean, false) AS nghi
    FROM asset_nodes`,
  // Lần thu mới nhất của từng dự án S16 còn dòng nào khai cao hay thấp tầng không. Không còn thì lời khai cũ không được đứng thay.
  khaiCon: `/* luat-danh-ba:L4 */ WITH lan AS (
      SELECT c.du_an, c.snapshot_id, bool_or(upper(btrim(c.height_type)) IN ('LOW_RISE', 'HIGH_RISE')) AS co_khai
        FROM stg_s16_can_chi_tiet c GROUP BY 1, 2
    ), xep AS (
      SELECT l.du_an, l.co_khai, row_number() OVER (PARTITION BY l.du_an ORDER BY s.collected_at DESC NULLS LAST, s.snapshot_id DESC) AS thu
        FROM lan l JOIN airbnb_snapshots s ON s.snapshot_id = l.snapshot_id
    )
    SELECT count(*)::int AS du_an, count(*) FILTER (WHERE co_khai IS NOT TRUE)::int AS khong_khai FROM xep WHERE thu = 1`,
  // Căn theo lời khai mới nhất CÓ khai của từng mã căn, gom theo toà.
  toaThapTang: `/* luat-danh-ba:L4 */ WITH khai AS (
      SELECT c.du_an || '/' || upper(btrim(c.ma_can)) AS ma,
             (array_agg(upper(btrim(c.height_type)) ORDER BY s.collected_at DESC NULLS LAST, s.snapshot_id DESC, c.dong, c.toa))[1] AS cao
        FROM stg_s16_can_chi_tiet c JOIN airbnb_snapshots s ON s.snapshot_id = c.snapshot_id
       WHERE upper(btrim(c.height_type)) IN ('LOW_RISE', 'HIGH_RISE')
       GROUP BY 1
    )
    SELECT b.building_key AS toa, count(DISTINCT u.unit_key) FILTER (WHERE k.cao = 'LOW_RISE')::int AS thap,
           count(DISTINCT u.unit_key) FILTER (WHERE k.cao = 'HIGH_RISE')::int AS cao, count(DISTINCT u.unit_key) FILTER (WHERE k.cao IS NULL)::int AS chua
      FROM buildings b
      JOIN units u ON u.building_key = b.building_key AND u.status = 'active'
      JOIN registry_aliases a ON a.object_key = u.unit_key AND a.kind = 'ma_nguon' AND a.source = 'S16' AND a.retired_at IS NULL
      LEFT JOIN khai k ON k.ma = a.value
     WHERE b.status = 'active'
     GROUP BY 1`,
  // Toà cỡ dãy mà S09 xếp vào khu thấp tầng và chưa có căn: hiện kèm, không tính.
  dayS09: `/* luat-danh-ba:L4 */ SELECT count(DISTINCT b.building_key)::int AS n
      FROM v_s09_phan_khu p
      JOIN v_s09_toa t ON t.project_id = p.project_id AND t.sector_id = p.sector_id
      JOIN registry_aliases a ON a.kind = 'ma_nguon' AND a.source = 'S09' AND a.retired_at IS NULL AND a.value = t.project_id || '/' || t.block_id
      JOIN buildings b ON b.building_key = a.object_key AND b.status = 'active'
     WHERE upper(p.sector_type) = 'LOW_RISE' AND NOT EXISTS (SELECT 1 FROM units u WHERE u.building_key = b.building_key AND u.status = 'active')`,
  // Cùng thứ tự nguồn với view registry_buildings (migration 173), để tên ở đây trùng tên toà trên cổng. Thẻ Căn lệch (review-can-lech.ts, DA43)
  // xếp S16, S08, S09 từ trước; LC3 theo view, không sửa thẻ ấy.
  tenToa: (luat) => `/* luat-danh-ba:${luat} */ SELECT b.building_key AS toa, n.name AS vung,
           (SELECT a.value FROM registry_aliases a WHERE a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
             ORDER BY array_position(ARRAY['S09', 'S08', 'S16', 'S03'], a.source), a.first_seen, a.id LIMIT 1) AS ten
      FROM buildings b LEFT JOIN v_toa_nut_vung v ON v.building_key = b.building_key LEFT JOIN asset_nodes n ON n.id = v.region_node_id
     WHERE b.building_key = ANY ($1::text[])`,
  // View phân khu hiệu lực nối mỗi nguồn qua cả danh sách phân khu lẫn danh sách toà, rỗng một bên là lùi về cột gốc: phải biết cả bốn còn dòng.
  coPhanKhu: `/* luat-danh-ba:L6 */ SELECT EXISTS (SELECT 1 FROM v_s09_phan_khu) AND EXISTS (SELECT 1 FROM v_s09_toa)
           AND EXISTS (SELECT 1 FROM stg_s16_khu) AND EXISTS (SELECT 1 FROM stg_s16_toa) AS du`,
  toaHieuLuc: `/* luat-danh-ba:L6 */ SELECT b.building_key AS toa, v.region_node_id::text AS nut,
           EXISTS (SELECT 1 FROM units u WHERE u.building_key = b.building_key AND u.status = 'active') AS co_can
      FROM buildings b JOIN v_toa_nut_vung v ON v.building_key = b.building_key WHERE b.status = 'active'`,
  // Mỗi lời khai dự án, phân khu còn sống của tin còn sống, kèm dự án duy nhất của tin (trống khi tin xung đột dự án).
  troNut: `/* luat-danh-ba:L7 */ WITH bai AS (
      SELECT DISTINCT o.offer_id, o.source || ':' || p.post_id AS khoa FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
       WHERE o.source IN ('S03', 'S05')
    ), du AS MATERIALIZED (SELECT offer_id, project_node_id FROM offer_project WHERE status = 'mot_du_an' AND source IN ('S03', 'S05'))
    SELECT DISTINCT bai.offer_id AS tin, f.field AS truong, f.value AS nut, du.project_node_id::text AS du_an
      FROM bai JOIN field_assertions f ON f.subject_key = bai.khoa AND f.retracted_at IS NULL AND f.field IN ('project_node_id', 'subzone_node_id')
      LEFT JOIN du ON du.offer_id = bai.offer_id`,
  ungVien: `/* luat-danh-ba:L8 */ WITH co AS (SELECT project_node_id AS id, count(*)::int AS tin FROM offer_project WHERE status = 'mot_du_an' GROUP BY 1)
    SELECT n.id::text AS id, n.name AS ten, n.catalog_tier = 'mot_loi_khai' AS ung_vien, COALESCE(co.tin, 0) AS tin,
           EXISTS (SELECT 1 FROM project_links l JOIN project_link_rules r ON r.id = l.rule_id AND r.dao_at IS NULL
                    WHERE l.asset_node_id = n.id AND l.status = 'noi') AS co_the
      FROM asset_nodes n LEFT JOIN co ON co.id = n.id WHERE n.node_type = 'project'`,
};

const tong = (ds, lay) => ds.reduce((s, x) => s + lay(x), 0);
const gopTenToa = (r) => (r.ten && r.vung && r.ten !== r.vung ? `${r.ten} (${r.vung})` : r.ten ?? r.vung ?? "toà chưa có tên");
/** Lỗi biết trước của một luật: dừng đúng luật ấy, kèm một câu của LY_DO. */
class KhongDoDuoc extends Error {}

async function khoaToa(hoi, luat, toa) {
  const ten = new Map((toa.length ? await hoi(SQL.tenToa(luat), [toa]) : []).map((r) => [r.toa, gopTenToa(r)]));
  return toa.map((t) => ({ k: `toa:${t}`, ten: ten.get(t) ?? "toà chưa có tên" }));
}

const DEM = {
  async L4(hoi) {
    const [lan] = await hoi(SQL.khaiCon);
    if (!lan.du_an) throw new KhongDoDuoc(LY_DO.khongVat);
    if (lan.khong_khai) throw new KhongDoDuoc(LY_DO.khongKhai);
    const toa = await hoi(SQL.toaThapTang);
    const vp = toa.filter((t) => t.thap > 0).sort((a, b) => b.thap - a.thap || (a.toa < b.toa ? -1 : 1));
    const [day] = await hoi(SQL.dayS09);
    return {
      khoa: await khoaToa(hoi, "L4", vp.map((t) => t.toa)), daXet: tong(toa, (t) => t.thap + t.cao),
      phu: { can: tong(vp, (t) => t.thap), chua_khai: tong(toa, (t) => t.chua), day_s09: day.n },
    };
  },
  async L6(hoi, cay) {
    const nut = await cay();
    const [co] = await hoi(SQL.coPhanKhu);
    if (!co.du) throw new KhongDoDuoc(LY_DO.rongPhanKhu);
    const coCon = new Set(nut.filter((n) => n.node_type !== "project" && !n.nghi && n.parent_id !== null).map((n) => n.parent_id));
    const duAn = new Set(nut.filter((n) => n.node_type === "project" && coCon.has(n.id)).map((n) => n.id));
    const toa = await hoi(SQL.toaHieuLuc);
    const vp = toa.filter((t) => duAn.has(t.nut));
    return { khoa: (await khoaToa(hoi, "L6", vp.map((t) => t.toa))).sort(theoTen), daXet: toa.length, phu: { co_can: vp.filter((t) => t.co_can).length } };
  },
  async L7(hoi, cay) {
    const theoId = new Map((await cay()).map((n) => [n.id, n]));
    const duAnCua = timDuAn(theoId);
    const kieu = { sai_loai: [new Map(), new Set()], nghi: [new Map(), new Set()], lech: [new Map(), new Set()] };
    const them = (k, khoa, ten, tin, rong) => { kieu[k][0].set(khoa, { k: khoa, ten, ...(rong ? { rong } : {}) }); kieu[k][1].add(tin); };
    const tin = new Set();
    for (const r of await hoi(SQL.troNut)) {
      tin.add(r.tin);
      const n = theoId.get(r.nut);
      // Một lời khai chỉ vào một kiểu: sai loại, rồi nút nghỉ, rồi mới tới lệch dự án.
      if (n?.node_type !== (r.truong === "project_node_id" ? "project" : "subzone")) them("sai_loai", `loai:${r.truong}:${r.nut}`, `${n?.name ?? "nút không còn"} (sai loại)`, r.tin);
      else if (n.nghi) them("nghi", `nghi:${r.truong}:${r.nut}`, `${n.name} (đã nghỉ)`, r.tin, true);
      else if (r.truong === "subzone_node_id" && r.du_an !== null && duAnCua(r.nut) !== r.du_an)
        them("lech", `lech:${r.nut}|${r.du_an}`, `${n.name} (tin của ${theoId.get(r.du_an)?.name ?? "dự án khác"})`, r.tin);
    }
    return {
      khoa: Object.values(kieu).flatMap(([m]) => [...m.values()].sort(theoTen)), daXet: tin.size,
      phu: Object.fromEntries(Object.entries(kieu).flatMap(([k, [m, t]]) => [[k, m.size], [`tin_${k}`, t.size]])),
    };
  },
  async L8(hoi) {
    const du = await hoi(SQL.ungVien);
    const chua = du.filter((d) => d.ung_vien && !d.co_the);
    const vp = chua.filter((d) => d.tin > 0);
    return { khoa: vp.map((d) => ({ k: `nut:${d.id}`, ten: d.ten })).sort(theoTen), daXet: tong(du, (d) => d.tin), phu: { tin: tong(vp, (d) => d.tin), chua_duyet: chua.length } };
  },
};

/** Lỗi của một câu → câu viết sẵn. */
const lyDoCua = (e) => e instanceof KhongDoDuoc ? e.message : e.code === "42P01" ? LY_DO.thieuBang : e.code === "57014" || e.code === "55P03" ? LY_DO.hetGio : LY_DO.cauHong;

/**
 * Đếm tám luật trong một giao dịch chỉ đọc, mỗi luật một điểm lưu: câu của luật này hỏng thì luật sau vẫn đếm. `hetLuc`: mốc đồng hồ máy phải xong.
 * Trả [{ ma, ban, khoa, daXet, phu, lyDo }] theo thứ tự LUAT; `khoa` null là không đo được. Đứt kết nối giữa chừng thì ném, không trả số.
 */
export async function demLuat(client, { hetLuc, tranCauMs = 60e3 }) {
  const hoi = async (sql, tham) => {
    const con = Math.min(tranCauMs, hetLuc - Date.now());
    if (con < 1) throw new KhongDoDuoc(LY_DO.hetGio);
    await client.query(`SET LOCAL statement_timeout = ${Math.ceil(con)}`);
    return (await client.query(sql, tham)).rows;
  };
  // Cây đọc một lần cho sáu luật. Đọc hỏng thì giữ luôn lỗi ấy: không bắt mỗi luật chờ lại cùng một khoá.
  let nut = null;
  const cay = () => (nut ??= hoi(SQL.cay));
  const ra = [];
  await client.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    for (const { ma, ban } of LUAT) {
      await client.query("SAVEPOINT luat");
      try {
        const r = DEM[ma] ? await DEM[ma](hoi, cay) : demCay(await cay())[ma];
        ra.push(r.daXet > 0 ? { ma, ban, ...r, lyDo: null } : { ma, ban, khoa: null, daXet: 0, phu: {}, lyDo: LY_DO.khongVat });
      } catch (e) {
        ra.push({ ma, ban, khoa: null, daXet: 0, phu: {}, lyDo: lyDoCua(e) });
      }
      await client.query("ROLLBACK TO SAVEPOINT luat");
    }
  } finally { await client.query("ROLLBACK").catch(() => {}); }
  return ra;
}

// ---------------------------------------------------------------- dòng của dq_check_results

export const TEN_KIEM = (ma) => `luat-danh-ba:${ma}`;
export const DOI_TUONG = "danh-ba";
const SO_VI_DU = 5;

/** Mọi dòng đã lưu: [{ id, ma, ngay, detail }]. Dòng hỏng JSON hay thiếu ngày có `ngay` và `detail` null: không có số, nhưng cho biết luật đã từng được đo. */
export async function docDong(client) {
  const { rows } = await client.query("SELECT id, check_name, detail FROM dq_check_results WHERE entity = $1 AND check_name = ANY ($2::text[]) ORDER BY id",
    [DOI_TUONG, LUAT.map((l) => TEN_KIEM(l.ma))]);
  return rows.map((r) => {
    const ma = r.check_name.split(":")[1];
    try {
      const detail = JSON.parse(r.detail);
      if (/^\d{4}-\d\d-\d\d$/.test(detail?.ngay)) return { id: r.id, ma, ngay: detail.ngay, detail };
    } catch { /* dòng hỏng: trả như dưới */ }
    return { id: r.id, ma, ngay: null, detail: null };
  });
}

/** Tám dòng của ngày `ngay`. `cu`: kết quả của docDong; mỗi luật so với ngày đo gần nhất TRƯỚC `ngay`, nên đo lại trong ngày không so với chính nó. */
export function dungDong(dem, cu, ngay) {
  return dem.map(({ ma, ban, khoa, daXet, phu, lyDo }) => {
    const truoc = cu.filter((d) => d.ma === ma && d.ngay !== null && d.ngay < ngay).reduce((a, b) => (a && a.ngay > b.ngay ? a : b), null)?.detail ?? null;
    const x = xetDem({ ma, ban, khoa, truoc });
    const moi = new Set(x.moi);
    // Luật đã từng được đo mà không còn dòng nào đọc được: mốc vừa lập lại, phải nói ra, không để giống đêm đầu.
    const matMoc = khoa !== null && truoc === null && cu.some((d) => d.ma === ma && d.ngay === null);
    return {
      check_name: TEN_KIEM(ma), entity: DOI_TUONG, status: x.status,
      detail: {
        ngay, ban: x.ban, so: khoa?.length ?? null, da_xet: daXet, phu, moi: khoa ? x.moi.length : null, da_biet: x.daBiet, vang: x.vang, lap_lai: x.lapLai || matMoc,
        vi_du: khoa ? [...x.moi, ...khoa.filter((k) => !moi.has(k))].slice(0, SO_VI_DU).map((k) => ({ ten: k.ten, moi: moi.has(k) })) : [],
        ly_do: lyDo,
      },
    };
  });
}
