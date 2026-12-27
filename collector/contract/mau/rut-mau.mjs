// rut-mau.mjs — BT4 lần 2 (claudedp-2512-17 dựng lại): rút mẫu từ kho bản thu — CHỈ ĐỌC kho.
//   node rut-mau.mjs --kho <kho chung> [--kho-v5 <kho riêng số người bán>] [--chi <khoá>@<v>]
// --kho BẮT BUỘC (không đường mặc định — tệp nằm trong kho công khai, điểm 3 của lần trả);
// tên nguồn đọc từ SỔ lúc chạy (docBangTen của kiem.mjs), tệp mẫu KHÔNG mang tên thật:
// item.source = "{TEN}", kind giữ nguyên (S02 thay tên nguồn bằng "{TEN_DAU}");
// giờ và error giả hoá ngày 2001-01-0X; khoá JSON sinh theo dữ liệu đổi "mau-<n>";
// ô mang nghĩa cho bước nạp KHÔNG giả hoá — khai sẵn đường ấy trong tap-dong.json
// (giá trị bản thật được giữ nguyên cho đúng đường đó).
// vangThu ghi {} — ô vàng là giá trị bộ thu tự tính, người điền tay sau (không quá ba bộ để trống).
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join, dirname, basename } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { docBangTen } from "../kiem.mjs";
import { HOP_DONG } from "../hop-dong.mjs";

/** Bảng nhanh theo cặp: { "s08-danh-muc@4": { inventory_unit: { truong: "state", nhanh: { detail: "inventory_unit/detail" } } } } */
const KHOA_NHANH = Object.fromEntries(Object.entries(HOP_DONG.nguon)
  .filter(([, k]) => k.nhanhTheoMeta)
  .map(([k, k2]) => [`${k}@${k2.schemaVersions.join("|")}`, k2.nhanhTheoMeta]));
const khoaNhanhCua = (ma, phien) => Object.entries(KHOA_NHANH).find(([k]) => k === `${ma}@${phien}` || k.startsWith(`${ma}@`) && k.split("|").map(Number).includes(phien))?.[1];

const GOC = dirname(fileURLToPath(import.meta.url));

// MỞ LẠI 2512-9 (điểm 2): bỏ mọi khóa JSON chứa tên nguồn trong sổ — nguồn đặt
// tên thật vào khóa (vd is…Managed, reviewedBy…, is_…_show), mã nào cũng không đọc.
// Xuất cho ca đỏ (mau.test.mjs); tệp là script, phần chạy chỉ khi gọi trực tiếp.
export function boKhoaChuaTen(cacTen) {
  const khudep = [...new Set(cacTen.flatMap((t) => {
    const c = String(t).toLowerCase();
    return [c, c.replaceAll("-", ""), c.split("-")[0]];
  }))].filter((t) => t.length >= 4);
  const khoaTen = (k) => {
    const c = k.toLowerCase();
    return khudep.some((t) => c.includes(t) || c.replaceAll("_", "-").includes(t) || c.replaceAll(/[-_]/g, "").includes(t));
  };
  const quet = (o) => {
    let so = 0;
    for (const k of Object.keys(o)) {
      if (!Array.isArray(o) && khoaTen(k)) { delete o[k]; so++; continue; }
      const x = o[k];
      if (x && typeof x === "object") so += quet(x);
    }
    return so;
  };
  return quet;
}

const LA_SCRIPT = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
const co = (t) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : null; };
const tapDong = JSON.parse(readFileSync(join(GOC, "tap-dong.json"), "utf8"));

