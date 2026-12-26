// muc-ghi-thuoc-tinh.mjs — DA80 thuoc-tinh-can-theo-tung-ma: mức mỗi lượt ghi thuộc tính căn, dùng chung cho lệnh S16 và lệnh bù S08, S10.
// Đếm theo Ô (một thuộc tính của một căn) bằng cách so v_unit_thuoc_tinh trước và sau câu ghi trong cùng giao dịch, không đếm dòng: lần thu lại
// y nguyên rút rồi chèn hàng nghìn dòng mà không ô nào đổi. Không khai thì tối đa 100 ô mới, và 100 ô đổi cộng ô mất. Loại đã khai số dự kiến thì
// số thật chỉ được lệch 1% hay 5 ô (lấy số lớn hơn), cả thiếu lẫn thừa.
import { TRUONG } from "./thuoc-tinh-can-chuan.mjs";
import { ASSERTION_FIELD as F } from "./vocab.generated.mjs";

export const MUC = 100;
export const CO = Object.freeze({ moi: "--du-kien-moi", doi: "--du-kien-doi", mat: "--du-kien-mat" });
const TEN = Object.freeze({ moi: "ô mới", doi: "ô đổi", mat: "ô mất" });
const LOAI = Object.freeze(["moi", "doi", "mat"]);

/** Số dự kiến người chạy khai → { moi, doi, mat }, null là không khai. Sai thì ném lỗi mang ma: 2, người gọi thoát trước khi nối DB. */
export function docCo(argv) {
  const ra = {};
  for (const loai of LOAI) {
    const i = argv.indexOf(CO[loai]);
    ra[loai] = null;
    if (i < 0) continue;
    if (argv.indexOf(CO[loai], i + 1) >= 0) throw Object.assign(new Error(`${CO[loai]} khai hai lần`), { ma: 2 });
    if (!/^\d+$/.test(argv[i + 1] ?? "")) throw Object.assign(new Error(`${CO[loai]} cần một số nguyên không âm`), { ma: 2 });
    ra[loai] = Number(argv[i + 1]);
  }
  return ra;
}

const LA_SO = new Set(TRUONG.filter((f) => f !== F.direction_faces && f !== F.property_type));

/** Ô đang có số của các căn: Map «unit_key|field» → giá trị đã chuẩn hoá (80.0 và 80 là một, hướng không kể thứ tự). */
export async function chupO(c, unitKeys) {
  const ra = new Map();
  if (!unitKeys.length) return ra;
  const { rows } = await c.query(
    `SELECT unit_key, living_area, building_area_total, lot_size_area, bedrooms_total AS bedrooms, bathrooms_total_integer AS bathrooms, direction_faces, property_sub_type AS property_type
       FROM v_unit_thuoc_tinh WHERE unit_key = ANY($1)`, [unitKeys]);
  for (const r of rows) {
    for (const f of TRUONG) {
      if (r[f] === undefined) throw new Error(`muc-ghi-thuoc-tinh: câu chụp ô thiếu cột ${f}`);
      if (r[f] === null) continue;
      ra.set(`${r.unit_key}|${f}`, LA_SO.has(f) ? String(Number(r[f])) : [r[f]].flat().sort().join(","));
    }
  }
  return ra;
}

/** So hai lần chụp. `chi_tiet` xếp theo căn trong bản sau rồi tới ô mất; người gọi chỉ được in số đếm, không in unit_key. */
export function soO(truoc, sau) {
  const ra = { moi: 0, doi: 0, mat: 0, chi_tiet: [] };
  const ghi = (k, loai) => { const [unit_key, field] = k.split("|"); ra[loai]++; ra.chi_tiet.push({ unit_key, field, loai }); };
  for (const [k, v] of sau) if (!truoc.has(k)) ghi(k, "moi"); else if (truoc.get(k) !== v) ghi(k, "doi");
  for (const k of truoc.keys()) if (!sau.has(k)) ghi(k, "mat");
  return ra;
}

/** Lý do không được ghi; rỗng là được. */
export function xetMuc(so, duKien) {
  const loi = [];
  for (const loai of LOAI) {
    const khai = duKien[loai];
    if (khai === null) continue;
    const bien = Math.max(khai / 100, 5);
    if (Math.abs(so[loai] - khai) > bien) loi.push(`${TEN[loai]}: ${so[loai]}, khai ${khai} bằng ${CO[loai]}, chỉ được lệch ${Math.floor(bien)}`);
  }
  if (duKien.moi === null && so.moi > MUC) loi.push(`${TEN.moi}: ${so.moi}, quá mức ${MUC}; lượt có chủ ý thì khai ${CO.moi}`);
  const con = ["doi", "mat"].filter((loai) => duKien[loai] === null);
  const tong = con.reduce((n, loai) => n + so[loai], 0);
  if (tong > MUC) {
    loi.push(`${con.map((loai) => `${TEN[loai]} ${so[loai]}`).join(" cộng ")} là ${tong}, quá mức ${MUC}; lượt có chủ ý thì khai ${con.map((loai) => CO[loai]).join(", ")}`);
  }
  return loi;
}

/** Ghi rồi xét mức, trong giao dịch của người gọi: có `loi` thì người gọi ROLLBACK. `oGhi`: tập «unit_key|field» câu ghi vừa chèn lại, để đếm ô xác nhận lại cùng số.
 * @template T @param {any} c @param {{ can: string[], oGhi: Iterable<string>, duKien: { moi: number|null, doi: number|null, mat: number|null }, ghi: () => Promise<T> }} viec */
export async function ghiTrongMuc(c, { can, oGhi, duKien, ghi }) {
  const truoc = await chupO(c, can);
  const r = await ghi();
  const sau = await chupO(c, can);
  const so = soO(truoc, sau);
  const xacNhan = [...new Set(oGhi)].filter((k) => truoc.has(k) && truoc.get(k) === sau.get(k)).length;
  return { r, so: { ...so, xac_nhan_lai: xacNhan }, loi: xetMuc(so, duKien) };
}

/** Bảng ô theo dự án và trường, để người chạy so với bảng trong ap.md. `ten`: unit_key → tên ngắn của dự án. Không in unit_key. */
export function bangO(chiTiet, ten) {
  const m = new Map();
  for (const x of chiTiet) {
    const k = `${ten(x.unit_key)} | ${x.field}`;
    if (!m.has(k)) m.set(k, { moi: 0, doi: 0, mat: 0 });
    m.get(k)[x.loai]++;
  }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  ${k} | ${v.moi} | ${v.doi} | ${v.mat}`);
}
