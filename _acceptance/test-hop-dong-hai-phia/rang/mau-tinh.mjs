// mau-tinh.mjs — BT4 E18 · AC-1, AC-2: phần soát bộ mẫu KHÔNG cần kho bản thu, sổ nguồn hay khoá máy thu. Chạy được ở mọi máy, trước khi
// xin khoá cho sach.mjs. Viết độc lập với test của khối thu (E1): đủ 21 cặp, 31 bộ; mọi giá trị thuộc dạng giả hay tập đóng; mọi bản dựng ĐẠT.
// Không in giá trị nào của mẫu, chỉ in đường, khuôn chữ đã che (a, #) và số đếm.
//   node mau-tinh.mjs [--goc <gốc cây khác>] [--chi <khoá>@<phiên bản>]
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { GOC, napTep, tam, thoat } from "./chung.mjs";
import { BO_GHI } from "./dot-bien.mjs";

const co = (t) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : null; };
const CAY = co("--goc") ?? GOC, CHI = co("--chi");
const MAU = join(CAY, "collector/contract/mau");
if (!existsSync(MAU)) thoat(2, "chưa có bộ mẫu");
const { giaMotDem } = await napTep(join(GOC, "pipeline/lib/s01-gia.mjs"));
const { bocS10, duBoLoc } = await napTep(join(GOC, "pipeline/lib/s10-bang-hang.mjs"));
const { locTangA } = await napTep(join(GOC, "pipeline/lib/s09-danh-ba-v16.mjs"));
const { HOP_DONG } = await napTep(join(CAY, "collector/contract/hop-dong.mjs"));
const { cheTen, kiemSnapshot } = await napTep(join(CAY, "collector/contract/kiem.mjs"));

/** Bộ nguồn × phiên bản × loại phải có trong mẫu (thiết kế §3): 31 bộ có bản ghi thật, thêm hai cặp dựng từ bộ thu. */
const HAI = ["listing", "listing-ref"];
const CAN = {
  "S01@1": HAI, "S01@2": HAI, "S01@3": ["listing-ref"], "S01@4": HAI, "S01@17": ["listing"],
  "S02@1": ["*"], "S02@2": ["*"], "S02@3": ["*"], "S02@4": ["*"],
  "S03@1": ["post"], "S03@3": ["post"], "S03@4": ["post"], "S03@6": ["post", "tai-bu-anh-2511"],
  "S06@1": ["ad"], "S06@5": ["ad"],
  "s08-danh-muc@4": ["inventory_unit", "inventory_unit/detail", "project_catalog"],
  "s09-danh-ba@15": ["danh-muc", "toa", "tang", "khu-thap-tang", "can-thap-tang"], "s09-danh-ba@16": ["quy-can", "can-cao-tang"],
  "s10-bang-hang@4": ["stock_table", "project_tree"], "s10-bang-hang@8": ["stock_table"],
  "s16-thuoc-tinh@14": ["mngt-can-chi-tiet"],
};
const BO_THU_GIA = ["S01@17", "s16-thuoc-tinh@14"];
const TRAN_BYTE = 120_000;

// Dạng giả được phép ở mọi đường (lời giao, mục khuôn tệp mẫu). Số 0 nhận không ra ai nên coi như tự do.
const soGia = (x) => {
  const a = Math.abs(x);
  if (a === 0 || [1, 1e3, 1e6].some((h) => a / h >= 900001 && a / h < 901000)) return true;
  if (a >= 900 && a < 1000 && a % 1 === 0.5) return true;
  return (a >= 978307200 && a < 978393600) || (a >= 978307200e3 && a < 978393600e3);
};
const DANG = [/^mau-\d{1,6}$/, /^\{TEN(_DAU)?\}$/, /^\{TEN_DAU\}-v2-[a-z-]+$/, /^\+8490000\d{4}$/, /^2001-01-0[1-9]([T ][\d:.]+(Z|\+07:00)?)?$/, /^[1-9]\/1\/2001$/, /^https:\/\/example\.invalid\/?(\/?(mau-\d{1,6}|900\d{3}))*\/?$/];
const laGia = (v) => v === null || typeof v === "boolean" || v === "" || (typeof v === "number" ? soGia(v) : DANG.some((r) => r.test(v)) || (/^-?\d+(\.\d+)?$/.test(v) && soGia(Number(v))));
const khopDuong = (mau, duong) => { const a = mau.split("."), b = duong.split("."); return a.length === b.length && a.every((x, i) => x === "*" || x === b[i]); };
const che = (v) => String(v).replace(/\d/g, "#").replace(/\p{L}/gu, "a").slice(0, 24);
const KHOA_TINH = /^[A-Za-z_$][\w$-]*$/;

