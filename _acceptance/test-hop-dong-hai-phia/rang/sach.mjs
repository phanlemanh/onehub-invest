// sach.mjs — BT4 E2 · AC-2: bộ mẫu không mang giá trị nào của bản thu thật và không mang tên nguồn thật.
// So MỌI lá và khoá của bộ mẫu ở cây này cùng mọi bản của nó trên các nhánh đã đẩy lên kho công khai, với MỌI bản thu thật của
// đúng cặp nguồn × phiên bản. Bỏ qua lá ở đường đã khai tập đóng và giá trị tự do. Không in giá trị. Chỉ đọc; chạy ở máy thu, khi giữ khoá.
//   node sach.mjs [--mau <thư mục mau khác>]   (--mau: soát bản chưa commit của làn thu)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { chiaLuong, git, GOC, lietKho, napTep, soTen, thoat } from "./chung.mjs";

const CO_MAU = process.argv.indexOf("--mau");
const MAU = CO_MAU > 0 ? process.argv[CO_MAU + 1] : join(GOC, "collector/contract/mau");
/** Kho riêng của hai bộ ghi số người bán S06, ngoài kho chung. */
const KHO_RIENG = (process.env.HOP_DONG_KHO_S06V5 ?? [join(homedir(), ".oneinvest/thu-so-s06/seller-v5"), join(homedir(), "dev/onehub-invest/state/seller-v5")].join(":")).split(":");
const KHONG_CO_THAT = ["S01@17", "s16-thuoc-tinh@14"];
const t0 = Date.now();

const bang = await soTen();
const { HOP_DONG } = await napTep(join(GOC, "collector/contract/hop-dong.mjs"));
const { cheTen } = await napTep(join(GOC, "collector/contract/kiem.mjs"));

/** Đọc mọi tệp mẫu của cây và của các nhánh đã đẩy. */
const tepMau = [];
const quet = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) quet(p); else tepMau.push({ tu: "cây", ten: p.slice(MAU.length + 1), chu: readFileSync(p, "utf8") }); } };
if (!existsSync(MAU)) thoat(2, "chưa có bộ mẫu");
quet(MAU);
const nhanh = git("for-each-ref", "--format=%(refname)", "refs/remotes/origin").split("\n").filter((r) => r && !r.endsWith("/HEAD"));
const daThay = new Set();
for (const d of git("rev-list", "--objects", "--remotes=origin", "--", "collector/contract/mau").split("\n")) {
  const [sha, ...ten] = d.split(" ");
  const duong = ten.join(" ");
  if (!duong.startsWith("collector/contract/mau/") || daThay.has(sha) || git("cat-file", "-t", sha).trim() !== "blob") continue;
  daThay.add(sha);
  tepMau.push({ tu: "nhánh", ten: duong.slice("collector/contract/mau/".length), chu: git("cat-file", "blob", sha) });
}

// 1. Tên nguồn thật, kể cả từ đầu của tên: chữ nào hàm che phải thay là lộ.
const loi = [];
const cacTen = new Map(bang);
const { ban } = lietKho();
for (const b of ban) if (!cacTen.has(b.nguon) && !(b.nguon in HOP_DONG.nguon) && !(b.nguon in HOP_DONG.khongThu)) cacTen.set(b.nguon, null);
/** Mọi mảnh chữ tố ra tên nguồn: trọn tên, và từ đầu của tên (luật của cheTen). Từ đầu là mã sNN hay từ chung của ngành web thì không tố ra
 *  ai: thay bằng nhãn tên miền chính của tên (tên không phải tên miền thì phần còn lại). Tên miền giả «example» (RFC 2606) cũng là tên một thư mục thử trong kho, không phải nguồn. */