if (LA_SCRIPT) {
const KHO = co("--kho");
const KHO_V5 = co("--kho-v5");
const CHI = co("--chi");
if (!KHO || !existsSync(KHO)) {
  console.error("dùng: node rut-mau.mjs --kho <kho chung> [--kho-v5 <kho riêng>] [--chi <khoá>@<v>]  — thiếu --kho");
  process.exit(2);
}
// Bảng tên (tên thư mục kho → mã sổ) đọc từ sổ MỘT lần lúc chạy; vắng sổ → dừng (không đoán tên).
const BANG_TEN = await docBangTen();
if (!BANG_TEN) { console.error("sổ nguồn không nối được — rút mẫu cần sổ để ánh xạ tên thư mục ra mã (không chép cứng tên)"); process.exit(2); }
const TEN_CUA = new Map();
for (const [t, ma] of BANG_TEN) { if (!TEN_CUA.has(ma)) TEN_CUA.set(ma, []); TEN_CUA.get(ma).push(t); }

/** Cặp cần mẫu: khoa (khoá bảng khuôn), phien, city (danh sách), hauTo, loai, kho ("chung" | "v5"), boThuGia. */
// S01: hai nguồn máy kiểm — hauTo THEO LOẠI (listing → -listing, listing-ref → -discovery)
const HAU_TO_THEO_LOAI = { listing: "listing", "listing-ref": "discovery" };
const CA = [
  { khoa: "S01", phien: 1, ma: "S01", city: ["hanoi", "hcmc", "vn"], hauTo: "listing", loai: ["listing", "listing-ref"] },
  { khoa: "S01", phien: 2, ma: "S01", city: ["hanoi", "hcmc", "vn"], hauTo: "listing", loai: ["listing", "listing-ref"] },
  { khoa: "S01", phien: 3, ma: "S01", city: ["hanoi", "hcmc", "vn"], hauTo: "discovery", loai: ["listing-ref"] },
  { khoa: "S01", phien: 4, ma: "S01", city: ["hanoi", "hcmc", "vn"], hauTo: "listing", loai: ["listing", "listing-ref"] },
  { khoa: "S01", phien: 17, boThuGia: true, city: ["hanoi"], hauTo: "listing" },
  { khoa: "S02", phien: 1, ma: "S02", city: ["hanoi", "hcmc", "vn"], hauTo: "research", loai: ["*"] },
  // điểm 2 (trả 2c): v2/v3 thêm một loại có số (score hay timeseries), v4 thêm cả hai
  { khoa: "S02", phien: 2, ma: "S02", city: ["hanoi", "hcmc", "vn"], hauTo: "research", loai: ["*", "-v2-score"] },
  { khoa: "S02", phien: 3, ma: "S02", city: ["hanoi", "hcmc", "vn"], hauTo: "research", loai: ["*", "-v2-timeseries"] },
  { khoa: "S02", phien: 4, ma: "S02", city: ["hanoi", "hcmc", "vn"], hauTo: "research", loai: ["*", "-v2-score", "-v2-timeseries"] },
  { khoa: "S03", phien: 1, ma: "S03", city: ["hanoi"], hauTo: "agent", loai: ["post"] },
  { khoa: "S03", phien: 3, ma: "S03", city: ["hanoi"], hauTo: "agent", loai: ["post"] },
  { khoa: "S03", phien: 4, ma: "S03", city: ["hanoi"], hauTo: "agent", loai: ["post"] },
  { khoa: "S03", phien: 6, ma: "S03", city: ["hanoi"], hauTo: "agent", loai: ["post", "tai-bu-anh-2511"], khuonTheoLoai: ["tai-bu-anh-2511"] },
  { khoa: "S06", phien: 1, ma: "S06", city: ["binh-duong", "da-nang", "hai-phong", "hanoi", "hcmc"], hauTo: "ads", loai: ["ad"] },
  { khoa: "S06", phien: 5, ma: "S06", city: ["vn"], hauTo: "ads", loai: ["ad"], kho: "v5" },
  { khoa: "s08-danh-muc", phien: 4, ma: "s08-danh-muc", city: ["vn"], hauTo: null, loai: ["inventory_unit", "inventory_unit/detail", "project_catalog"] },
  { khoa: "s09-danh-ba", phien: 15, ma: "s09-danh-ba", city: ["vn"], hauTo: null, loai: ["danh-muc", "toa", "tang", "khu-thap-tang", "can-thap-tang"] },
  { khoa: "s09-danh-ba", phien: 16, ma: "s09-danh-ba", city: ["vn"], hauTo: null, loai: ["quy-can", "can-cao-tang"] },
  { khoa: "s10-bang-hang", phien: 4, ma: "s10-bang-hang", city: ["vn"], hauTo: null, loai: ["stock_table", "project_tree"] },
  { khoa: "s10-bang-hang", phien: 8, ma: "s10-bang-hang", city: ["vn"], hauTo: null, loai: ["stock_table"] },
  { khoa: "s16-thuoc-tinh", phien: 14, boThuGia: true, city: ["vn"], hauTo: null },
];
const KHO_CUA = (ca) => (ca.kho === "v5" ? KHO_V5 : KHO);

// ---- ngày giả: 2001-01-01..09 (kèm giờ cho các mốc ISO); giờ thu thật KHÔNG đi vào mẫu
const giaNgay = (so) => `2001-01-0${1 + (so % 9)}T00:00:0${1 + (so % 8)}.000Z`;

let demChu = 0;
const giaChu = () => `mau-${++demChu}`;
const giaSo = () => 900001 + (++demChu % 999);
let demNgay = 0;

/** Ô mang nghĩa cho bước nạp: đường khai trong tap-dong của đúng cặp → THAY bằng
 *  giá trị đầu người khai (giá trị mẫu do người viết tay kiểm soát, đúng tập đóng;
 *  bản thật không chép vào mẫu — điểm 10 và quy ước tap-dong). Trả null khi không khớp. */
const oTap = (cap, duong) => {
  for (const [k, ds] of Object.entries(tapDong[cap] ?? {})) {
    const a = k.split("."), b = duong.split(".");
    if (a.length === b.length && a.every((x, i) => x === "*" || x === b[i])) return ds;
  }
  return null;
};
/** Cắt mảng còn tối đa hai phần tử (điểm 8 — trần 120 KB; cấu trúc vẫn thấy được). */
const CAT_MANG = 2;

/** Khoá JSON sinh theo dữ liệu (điểm 7): khoá không phải identifier thường hay có bốn
 *  chữ số liền thì đổi "mau-<n>"; khoá số/giá-giả giữ. */
const KHOA_TINH = /^[A-Za-z_$][\w$-]*$/;
const laGia = (v) => v === null || typeof v === "boolean" || v === "" ||
  (typeof v === "number" ? v === 0 || (v >= 900001 && v < 901000) : DANG_CHU.some((r) => r.test(v)) || (/^-?\d+(\.\d+)?$/.test(v) && (Number(v) === 0 || (Math.abs(Number(v)) >= 900001 && Math.abs(Number(v)) < 901000))));
const DANG_CHU = [/^mau-\d{1,6}$/, /^\{TEN(_DAU)?\}$/, /^\{TEN_DAU\}-v2-[a-z-]+$/, /^\+8490000\d{4}$/, /^2001-01-0[1-9]([T ][\d:.]+(Z|\+07:00)?)?$/, /^[1-9]\/1\/2001$/, /^https:\/\/example\.invalid\//];

const giaHoa = (v, cap, duong, so) => {
  // điểm 1: source ghi {TEN}, kind GIỮ NGUYÊN (S02 thay tên nguồn đầu bằng {TEN_DAU});
  // đường cuối là trường của item (…kind, …source)
  if (duong === "kind" || duong.endsWith(".kind")) return giaKind(cap.split("@")[0], v);
  if (duong === "source" || duong.endsWith(".source")) {
    const khoa = cap.split("@")[0];
    // item.source: sNN ghi thẳng theo bảng, còn lại placeholder; meta.source: MÃ SỔ (bộ thu ghi mã, vd "S08")
    if (duong.startsWith("meta") || duong.includes(".meta.source")) return khoa.replace(/^s(\d\d)-.*/u, "S$1");
    return khoa.startsWith("s") ? khoa : "{TEN}";
  }
  // ô nhận diện khuôn theo loại (khuonTheoLoai S03 tai-bu): coverage.loai giữ nguyên
  if (duong === "coverage.loai" || duong.endsWith(".coverage.loai")) return v;
  const ds = oTap(cap, duong);
  if (ds && ds.length > 0) return ds[0]; // ô nghĩa — giá trị người khai trong tập đóng
  if (v === null || typeof v === "boolean") return v;
  // trả 2e: riêng S09 v16 — một ô số thứ tự thật của S09 chạy đúng khoảng 900001–900999,
  // mọi số giả của cặp này nhân 1.000 (khi là số hay chuỗi số) để không trùng số thật
  const laS09 = cap === "s09-danh-ba@16" || cap === "s09-danh-ba@15";
  const nhanNghin = laS09 ? 1000 : 1;
  // trả 2g: số từ 900801 trở lên trừ 800 trước khi nhân — mọi số nằm trong 900001000..900800000
  const soGiaS09 = () => { const g = giaSo(); return g >= 900801 ? g - 800 : g; };
  const giaSoHien = laS09 ? soGiaS09 : giaSo;
  if (typeof v === "number") return v === 0 ? 0 : giaSoHien() * nhanNghin;
  if (typeof v !== "string") return giaChu(); // mảnh lạ → chữ giả
  if (/^https?:\/\//.test(v)) return `https://example.invalid/${giaChu()}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return giaNgay(++demNgay);
  if (/^\+84\d{8,10}$/.test(v)) return "+84900000001";
  if (/^-?\d+(\.\d+)?$/.test(v)) return v === "0" ? "0" : String(giaSoHien() * nhanNghin);
  return giaChu();
};

const giaHoaCay = (v, cap, duong, so = new Map()) => {
  if (Array.isArray(v)) return v.slice(0, CAT_MANG).map((x, i) => giaHoaCay(x, cap, `${duong}.${i}`, so));
  if (v && typeof v === "object") {
    const ra = {};
    for (const [k, x] of Object.entries(v)) {
      let khoa = k;
      if (!Array.isArray(v) && !laGia(k) && !(KHOA_TINH.test(k) && !/\d{4}/.test(k))) khoa = giaChu();
      ra[khoa] = giaHoaCay(x, cap, `${duong}.${k}`, so);
    }
    return ra;
  }
  return giaHoa(v, cap, duong, so);
};

/** kind giữ nguyên (điểm 1); riêng S02 thay tên nguồn đầu bằng "{TEN_DAU}" giữ đuôi -v2-… */
const giaKind = (khoa, kind) => (khoa === "S02" && typeof kind === "string" ? kind.replace(/^[^-]+/, "{TEN_DAU}") : kind);

/** Đọc manifest + items của một snapshot (chỉ đọc). */
const docItems = (duong) => {
  const m = JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8"));
  const items = [];
  for (const f of m.files ?? []) {
    if (!/^items-\d+\.json\.gz$/.test(f.name ?? "")) continue;
    const doc = JSON.parse(gunzipSync(readFileSync(join(duong, f.name))).toString("utf8"));
    items.push(...(Array.isArray(doc) ? doc : doc.items));
  }
  return { m, items };
};

/** Chọn bản GẦN NHẤT có item thuộc `loai` của một nguồn máy kiểm, trong các thành phố khai. */
const chonBan = (kho, tenNguon, city, loai, phien, khuonTheoLoai, ma) => {
  let chon = null;
  let ds = [];
  try { ds = readdirSync(kho, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name); } catch { return null; }
  for (const tp of ds) {
    if (!city.includes(tp)) continue;
    let cacBan = [];
    try { cacBan = readdirSync(join(kho, tp)); } catch { continue; }
    for (const t of cacBan) {
      const p = t.split("__");
      if (p.length < 3 || p[1] !== tenNguon || p[0] !== tp) continue;
      const duong = join(kho, tp, t);
      if (!existsSync(join(duong, "manifest.json"))) continue;
      const m = JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8"));
      if (m.schemaVersion !== phien) continue;
      try {
        const { m: mm, items } = docItems(duong);
        // loại "kind/nhanh" (vd S08 chi tiết): kind = phần trước, nhanh so meta.truong khai
        const [kindGoc, nhanh] = loai.split("/");
        const nh = nhanh && (khoaNhanhCua(ma, phien)?.[kindGoc]);
        const apKhuonLoai = Array.isArray(khuonTheoLoai) ? khuonTheoLoai.includes(loai) : Boolean(khuonTheoLoai);
        const laDuoi = loai.startsWith("-");
        const kNThuan = khoaNhanhCua(ma, phien)?.[loai];
        const dungLoai = (x) => {
          if (!x || typeof x !== "object") return false;
          if (apKhuonLoai) return mm.coverage?.loai === loai;
          if (loai === "*") return true;
          if (nh) return x.kind === kindGoc && (x.meta ?? {})[nh.truong] === nhanh;
          // kind thuần có nhanh (vd inventory_unit có bản detail): loại trừ item thuộc nhanh khác
          if (kNThuan) { const nc = kNThuan.nhanh[(x.meta ?? {})[kNThuan.truong]]; if (nc) return false; }
          if (laDuoi) return typeof x.kind === "string" && x.kind.endsWith(loai);
          return x.kind === loai;
        };
        const it = items.find(dungLoai);
        if (!it) continue;
        const moc = mm.finishedAt ?? mm.startedAt ?? "";
        if (!chon || moc > chon.moc) chon = { duong, moc, m: mm, items: items.filter(dungLoai) };
      } catch { /* bản hỏng bỏ qua */ }
    }
  }
  return chon;
};

// ---- lặp cặp
const ketQua = [], boQua = [];
for (const ca of CA) {
  const cap = `${ca.khoa}@${ca.phien}`;
  if (CHI && cap !== CHI) continue;
  const tenTep = join(GOC, ca.khoa, `v${ca.phien}.json`);
  if (existsSync(tenTep)) { console.log(`bỏ — đã có ${tenTep}`); continue; }
  if (ca.boThuGia) {
    // khung bo-thu-gia — người điền tay theo bộ thu (giá trị nghĩa + ngày giả, trần 120 KB)
    mkdirSync(join(GOC, ca.khoa), { recursive: true });
    writeFileSync(tenTep, JSON.stringify({
      khoa: ca.khoa, phienBan: ca.phien, goc: "bo-thu-gia",
      banThu: [{ ten: `bo-thu-gia-${cap}`, hauTo: ca.hauTo, city: ca.city[0], startedAt: giaNgay(1), finishedAt: giaNgay(2), coverage: {}, error: null, tepPhu: [], items: [] }],
      vangThu: {},
    }, null, 1) + "\n");
    console.log(`khung bo-thu-gia: ${tenTep} (điền tay)`);
    ketQua.push(cap);
    continue;
  }
  const kho = KHO_CUA(ca);
  if (ca.kho === "v5" && (!kho || !existsSync(kho))) { boQua.push(`${cap}: thiếu --kho-v5 (kho riêng số người bán)`); continue; }
  // tên nguồn máy kiểm của mã — khoá sNN khớp thẳng (s08-/s09-/s10-/s16-), còn lại tra sổ lúc chạy
  const sNN = /^s\d\d-/.test(ca.ma);
  const cacTen = sNN ? [ca.ma] : (TEN_CUA.get(ca.ma) ?? []).filter((t) => !ca.hauTo || t.endsWith(`-${ca.hauTo}`));
  if (!cacTen.length) { boQua.push(`${cap}: sổ không có tên máy kiểm mã ${ca.ma}${ca.hauTo ? ` hậu tố -${ca.hauTo}` : ""}`); continue; }
  if (!ca.hauTo && cacTen.length > 1) { boQua.push(`${cap}: sổ có ${cacTen.length} tên cho ${ca.ma} mà cặp không khai hauTo`); continue; }
  const banThu = [];
  for (const loai of ca.loai) {
    // hauTo hiệu lực của loại: bảng theo loại (S01) hay hauTo của cặp
    const hauToLoai = HAU_TO_THEO_LOAI[loai] ?? ca.hauTo;
    const tenTheoLoai = sNN ? [ca.ma] : (TEN_CUA.get(ca.ma) ?? []).filter((t) => !hauToLoai || t.endsWith(`-${hauToLoai}`));
    let chonBanLoai = null;
    for (const t of tenTheoLoai) {
      const b = chonBan(kho, t, ca.city, loai, ca.phien, ca.khuonTheoLoai, ca.ma);
      if (b && (!chonBanLoai || b.moc > chonBanLoai.moc)) chonBanLoai = b;
    }
    if (!chonBanLoai) continue;
    // đường ô dùng KIND TRONG MẪU (S02 kind thật chứa tên nguồn → giaKind thành {TEN_DAU}-v2-…)
    const capLoai = ca.khuonTheoLoai ? loai
      : (loai === "*" ? "*" : giaKind(ca.khoa, chonBanLoai.items[0]?.kind ?? loai) === chonBanLoai.items[0]?.kind ? loai : giaKind(ca.khoa, loai.startsWith("-") ? `x${loai}` : loai));
    // mỗi loại MỘT bản ghi (điểm 8); khoá động giả hoá (điểm 7); ô nghĩa giữ theo tap (điểm 10)
    const boKhoa = boKhoaChuaTen([...BANG_TEN.keys()]);
    const items = [giaHoaCay(chonBanLoai.items[0], cap, capLoai === "*" ? "ad" : `${capLoai}`)];
    boKhoa(items[0]); // khóa nguồn đặt mang tên thật — bỏ trước khi vào mẫu
    // điểm 3 (trả 2c): bài thường phải có meta.albumMeta — thiếu thì gán giá trị người khai trong tap
    const dsAlbum = oTap(cap, `${capLoai}.meta.albumMeta`);
    if (dsAlbum && dsAlbum.length > 0 && items[0].meta && items[0].meta.albumMeta === undefined) {
      items[0].meta.albumMeta = dsAlbum[0];
    }
    banThu.push({
      ten: `${capLoai === "*" ? "loai-khac" : capLoai.startsWith("-") ? `co-so${capLoai}` : capLoai}-ban-that`,
      hauTo: hauToLoai,
      city: chonBanLoai.duong.split("/").slice(-2)[0],
      startedAt: giaNgay(++demNgay), finishedAt: giaNgay(++demNgay),
      coverage: giaHoaCay(chonBanLoai.m.coverage ?? {}, cap, "coverage"),
      error: chonBanLoai.m.error == null ? null : giaChu(),
      tepPhu: [],
      items,
    });
  }
  if (!banThu.length) { boQua.push(`${cap}: kho không có bản nào khớp loại`); continue; }
  mkdirSync(join(GOC, ca.khoa), { recursive: true });
  writeFileSync(tenTep, JSON.stringify({ khoa: ca.khoa, phienBan: ca.phien, goc: "ban-that", banThu, vangThu: {} }, null, 1) + "\n");
  ketQua.push(`${cap} (${banThu.map((b) => `${b.ten}`).join(", ")})`);
}
console.log(`XONG ${ketQua.length}/${CA.filter((c) => !CHI || `${c.khoa}@${c.phien}` === CHI).length} cặp có mẫu`);
for (const k of ketQua) console.log(`  rút: ${k}`);
for (const b of boQua) console.log(`  BỎ: ${b}`);
if (boQua.length) console.log("nhắc: các cặp BỎ nêu lý do — điền tay hoặc khai báo trong XONG, đừng bỏ lặng lẽ.");
} // if (LA_SCRIPT)
