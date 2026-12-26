// dot-bien.mjs — BT4 E4 (thu-truong) · E5 (thu-nghia) · E7 (nap): làm hỏng từng bộ ghi, bộ nạp trên BẢN CHÉP; test phải đỏ và gọi đúng tên.
// Neo sửa không thấy đúng một lần thì thoát 2: bản không đổi mà đỏ vì lý do khác không được tính là bị bắt.
// Tệp bộ thu tìm bằng đuôi tên, để hồ sơ không chép tên nguồn thật. Không gọi nguồn; chế độ nap chỉ chạy trên DB oneinvest_suite_*.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { GOC, napTep, tam, thoat } from "./chung.mjs";

const CHE_DO = process.argv[2];
const SONG_SONG = 4;
const THU = "collector/src/collectors", ONG = "pipeline";
const bo = (nhan, thuMuc, duoi, truong, them, tinh) => ({ nhan, thuMuc, duoi, truong, them, tinh });
/** Mười hai bộ ghi. truong: [tên trường, neo, thay] bỏ một trường bắt buộc; them: [neo, thay] thêm trường TRUONG_MOI; tinh: [tên ô, neo, thay] đổi cách tính. */
const MOI = "truongMoiThu";
export const BO_GHI = [
  bo("S01 danh sách", THU, /-discovery\.ts$/, ["href", "payload: { href: c.href, ", "payload: { "], ["page: pages }", `page: pages, ${MOI}: 1 }`], ["page", "page: pages }", "page: pages + 1 }"]),
  bo("S01 chi tiết", THU, /-listing\.ts$/, ["hasPrice", "    hasPrice: !!pdpStr,\n", ""], ["hasPrice: !!pdpStr,", `hasPrice: !!pdpStr, ${MOI}: 1,`], ["hasPrice", "hasPrice: !!pdpStr,", "hasPrice: !pdpStr,"]),
  bo("S02 cửa API", THU, /-research\.ts$/, ["reqBody", "reqBody: body ?? null, ", ""], ["meta: { apiPath: path }", `meta: { apiPath: path, ${MOI}: 1 }`], null),
  bo("S03 tin nhóm", "collector/src/api", /^server\.ts$/, ["conversationId", "conversationId: m.conversationId ?? null,", ""], ["          ts: m.ts,", `          ts: m.ts, ${MOI}: 1,`], null),
  bo("S08 danh mục", THU, /^s08-danh-muc\.ts$/, ["state", "        state: ctx.state,\n", ""], ["        state: ctx.state,", `        state: ctx.state, ${MOI}: 1,`], ["productCode", "productCode: `project-${d.id}`", "productCode: `mau-${d.id}`"]),
  bo("S09 quỹ căn", THU, /^s09-quy-can\.ts$/, ["tongNguon", "tongNguon: tong, ", ""], ["soCanNhan: ds.length,", `soCanNhan: ds.length, ${MOI}: 1,`], ["soCanNhan", "soCanNhan: ds.length,", "soCanNhan: ds.length + 1,"]),
  bo("S10 bảng hàng", THU, /^s10-bang-hang\.ts$/, ["rows", "rows: n, projectLabel", "projectLabel"], ["rows: n, projectLabel", `rows: n, ${MOI}: 1, projectLabel`], ["rows", "rows: n, projectLabel", "rows: n + 1, projectLabel"]),
  bo("S16 thuộc tính", THU, /^s16-thuoc-tinh\.ts$/, ["toa", "khu: u.khuAlias, toa: u.tower }", "khu: u.khuAlias }"], ["khu: u.khuAlias, toa: u.tower }", `khu: u.khuAlias, toa: u.tower, ${MOI}: 1 }`], null),
  bo("S06 quét tin", ONG, /^collect-c.*\.mjs$/, ["cg", "cg: feed.cg, st: feed.st, page }", "st: feed.st, page }"], ["cg: feed.cg, st: feed.st, page }", `cg: feed.cg, st: feed.st, page, ${MOI}: 1 }`], ["page", "cg: feed.cg, st: feed.st, page }", "cg: feed.cg, st: feed.st, page: page - 1 }"]),
  bo("S06 đuôi tin", ONG, /^collect-s06-duoi\.mjs$/, ["st", ", cg, st, page },", ", cg, page },"], [", cg, st, page },", `, cg, st, page, ${MOI}: 1 },`], ["page", ", cg, st, page },", ", cg, st, page: page + 1 },"]),
  bo("S06 số người bán", ONG, /^thu-so-s06\.mjs$/, ["accountRef", "accountRef: v.account_id ? `S06:${v.account_id}` : null,", ""], ["displayName: null,", `displayName: null, ${MOI}: 1,`], ["phoneStatus", 'phoneStatus: kq.phone ? "available" : "error"', 'phoneStatus: kq.phone ? "error" : "available"']),
  bo("S06 bù số", ONG, /^bu-seller-v5\.mjs$/, ["displayName", "displayName: null,", ""], ["displayName: null,", `displayName: null, ${MOI}: 1,`], ["phoneStatus", 'phoneStatus: "available"', 'phoneStatus: "error"']),
];

