// khong-doi.mjs — BT4 E15 · AC-10: bộ thu, bộ nạp chạy như trước vòng, trừ hai ô đã khai. Mười hai bộ ghi chạy với CÙNG nguồn giả ở hai mốc
// của moc.json, trên hai cây chép tạm; so bản ghi từng ô. Không DB, không khoá, không gọi nguồn. Không in tên nguồn hay giá trị, chỉ in đường ô.
//   node khong-doi.mjs
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { BO_GHI } from "./dot-bien.mjs";
import { CHINH, git, GOC, tam, thoat } from "./chung.mjs";

const MOC = JSON.parse(readFileSync(join(GOC, "_acceptance/test-hop-dong-hai-phia/rang/moc.json"), "utf8"));
const loi = [];
const khopTep = (mau, t) => new RegExp(`^${mau.replace(/[.]/g, "\\.").replace(/\*/g, "[^/]*")}$`).test(t);
const docO = (ref, t) => git("show", `${ref}:${t}`);
const dsTep = (...a) => git(...a).split("\n").filter(Boolean);
const laTest = (t) => /(^|\/)(tests?|__tests__)\/|\.(i?test)\.(ts|mjs)$/.test(t);
/** Tên tệp bộ thu cũ có mang tên nguồn: in tên bộ ghi thay cho tên tệp. */
const goiTen = (t) => BO_GHI.find((b) => dirname(t) === b.thuMuc && b.duoi.test(t.slice(b.thuMuc.length + 1)))?.nhan ?? t;

// ---- 1. Hai mốc, và mã của nhánh đúng bằng mốc cuối
console.log(`gốc  ${MOC.goc}\ncuối ${MOC.cuoi}`);
const LA_MA = /^(collector|pipeline|scripts|\.github)\/.*(?<!\.md)$/;
let main = "";
try { main = git("rev-parse", "--verify", "-q", "origin/main").trim(); } catch { thoat(2, "không đọc được origin/main"); }
const daGop = (() => { try { git("merge-base", "--is-ancestor", MOC.cuoi, main); return true; } catch { return false; } })();
if (daGop) console.log("mốc cuối đã ở main: bỏ bước so mã nhánh với mốc cuối");
else {
  const doi = dsTep("diff", "--name-only", git("merge-base", main, "HEAD").trim()).filter((t) => LA_MA.test(t));
  const coCuoi = new Set(dsTep("ls-tree", "-r", "--name-only", MOC.cuoi));
  const lech = doi.filter((t) => { let o = null; if (coCuoi.has(t)) o = docO(MOC.cuoi, t); return o !== (existsSync(join(GOC, t)) ? readFileSync(join(GOC, t), "utf8") : null); });
  console.log(`mã nhánh so với mốc cuối: ${doi.length} tệp, lệch ${lech.length}`);
  for (const t of lech) loi.push(`mã nhánh khác mốc cuối: ${goiTen(t)}`);
}

// ---- 2. Tệp mã chạy thật đổi giữa hai mốc: phải có tên và lý do trong moc.json
const chayThat = dsTep("diff", "--name-only", MOC.goc, MOC.cuoi, "--", "collector/src", "collector/openclaw", "collector/scripts", "pipeline").filter((t) => /\.(ts|mjs|js|sh|sql|yaml|plist)$/.test(t) && !laTest(t) && !t.startsWith("pipeline/lib/hop-dong-thu/"));
for (const t of chayThat) {
  const k = Object.keys(MOC.tep_ma_doi).find((m) => khopTep(m, t));
  if (k) console.log(`tệp đổi: ${goiTen(t)} — ${MOC.tep_ma_doi[k]}`);
  else loi.push(`tệp mã đổi mà chưa khai lý do: ${goiTen(t)}`);
}
const nap = dsTep("ls-tree", "-r", "--name-only", MOC.cuoi, "--", "pipeline").filter((t) => /^pipeline\/(import-|transform-airdna)[^/]*\.mjs$/.test(t));
const napDoi = nap.filter((t) => chayThat.includes(t));
console.log(`bộ nạp: ${nap.length} tệp, giống từng byte ${nap.length - napDoi.length}`);
// «Chỉ thêm chú thích» phải đúng thế: bỏ dòng chú thích thì hai bản bằng nhau.
const boChu = (s) => s.split("\n").filter((l) => !/^\s*(\/\/|$)/.test(l)).join("\n");
for (const t of napDoi) if (boChu(docO(MOC.goc, t)) !== boChu(docO(MOC.cuoi, t))) loi.push(`bộ nạp đổi mã, không chỉ chú thích: ${t}`);

