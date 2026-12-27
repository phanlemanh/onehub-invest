// chi-them.test.mjs — E8 BT4 lần 1 (claudedp-2512-8): lệnh luật chỉ-thêm.
// Dựng repo git tạm: gốc là bảng khuôn rút gọn (chỉ KIEU_TRUONG, import được);
// nhánh làm việc sửa bảng: (a) chỉ thêm khoá mới → thoát 0; (b) đổi kiểu khoá cũ
// → thoát 1 kèm khoá phẳng; (c) xoá khoá cũ → thoát 1; (d) --goc không đọc được
// → thoát 2; (e) có mẫu ở gốc thì dòng «cặp khuôn» đếm đúng.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { HOP_DONG } from "../hop-dong.mjs";

const CHI_THEM = fileURLToPath(new URL("./chi-them.mjs", import.meta.url));

const BANG_HOP_DONG = readFileSync(
  fileURLToPath(new URL("../hop-dong.mjs", import.meta.url)),
  "utf8",
);

function dungRepo(bangHopDong, { mau = false, bangLamViec = null } = {}) {
  const goc = mkdtempSync(join(tmpdir(), "chi-them-test-"));
  const git = (args) => execSync(`git ${args}`, { cwd: goc, encoding: "utf8" });
  mkdirSync(join(goc, "collector", "contract", "luat"), { recursive: true });
  // commit gốc: bảng chưa sửa (đúng luồng thực — gốc là bảng trước vòng)
  writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), bangHopDong);
  if (mau) {
    mkdirSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1"), { recursive: true });
    writeFileSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1", "v1.json"), "{}");
  }
  git('init -q && git config user.email z@l && git config user.name z');
  git('add -A && git commit -qm goc');
  // bảng làm việc ghi SAU commit gốc (--goc HEAD so đĩa với bảng chưa sửa)
  if (bangLamViec !== null) writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), bangLamViec);
  const hopDongMoi = join(goc, "collector", "contract", "hop-dong.mjs");
  return { goc, git, hopDongMoi };
}

const SACH = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GITHUB_")));
const chay = (cwd, args, env = {}) => spawnSync(process.execPath, [CHI_THEM, ...args], { cwd, encoding: "utf8", env: { ...SACH, ...env } });
const SO_CAP = Object.values(HOP_DONG.nguon).reduce((n, x) => n + x.schemaVersions.length, 0);

const THEM_NGUON_MOI = `
HOP_DONG.nguon["s99-mau"] = { ma: "S99", city: "vn", schemaVersions: [1], kinds: ["loai-moi"] };
KIEU_TRUONG["s99-mau"] = { "loai-moi": { meta: { "string": ["truong-moi"] }, payload: { "array": ["data"] } } };
`;

test("E8a: chỉ thêm nguồn mới → thoát 0, in dòng chỉ-thêm", () => {
  const { goc, hopDongMoi } = dungRepo(BANG_HOP_DONG, { bangLamViec: BANG_HOP_DONG + THEM_NGUON_MOI });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0, `phải thoát 0:\n${r.stderr}`);
  assert.equal(r.stderr, "", "chỉ thêm thì không nêu khoá nào");
  rmSync(goc, { recursive: true, force: true });
});

const DOI_KIEU = `
// đổi kiểu: số → chuỗi trên một trường bắt buộc của s16
KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["string"].push("bedroom");
KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["number"] = KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["number"].filter((x) => x !== "bedroom");
`;

test("E8b: đổi kiểu khoá cũ → thoát 1 kèm khoá phẳng cũ → mới", () => {
  const { goc, hopDongMoi } = dungRepo(BANG_HOP_DONG, { bangLamViec: BANG_HOP_DONG + DOI_KIEU });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "đổi kiểu khoá cũ phải thoát 1");
  assert.match(r.stderr, /bedroom.*number.*string/u);
  rmSync(goc, { recursive: true, force: true });
});

test("E8c: xoá trường khỏi bảng kiểu → thoát 1 nêu khoá phẳng", () => {
  const bangGoc = BANG_HOP_DONG;
  const bangLamViec = bangGoc.replace('"bathroom", "bedroom"', '"bedroom"');
  assert.notEqual(bangLamViec, bangGoc, "fixture phải có chuỗi bathroom, bedroom");
  const { goc, hopDongMoi } = dungRepo(bangGoc, { bangLamViec });
  void hopDongMoi;
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "xoá trường bắt buộc phải thoát 1");
  assert.match(r.stderr, /bathroom/);
  rmSync(goc, { recursive: true, force: true });
});