const CHUNG = "import-airbnb.mjs", LIB = "lib/";
/** Bản làm hỏng theo trường của phía nạp: [cặp, việc, tệp, [[neo, thay], …]]. S09 không có ô số nên hoán hai ô. */
export const SAI_TRUONG = [
  ["S01@1", "tên tin đọc từ đường dẫn", CHUNG, [["it.payload?.title ?? null,\n            it.payload?.href", "it.payload?.href ?? null,\n            it.payload?.href"]]],
  ["S01@1", "số đêm tối thiểu nhân 1.000", CHUNG, [["d.minNights ?? null", "(d.minNights ?? 0) * 1000"]]],
  ["S02@4", "tên thị trường đọc từ mã nước", "@S02", [["payload.name ?? null, payload.country_code", "payload.country_code ?? null, payload.country_code"]]],
  ["S02@4", "mọi ô số nhân 1.000", "@S02", [["b.category === cat)?.value ?? null;", "b.category === cat)?.value * 1000 || null;"], ["[scopeId, metric, date.slice(0, 7), value]", "[scopeId, metric, date.slice(0, 7), value * 1000]"]]],
  ["S03@1", "chữ bài đọc từ tên nhóm", CHUNG, [['it.payload?.text ?? ""', 'it.payload?.group ?? ""']]],
  ["S03@6", "số ảnh của album nhân 1.000", CHUNG, [["kq.total_item_in_group = a.total_item_in_group;", "kq.total_item_in_group = a.total_item_in_group * 1000;"]]],
  ["S06@1", "tiêu đề đọc từ chữ giá", "@S06", [["a.subject ?? null,", "a.price_string ?? null,"]]],
  ["S06@1", "giá nhân 1.000", "@S06", [["a.price ?? null, a.price_string", "(a.price ?? 0) * 1000, a.price_string"]]],
  ["s08-danh-muc@4", "giá đọc từ giá trả sớm", "import-s08-row.mjs", [["apartment_price: s08Num(p.apartment_price)", "apartment_price: s08Num(p.early_payment_price)"]]],
  ["s08-danh-muc@4", "giá nhân 1.000", "import-s08-row.mjs", [["apartment_price: s08Num(p.apartment_price)", "apartment_price: s08Num(p.apartment_price) * 1000"]]],
  ["s08-danh-muc@4", "bỏ đọc chi tiết dự án", `${LIB}s08-du-an.mjs`, [["if (!det.has(k)) det.set(k, it);", "void det;"]]],
  ["s09-danh-ba@16", "meta đọc từ payload", "import-s09-danh-ba.mjs", [["        it.meta ?? {},", "        payload ?? {},"]]],
  ["s09-danh-ba@15", "hoán loại và mã", "import-s09-danh-ba.mjs", [["        kind,\n        sourceId,", "        sourceId,\n        kind,"]]],
  ["s10-bang-hang@4", "mã căn đọc từ phân khu", `${LIB}s10-bang-hang.mjs`, [["unit_number: rongThanhNull(o[k.ma])", "unit_number: rongThanhNull(o[k.phanKhu])"]]],
  ["s10-bang-hang@8", "diện tích đất nhân 1.000", `${LIB}s10-bang-hang.mjs`, [["lot_size_m2: soM2(o[k.dtDat])", "lot_size_m2: soM2(o[k.dtDat]) * 1000"]]],
  ["s16-thuoc-tinh@14", "diện tích tim tường đọc từ thông thuỷ", "import-s16-chi-tiet.mjs", [["soThuc(p.areaBuilding)", "soThuc(p.areaUsing)"]]],
  ["s16-thuoc-tinh@14", "giá nhân 1.000", "import-s16-chi-tiet.mjs", [["soNguyen(p.salePrice)", "soNguyen(p.salePrice * 1000)"]]],
];

