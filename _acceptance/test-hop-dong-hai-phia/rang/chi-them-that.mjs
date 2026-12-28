// chi-them-that.mjs — BT4 E17 · AC-6: chạy CHÍNH lệnh luật chỉ thêm trên bảng khuôn thật, trong kho git tạm. E8 thử lệnh trên bảng rút gọn;
// phép này chứng lệnh bắt đủ bảy kiểu đổi ở bảng thật, nhận lối thoát sua-khai-sai.json, và chọn đúng gốc khi GitHub chạy.
//   node chi-them-that.mjs [--ref <commit>] [--lenh <tệp>]   (--ref: soát bản nộp của làn thu mà không gộp vào cây; --lenh <tệp>: thay lệnh, để thử chính phép đo)
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { git, GOC, tam, thoat, TRUOC } from "./chung.mjs";

const REF = process.argv.includes("--ref") ? process.argv[process.argv.indexOf("--ref") + 1] : null;
const THAY = process.argv.includes("--lenh") ? process.argv[process.argv.indexOf("--lenh") + 1] : null;
const VUNG = ["collector/contract", "pipeline/lib/hop-dong-thu"];
const BANG = "collector/contract/hop-dong.mjs", LENH = "collector/contract/luat/chi-them.mjs", SO = "collector/contract/luat/sua-khai-sai.json";
const kho = tam("bt4-chi-them-");
const g = (...a) => execFileSync("git", ["-C", kho, "-c", "user.name=mau", "-c", "user.email=mau", "-c", "core.hooksPath=/dev/null", ...a], { encoding: "utf8" }).trim();
const xoa = () => VUNG.forEach((v) => rmSync(join(kho, v), { recursive: true, force: true }));
const ghi = (t, chu) => { mkdirSync(dirname(join(kho, t)), { recursive: true }); writeFileSync(join(kho, t), chu); };
const tuCommit = (ref) => { for (const t of git("ls-tree", "-r", "--name-only", ref, "--", ...VUNG).split("\n").filter(Boolean)) ghi(t, git("show", `${ref}:${t}`)); };
const luu = (ten) => { g("add", "-A"); g("commit", "-q", "--allow-empty", "-m", ten); return g("rev-parse", "HEAD"); };

execFileSync("git", ["init", "-q", "-b", "main", kho]);
tuCommit(TRUOC);
const cTruoc = luu("trước vòng");
xoa();
if (REF) tuCommit(REF); else for (const v of VUNG) if (existsSync(join(GOC, v))) cpSync(join(GOC, v), join(kho, v), { recursive: true });
if (THAY) ghi(LENH, readFileSync(THAY, "utf8"));
if (!existsSync(join(kho, LENH))) thoat(2, "chưa có lệnh luật chỉ thêm");
// Mẫu và giá trị vàng phía thu: dùng của cây; chưa có thì dựng một tệp giả đúng khuôn, để phần so mẫu vẫn được đo.
const cacMau = existsSync(join(kho, "collector/contract/mau")) ? readdirSync(join(kho, "collector/contract/mau"), { recursive: true }).filter((f) => /(^|\/)v\d+\.json$/.test(f)).sort() : [];
if (!cacMau.length) {
  cacMau.push("s10-bang-hang/v4.json");
  ghi("collector/contract/mau/s10-bang-hang/v4.json", JSON.stringify({ khoa: "s10-bang-hang", phienBan: 4, banThu: [{ ten: "mau-1", items: [{ kind: "stock_table", payload: { ma: "mau-2" } }] }], vangThu: { "mau-1": { ma: "mau-2" } } }, null, 1));
}
const MAU = `collector/contract/mau/${cacMau[0]}`;
const cacVang = readdirSync(join(kho, "pipeline/lib/hop-dong-thu/vang")).filter((f) => f.endsWith(".json")).sort();
if (!cacVang.length) thoat(2, "chưa có giá trị vàng phía nạp");
const VANG = `pipeline/lib/hop-dong-thu/vang/${cacVang[0]}`;
const cNay = luu("cây của nhánh");

const chay = (goc, env = {}) => {
  const sach = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GITHUB_")));
  const r = spawnSync(process.execPath, [LENH, ...goc], { cwd: kho, encoding: "utf8", env: { ...sach, ...env } });
  return { ma: r.status, chu: `${r.stdout}${r.stderr}` };
};
const loi = [];
let so = 0;
function ca(ten, muon, r, thay) {
  so++;
  const khop = r.ma === muon && (!thay || thay.test(r.chu));
  console.log(`${khop ? "ok  " : "SAI "} ${ten}: thoát ${r.ma}${khop ? "" : `, cần ${muon}${r.ma === muon ? " và nêu đúng chỗ" : ""}`}`);
  if (!khop) loi.push(ten);
}
const ve = (c) => { g("reset", "-q", "--hard", c); g("clean", "-qfd"); };
/** Đổi cây, lưu thành commit, chạy lệnh với gốc là cây chưa đổi. */
function doi(ten, muon, lam, thay) { ve(cNay); lam(); luu(ten); ca(ten, muon, chay(["--goc", cNay]), thay); }
const themMa = (ma) => () => writeFileSync(join(kho, BANG), `${readFileSync(join(kho, BANG), "utf8")}\n{ const n = HOP_DONG.nguon["s10-bang-hang"], k = KIEU_TRUONG["s10-bang-hang"] ?? {}; void n; void k; ${ma} }\n`);
const suaJson = (t, lam) => () => { const d = JSON.parse(readFileSync(join(kho, t), "utf8")); lam(d); writeFileSync(join(kho, t), JSON.stringify(d, null, 1)); };