const TU_CHUNG = /^(s\d\d|api|www|web|app|example)$/i;
const manh = new Map();
for (const ten of cacTen.keys()) {
  if (ten in HOP_DONG.nguon || ten in HOP_DONG.khongThu || (!bang.has(ten) && TU_CHUNG.test(ten))) continue;
  manh.set(ten, false);
  const [dau, ...con] = ten.split("-");
  if (dau === ten || dau.length < 3) continue;
  if (!TU_CHUNG.test(dau)) manh.set(dau, dau.length === 3);
  else if (!/^s\d\d$/i.test(dau)) { const nh = con.join("-").split("."); manh.set(nh.length > 1 ? nh.at(-2) : nh[0], false); }
}
const coTen = (chu) => [...manh].some(([t, rieng]) => new RegExp(rieng ? `(?<![a-z0-9])${RegExp.escape(t)}(?![a-z0-9])` : RegExp.escape(t), "i").test(chu));
let loTen = 0;
for (const t of tepMau) if (coTen(t.chu)) { loTen++; loi.push(`${t.ten} (${t.tu}): còn tên nguồn thật`); }

// 2. Giá trị: gom mọi lá và khoá động, trừ đường đã khai tập đóng.
const tapDong = tepMau.filter((t) => t.ten === "tap-dong.json").map((t) => JSON.parse(t.chu));
const khopDuong = (mau, duong) => { const a = mau.split("."), b = duong.split("."); return a.length === b.length && a.every((x, i) => x === "*" || x === b[i]); };
const trongTap = (cap, duong, v) => tapDong.some((d) => Object.entries(d[cap] ?? {}).some(([k, ds]) => khopDuong(k, duong) && ds.some((x) => String(x) === v)));
function laCua(mau) {
  const cap = `${mau.khoa}@${mau.phienBan}`;
  const ra = new Map();
  const them = (v, duong) => { if (!trongTap(cap, duong, v) && !ra.has(v)) ra.set(v, duong); };
  const di = (v, duong) => {
    if (v === null || typeof v === "boolean" || v === "" || v === 0 || v === "0") return; // giá trị tự do; số 0 có ở mọi bản thu
    if (typeof v !== "object") return them(String(v), duong);
    for (const [k, x] of Object.entries(v)) di(x, `${duong}.${Array.isArray(v) ? "*" : k}`);
  };
  for (const b of mau.banThu ?? []) for (const it of b.items ?? []) for (const n of ["sourceId", "payload", "meta", "seller"]) if (it[n] !== undefined) di(it[n], `${it.kind ?? b.ten}.${n}`);
  return { cap, ra };
}
const giaTri = new Map(), goc = new Map();
for (const t of tepMau) {
  if (!/\/v\d+\.json$/.test(t.ten)) continue;
  const mau = JSON.parse(t.chu);
  const { cap, ra } = laCua(mau);
  if (t.tu === "cây") goc.set(cap, mau.goc);
  giaTri.set(cap, new Map([...ra, ...(giaTri.get(cap) ?? [])]));
}

// 3. Quét trọn bản thu thật của các cặp ấy.
const maCua = (ten) => (ten in HOP_DONG.nguon ? ten : bang.get(ten));
const that = [...ban, ...KHO_RIENG.flatMap((k) => (existsSync(k) ? lietKho(k).ban : []))];
const ds = [];
const soBan = new Map();
for (const b of that) {
  let m;
  try { m = JSON.parse(readFileSync(join(b.duong, "manifest.json"), "utf8")); } catch { continue; }
  const cap = `${maCua(b.nguon)}@${m.schemaVersion}`;
  if (!giaTri.has(cap) || !(m.counts?.items > 0)) continue;
  const n = (soBan.get(cap) ?? 0) + 1;
  soBan.set(cap, n);
  ds.push({ i: ds.length, duong: b.duong, cap, xinMoi: n <= 3 });
}
ds.sort((a, b) => (a.cap === "S06@1" ? 0 : 1) - (b.cap === "S06@1" ? 0 : 1)); // bản nặng chia đều trước
const LUONG = new URL("./sach-luong.mjs", import.meta.url);
const duLieu = (gt) => Object.fromEntries([...gt].map(([k, v]) => [k, [...v.keys()]]));
const theoI = new Map(ds.map((d) => [d.i, d]));
const trung = new Map(), moi = [];
let muc = 0;
await chiaLuong(LUONG, ds, { giaTri: duLieu(giaTri) }, (r) => {
  const b = theoI.get(r.i);
  muc += r.muc;
  trung.set(b.cap, new Set([...(trung.get(b.cap) ?? []), ...r.trung]));
  if (r.moi.chu || r.moi.so) moi.push({ b, ...r.moi });
}, 5);