/** Sửa đúng một chỗ; neo vắng hay lặp thì dừng cả phép đo. */
export function sua(tep, cap) {
  let s = readFileSync(tep, "utf8");
  for (const [neo, thay] of cap) {
    const n = s.split(neo).length - 1;
    if (n !== 1) thoat(2, `neo «${neo.trim().slice(0, 60)}» có ${n} chỗ, cần đúng 1`);
    s = s.replace(neo, () => thay);
  }
  writeFileSync(tep, s);
}
export function suaPhienBan(tep, hang, n) {
  const s = readFileSync(tep, "utf8");
  const m = s.match(new RegExp(`(export const ${hang} = \\[)([^\\]]*)(\\])`));
  const ds = (m?.[2] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!ds.includes(String(n))) thoat(2, `danh sách ${hang} không có phiên bản ${n}`);
  writeFileSync(tep, s.replace(m[0], `${m[1]}${ds.filter((x) => x !== String(n)).join(", ")}${m[3]}`));
}

const chay = (lenh, doi, opts) => new Promise((xong) => {
  const p = spawn(lenh, doi, { stdio: ["ignore", "pipe", "pipe"], ...opts });
  let chu = "";
  p.stdout.on("data", (d) => { chu += d; });
  p.stderr.on("data", (d) => { chu += d; });
  p.on("close", (ma) => xong({ ma, chu }));
});
/** Chạy các việc, tối đa `so` việc cùng lúc. */
async function hang(viec, so) {
  const cho = [...viec];
  const ra = [];
  await Promise.all(Array.from({ length: so }, async () => { while (cho.length) ra.push(await cho.shift()()); }));
  return ra;
}
const noiThuVien = (tu, den) => { if (existsSync(join(GOC, tu, "node_modules"))) symlinkSync(realpathSync(join(GOC, tu, "node_modules")), join(den, tu, "node_modules")); };
const goc = tam("bt4-dot-bien-");
process.on("exit", () => rmSync(goc, { recursive: true, force: true }));
let so = 0;

function banChepNap() {
  const d = join(goc, `n${++so}`);
  mkdirSync(join(d, "pipeline"), { recursive: true });
  for (const f of readdirSync(join(GOC, "pipeline"), { withFileTypes: true })) if (f.isFile()) cpSync(join(GOC, "pipeline", f.name), join(d, "pipeline", f.name));
  cpSync(join(GOC, "pipeline/lib"), join(d, "pipeline/lib"), { recursive: true });
  noiThuVien("pipeline", d);
  return join(d, "pipeline");
}