/** Tên nguồn thật rút từ mã bộ thu của chính cây này, không chép vào đây. sach.mjs dưới khoá mới soát đủ theo sổ nguồn. */
const TEN_MA = new Map();
for (const d of ["collector/src/collectors", "collector/src/api", "pipeline"]) for (const f of readdirSync(join(GOC, d)).filter((x) => /\.(ts|mjs)$/.test(x)))
  for (const m of readFileSync(join(GOC, d, f), "utf8").matchAll(/\b(?:id|source|nguon):\s*["'`]([a-z][a-z0-9]{2,}-(?:listing|discovery|research|agent|ads))["'`]/gi)) TEN_MA.set(m[1], null); // chỉ ở ô khai nguồn: «user-agent» của HTTP không phải tên nguồn
if (TEN_MA.size < 5) thoat(2, `chỉ rút được ${TEN_MA.size} tên nguồn từ mã bộ thu, cần ít nhất 5`);
const NHAN_BO = BO_GHI.map((b) => b.nhan);
const cuaNguon = (nhan, khoa) => nhan.slice(0, 3).toLowerCase() === khoa.slice(0, 3).toLowerCase();

/** Soát một tệp mẫu. Trả danh sách lỗi, mỗi lỗi mở đầu bằng cặp. */
function soat(m, tap) {
  const cap = `${m.khoa}@${m.phienBan}`, loi = [], sai = new Map();
  const nho = (duong, kieu) => { const k = `«${duong.replace(/\.(\*|\d+)(?=\.|$)/g, ".*")}» ${kieu}`; sai.set(k, (sai.get(k) ?? 0) + 1); };
  const di = (v, duong) => {
    if (v && typeof v === "object") { for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v) && !laGia(k) && !(KHOA_TINH.test(k) && !/\d{4}/.test(k))) nho(duong, `khoá JSON lạ, dạng ${che(k)}`); di(x, `${duong}.${Array.isArray(v) ? "*" : k}`); } return; }
    if (duong.startsWith("banThu.coverage.") && Number.isInteger(v) && v > 0 && v < 10) return; // bộ đếm nhỏ của lượt thu
    if (laGia(v) || Object.entries(tap[cap] ?? {}).some(([k, ds]) => khopDuong(k, duong) && ds.includes(v))) return;
    nho(duong, `dạng ${che(v)}`);
  };
  const khai = HOP_DONG.nguon[m.khoa], thay = new Set();
  if (!khai?.schemaVersions.includes(m.phienBan)) return [`${cap}: không có trong bảng khuôn`];
  if (m.goc !== (BO_THU_GIA.includes(cap) ? "bo-thu-gia" : "ban-that")) loi.push(`${cap}: «goc» sai`);
  for (const b of m.banThu ?? []) {
    for (const t of ["startedAt", "finishedAt"]) if (!/^2001-01-0/.test(b[t] ?? "")) loi.push(`${cap} «${b.ten}»: ${t} không phải ngày giả`);
    if (/^S/.test(m.khoa) && !b.hauTo) loi.push(`${cap} «${b.ten}»: thiếu hauTo, lệnh dựng không chọn được tên`);
    di(b.coverage ?? {}, "banThu.coverage");
    if (b.error != null) di(b.error, "banThu.error");
    for (const it of b.items ?? []) {
      const nh = khai.nhanhTheoMeta?.[it.kind];
      const loai = khai.khuonTheoLoai?.[b.coverage?.loai] ? b.coverage.loai : Array.isArray(khai.kinds) ? (nh?.nhanh[it.meta?.[nh.truong]] ?? it.kind) : "*";
      thay.add(loai);
      if (it.source !== (m.khoa.startsWith("s") ? m.khoa : "{TEN}") && it.source !== "{TEN}") loi.push(`${cap} «${b.ten}»: source phải là {TEN}`);
      for (const n of ["sourceId", "fetchedAt", "payload", "meta", "seller"]) if (it[n] !== undefined) di(it[n], `${it.kind ?? b.ten}.${n}`);
    }
  }
  for (const l of CAN[cap] ?? []) if (!thay.has(l)) loi.push(`${cap}: thiếu loại ${l}`);
  const nhieu = [...sai].sort((a, b) => b[1] - a[1]);
  const tong = nhieu.reduce((s, [, n]) => s + n, 0);
  if (tong) loi.push(`${cap}: ${tong} giá trị ngoài dạng giả và tập đóng, ở ${nhieu.length} chỗ; nhiều nhất: ${nhieu.slice(0, 3).map(([k, n]) => `${k} ×${n}`).join(" · ")}`);
  if (Object.values(m.vangThu ?? {}).every((o) => Object.keys(o).length === 0)) loi.push(`${cap}: vangThu không có ô nào`);
  for (const [bo, o] of Object.entries(m.vangThu ?? {})) for (const k of Object.keys(o)) if (/^(item\d|coverage)/.test(k)) loi.push(`${cap}: ô vàng «${bo}» «${k}» không ở dạng <loại>.<đường>`);
  for (const bo of Object.keys(m.vangThu ?? {})) if (!NHAN_BO.includes(bo) || !cuaNguon(bo, m.khoa)) loi.push(`${cap}: khoá vangThu «${bo}» không phải tên bộ ghi nào của nguồn này; được phép: ${NHAN_BO.filter((n) => cuaNguon(n, m.khoa)).join(", ")}`);
  if (cheTen(JSON.stringify(m), TEN_MA) !== JSON.stringify(m)) loi.push(`${cap}: còn tên nguồn thật ở ${choTen(m).join(" · ")}`);
  return loi;
}
/** Chỗ còn tên thật: đường tới giá trị hay khoá JSON, tên đã che. */
function choTen(m) {
  const ra = new Set(), sach = (x) => cheTen(x, TEN_MA) === x;
  const di = (v, d) => {
    if (typeof v === "string" && !sach(v)) ra.add(`giá trị «${d}»`);
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { const t = `${d}.${Array.isArray(v) ? "*" : cheTen(k, TEN_MA)}`; if (!sach(k)) ra.add(`khoá «${t}»`); di(x, t); }
  };
  di(m, "mẫu");
  return [...ra].slice(0, 4);
}