test("E8d: gốc không đọc được → thoát 2", () => {
  const { goc } = dungRepo(BANG_HOP_DONG);
  const r = chay(goc, ["--goc", "khong-ton-tai-xyz"]);
  assert.equal(r.status, 2, "gốc hỏng phải thoát 2");
  rmSync(goc, { recursive: true, force: true });
});

test("E8e: có mẫu ở gốc → dòng «cặp khuôn» đếm đúng", () => {
  const { goc } = dungRepo(BANG_HOP_DONG, { mau: true });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, new RegExp(`^gốc [0-9a-f]{40} · ${SO_CAP} cặp khuôn · 1 mẫu$`, "m"));
  rmSync(goc, { recursive: true, force: true });
});

test("E8f: gốc có bảng, chưa có mẫu → xanh, in «0 cặp mẫu ở gốc»", () => {
  const { goc } = dungRepo(BANG_HOP_DONG);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, new RegExp(`· ${SO_CAP} cặp khuôn · 0 cặp mẫu ở gốc$`, "m"));
  rmSync(goc, { recursive: true, force: true });
});

// Khuôn chung và khai theo phiên bản (lượt chấm 1 của BT4): mỗi dòng một kiểu đổi, khoá phẳng lệnh phải gọi tên.
const KHUON_CHUNG = [
  ["manifest thêm trường bắt buộc", `HOP_DONG.manifest.batBuoc.truongThu = "string";`, "*/manifest.batBuoc.truongThu"],
  ["bản ghi bỏ trường bắt buộc", `delete HOP_DONG.item.batBuoc.sourceId;`, "*/item.batBuoc.sourceId"],
  ["bản ghi nới kiểu", `HOP_DONG.item.batBuoc.fetchedAt = "any";`, "*/item.batBuoc.fetchedAt"],
  ["người bán bỏ một trạng thái", `HOP_DONG.seller.phoneStatus.pop();`, "*/seller.phoneStatus.3"],
  ["người bán nới khuôn số", `HOP_DONG.seller.phone = /./;`, "*/seller.phone"],
  ["S02 đổi chuỗi nhận loại", `HOP_DONG.nguon.S02.kinds = { chua: ["v9-"] };`, "S02@1/*/kinds", "S02@2/*/kinds", "S02@3/*/kinds", "S02@4/*/kinds"],
  ["S08 đổi trường rẽ nhánh", `HOP_DONG.nguon["s08-danh-muc"].nhanhTheoMeta.inventory_unit.truong = "city";`, "s08-danh-muc@4/*/nhanhTheoMeta.inventory_unit"],
  ["S06 đổi thành phố của phiên bản 5", `HOP_DONG.nguon.S06.cityTheoVersion["5"] = "hanoi";`, "S06@5/*/city"],
  ["S09 đổi luật payload null của phiên bản 16", `HOP_DONG.nguon["s09-danh-ba"].payloadNullQuaLoi["16"].toa = ["loi"];`, "s09-danh-ba@16/*/payloadNullQuaLoi"],
];
for (const [ten, ma, ...khoa] of KHUON_CHUNG) test(`E8g: ${ten} → thoát 1 nêu khoá`, () => {
  const { goc } = dungRepo(BANG_HOP_DONG, { bangLamViec: `${BANG_HOP_DONG}\n${ma}\n` });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, `phải thoát 1:\n${r.stdout}`);
  assert.deepEqual(r.stderr.trim().split("\n").map((d) => d.split(": ")[0]), khoa);
  rmSync(goc, { recursive: true, force: true });
});

test("E8h: thêm phiên bản kèm mọi khai theo phiên bản → thoát 0, không cần dòng khai sai", () => {
  const ma = `{ const a = HOP_DONG.nguon["s09-danh-ba"], b = HOP_DONG.nguon.S06, c = HOP_DONG.nguon.S03;
    a.schemaVersions.push(17); a.payloadNullQuaLoi["17"] = { "quy-can": ["loi"] }; a.metaTheoVersion["17"] = { toa: ["duAnId"] };
    b.schemaVersions.push(6); b.cityTheoVersion["6"] = "vn"; b.metaTuyChonVersion.push(6); b.sellerBatBuocTheoVersion["6"] = ["phone"]; b.payloadBatBuocTheoVersion["6"] = { ad: ["list_id"] };
    c.schemaVersions.push(7); c.ngoaiKhuon["7"] = { lyDo: "thu", tuNgay: "2026-12-01", denNgay: "2026-12-01" }; }`;
  const { goc } = dungRepo(BANG_HOP_DONG, { bangLamViec: `${BANG_HOP_DONG}\n${ma}\n` });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0, `thêm phiên bản phải xanh:\n${r.stderr}`);
  rmSync(goc, { recursive: true, force: true });
});