// 1. Bảng thật, tệp khai sai thật.
ca("cây của nhánh so với lúc trước vòng, có tệp khai sai", 0, chay(["--goc", cTruoc]));
ca("cây của nhánh so với chính nó", 0, chay(["--goc", cNay]), /[1-9]\d* cặp khuôn/);
const dong = existsSync(join(kho, SO)) ? JSON.parse(readFileSync(join(kho, SO), "utf8")) : [];
if (!dong.length) loi.push("sua-khai-sai.json trống");
const thoatHiem = (ten, lam) => { ve(cNay); suaJson(SO, lam)(); const k = dong[0]; ca(ten, 1, chay(["--goc", cTruoc]), new RegExp(k.khoa.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))); };
if (dong.length) {
  thoatHiem("bỏ một dòng khai sai", (d) => d.shift());
  thoatHiem("dòng khai sai mang giá trị cũ sai", (d) => { d[0].cu = "tuỳ chọn, number"; });
  thoatHiem("dòng khai sai mang giá trị mới sai", (d) => { d[0].moi = "tuỳ chọn, number"; });
  thoatHiem("dòng khai sai thiếu lý do", (d) => { d[0].lyDo = ""; });
  thoatHiem("dòng khai sai thiếu bằng chứng", (d) => { delete d[0].bangChung; });
}

// 2. Bảy kiểu đổi.
const S10 = "s10-bang-hang";
const KIEU = `const l = "stock_table", b = k[l] ?? k["*"], o = ["meta", "payload"].map((x) => b[x]).find((x) => x?.string?.length); const t = o.string.pop();`;
doi("bỏ phiên bản", 1, themMa("n.schemaVersions = [8];"), new RegExp(`${S10}@4`));
doi("bỏ loại bản ghi", 1, themMa(`n.kinds = n.kinds.filter((x) => x !== "project_tree");`), new RegExp(`${S10}@\\d+/project_tree`));
doi("bỏ trường bắt buộc", 1, themMa("n.metaBatBuoc.stock_table = n.metaBatBuoc.stock_table.slice(1);"), new RegExp(`${S10}@4/stock_table/meta\\.`));
doi("thêm trường bắt buộc", 1, themMa(`n.metaBatBuoc.stock_table = [...n.metaBatBuoc.stock_table, "truongMoiThu"];`), new RegExp(`${S10}@4/stock_table/meta\\.truongMoiThu`));
doi("đổi kiểu", 1, themMa(`${KIEU} (o.number ??= []).push(t);`), new RegExp(`${S10}@4/`));
doi("nới kiểu", 1, themMa(`${KIEU} (o["string|null"] ??= []).push(t);`), new RegExp(`${S10}@4/`));
doi("đổi tập giá trị", 1, () => writeFileSync(join(kho, BANG), `${readFileSync(join(kho, BANG), "utf8")}\nHOP_DONG.nguon["s08-danh-muc"].metaEnum.inventory_unit.state.push("giaTriMoiThu");\n`), /s08-danh-muc@4/);
// Khuôn chung áp cho mọi cặp, và khai không nằm ở bảng trường (lượt chấm 1 tìm ra: lệnh từng bỏ sót cả nhóm này).
doi("khuôn manifest thêm trường bắt buộc", 1, themMa(`HOP_DONG.manifest.batBuoc.truongThu = "string";`), /manifest\.batBuoc\.truongThu/);
doi("khuôn manifest bỏ trường bắt buộc", 1, themMa("delete HOP_DONG.manifest.batBuoc.finishedAt;"), /manifest\.batBuoc\.finishedAt/);
doi("khuôn bản ghi bỏ trường bắt buộc", 1, themMa("delete HOP_DONG.item.batBuoc.sourceId;"), /item\.batBuoc\.sourceId/);
doi("khuôn bản ghi nới kiểu", 1, themMa(`HOP_DONG.item.batBuoc.fetchedAt = "any";`), /item\.batBuoc\.fetchedAt/);
doi("khối người bán đổi tập trạng thái", 1, themMa(`HOP_DONG.seller.phoneStatus = ["available"];`), /seller\.phoneStatus/);
doi("khối người bán nới khuôn số", 1, themMa("HOP_DONG.seller.phone = /./;"), /seller\.phone:/);
doi("S02 đổi chuỗi nhận loại", 1, themMa(`HOP_DONG.nguon.S02.kinds = { chua: ["v9-"] };`), /S02@4\/\*\/kinds/);
doi("S06 đổi thành phố của phiên bản 5", 1, themMa(`HOP_DONG.nguon.S06.cityTheoVersion["5"] = "hanoi";`), /S06@5\/\*\/city/);
/** Đổi đúng một ô: ưu tiên chữ giả «mau-…»; khối chỉ có ô nghĩa thì đổi số hay cờ đầu tiên. */
const doiLa = (d) => {
  const di = (o, hop) => { for (const [k, v] of Object.entries(o)) { const moi = hop(v); if (moi !== undefined) { o[k] = moi; return true; } if (v && typeof v === "object" && di(v, hop)) return true; } return false; };
  const chuGia = (v) => (typeof v === "string" && v.startsWith("mau-") ? "mau-999999" : undefined);
  const soHayCo = (v) => (typeof v === "number" ? v + 1 : typeof v === "boolean" ? !v : undefined);
  if (!di(d, chuGia) && !di(d, soHayCo)) thoat(2, "không tìm được ô để đổi");
};
const tenMau = new RegExp(cacMau[0].replace("/v", "@").replace(".json", ""));
const tenVang = new RegExp(cacVang[0].replace(".json", ""));
doi("đổi một ô của mẫu", 1, suaJson(MAU, (d) => doiLa(d.banThu)), tenMau);
doi("đổi một ô vàng phía thu", 1, suaJson(MAU, (d) => doiLa(d.vangThu)), tenMau);
doi("đổi một ô vàng phía nạp, kèm sửa bộ nạp", 1, () => { suaJson(VANG, (d) => doiLa(d.bang))(); ghi("pipeline/bo-nap-thu.mjs", "// sửa kèm\n"); }, tenVang);
doi("bỏ một ô vàng phía nạp", 1, suaJson(VANG, (d) => { const x = Object.values(d.bang[0].dong)[0]; delete x[Object.keys(x)[0]]; }), tenVang);
doi("xoá một tệp mẫu", 1, () => rmSync(join(kho, MAU)), tenMau);

