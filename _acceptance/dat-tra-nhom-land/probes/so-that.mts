// so-that.mts — PB44-AC-6: mọi tin bán và thuê dài hạn API trả, dựng bằng hàm phanTu của cây và của commit mốc, so từng khoá.
// Dữ liệu: bản chép DB máy thu trên M5, chỉ đọc (doc-ban-chep.mjs, máy khác → thoát 3). Câu lấy tin là câu THẬT của route /v1/listings:
// bắt lúc route gọi pool, bỏ phân trang. Số so giá, lịch và ảnh không phụ thuộc loại hình nên không nạp.
// Chạy: bash _acceptance/dat-tra-nhom-land/rang/chay.sh so-that [--moc-lam-moi]   (--moc-lam-moi: chiều đỏ, đưa mã mốc vào vai bản mới)
import { hoi } from "./doc-ban-chep.mjs";
import { MOC, napMoc } from "../rang/moc-cu.mjs";

process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb44"; // cổng chết: không lời gọi nào được đi thẳng tới DB
process.env.NODE_ENV = "test";
type Dong = Record<string, unknown>;
type PhanTu = (r: Dong) => Dong;
const { pool } = await import("../../../data-api/src/db/client.ts");
const { listingsRoute, phanTu: cuaCay } = await import("../../../data-api/src/routes/listings.ts");
const { phanTu: cuaMoc } = (await napMoc("src/routes/listings.ts")) as { phanTu: PhanTu };

const doc = (cau: string): Dong[] => hoi(`SELECT row_to_json(q) FROM (${cau}) q;`).map((d: string) => JSON.parse(d) as Dong);
async function tinCua(kind: string): Promise<Dong[]> {
  let cauTin = "";
  (pool as { query: unknown }).query = async (cau: string) => {
    if (/information_schema\.columns/.test(cau)) return { rows: doc(cau) };
    if (/^\s*WITH t AS/.test(cau)) cauTin = cau;
    return { rows: [] };
  };
  const res = await listingsRoute.request(`/?kind=${kind}`);
  const cau = cauTin.replace(/\s+ORDER BY t\.k\s+LIMIT \$1 OFFSET \$2\s*$/, "");
  if (res.status !== 200 || !cauTin || cau === cauTin || /\$\d/.test(cau)) {
    console.error(`PB44 không bắt được câu lấy tin của route (kind=${kind}, mã ${res.status})`);
    process.exit(4);
  }
  return doc(cau);
}

type Ket = { tong: number; truoc: number; sau: number; landTruoc: number; landSau: number; khoaKhac: number; ngoaiDat: number };
function so(tin: Dong[], moi: PhanTu): Ket {
  const k: Ket = { tong: tin.length, truoc: 0, sau: 0, landTruoc: 0, landSau: 0, khoaKhac: 0, ngoaiDat: 0 };
  for (const r of tin) {
    const a = cuaMoc(r), b = moi(r);
    if (a.propertySubType === "Unimproved Land") k.truoc++;
    if (b.propertySubType === "Unimproved Land") k.sau++;
    if (a.propertyType === "Land") k.landTruoc++;
    if (b.propertyType === "Land") k.landSau++;
    const doi = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((x) => JSON.stringify(a[x]) !== JSON.stringify(b[x]));
    if (doi.some((x) => x !== "propertyType" && x !== "propertySubType")) k.khoaKhac++;
    if (doi.length && r.property_type !== "land") k.ngoaiDat++;
  }
  return k;
}
function loiCua(k: Ket, soTinDat: number): string[] {
  return [
    ...(k.truoc < 10_000 ? [`PB44 bản cũ chỉ có ${k.truoc} tin Unimproved Land — dữ liệu không đủ để kết luận`] : []),
    ...(k.sau > 0 ? [`PB44 còn tin mang Unimproved Land: ${k.sau}`] : []),
    ...(k.landSau !== soTinDat ? [`PB44 nhóm Land có ${k.landSau} tin, kho có ${soTinDat} tin đất`] : []),
    ...(k.khoaKhac > 0 ? [`PB44 khoá khác đổi ở ${k.khoaKhac} tin`] : []),
    ...(k.ngoaiDat > 0 ? [`PB44 tin không phải đất bị đổi: ${k.ngoaiDat}`] : []),
  ];
}

const tin = [...(await tinCua("sale")), ...(await tinCua("rent_lt"))];
const soTinDat = tin.filter((r) => r.property_type === "land").length;
const k = so(tin, process.argv.includes("--moc-lam-moi") ? cuaMoc : (cuaCay as PhanTu));
console.log(`mốc ${MOC.slice(0, 9)} · ${k.tong} tin bán và thuê dài hạn, ${soTinDat} tin đất`);
console.log(`Unimproved Land: ${k.truoc} → ${k.sau}`);
console.log(`nhóm Land: ${k.landTruoc} → ${k.landSau}`);
console.log(`tin có khoá khác đổi: ${k.khoaKhac} · tin không phải đất bị đổi: ${k.ngoaiDat}`);
const loi = loiCua(k, soTinDat);
// Chiều đỏ trên cùng dữ liệu, mỗi lượt: mã mốc ở vai bản mới phải bị bắt.
if (!loiCua(so(tin, cuaMoc), soTinDat).some((x) => x.startsWith("PB44 còn tin mang Unimproved Land"))) loi.push("PB44 chiều đỏ không đỏ: mã mốc ở vai bản mới vẫn qua");
for (const x of loi) console.error(x);
process.exit(loi.length ? 1 : 0);