/** Ô vàng phía thu và ô cùng chỗ ở mẫu phải nói cùng một điều: «<loại>[.<thứ tự>].<đường>». */
function soatVangThu(m) {
  const cap = `${m.khoa}@${m.phienBan}`, loi = [];
  for (const [bo, o] of Object.entries(m.vangThu ?? {})) for (const [k, v] of Object.entries(o)) {
    const [loai, ...con] = k.split("."), i = /^\d+$/.test(con[0]) ? Number(con.shift()) : null;
    const ds = m.banThu.flatMap((b) => b.items.filter((it) => it.kind === loai || b.coverage?.loai === loai || (b.ten ?? "").startsWith(loai)));
    const gt = (i === null ? ds : ds.slice(i, i + 1)).map((it) => JSON.stringify(con.reduce((x, t) => x?.[t], it)));
    if (!gt.includes(JSON.stringify(v))) loi.push(`${cap}: ô vàng «${bo}» «${k}» khác giá trị cùng chỗ ở mẫu`);
  }
  return loi;
}
const coSo = (v) => (typeof v === "number" ? v !== 0 : v && typeof v === "object" ? Object.values(v).some(coSo) : false);
const muc = (m) => m.banThu.flatMap((b) => b.items);
/** Bước nạp S02 lấy phạm vi và tên chỉ số từ đường dẫn của timeseries, nên đường ấy phải giữ đúng đoạn. */
const DUONG_CHI_SO = /\/(market|submarket)\/\d+\/metrics\/\w+/;
const loaiS02 = (m, d) => muc(m).some((it) => it.kind === `{TEN_DAU}-v2-${d}` && coSo(it.payload) && (d !== "timeseries" || DUONG_CHI_SO.test(it.payload?.url ?? "")));
/** Ràng buộc của bảng chờ: điểm số và chuỗi thời gian S02 có khoá ngoại tới thị trường, nên phải trỏ đúng mã của một mẫu market cùng phiên bản. */
const maThiTruong = (m) => new Set(muc(m).filter((it) => it.kind === "{TEN_DAU}-v2-market").map((it) => String(it.payload?.data?.payload?.id)));
const cuaS02 = (m, d) => muc(m).filter((it) => it.kind === `{TEN_DAU}-v2-${d}`);
const CHI_SO = { adr: ["avg_daily_rate"], occupancy: ["rate", "occupancy_rate"], revenue: ["revenue"], revpar: ["revpar"], listing_count: ["listing_count", "value", "count"] };
const chiSoDocDuoc = (it) => { const [, cs] = /\/metrics\/(\w+)/.exec(it.payload?.url ?? "") ?? []; return (it.payload?.data?.payload?.metrics ?? []).some((p) => p.date && [...(CHI_SO[cs] ?? [cs]), "value"].some((k) => typeof p[k] === "number")); };
const bocDuoc = (m) => muc(m).filter((it) => it.kind === "stock_table").every((it) => duBoLoc(it) && bocS10(it).dong.length > 0 && bocS10(it).dong.every((d) => !d.lech_khuon));
const locDuoc = (it) => { try { locTangA(it.kind, it.payload); return true; } catch { return false; } };
/** Điều bước nạp phải đọc ra được từ mẫu (lời giao, mục «Điều phía nạp cần ở mẫu»). Thiếu thì giá trị vàng phía nạp không ghim được ô nghĩa. */
const NAP_CAN = [
  ["S01@17", "một căn có giá đọc được: khối đặt phòng đúng hình bản thật, nhãn «cho N đêm», meta.hasPrice true", (m) => muc(m).some((it) => it.meta?.hasPrice === true && giaMotDem(it.payload).gia !== null)],
  ["S01@17", "một căn không có giá, meta.hasPrice false", (m) => muc(m).some((it) => it.meta?.hasPrice === false && giaMotDem(it.payload).gia === null)],
  ...[2, 3, 4].map((n) => [`S02@${n}`, "loại market và ít nhất một loại có số (score hay timeseries)", (m) => loaiS02(m, "market") && (loaiS02(m, "score") || loaiS02(m, "timeseries"))]),
  ["S02@4", "cả score lẫn timeseries có số, url của timeseries giữ đoạn /market/<số>/metrics/<chỉ số>", (m) => loaiS02(m, "score") && loaiS02(m, "timeseries")],
  ...[2, 4].map((n) => [`S02@${n}`, "market_id của score trùng payload.data.payload.id của mẫu market cùng tệp (khoá ngoại của bảng)", (m) => cuaS02(m, "score").every((it) => maThiTruong(m).has(String(it.payload?.data?.payload?.market_id)))]),
  ...[3, 4].flatMap((n) => [
    [`S02@${n}`, "số thị trường ở url của timeseries trùng payload.data.payload.id của mẫu market cùng tệp (khoá ngoại của bảng)", (m) => cuaS02(m, "timeseries").every((it) => maThiTruong(m).has(/\/market\/(\d+)\/metrics/.exec(it.payload?.url ?? "")?.[1]))],
    [`S02@${n}`, "chỉ số ở url của timeseries khớp ô số của metrics (avg_daily_rate đi với metrics/adr); lệch thì nạp 0 dòng", (m) => cuaS02(m, "timeseries").every(chiSoDocDuoc)],
  ]),
  ["s09-danh-ba@16", "mọi khoá của căn có trong bảng kiểm kê s09-danh-ba-v16-khoa.json", (m) => muc(m).every(locDuoc)],
  ...[4, 8].map((n) => [`s10-bang-hang@${n}`, "meta.request.block_type là 177 hay 178 và số ô của mỗi dòng đúng khuôn ấy (bảng chờ chỉ nhận hai số này)", bocDuoc]),
  ["s16-thuoc-tinh@14", "bedroom, bathroom là số nhỏ, khác 0 (cột smallint, trần 32767)", (m) => muc(m).every((it) => [it.payload?.bedroom, it.payload?.bathroom].every((v) => Number.isInteger(v) && v > 0 && v < 32768))],
  ["S03@6", "một bài có meta.albumMeta với group_layout_id, id_in_group dạng chữ và total_item_in_group khác 0", (m) => muc(m).some((it) => { const a = it.meta?.albumMeta; return typeof a?.group_layout_id === "string" && typeof a?.id_in_group === "string" && a?.total_item_in_group > 0; })],
  ["S06@1", "region_v2, price, size", (m) => muc(m).some((it) => ["region_v2", "price", "size"].every((k) => it.payload?.[k]))],
  ["S06@5", "coverage.methods.hienSo lớn hơn 0", (m) => m.banThu.some((b) => b.coverage?.methods?.hienSo > 0)],
  ["s08-danh-muc@4", "apartment_price khác early_payment_price", (m) => muc(m).some((it) => it.payload?.apartment_price > 0 && it.payload.apartment_price !== it.payload.early_payment_price)],
  ["s16-thuoc-tinh@14", "areaBuilding khác areaUsing, có salePrice", (m) => muc(m).some((it) => it.payload?.salePrice && it.payload?.areaBuilding && it.payload.areaBuilding !== it.payload.areaUsing)],
];