let soTrung = 0;
const khongThat = [];
for (const [cap, gt] of [...giaTri].sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))) {
  if (gt.size === 0) thoat(2, `${cap}: 0 giá trị để so`);
  if (!soBan.get(cap)) { khongThat.push(cap); console.log(`${cap}: không có bản thật (${goc.get(cap) ?? "?"})`); continue; }
  const duong = [...gt.values()];
  const t = [...(trung.get(cap) ?? [])];
  soTrung += t.length;
  console.log(`${cap}: đã so với bản thật, ${gt.size} giá trị, ${soBan.get(cap)} bản`);
  for (const i of t.slice(0, 5)) loi.push(`${cap}: giá trị ở «${duong[i]}» trùng bản thật`);
}
console.log(`nguồn soát: ${tepMau.filter((t) => t.tu === "cây").length} tệp ở cây, ${daThay.size} bản tệp trên ${nhanh.length} nhánh đã đẩy · ${ds.length} bản thu thật, ${muc} mục`);
if (JSON.stringify(khongThat.sort()) !== JSON.stringify([...KHONG_CO_THAT].sort())) loi.push(`cặp không có bản thật là [${khongThat.join(", ")}], đã khai [${KHONG_CO_THAT.join(", ")}]`);
if (giaTri.size !== 21) loi.push(`${giaTri.size} cặp mẫu, cần 21`);

// 4. Chiều đỏ: cấy một tên ba ký tự, một số năm chữ số và một tên nguồn thật vào bản chép trong bộ nhớ.
const mChu = moi.find((x) => x.chu), mSo = moi.find((x) => x.so);
if (!mChu || !mSo) thoat(2, "không tìm được mồi thật cho chiều đỏ");
for (const [ten, x, v] of [["tên ba ký tự", mChu, mChu.chu], ["số năm chữ số", mSo, mSo.so]]) {
  let bat = false;
  await chiaLuong(LUONG, [x.b], { giaTri: { [x.b.cap]: [...giaTri.get(x.b.cap).keys(), v] } }, (r) => { bat ||= r.trung.includes(giaTri.get(x.b.cap).size); }, 1);
  console.log(`chiều đỏ, cấy ${ten} thật: ${bat ? "bị bắt" : "LỌT"}`);
  if (!bat) loi.push(`cấy ${ten} thật không bị bắt`);
}
const lot = [...manh.keys()].filter((t) => !coTen(`{"x":"https://${t}.example.invalid/mau-1"}`)), oan = coTen('{"x":"https://example.invalid/mau-1","S02 cửa API":{},"y":"s16-thuoc-tinh"}');
const batTen = manh.size > 5 && lot.length === 0 && !oan;
console.log(`chiều đỏ, cấy từng mảnh tên nguồn thật (${manh.size} mảnh): ${lot.length ? `LỌT ${lot.length}` : "bị bắt"}; chữ giả hợp lệ: ${oan ? "BÁO OAN" : "không báo"}`);
if (!batTen) loi.push("cấy tên nguồn thật không bị bắt");

console.log(`mẫu ${loi.length ? "CHƯA SẠCH" : "sạch"}: ${loTen} tên nguồn thật, ${soTrung} giá trị trùng ngoài tập đóng · ${Math.round((Date.now() - t0) / 1000)} s`);
if (loi.length) thoat(1, cheTen(loi.join("\n"), cacTen));