// 3. Chỉ thêm thì xanh.
doi("thêm nguồn", 0, themMa(`HOP_DONG.nguon["s99-mau"] = structuredClone(n); KIEU_TRUONG["s99-mau"] = structuredClone(k);`));
doi("thêm phiên bản kèm mẫu", 0, () => { themMa("n.schemaVersions = [...n.schemaVersions, 99];")(); ghi("collector/contract/mau/s10-bang-hang/v99.json", readFileSync(join(kho, MAU), "utf8")); });
doi("thêm phiên bản kèm luật payload null và khoảng ngoài khuôn của riêng nó", 0, themMa(`const a = HOP_DONG.nguon["s09-danh-ba"], c = HOP_DONG.nguon.S03;
  a.schemaVersions.push(17); a.payloadNullQuaLoi["17"] = { "quy-can": ["loi"] }; c.schemaVersions.push(7); c.ngoaiKhuon["7"] = { lyDo: "thu", tuNgay: "2026-12-01", denNgay: "2026-12-01" };`));
doi("ghim thêm một ô vàng phía nạp", 0, suaJson(VANG, (d) => { Object.values(d.bang[0].dong)[0].cot_moi = "mau-1"; }));

// 4. Gốc khi GitHub chạy. GitHub không đặt GITHUB_DEFAULT_BRANCH; đẩy vào main thì origin/main đã là chính commit vừa đẩy.
ve(cNay);
themMa("n.schemaVersions = [8];")();
const cHong = luu("bỏ phiên bản, đã vào main");
const suKien = join(tam("bt4-su-kien-"), "event.json");
const github = (ten, ref, before, main, them = {}) => {
  g("update-ref", "refs/remotes/origin/main", main);
  writeFileSync(suKien, JSON.stringify({ ref: `refs/heads/${ref}`, before, repository: { default_branch: "main" } }));
  return chay(["--goc-ci"], { GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: ten, GITHUB_REF: `refs/heads/${ref}`, GITHUB_REF_NAME: ref, GITHUB_EVENT_PATH: suKien, ...them });
};
ca("GitHub, PR vào main", 1, github("pull_request", "1/merge", undefined, cNay, { GITHUB_BASE_REF: "main" }), new RegExp(cNay));
ca("GitHub, đẩy vào main: so với đầu main ngay trước", 1, github("push", "main", cNay, cHong), new RegExp(cNay));
ca("GitHub, đẩy ci-probe: so với main", 1, github("push", "ci-probe/mau", "0".repeat(40), cNay), new RegExp(cNay));
ca("gốc không đọc được", 2, chay(["--goc", "khong-co-nhanh-nay"]));

console.log(`${so - loi.filter((l) => l !== "sua-khai-sai.json trống").length}/${so} ca đúng`);
thoat(loi.length ? 1 : 0, loi.length ? `ĐỎ: ${loi.length} chỗ` : "XANH");
