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
  rongPhanKhu: "bảng phân khu của nguồn đang rỗng",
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
const chuanL2 = (t) => ` ${t.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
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
export function demCay(nut) {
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