// ---- 3. Không lượt thu, bước nạp, plist hay tệp lịch nào gọi lệnh của khuôn; test không trỏ vào dữ liệu thật
const GOI = /chi-them\.mjs|contract\/(kiem|luat|mau)|mau\/dung\.mjs|lib\/hop-dong-thu/;
// Lệnh kiểm chuẩn đầu ra của BT21 là lệnh chạy tay, chỉ đọc, gọi kiem.mjs: miễn đúng tệp ấy, nhưng ai ngoài thư mục đó gọi nó thì là gọi vòng.
const GOI_VONG = /chuan-dau-ra\/(chuan-dau-ra|ban-thu)/, KIEM_TAY = "scripts/chuan-dau-ra/";
const pham = (t, s) => (GOI.test(s) && t !== `${KIEM_TAY}ban-thu.mjs`) || (GOI_VONG.test(s) && !t.startsWith(KIEM_TAY));
const DUOC_GOI = /^(collector\/contract\/|pipeline\/lib\/hop-dong-thu\/|scripts\/(check-ci-test|ci-test-[a-z]+|suite-neu-doi)\.mjs$|scripts\/ranh-gioi)/;
let soat = 0;
for (const t of dsTep("ls-files", "collector", "pipeline", "scripts", "agent", "data-api").filter((x) => /\.(ts|mjs|cjs|js|sh|plist|json)$/.test(x) && !laTest(x) && !DUOC_GOI.test(x))) {
  soat++;
  const s = readFileSync(join(GOC, t), "utf8");
  if (pham(t, /package\.json$/.test(t) ? JSON.stringify({ ...JSON.parse(s).scripts, test: "", check: "" }) : s)) loi.push(`mã chạy thật gọi lệnh của khuôn: ${goiTen(t)}`);
}
console.log(`soát lời gọi lệnh kiểm: ${soat} tệp chạy thật`);
for (const [t, s] of [["scripts/thu-daily.sh", "node collector/contract/kiem.mjs ."], ["scripts/thu-daily.sh", "node scripts/chuan-dau-ra/chuan-dau-ra.mjs"], ["scripts/chuan-dau-ra/xet.mjs", 'import "../../collector/contract/kiem.mjs"']])
  if (pham(t, s)) console.log(`chiều đỏ, ${t} gọi «${s.match(/[\w-]+\.mjs/)[0]}»: bị bắt`); else loi.push(`chiều đỏ không cắn: ${t}`);
const testMoi = dsTep("diff", "--name-only", "--diff-filter=A", MOC.goc, MOC.cuoi, "--", "collector", "pipeline").filter(laTest);
for (const t of testMoi) if (/collector\/snapshots|\.oneinvest|localhost:5433|127\.0\.0\.1:5433/.test(docO(MOC.cuoi, t).replace(/^\s*(\/\/|\*).*$/gm, ""))) loi.push(`test trỏ vào dữ liệu thật: ${t}`);
console.log(`test mới: ${testMoi.length} tệp, không tệp nào được trỏ vào kho bản thu hay DB máy thu`);