// ---- Bảy kiểu đổi, mẫu và giá trị vàng, gốc CI, lối thoát ----
const TEP_BANG = "collector/contract/hop-dong.mjs", TEP_SO = "collector/contract/luat/sua-khai-sai.json";
const TEP_MAU = "collector/contract/mau/s10-bang-hang/v4.json", TEP_VANG = "pipeline/lib/hop-dong-thu/vang/s10-bang-hang@4.json";
const MAU_GIA = { khoa: "s10-bang-hang", phienBan: 4, ghiChu: "mau-1", banThu: [{ items: [{ payload: { ma: "mau-2" } }] }], vangThu: { "S10 bảng hàng": { "stock_table.meta.a": "mau-3" } } };
const VANG_GIA = { khoa: "s10-bang-hang", phienBan: 4, bang: [{ ten: "stg_thu", dong: { "mau-2": { gia: 900001 } } }] };

/** Kho tạm có bảng, một mẫu, một tệp vàng phía nạp; trả hàm sửa cây và hàm chạy lệnh. */
function khoThu(t) {
  const { goc, git } = dungRepo(BANG_HOP_DONG);
  t.after(() => rmSync(goc, { recursive: true, force: true }));
  const ghi = (tep, x) => { mkdirSync(join(goc, tep, ".."), { recursive: true }); writeFileSync(join(goc, tep), typeof x === "string" ? x : JSON.stringify(x)); };
  const luu = () => { git("add -A && git commit -qm x --allow-empty"); return git("rev-parse HEAD").trim(); };
  ghi(TEP_MAU, MAU_GIA);
  ghi(TEP_VANG, VANG_GIA);
  const c0 = luu();
  return { goc, git, ghi, luu, c0, bang: (ma) => ghi(TEP_BANG, `${BANG_HOP_DONG}\n${ma}\n`), so: (env) => chay(goc, ["--goc", c0], env) };
}
const suaBan = (x, lam) => { const y = structuredClone(x); lam(y); return y; };
const khoaDo = (r) => r.stderr.trim().split("\n").filter(Boolean).map((d) => d.split(": ")[0]);
const S10 = `HOP_DONG.nguon["s10-bang-hang"]`;
const BO_PHIEN_BAN = `${S10}.schemaVersions = [8];`;