/** S09 có ô số thứ tự thật đang chạy qua 900001–900999 (đo ở máy thu 26/12), nên số giả của S09 phải ở dạng nhân 1.000 hay 1.000.000. */
const soGiaTrungS09 = (m) => {
  const ra = new Set();
  const di = (v, d) => { if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) di(x, `${d}.${Array.isArray(v) ? "*" : k}`); else if (/^900\d{3}$/.test(String(v)) && v !== "900000") ra.add(d); };
  for (const it of muc(m)) di({ sourceId: it.sourceId, payload: it.payload, meta: it.meta }, it.kind);
  return m.khoa === "s09-danh-ba" ? [...ra].map((d) => `s09-danh-ba@${m.phienBan}: số giả ở «${d}» nằm trong khoảng số thứ tự thật của S09; dùng dạng nhân 1.000`) : [];
};

const loi = [], tapTep = join(MAU, "tap-dong.json");
const tap = existsSync(tapTep) ? JSON.parse(readFileSync(tapTep, "utf8")) : {};
const mau = new Map();
const quet = (d) => {
  for (const f of readdirSync(d).sort()) {
    const p = join(d, f), ten = p.slice(MAU.length + 1);
    if (statSync(p).isDirectory()) { quet(p); continue; }
    const chu = readFileSync(p, "utf8");
    if (!/^v\d+\.json$/.test(f) && cheTen(chu, TEN_MA) !== chu) loi.push(`${ten}: còn tên nguồn thật`);
    if (/\/Users\/|\/home\//.test(chu)) loi.push(`${ten}: có đường thư mục của máy`);
    if (/\.mjs$/.test(f) && /\bnguon:\s*["'`](?!s\d\d-)/.test(chu)) loi.push(`${ten}: chép cứng tên nguồn; phải đọc từ sổ lúc chạy`);
    if (!/^v\d+\.json$/.test(f)) continue;
    const m = JSON.parse(chu), cap = `${m.khoa}@${m.phienBan}`;
    if (CHI && cap !== CHI) continue;
    if (ten !== `${m.khoa}/v${m.phienBan}.json`) loi.push(`${ten}: tên tệp không khớp ${cap}`);
    if (chu.length > TRAN_BYTE) loi.push(`${cap}: ${Math.round(chu.length / 1000)} KB, trần ${TRAN_BYTE / 1000} KB; cắt mỗi danh sách còn một hai phần tử`);
    mau.set(cap, m);
    loi.push(...soat(m, tap), ...soatVangThu(m), ...soGiaTrungS09(m), ...NAP_CAN.filter(([c, , dung]) => c === cap && !dung(m)).map(([, can]) => `${cap}: bước nạp cần ${can}`));
  }
};
quet(MAU);
const capCan = CHI ? [CHI] : Object.keys(CAN);
for (const c of capCan) if (!mau.has(c)) loi.push(`${c}: thiếu mẫu`);
for (const [k, v] of Object.entries(HOP_DONG.nguon)) for (const n of v.schemaVersions) if (!CHI && !CAN[`${k}@${n}`]) loi.push(`${k}@${n}: có trong bảng khuôn mà phép đo chưa biết`);

if (!CHI) for (const n of NHAN_BO) if (![...mau.values()].some((m) => Object.keys(m.vangThu?.[n] ?? {}).length)) loi.push(`${n}: không mẫu nào có ô vàng của bộ ghi này`);

// Dựng bằng chính lệnh của khối thu, với tên nguồn giả, rồi kiểm bằng chính lệnh kiểm.
const DUOI = { S01: ["listing", "discovery"], S02: ["research"], S03: ["agent"], S06: ["ads"] };
const ten = Object.fromEntries(Object.entries(DUOI).map(([k, ds]) => [k, ds.map((d) => `maunguon${k.toLowerCase()}-${d}`)]));
const bangTen = new Map(Object.entries(ten).flatMap(([k, ds]) => ds.map((t) => [t, k])));
const ra = tam("bt4-mau-"), tepTen = join(tam("bt4-ten-"), "ten.json");
writeFileSync(tepTen, JSON.stringify(ten));
let dat = 0, tong = 0;
for (const c of capCan.filter((x) => mau.has(x))) {
  let o;
  try { o = execFileSync(process.execPath, [join(MAU, "dung.mjs"), "--ra", join(ra, c), "--ten", tepTen, "--chi", c], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { tong += mau.get(c).banThu.length; loi.push(`${c}: lệnh dựng thoát ${e.status}: ${String(e.stderr).trim().split("\n")[0]}`); continue; }
  for (const d of o.split("\n").filter(Boolean).map((x) => JSON.parse(x))) {
    tong++;
    const r = kiemSnapshot(d.duong, bangTen);
    if (r.trangThai === "dat") dat++;
    else loi.push(`${c} «${d.ten}»: lệnh kiểm nói ${r.trangThai}: ${r.stdout.split("\n").filter((x) => /^LỆCH|^BỎ QUA/.test(x)).slice(0, 3).join(" | ")}`);
  }
}

// Chiều đỏ trên bản chép trong bộ nhớ: phép soát dạng phải bắt được giá trị trông như thật.
const goc = mau.get("s10-bang-hang@4") ?? [...mau.values()][0];
if (goc) {
  const nen = new Set(soat(goc, tap));
  for (const [t, v, k] of [["tên ba ký tự", "Anh", "ma"], ["số năm chữ số", 12345, "gia"], ["ngày ngoài 01/2001", "2026-12-01", "ngay"], ["mã làm khoá JSON", 1, "123456789"]]) {
    const b = structuredClone(goc);
    b.banThu[0].items[0].payload = { ...b.banThu[0].items[0].payload, [k]: v };
    const bat = soat(b, tap).some((x) => !nen.has(x));
    console.log(`chiều đỏ, cấy ${t}: ${bat ? "bị bắt" : "LỌT"}`);
    if (!bat) loi.push(`cấy ${t} không bị bắt`);
  }
  const s9 = soGiaTrungS09({ khoa: "s09-danh-ba", phienBan: 16, banThu: [{ items: [{ kind: "x", payload: { a: 900123, b: "900124", c: 900123000 } }] }] }).length === 2;
  console.log(`chiều đỏ, cấy số giả S09 trong khoảng số thật: ${s9 ? "bị bắt" : "LỌT"}`);
  if (!s9) loi.push("cấy số giả S09 trong khoảng số thật không bị bắt");
  for (const [t, lam, tim] of [
    ["khoá vangThu sai tên bộ ghi", (b) => { b.vangThu = { "S10 bang hang": { "stock_table.meta.rows": 1 } }; }, "không phải tên bộ ghi"],
    ["ô vàng khác mẫu", (b) => { const o = Object.values(b.vangThu)[0]; o[Object.keys(o)[0]] = "khac"; }, "khác giá trị cùng chỗ ở mẫu"],
    ["tên nguồn thật ở khoá JSON", (b) => { b.banThu[0].items[0].payload = { [[...TEN_MA.keys()][0].split("-")[0] + "Id"]: null }; }, "còn tên nguồn thật ở khoá"],
  ]) {
    const b = structuredClone(goc);
    lam(b);
    const bat = [...soat(b, tap), ...soatVangThu(b)].some((x) => !nen.has(x) && x.includes(tim));
    console.log(`chiều đỏ, cấy ${t}: ${bat ? "bị bắt" : "LỌT"}`);
    if (!bat) loi.push(`cấy ${t} không bị bắt`);
  }
}
const dsLoi = [...new Set(loi)];
const soDuong = Object.values(tap).reduce((s, o) => s + Object.keys(o).length, 0);
console.log(`bộ mẫu: ${capCan.filter((c) => mau.has(c)).length}/${capCan.length} cặp · ${dat}/${tong} bản dựng ĐẠT · tập đóng ${soDuong} đường`);
thoat(dsLoi.length ? 1 : 0, dsLoi.length ? `ĐỎ: ${dsLoi.length} chỗ\n${dsLoi.map((x) => `- ${x}`).join("\n")}` : "XANH: chạy được sach.mjs khi có khoá máy thu");