// ---- 4. Mười hai bộ ghi ở hai mốc
const chay = (lenh, doi, opts) => new Promise((xong) => {
  const p = spawn(lenh, doi, { stdio: ["ignore", "pipe", "pipe"], ...opts });
  let chu = "";
  for (const s of [p.stdout, p.stderr]) s.on("data", (d) => { chu += d; });
  p.on("close", (ma) => xong({ ma, chu }));
});
/** Thân ngoặc cân bằng đứng ngay sau neo; neo phải thấy đúng một lần. */
function trich(s, neo) {
  if (s.split(neo).length !== 2) thoat(2, `mã cũ: neo «${neo}» có ${s.split(neo).length - 1} chỗ, cần đúng 1`);
  const d = s.indexOf(neo) + neo.length;
  let sau = 0;
  for (let i = d; i < s.length; i++) { if (s[i] === "{") sau++; else if (s[i] === "}" && --sau === 0) return s.slice(d, i + 1); }
  return thoat(2, `mã cũ: không đóng được ngoặc sau «${neo}»`);
}
const doanGiua = (s, tu, den) => { const a = s.indexOf(tu), b = s.indexOf(den, a); if (a < 0 || b < 0) thoat(2, `mã cũ: không thấy đoạn «${tu.slice(0, 40)}»`); return s.slice(a, b); };
/** Bản cũ không xuất hàm dựng. Rút NGUYÊN VĂN biểu thức dựng bản ghi của mã cũ rồi bọc thành hàm cùng tên với bản mới. */
function bocCu(d) {
  const tim = (r) => join(d, "pipeline", readdirSync(join(d, "pipeline")).filter((f) => r.test(f))[0]);
  const sua = (r, lam) => { const t = tim(r); writeFileSync(t, lam(readFileSync(t, "utf8"))); };
  const PUSH_QUET = "for (const ad of ads) {\n          if (!ad.list_id) continue;\n          items.push(";
  sua(/^collect-c.*\.mjs$/, (s) => `${s.replace(/^main\(\)\.catch.*$/m, "").replace("const SNAP_ROOT =", "let SNAP_ROOT =")}
export function dungItemQuet(ad, region, feed, page) { return (${trich(s, PUSH_QUET)}); }
async function ghiVao(c, i, v, g) { SNAP_ROOT = g; return writeSnapshot(c, i, v); }
export { ghiVao as writeSnapshot };\n`);
  sua(/^thu-so-s06\.mjs$/, (s) => `${s}\nexport { ghiSnapshot };\nexport function dungItemSoNguoiBan(v, kq) { return (${trich(s, "        batch.push(")}); }\n`);
  sua(/^bu-seller-v5\.mjs$/, (s) => `${s.split("\n").filter((l) => /^import /.test(l) && !/import-c/.test(l)).join("\n")}
export function dungItemsBu(thieu, accCua) { ${doanGiua(s, "const items = thieu.map(", "// 3. Ghi")} return items; }
export async function ghiSnapshotBu(items, { snapRoot: SNAP_ROOT }) { ${doanGiua(s, "const ts = new Date()", "console.log(`bản bù")} return { dir, snapshotId }; }\n`);
}
const TEST_THU = ["collector/src/test/hop-dong-ben-thu.test.ts", "collector/src/test/s01-hop-dong-thu.test.ts"];
/** Cây của một mốc, kèm test bên thu, khuôn và bộ mẫu của mốc cuối: cùng nguồn giả ở cả hai. */
function dungCay(ref, ten) {
  const d = tam(`bt4-${ten}-`);
  const chep = (r, ds) => { for (const t of ds) { mkdirSync(dirname(join(d, t)), { recursive: true }); writeFileSync(join(d, t), docO(r, t)); } };
  chep(ref, [...dsTep("ls-tree", "-r", "--name-only", ref, "--", "collector/src", "collector/package.json", "collector/tsconfig.json", "pipeline/lib"), ...dsTep("ls-tree", "--name-only", `${ref}:pipeline`).filter((f) => /\.(mjs|json|yaml)$/.test(f)).map((f) => `pipeline/${f}`)]);
  chep(MOC.cuoi, [...TEST_THU, ...dsTep("ls-tree", "-r", "--name-only", MOC.cuoi, "--", "collector/contract")]);
  for (const m of ["collector", "pipeline"]) symlinkSync(join(CHINH, m, "node_modules"), join(d, m, "node_modules"));
  return d;
}
// Ghi lại mọi bản ghi đi qua gzip: cả mười hai bộ ghi đều nén items bằng gzipSync. Bản trùng nhau chỉ ghi một lần, kèm tổng số lúc thoát.
const CHUAN = String.raw`(s) => s.replace(/20(?!01)\d\d-\d\d-\d\dT[\d:.]+Z?/g, "<giờ>").replace(/127\.0\.0\.1:\d+/g, "<máy giả>").replace(/\/(private\/)?(var|tmp)\/[^"\\\s]*/g, "<thư mục tạm>")`;
/** Giờ chạy, cổng và thư mục tạm khác nhau giữa hai lượt; giờ giả của mẫu (năm 2001) giữ nguyên. */
const chuan = eval(CHUAN); // cùng một chữ cho phép đo và cho tiến trình con
const MOC_NEN = join(tam("bt4-nen-"), "nen.mjs");
writeFileSync(MOC_NEN, `import zlib from "node:zlib"; import { appendFileSync } from "node:fs"; import { syncBuiltinESMExports } from "node:module";
const goc = zlib.gzipSync, chuan = ${CHUAN}, thay = new Set(), so = process.env.BT4_GHI; let tong = 0;
zlib.gzipSync = (b, ...a) => { if (so) { let v = null; try { v = JSON.parse(String(b)); } catch { /* không phải khối bản ghi */ } if (Array.isArray(v)) for (const x of v) { tong++; const c = chuan(JSON.stringify(x)); if (!thay.has(c)) { thay.add(c); appendFileSync(so, c + "\\n"); } } } return goc(b, ...a); };
syncBuiltinESMExports(); process.on("exit", () => { if (tong) appendFileSync(so, JSON.stringify({ tongBanGhi: tong }) + "\\n"); });\n`);
const LAI_S06 = `import { readFileSync } from "node:fs"; import { readdirSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
const [d, nhan, ra] = process.argv.slice(2); process.env.S06_SNAP_ROOT = ra; process.argv.length = 2;
const nap = (r) => import(pathToFileURL(join(d, "pipeline", readdirSync(join(d, "pipeline")).find((f) => r.test(f)))).href);
const mau = (v) => JSON.parse(readFileSync(join(d, "collector/contract/mau/S06/v" + v + ".json"), "utf8")).banThu[0].items[0];
const m1 = mau(1), m5 = mau(5), acc = String(m5.seller.accountRef).replace(/^S06:/, "");
if (nhan === "S06 quét tin") { const m = await nap(/^collect-c.*\\.mjs$/); const f = { cg: m1.meta.cg, st: m1.meta.st }; await m.writeSnapshot("vn", [m.dungItemQuet(m1.payload, { cityCode: m1.meta.city, region: m1.meta.region }, f, 1), m.dungItemQuet(m1.payload, { cityCode: m1.meta.city, region_v2: 900001 }, f, 2)], { startedAt: "x", discovered: 2, failed: 0, notes: [] }, ra); }
if (nhan === "S06 đuôi tin") { const m = await nap(/^collect-s06-duoi\\.mjs$/); const r = await m.thuDuoi({ moc: { daCo: [] }, layTrang: async (s) => (s === 1 ? [m1.payload] : []), trongStg: async () => new Set(), taoItem: m.taoItemS06({ city: m1.meta.city, cg: m1.meta.cg, st: String(m1.meta.st), region: m1.meta.region }) }); await m.ghiSnapshot({ goc: ra, city: "vn", items: r.tinMoi, coverage: { startedAt: "x" } }); }
if (nhan === "S06 số người bán") { const m = await nap(/^thu-so-s06\\.mjs$/); const source = readFileSync(join(d, "pipeline/thu-so-s06.mjs"), "utf8").match(/^ {10}source: "([a-z]+-ads)",$/m)[1]; const v = { list_id: m5.payload.list_id, account_id: acc }; await m.ghiSnapshot([m.dungItemSoNguoiBan(v, { status: "co-so", phone: m5.seller.phone }, { source }), m.dungItemSoNguoiBan({ ...v, account_id: null }, { status: "khong-nut", phone: null }, { source })], "vn"); }
if (nhan === "S06 bù số") { const m = await nap(/^bu-seller-v5\\.mjs$/); const i = m.dungItemsBu([[m5.payload.list_id, { at: m5.seller.seenAt, phone: m5.seller.phone }]], new Map([[m5.payload.list_id, acc]])); await m.ghiSnapshotBu(i, { snapRoot: ra }); }
process.exit(0);\n`;
const laiS06 = join(dirname(MOC_NEN), "s06.mjs");
writeFileSync(laiS06, LAI_S06);

async function bienDich(d, ten) {
  const r = await chay(join(d, "collector/node_modules/.bin/tsc"), [], { cwd: join(d, "collector") });
  if (r.ma !== 0) thoat(2, `cây ${ten} không biên dịch được: ${r.chu.split("\n").filter((l) => /error/.test(l)).slice(0, 3).map((l) => l.replace(/^[^(]*/, "")).join(" | ")}`);
}
async function ghiMot(d, b) {
  const ra = tam("bt4-ra-"), so = join(ra, "ghi.jsonl"), nha = join(ra, "nha"), tmp = join(ra, "tmp");
  for (const d of [nha, tmp]) mkdirSync(d);
  // TMPDIR riêng: bộ thu S10, S16 đặt tên tệp tạm theo mili giây, hai lượt khởi cùng lúc sẽ ghi chung một tệp.
  const env = { ...process.env, BT4_GHI: so, HOME: nha, TMPDIR: tmp, DATABASE_URL: "postgres://127.0.0.1:1/khong_noi", NODE_OPTIONS: `--import ${pathToFileURL(MOC_NEN).href}` };
  const r = b.thuMuc === "pipeline" ? await chay(process.execPath, [laiS06, d, b.nhan, join(ra, "ban")], { cwd: join(d, "pipeline"), env })
    : await chay(process.execPath, ["--test", "--test-concurrency=1", `--test-name-pattern=^bên thu · ${b.nhan}$`, ...TEST_THU.map((t) => `dist/test/${t.split("/").pop().replace(".ts", ".js")}`)], { cwd: join(d, "collector"), env });
  return { r, khoi: existsSync(so) ? readFileSync(so, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [] };
}
/** Đường các ô khác nhau, bỏ chỉ số mảng. */
function khac(a, b, d = "") {
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => khac(a[k], b[k], Array.isArray(a) ? d : d ? `${d}.${k}` : k));
  return Object.is(a, b) ? [] : [d];
}
const soSanh = (cu, moi) => (cu.length !== moi.length ? ["số bản ghi"] : [...new Set(khac(cu, moi))].sort());

const cu = dungCay(MOC.goc, "cu"), moi = dungCay(MOC.cuoi, "moi");
bocCu(cu);
const s02 = readdirSync(join(cu, "collector/src/collectors")).find((f) => /-research\.ts$/.test(f));
const tepS02 = join(cu, "collector/src/collectors", s02);
if (!/export \{ APP_ORIGIN \}/.test(readFileSync(tepS02, "utf8"))) appendFileSync(tepS02, "\nexport { APP_ORIGIN };\n"); // test cần hằng này; mã chạy không đổi
await Promise.all([bienDich(cu, "gốc"), bienDich(moi, "cuối")]);
const banCu = new Map();
let bang = 0, soBan = 0;
for (const b of BO_GHI) {
  const [x, y] = await Promise.all([ghiMot(cu, b), ghiMot(moi, b)]);
  if (x.khoi.length === 0 || y.khoi.length === 0) { loi.push(`${b.nhan}: không ghi được bản nào (gốc ${x.khoi.length}, cuối ${y.khoi.length} dòng): ${chuan((x.khoi.length ? y : x).r.chu).split("\n").filter((l) => /rror|✖/.test(l)).slice(0, 2).join(" | ").slice(0, 240)}`); continue; }
  if (y.r.ma !== 0) loi.push(`${b.nhan}: ca bên thu ở mốc cuối không xanh`);
  banCu.set(b.nhan, x.khoi);
  const o = soSanh(x.khoi, y.khoi), khai = [...(MOC.o_doi[b.nhan] ?? [])].sort();
  const so = x.khoi.reduce((n, k) => n + (k.tongBanGhi ?? 0), 0);
  soBan += so;
  console.log(`${b.nhan}: ${so} bản ghi, ô khác: ${o.join(", ") || "không"}`);
  if (JSON.stringify(o) === JSON.stringify(khai)) bang++;
  else loi.push(`${b.nhan}: ô khác [${o.join(", ")}], đã khai [${khai.join(", ")}]`);
}
console.log(`${bang}/${BO_GHI.length} bộ ghi: ${soBan} bản ghi bằng nhau từng ô, trừ ô đã khai`);

// ---- 5. Chiều đỏ: đổi thêm một ô ở bản chép mốc cuối thì phải thấy, gọi đúng tên ô
const hong = dungCay(MOC.cuoi, "hong");
const HONG = ["S08 danh mục", "S10 bảng hàng", "S06 đuôi tin"].map((n) => BO_GHI.find((b) => b.nhan === n));
for (const b of HONG) {
  const t = join(hong, b.thuMuc, readdirSync(join(hong, b.thuMuc)).find((f) => b.duoi.test(f)));
  const s = readFileSync(t, "utf8"), [, neo, thay] = b.tinh;
  if (s.split(neo).length !== 2) thoat(2, `${b.nhan}: neo của ô ${b.tinh[0]} không thấy đúng một chỗ`);
  writeFileSync(t, s.replace(neo, () => thay));
}
await bienDich(hong, "làm hỏng");
for (const b of HONG) {
  const o = banCu.has(b.nhan) ? soSanh(banCu.get(b.nhan), (await ghiMot(hong, b)).khoi) : [];
  const bat = o.some((x) => x.split(".").pop() === b.tinh[0]);
  console.log(`chiều đỏ, đổi ô ${b.tinh[0]} của ${b.nhan}: ${bat ? "bị bắt" : `LỌT (thấy: ${o.join(", ") || "không"})`}`);
  if (!bat) loi.push(`${b.nhan}: đổi ô ${b.tinh[0]} không bị bắt`);
}
thoat(loi.length ? 1 : 0, loi.length ? `ĐỎ: ${loi.length} chỗ\n${loi.map((x) => `- ${x}`).join("\n")}` : "XANH");