for (const [ten, lam, khoa] of [
  ["bỏ phiên bản", (k) => k.bang(BO_PHIEN_BAN), /^s10-bang-hang@4$/],
  ["bỏ loại bản ghi", (k) => k.bang(`${S10}.kinds = ${S10}.kinds.filter((x) => x !== "project_tree");`), /^s10-bang-hang@[48]\/project_tree/],
  ["bỏ trường bắt buộc", (k) => k.bang(`${S10}.metaBatBuoc.stock_table = ${S10}.metaBatBuoc.stock_table.slice(1);`), /^s10-bang-hang@[48]\/stock_table\/meta\.\w+$/],
  ["thêm trường bắt buộc", (k) => k.bang(`${S10}.metaBatBuoc.stock_table = [...${S10}.metaBatBuoc.stock_table, "truongThu"];`), /^s10-bang-hang@[48]\/stock_table\/meta\.truongThu$/],
  ["đổi kiểu", (k) => k.bang(DOI_KIEU), /^s16-thuoc-tinh@14\/mngt-can-chi-tiet\/payload\.bedroom$/],
  ["nới kiểu", (k) => k.bang(`{ const p = KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload; p.number = p.number.filter((x) => x !== "bedroom"); (p["number|null"] ??= []).push("bedroom"); }`), /^s16-thuoc-tinh@14\/mngt-can-chi-tiet\/payload\.bedroom$/],
  ["đổi tập giá trị", (k) => k.bang(`HOP_DONG.nguon["s08-danh-muc"].metaEnum.inventory_unit.state.push("la");`), /^s08-danh-muc@4\/\*\/metaEnum$/],
  ["sửa một ô của mẫu", (k) => k.ghi(TEP_MAU, suaBan(MAU_GIA, (m) => { m.banThu[0].items[0].payload.ma = "mau-9"; })), /^s10-bang-hang@4\/mau\.banThu\.0\.items\.0\.payload\.ma$/],
  ["sửa một ô vàng phía thu", (k) => k.ghi(TEP_MAU, suaBan(MAU_GIA, (m) => { m.vangThu["S10 bảng hàng"]["stock_table.meta.a"] = "mau-9"; })), /^s10-bang-hang@4\/mau\.vangThu\./],
  ["sửa một ô vàng phía nạp cùng commit với bộ nạp", (k) => { k.ghi(TEP_VANG, suaBan(VANG_GIA, (v) => { v.bang[0].dong["mau-2"].gia = 900002; })); k.ghi("pipeline/bo-nap-thu.mjs", "// sửa kèm\n"); }, /^s10-bang-hang@4\/vang-nap\.bang\.0\.dong\.mau-2\.gia$/],
  ["xoá tệp mẫu", (k) => rmSync(join(k.goc, TEP_MAU)), /^s10-bang-hang@4\/mau$/],
  ["dời tệp mẫu", (k) => { rmSync(join(k.goc, TEP_MAU)); k.ghi("collector/contract/mau-cu/s10-bang-hang/v4.json", MAU_GIA); }, /^s10-bang-hang@4\/mau$/],
]) test(`E8i: ${ten} → thoát 1, chỉ nêu đúng chỗ`, (t) => {
  const k = khoThu(t);
  lam(k);
  k.luu();
  const r = k.so(), ds = khoaDo(r);
  assert.equal(r.status, 1, r.stdout);
  assert.ok(ds.length > 0 && ds.every((x) => khoa.test(x)), ds.join("\n"));
});

for (const [ten, lam] of [
  ["thêm phiên bản kèm mẫu", (k) => { k.bang(`${S10}.schemaVersions.push(99);`); k.ghi("collector/contract/mau/s10-bang-hang/v99.json", { ...MAU_GIA, phienBan: 99 }); }],
  ["ghim thêm một ô vàng phía nạp", (k) => k.ghi(TEP_VANG, suaBan(VANG_GIA, (v) => { v.bang[0].dong["mau-2"].them = "mau-4"; }))],
  ["sửa ghi chú của bảng", (k) => k.ghi(TEP_BANG, BANG_HOP_DONG.replace(/^\/\/.*$/m, "// ghi chú khác"))],
]) test(`E8j: ${ten} → thoát 0`, (t) => {
  const k = khoThu(t);
  lam(k);
  k.luu();
  const r = k.so();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, "");
});

test("E8k: khuôn bị sửa ở commit áp chót → vẫn đỏ", (t) => {
  const k = khoThu(t);
  k.bang(BO_PHIEN_BAN);
  k.luu();
  k.ghi("khac.txt", "x");
  k.luu();
  assert.deepEqual(khoaDo(k.so()), ["s10-bang-hang@4"]);
});

test("E8l: gốc CI của ba sự kiện GitHub", (t) => {
  const k = khoThu(t);
  k.bang(BO_PHIEN_BAN);
  const c1 = k.luu();
  const suKien = join(k.goc, ".git", "su-kien.json");
  const goi = (ref, before, main, them = {}) => {
    k.git(`update-ref refs/remotes/origin/main ${main}`);
    writeFileSync(suKien, JSON.stringify({ ref, before, repository: { default_branch: "main" } }));
    return chay(k.goc, ["--goc-ci"], { GITHUB_RUN_ID: "1", GITHUB_REF: ref, GITHUB_EVENT_PATH: suKien, ...them });
  };
  for (const [ten, r] of [
    ["PR", goi("refs/pull/1/merge", undefined, k.c0, { GITHUB_BASE_REF: "main" })],
    // đẩy vào main: origin/main đã là chính commit vừa đẩy, so với nó thì luôn xanh
    ["đẩy vào main", goi("refs/heads/main", k.c0, c1)],
    ["đẩy ci-probe", goi("refs/heads/ci-probe/x", "0".repeat(40), k.c0)],
  ]) {
    assert.equal(r.status, 1, `${ten}: ${r.stdout}${r.stderr}`);
    assert.ok(r.stdout.includes(`gốc ${k.c0} `), `${ten}: ${r.stdout}`);
  }
});