async function cheDoNap() {
  const { BO_NAP, docVang, nhan } = await napTep(join(GOC, "pipeline/lib/hop-dong-thu/nap.mjs"));
  const { lyDoTuChoi } = await napTep(join(GOC, "pipeline/lib/db-thu-chot.mjs"));
  const tuChoi = lyDoTuChoi(process.env.DATABASE_URL ?? "");
  if (tuChoi) thoat(2, tuChoi);
  const test = join(GOC, "pipeline/tests/hop-dong-thu-nap.test.mjs");
  const mot = (pipe, chi) => chay(process.execPath, ["--test", "--test-name-pattern", "bộ nạp thật", test], { cwd: join(GOC, "pipeline"), env: { ...process.env, HOP_DONG_PIPE: pipe, HOP_DONG_CHI: chi } });
  const vang = docVang();
  const cap = vang.map(nhan);
  const bang = [];
  for (const v of vang) {
    const ten = nhan(v);
    // Mẫu có điểm hay chỉ số thì DB chặn trước ở khoá ngoại tới thị trường; mẫu chỉ có thị trường thì đếm ra 0 dòng.
    if (v.khoa === "S02") { bang.push([ten, "bỏ đọc loại thị trường", (p) => sua(join(p, BO_NAP.S02), [['-v2-market" && payload?.id', '-v2-khac" && payload?.id']]), /airdna_markets: 0 dòng|airdna_(scores|market_metrics)_airdna_id_fkey/]); continue; }
    const hang = { "s09-danh-ba": "SCHEMA_DANH_BA", "s16-thuoc-tinh": "SCHEMA_CHI_TIET" }[v.khoa] ?? "SUPPORTED_SCHEMA_VERSIONS";
    bang.push([ten, `thôi nhận phiên bản ${v.phienBan}`, (p) => suaPhienBan(join(p, BO_NAP[v.khoa]), hang, v.phienBan), /chưa hỗ trợ/]);
  }
  for (const [ten, viec, tep, sua1] of SAI_TRUONG) {
    if (!cap.includes(ten)) thoat(2, `${ten} không có trong giá trị vàng`);
    bang.push([ten, viec, (p) => sua(join(p, tep.startsWith("@") ? BO_NAP[tep.slice(1)] : tep), sua1), /, cần /]);
  }
  // Hai cặp cùng nguồn đụng chung dòng trong DB nên chạy nối tiếp trong một nhóm; các nguồn chạy cùng lúc.
  const nhom = new Map();
  for (const b of bang) nhom.set(b[0].split("@")[0], [...(nhom.get(b[0].split("@")[0]) ?? []), b]);
  const loi = [], batTheoCap = new Set(), truongTheoNguon = new Map();
  await hang([...nhom].map(([khoa, ds]) => async () => {
    for (const ten of new Set(ds.map((d) => d[0]))) {
      const r = await mot(banChepNap(), ten);
      if (r.ma !== 0 || !r.chu.includes(`bên nạp: ${ten} nạp đúng`)) loi.push(`đối chứng ${ten} không xanh trên bản chép không sửa`);
    }
    for (const [ten, viec, lam, mong] of ds) {
      const p = banChepNap();
      lam(p);
      const r = await mot(p, ten);
      const dong = r.chu.split("\n").find((l) => l.includes(ten) && mong.test(l));
      const bat = r.ma !== 0 && Boolean(dong);
      const thay = dong ?? r.chu.split("\n").find((l) => /^\s*\+\s+["'`]/.test(l) && l.includes(ten)) ?? "";
      console.log(`${bat ? "bắt" : "LỌT"}  ${ten} · ${viec}${bat ? "" : ` (test thoát ${r.ma})`}: ${thay.trim().slice(0, bat ? 200 : 900)}`);
      if (!bat) loi.push(`${ten}: «${viec}» không bị bắt`);
      else { batTheoCap.add(ten); if (mong.source.includes("cần")) truongTheoNguon.set(khoa, (truongTheoNguon.get(khoa) ?? 0) + 1); }
    }
  }), SONG_SONG);
  const nguonDu = Object.keys(BO_NAP).filter((k) => (truongTheoNguon.get(k) ?? 0) >= 2).length;
  console.log(`${batTheoCap.size}/${cap.length} cặp có bản làm hỏng bị bắt · ${nguonDu}/${Object.keys(BO_NAP).length} nguồn bắt được cả đọc sai trường lẫn sai số`);
  if (cap.length < 21) loi.push(`mới có ${cap.length} cặp, cần 21`);
  return loi;
}

/** Bản chép đủ để chạy test bên thu: khối thu (biên dịch lại) và bốn bộ ghi S06 còn ở đường ống. */
function banChepThu() {
  const d = join(goc, `t${++so}`);
  mkdirSync(join(d, "collector"), { recursive: true });
  for (const f of ["src", "contract", "package.json", "tsconfig.json"]) cpSync(join(GOC, "collector", f), join(d, "collector", f), { recursive: true });
  mkdirSync(join(d, "pipeline/tests"), { recursive: true });
  for (const f of readdirSync(join(GOC, "pipeline"), { withFileTypes: true })) if (f.isFile()) cpSync(join(GOC, "pipeline", f.name), join(d, "pipeline", f.name));
  cpSync(join(GOC, "pipeline/lib"), join(d, "pipeline/lib"), { recursive: true });
  for (const f of readdirSync(join(GOC, "pipeline/tests")).filter((x) => x.startsWith("hop-dong-thu-ghi-s06"))) cpSync(join(GOC, "pipeline/tests", f), join(d, "pipeline/tests", f));
  noiThuVien("pipeline", d);
  noiThuVien("collector", d);
  return d;
}
/** Đổi mọi ô vàng của một bộ ghi trong bộ mẫu của bản chép. Test không đọc ô vàng thì vẫn xanh, và bị gọi tên. */
function doiVang(d, nhan) {
  const goc = join(d, "collector/contract/mau");
  let n = 0;
  for (const f of readdirSync(goc, { recursive: true }).filter((x) => /v\d+\.json$/.test(x))) {
    const m = JSON.parse(readFileSync(join(goc, f), "utf8")), o = m.vangThu?.[nhan];
    if (!o) continue;
    for (const k of Object.keys(o)) { o[k] = "vang-da-doi"; n++; }
    writeFileSync(join(goc, f), JSON.stringify(m, null, 1));
  }
  if (n === 0) thoat(2, `${nhan}: bộ mẫu không có ô vàng nào`);
}
const tepCua = (d, b) => {
  const ds = readdirSync(join(d, b.thuMuc)).filter((f) => b.duoi.test(f));
  if (ds.length !== 1) thoat(2, `${b.nhan}: thấy ${ds.length} tệp bộ ghi, cần đúng 1`);
  return join(d, b.thuMuc, ds[0]);
};
async function chayThu(d, laKhoiThu) {
  // Bản làm hỏng lỡ gọi DB hay tệp phiên thì gặp cổng đóng và thư mục nhà trống, không rơi về DB máy thu.
  // TMPDIR riêng: bộ thu S10, S16 đặt tên tệp tạm theo mili giây, bốn bản chép chạy cùng lúc có thể ghi chung một tệp.
  const nha = join(d, "nha"), tmp = join(d, "tmp");
  for (const x of [nha, tmp]) mkdirSync(x, { recursive: true });
  const env = { ...process.env, DATABASE_URL: "postgres://127.0.0.1:1/khong_noi", HOME: nha, TMPDIR: tmp };
  if (laKhoiThu) {
    const t = await chay(join(d, "collector/node_modules/.bin/tsc"), [], { cwd: join(d, "collector") });
    if (t.ma !== 0) return { ma: -1, chu: t.chu };
    const ds = readdirSync(join(d, "collector/dist/test")).filter((f) => /^(hop-dong-.*|s01-hop-dong-thu)\.test\.js$/.test(f)).map((f) => `dist/test/${f}`);
    if (ds.length === 0) thoat(2, "chưa có test bên thu ở collector/src/test/hop-dong-*.test.ts");
    return chay(process.execPath, ["--test", ...ds], { cwd: join(d, "collector"), env });
  }
  const ds = readdirSync(join(d, "pipeline/tests")).map((f) => `tests/${f}`);
  if (ds.length === 0) thoat(2, "chưa có test bốn bộ ghi S06");
  return chay(process.execPath, ["--test", ...ds], { cwd: join(d, "pipeline"), env });
}

async function cheDoThu(nghia) {
  const loi = [];
  const laKhoiThu = (b) => b.thuMuc !== ONG;
  for (const k of [true, false]) {
    const r = await chayThu(banChepThu(), k);
    if (r.ma !== 0) loi.push(`đối chứng ${k ? "khối thu" : "bốn bộ ghi S06"} không xanh trên bản chép không sửa`);
  }
  if (loi.length) return loi;
  const viec = BO_GHI.flatMap((b) => {
    if (!nghia) return [[b, `bỏ ${b.truong[0]}`, b.truong.slice(1), (l) => new RegExp(`\\b${b.truong[0]}\\b`).test(l)]];
    return [
      [b, `thêm ${MOI}`, b.them, (l) => l.includes(MOI) && /trường mới.*chưa ra phiên bản mới/.test(l)],
      [b, "đổi ô vàng của mẫu", null, (l) => l.includes("vang-da-doi")],
      ...(b.tinh ? [[b, `đổi cách tính ${b.tinh[0]}`, b.tinh.slice(1), (l) => new RegExp(`\\b${b.tinh[0]}\\b`).test(l)]] : []),
    ];
  });
  let bat = 0;
  await hang(viec.map(([b, ten, cap, dung]) => async () => {
    const d = banChepThu();
    if (cap) sua(tepCua(d, b), [cap]);
    else doiVang(d, b.nhan);
    const r = await chayThu(d, laKhoiThu(b));
    if (r.ma === -1) thoat(2, `${b.nhan} · ${ten}: bản làm hỏng không biên dịch được, không đo được gì`);
    const dong = r.chu.split("\n").find(dung);
    if (r.ma !== 0 && dong) bat++;
    else loi.push(`${b.nhan}: «${ten}» không bị bắt`);
    console.log(`${r.ma !== 0 && dong ? "bắt" : "LỌT"}  ${b.nhan} · ${ten}`);
  }), SONG_SONG);
  const khongO = BO_GHI.filter((b) => !b.tinh).map((b) => b.nhan);
  if (nghia) {
    console.log(`không có ô tự tính: ${khongO.join(", ")}`);
    if (khongO.length > 3) loi.push("quá ba bộ ghi không có ô tự tính");
  }
  console.log(`${bat}/${viec.length} bản làm hỏng bị bắt`);
  return loi;
}

/** Chỉ thử neo trên bản chép, không chạy test: chạy được ở mọi máy, trước khi có bộ mẫu. */
async function cheDoNeo() {
  const { BO_NAP } = await napTep(join(GOC, "pipeline/lib/hop-dong-thu/nap.mjs"));
  let n = 0;
  for (const b of BO_GHI) for (const cap of [b.truong.slice(1), b.them, ...(b.tinh ? [b.tinh.slice(1)] : [])]) { sua(tepCua(banChepThu(), b), [cap]); n++; }
  for (const [, , tep, cap] of SAI_TRUONG) { sua(join(banChepNap(), tep.startsWith("@") ? BO_NAP[tep.slice(1)] : tep), cap); n++; }
  for (const [k, hang, ds] of [["S01", "SUPPORTED_SCHEMA_VERSIONS", [1, 2, 3, 4, 6, 8, 17]], ["S06", "SUPPORTED_SCHEMA_VERSIONS", [1, 5]], ["s09-danh-ba", "SCHEMA_DANH_BA", [15, 16]], ["s16-thuoc-tinh", "SCHEMA_CHI_TIET", [14]]])
    for (const v of ds) { suaPhienBan(join(banChepNap(), BO_NAP[k]), hang, v); n++; }
  console.log(`${n} neo đều thấy đúng một chỗ`);
  return [];
}

const CAC_CHE_DO = { neo: cheDoNeo, nap: cheDoNap, "thu-truong": () => cheDoThu(false), "thu-nghia": () => cheDoThu(true) };
if (process.argv[1]?.endsWith("dot-bien.mjs")) {
  if (!CAC_CHE_DO[CHE_DO]) thoat(2, `dùng: node dot-bien.mjs ${Object.keys(CAC_CHE_DO).join("|")}`);
  const loi = await CAC_CHE_DO[CHE_DO]();
  thoat(loi.length ? 1 : 0, loi.length ? `ĐỎ:\n${loi.join("\n")}` : "XANH");
}