test("E8m: --goc-ci chỉ có GITHUB_BASE_REF → so với nhánh ấy; thiếu cả hai biến → thoát 2, nêu tên biến", (t) => {
  const k = khoThu(t);
  k.bang(BO_PHIEN_BAN);
  k.luu();
  k.git(`update-ref refs/remotes/origin/main ${k.c0}`);
  const r = chay(k.goc, ["--goc-ci"], { GITHUB_BASE_REF: "main" });
  assert.deepEqual([r.status, khoaDo(r)], [1, ["s10-bang-hang@4"]]);
  const thieu = chay(k.goc, ["--goc-ci"]);
  assert.equal(thieu.status, 2);
  assert.match(thieu.stderr, /GITHUB_EVENT_PATH/);
});

test("E8n: lịch sử nông, hay gốc 0 cặp khuôn → thoát 2", (t) => {
  const k = khoThu(t);
  k.luu();
  const nong = join(k.goc, "nong");
  k.git(`clone -q --depth 1 file://${k.goc} ${nong}`);
  assert.equal(chay(nong, ["--goc", "HEAD"]).status, 0);
  assert.equal(chay(nong, ["--goc", k.c0]).status, 2);
  const rong = khoThu(t);
  rong.bang("for (const k of Object.keys(HOP_DONG.nguon)) delete HOP_DONG.nguon[k];");
  rong.luu();
  assert.equal(chay(rong.goc, ["--goc", "HEAD"]).status, 2);
});

const DONG = { khoa: "s10-bang-hang@4", cu: "có", moi: "vắng", lyDo: "thử", bangChung: "thử", ngay: "2026-12-26" };
for (const [ten, dong, ma] of [
  ["đúng", DONG, 0],
  ["thiếu lý do", { ...DONG, lyDo: "" }, 1],
  ["thiếu bằng chứng", { ...DONG, bangChung: undefined }, 1],
  ["thiếu ngày", { ...DONG, ngay: undefined }, 1],
  ["sai giá trị cũ", { ...DONG, cu: "bắt buộc" }, 1],
  ["sai giá trị mới", { ...DONG, moi: "có" }, 1],
  ["của khoá khác", { ...DONG, khoa: "s10-bang-hang@8" }, 1],
]) test(`E8o: dòng sửa khai sai ${ten} → thoát ${ma}`, (t) => {
  const k = khoThu(t);
  k.bang(BO_PHIEN_BAN);
  k.ghi(TEP_SO, [dong]);
  k.luu();
  const r = k.so();
  assert.equal(r.status, ma, r.stdout + r.stderr);
  assert.deepEqual(khoaDo(r), ma ? ["s10-bang-hang@4"] : []);
});

// Khoá mới của bảng phải tự vào phép so: chỉ các khoá liệt kê đích danh trong lệnh mới được bỏ qua.
for (const [ten, goc, sau, khoa] of [
  ["khoá gốc mới", `HOP_DONG.khoaThu = { a: 1 };`, `HOP_DONG.khoaThu = { a: 2 };`, "*/khoaThu.a"],
  ["khoá mới của một nguồn", `${S10}.khaiThu = ["a"];`, `${S10}.khaiThu = ["b"];`, "s10-bang-hang@4/*/khaiThu", "s10-bang-hang@8/*/khaiThu"],
  ["khoá mới đánh số phiên bản", `${S10}.khaiThu = { 4: "a", 8: "a" };`, `${S10}.khaiThu = { 4: "b", 8: "a" };`, "s10-bang-hang@4/*/khaiThu"],
].map(([a, b, c, ...d]) => [a, b, c, d])) test(`E8p: ${ten} bị đổi → thoát 1`, (t) => {
  const { goc: thu } = dungRepo(`${BANG_HOP_DONG}\n${goc}\n`, { bangLamViec: `${BANG_HOP_DONG}\n${sau}\n` });
  t.after(() => rmSync(thu, { recursive: true, force: true }));
  const r = chay(thu, ["--goc", "HEAD"]);
  assert.deepEqual([r.status, khoaDo(r)], [1, khoa]);
});

test("E8q: ngừng thu thêm một nguồn → thoát 0", (t) => {
  const k = khoThu(t);
  k.bang(`HOP_DONG.khongThu["s98-thu"] = { ma: "S98", lyDo: "thử", ngayCuoi: null };`);
  assert.equal(k.so().status, 0);
});
