// pham-vi.mjs — HT107 AC-10: nhánh chỉ chạm tệp đã khai; mọi tên ca đã ký còn nguyên; khẳng định, ngưỡng cũ nào biến mất thì phải có trong
// bang-truoc-sau.json, và số chỗ đổi bằng số dòng khai; dòng thêm nào có thể làm một ca không chạy cũng phải khai; sổ giới hạn chung chỉ được thêm dòng của hàng này; không dòng thêm nào mang tên nguồn thật (chỉ in số). Không DB dùng chung.
//   node _acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs            soát cây thật, rồi mười bốn cây tạm cấy lỗi phải đỏ đúng luật, một cây phải xanh
//   … --phu <thư mục> [--ten-gia <tên>]                                        soát cây phủ thư mục ấy lên (dùng nội bộ cho cây tạm)
//   … --liet-ke                                                                in các khẳng định cũ đã biến mất (để điền bảng)
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "../../..");
const co = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const [PHU, TEN_GIA] = [co("--phu"), co("--ten-gia")];
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });

const SLUG = "soat-dong-bo-cloud-xanh-lai", SO = "_acceptance/so-gioi-han.tsv"; // sổ giới hạn chung, kit nối thêm dòng của hàng sau lượt chấm
const THUOC = ["pipeline/scripts/check-cloud-sync.mjs", "pipeline/scripts/sync-pii-mutation.mjs", "pipeline/sync-cloud-trang-du-an.test.mjs", "pipeline/sync-cloud-swap-pg.test.mjs",
  "pipeline/scripts/so-nhom.itest.mjs", "pipeline/scripts/source-name-entries.itest.mjs", "pipeline/scripts/so-ghep-s06-cloud.itest.mjs"];
const DUOC = [/^_acceptance\/soat-dong-bo-cloud-xanh-lai\//, /^docs\/superpowers\/(specs|plans)\/2026-12-27-soat-dong-bo-cloud-xanh-lai/, /^pipeline\/(scripts|lib)\/check-cloud-sync/,
  /^pipeline\/(test-nua\.json|CLAUDE\.md)$/, /^docs\/plan\/lo-trinh\.json$/, /^(PRODUCT-MAP\.md|LO-TRINH\.html)$/, /^_acceptance\/so-gioi-han\.tsv$/];

const goc = git("merge-base", "HEAD", "origin/main").trim();
const phu = PHU ? readdirSync(PHU, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => path.relative(PHU, path.join(d.parentPath, d.name))) : [];
const tepDoi = [...new Set([...git("diff", "--name-only", goc).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n"), ...phu].filter(Boolean))].sort();
const truoc = (f) => { try { return execFileSync("git", ["show", `${goc}:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const sau = (f) => { const p = phu.includes(f) ? path.join(PHU, f) : path.join(ROOT, f); return existsSync(p) ? readFileSync(p, "utf8") : ""; };

const gon = (d) => d.trim().replace(/\s+/g, " ");
/** Dòng mang khẳng định, ngưỡng hay điều kiện: đổi hoặc bỏ một dòng như vậy là đổi phép đo đã ký. Lấy rộng (mọi if, throw, push, phép so), vì điều kiện
 * hay nằm khác dòng với pass() và phép so của ca fidelity báo lỗi qua bad.push(). Dòng chú thích không tính. */
const KHANG_DINH = /^(?!\/\/|\*|\/\*).*(\bassert[.(]|\b(pass|fail)\(|\bexpectFail\(|\.push\(|\bthrow\b|\b(if|while) \(|\belse\b|===|!==|>=|<=|&&|\|\||^(export )?const \w+ = -?[\d_.]+;|\bcell\(|timeout: *[\d_]+)/;
const demDong = (chu) => { const m = new Map(); for (const d of chu.split("\n").map(gon)) if (KHANG_DINH.test(d)) m.set(d, (m.get(d) ?? 0) + 1); return m; };
/** Dòng khẳng định của bản gốc không còn ở bản sau (tính cả số lần). */
function dongMat(f) {
  const [a, b] = [demDong(truoc(f)), demDong(sau(f))];
  return [...a].flatMap(([d, n]) => Array(Math.max(0, n - (b.get(d) ?? 0))).fill(d));
}
/** Dòng THÊM có thể làm một ca hay một đoạn ca không chạy: thoát sớm, bỏ qua, rẽ nhánh mới, mở khối chú thích. Mỗi dòng phải khai lý do ở `re_nhanh`.
 * Lấy rộng: `return` của một hàm mới cũng phải khai. Không thấy: phép rẽ nhánh viết trong biểu thức (a && f(), a ? f() : 0) và lệnh chọn ca ở ngoài các tệp này. */
const RE_NHANH = /^(?!\/\/|\*(?!\/)|\/\*\*).*(\breturn\b|\bskip\b|\btodo\b|\bonly\b|\bprocess\.exit\b|\bbreak\b|\bcontinue\b|\b(if|for|while|switch) ?\(.*\{$|^\/\*|\/\*[^*]*$)/;
function dongReNhanh(f) {
  const dem = (chu) => { const m = new Map(); for (const d of chu.split("\n").map(gon)) if (RE_NHANH.test(d)) m.set(d, (m.get(d) ?? 0) + 1); return m; };
  const [a, b] = [dem(truoc(f)), dem(sau(f))];
  return [...b].flatMap(([d, n]) => Array(Math.max(0, n - (a.get(d) ?? 0))).fill(d));
}
const tenCa = (chu) => [...chu.matchAll(/^\s*(?:test|t)\(\s*(["'`])(.+?)\1\s*,|^\s{2}"?([a-z][a-z-]*)"?: case\w+,|\bcell\(\s*(["'`])(.+?)\4/gm)].map((m) => m[2] ?? m[3] ?? m[5]);

/** Tên nguồn thật: tệp chụp ở máy thu, hoặc bản chép DB ở máy phát triển. Không có cả hai thì dừng, không coi là sạch. */
function tenNguon() {
  if (TEN_GIA) return [{ code: "S90", realName: TEN_GIA, wholeOnly: true }];
  const tep = path.join(homedir(), ".local/share/onehub/soat-ten/so-ten-2612.json");
  if (existsSync(tep)) return JSON.parse(readFileSync(tep, "utf8"));
  const vai = path.join(homedir(), ".config/onehub/hai-may.env");
  if (!existsSync(vai) || !/^(export )?VAI=.?may-phat-trien/m.test(readFileSync(vai, "utf8"))) return null;
  const ra = execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "psql", "-h", "localhost", "-U", "oneinvest", "-d", "oneinvest_may_thu", "-Atc",
    `SELECT json_agg(json_build_object('code', code, 'realName', x, 'wholeOnly', match_whole)) FROM (SELECT code, real_name AS x, match_whole FROM source_registry
      UNION SELECT code, unnest(source_ids), match_whole FROM source_registry) t WHERE btrim(coalesce(x, '')) <> ''`], { encoding: "utf8" });
  return JSON.parse(ra);
}

/** Phép đo nào nạp thư viện của bộ soát (pipeline/lib/check-cloud-sync*) mà không khai nó ở `paths`: sửa thư viện thì phép đo ấy không chạy lại.
 * Lần theo lệnh nạp; sync-pii-mutation.mjs có chuỗi cấy lỗi trỏ tệp không tồn tại nên tệp vắng thì bỏ qua. */
function thieuPaths() {
  const cay = (f, thay = new Set()) => {
    const chu = thay.has(f) ? "" : sau(f);
    if (!chu) return thay;
    thay.add(f);
    for (const m of chu.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g)) cay(path.posix.join(path.posix.dirname(f), m[1]), thay);
    return thay;
  };
  const nap = [], thieu = [];
  for (const k of sau("_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml").split(/^ {2}- id: /m).slice(1)) {
    const tep = [...k.match(/^ {4}cmd: (.*)$/m)[1].matchAll(/\bpipeline\/[\w./-]+\.mjs\b/g)].map((m) => m[0]);
    const mau = [...k.match(/^ {4}paths: \[(.*)\]$/m)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    const lib = tep.flatMap((f) => [...cay(f)]).filter((f) => f.startsWith("pipeline/lib/check-cloud-sync"));
    if (lib.length) nap.push(k.split("\n")[0].trim());
    if (lib.some((f) => !mau.some((g) => path.matchesGlob(f, g)))) thieu.push(k.split("\n")[0].trim());
  }
  return { nap, thieu };
}

function soat() {
  const loi = [];
  const ngoai = tepDoi.filter((f) => !THUOC.includes(f) && !DUOC.some((m) => m.test(f)));
  if (ngoai.length) loi.push(`[tep-ngoai] ${ngoai.length} tệp ngoài danh sách khai: ${ngoai.slice(0, 5).join(", ")}`);

  // Sổ giới hạn chung: chỉ được THÊM dòng mà cột slug (cột 2) là hàng này; dòng cũ không được mất hay sửa. Chỉ in số.
  const tru = (x, y) => { const con = [...y]; return x.filter((d) => { const i = con.indexOf(d); if (i >= 0) con.splice(i, 1); return i < 0; }); };
  const [soCu, soMoi] = [truoc(SO), sau(SO)].map((x) => x.split("\n").filter(Boolean));
  const [soMat, soLa] = [tru(soCu, soMoi), tru(soMoi, soCu).filter((d) => d.split("\t")[1] !== SLUG)];
  if (!soCu.length) loi.push("[so-gioi-han] không đọc được sổ giới hạn ở bản gốc — phép soát mù");
  if (soMat.length || soLa.length) loi.push(`[so-gioi-han] ${soMat.length} dòng cũ mất hay bị sửa, ${soLa.length} dòng thêm của hàng khác`);

  let soCa = 0;
  for (const f of THUOC) {
    const [a, b] = [tenCa(truoc(f)), tenCa(sau(f))];
    soCa += a.length;
    const mat = a.filter((t) => !b.includes(t));
    if (mat.length) loi.push(`[mat-ca] ${f}: mất ${mat.length} ca đã ký: ${mat[0].slice(0, 80)}`);
  }
  if (soCa < 30) loi.push(`[mat-ca] chỉ rút được ${soCa} tên ca ở bản gốc — phép rút mù`);

  const { dong: bang, re_nhanh: reNhanh } = JSON.parse(readFileSync(path.join(HERE, "bang-truoc-sau.json"), "utf8"));
  const khai = bang.flatMap((x) => x.bo.map((d) => `${x.tep}\t${gon(d)}`)).sort();
  const thay = THUOC.flatMap((f) => dongMat(f).map((d) => `${f}\t${d}`)).sort();
  const [chuaKhai, thua] = [tru(thay, khai), tru(khai, thay)];
  if (chuaKhai.length) loi.push(`[khang-dinh] ${chuaKhai.length} khẳng định hay ngưỡng cũ đổi mà không khai: ${chuaKhai[0].replace("\t", ": ").slice(0, 220)}`);
  if (thua.length) loi.push(`[khang-dinh] ${thua.length} dòng khai mà bản gốc không đổi: ${thua[0].replace("\t", ": ").slice(0, 220)}`);

  const khaiRe = reNhanh.flatMap((x) => x.dong.map((d) => `${x.tep}\t${gon(d)}`)).sort();
  const thayRe = THUOC.flatMap((f) => dongReNhanh(f).map((d) => `${f}\t${d}`)).sort();
  const [reChuaKhai, reThua] = [tru(thayRe, khaiRe), tru(khaiRe, thayRe)];
  if (reChuaKhai.length) loi.push(`[bo-qua] ${reChuaKhai.length} dòng thêm có thể làm một ca không chạy mà không khai: ${reChuaKhai[0].replace("\t", ": ").slice(0, 220)}`);
  if (reThua.length) loi.push(`[bo-qua] ${reThua.length} dòng rẽ nhánh đã khai mà không có trong bản sau: ${reThua[0].replace("\t", ": ").slice(0, 220)}`);

  const { nap, thieu } = thieuPaths();
  if (!nap.includes("E1") || !nap.includes("E8")) loi.push(`[paths] phép rút mù: chỉ thấy ${nap.join(", ") || "(không)"}`);
  if (thieu.length) loi.push(`[paths] ${thieu.join(", ")} nạp thư viện của bộ soát mà không khai ở paths`);

  const ten = tenNguon();
  if (!ten?.length) { console.error("không có sổ tên nguồn để soát — dừng"); process.exit(2); }
  // Định danh ghép (có gạch nối hay gạch dưới: tên tệp, tên bảng) đã có ở ít nhất ba tệp trên main thì không phải chỗ lộ mới — cùng luật miễn
  // của SN-AC-10. Chữ đứng riêng không bao giờ được miễn. Báo bằng mã nguồn và số dòng, không in nội dung.
  const coSan = new Map();
  const laCoSan = (x) => {
    if (!coSan.has(x)) {
      let n = 0;
      try { n = git("grep", "-l", "-w", "-F", "-e", x, goc, "--", ".").trim().split("\n").length; } catch { /* không tệp nào */ }
      coSan.set(x, n >= 3);
    }
    return coSan.get(x);
  };
  let soTen = 0, soDong = 0;
  for (const f of tepDoi.filter((x) => !/^(LO-TRINH\.html|PRODUCT-MAP\.md)$/.test(x))) {
    const cu = new Set(truoc(f).split("\n"));
    sau(f).split("\n").forEach((d, i) => {
      if (cu.has(d)) return;
      soDong++;
      if (!findSourceNames(d, ten).length) return;
      const con = d.replace(/[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)+/g, (x) => (laCoSan(x) ? "" : x));
      const trung = findSourceNames(con, ten);
      if (trung.length) { soTen++; if (!TEN_GIA) console.error(`  ${f}:${i + 1} mang tên nguồn ${[...new Set(trung.map((h) => h.code))].join(", ")}`); }
    });
  }
  if (soTen) loi.push(`[ten-nguon] ${soTen} dòng thêm mang tên nguồn`);
  return { loi, so: `${tepDoi.length} tệp đổi, ${soCa} tên ca, ${thay.length} chỗ đổi khẳng định trong ${khai.length} dòng khai (${bang.length} mục, ${bang.filter((x) => x.noi).length} có nới), ${thayRe.length} dòng rẽ nhánh mới đã khai ${khaiRe.length}, ${soDong} dòng thêm, ${soTen} tên nguồn` };
}

if (process.argv.includes("--liet-ke")) {
  for (const f of THUOC) for (const d of dongMat(f)) console.log(`${f}\t${d}`);
  for (const f of THUOC) for (const d of dongReNhanh(f)) console.log(`re-nhanh\t${f}\t${d}`);
  process.exit(0);
}
const { loi, so } = soat();
for (const l of loi) console.log(`FAIL ${l}`);
console.log(`${loi.length ? "FAIL" : "PASS"} phạm vi: ${so}`);
if (PHU) process.exit(loi.length ? 1 : 0);

// Mười bốn cây tạm: mỗi cây cấy một lỗi, phép soát phải thoát 1 và chỉ gọi đúng luật ấy. Cây thứ mười lăm không có lỗi, phải thoát 0.
const CCS = "pipeline/scripts/check-cloud-sync.mjs", SN = "pipeline/scripts/so-nhom.itest.mjs", E = "pipeline/sync-cloud-swap-pg.test.mjs";
const thay1 = (f, a, b) => { const c = sau(f); if (c.split(a).length !== 2) throw new Error(`mẫu cấy không khớp đúng một chỗ ở ${f}: ${a}`); return { [f]: c.replace(a, () => b) }; };
// Tên giả sinh lúc chạy: viết sẵn trong tệp thì chính tệp này mang tên ấy.
const chuNgau = () => Array.from({ length: 9 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
const GIA = `${chuNgau()} ${chuNgau()}`;
const dongSo = (slug) => [`${slug}#may-990`, slug, "low", "khac", "song", "", "", "dòng cấy thử", "", "dòng cấy thử"].join("\t");
const CAY = [
  ["đụng sync-cloud", "tep-ngoai", () => ({ "pipeline/sync-cloud.mjs": `${sau("pipeline/sync-cloud.mjs")}\n// x\n` })],
  ["xoá một ca", "mat-ca", () => thay1(SN, 'test("SN-AC-7 ', 'test("SN-AC-7x ')],
  ["hạ một ngưỡng", "khang-dinh", () => thay1(CCS, "if (rd.reads.length >= 20) pass(", "if (rd.reads.length >= 2) pass(")],
  ["đổi «đúng bằng» sang «chứa» ở ca ngoài bảng", "khang-dinh", () => thay1(E, "assert.deepEqual([pol, trg], [catalog.policy.length, catalog.trigger.length]);", "assert.ok([pol, trg].includes(catalog.policy.length));")],
  ["tắt phép so ngày (báo qua bad.push)", "khang-dinh", () => thay1(CCS, "if (x !== y) bad.push(", "if (false) bad.push(")],
  ["tắt điều kiện nằm khác dòng với pass", "khang-dinh", () => thay1(CCS, "if (left > 0 && killedAfter === 0 && youngAfter === 1)", "if (true)")],
  ["bỏ một câu dừng (throw)", "khang-dinh", () => thay1(CCS, 'if (!DDL_SELLERS_022) throw new Error("không rút được CREATE TABLE sellers từ 022");', "")],
  ["bỏ qua hẳn một ca (skip)", "bo-qua", () => ({ [SN]: sau(SN).replace(/^(test\("SN-AC-7 .*?",)/m, "$1 { skip: true },") })],
  ["thoát sớm ở đầu một ca", "bo-qua", () => thay1(CCS, "async function caseOverlap() {", "async function caseOverlap() {\n  return;")],
  ["gói một ca vào điều kiện môi trường", "bo-qua", () => thay1(CCS, "async function caseOverlap() {", "async function caseOverlap() {\n  if (process.env.DU_CA) {")],
  ["mở khối chú thích quanh một ca", "bo-qua", () => thay1(CCS, "async function caseOverlap() {", "async function caseOverlap() {\n/*")],
  ["cấy tên giả", "ten-nguon", () => ({ [SN]: `${sau(SN)}\n// ${GIA}\n` })],
  ["thêm dòng sổ giới hạn của hàng khác", "so-gioi-han", () => ({ [SO]: `${sau(SO).trimEnd()}\n${dongSo("hang-khac")}\n` })],
  ["xoá một dòng cũ của sổ giới hạn", "so-gioi-han", () => ({ [SO]: truoc(SO).split("\n").toSpliced(1, 1).join("\n") })],
  // Chiều xanh: đúng việc kit làm sau lượt chấm thì phép soát phải đạt.
  ["thêm dòng sổ giới hạn của chính hàng này", null, () => ({ [SO]: `${sau(SO).trimEnd()}\n${dongSo(SLUG)}\n` })],
];
let sai = 0;
const cayThu = async ([ten, luat, tao]) => {
  const dir = mkdtempSync(path.join(tmpdir(), "ht107-pv-"));
  try {
    for (const [f, chu] of Object.entries(tao())) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), chu); }
    const r = await new Promise((xong) => {
      const con = spawn(process.execPath, [fileURLToPath(import.meta.url), "--phu", dir, "--ten-gia", GIA], { stdio: ["ignore", "pipe", "ignore"] });
      let stdout = "";
      con.stdout.on("data", (d) => { stdout += d; });
      con.on("close", (status) => xong({ status, stdout }));
    });
    const goi = [...r.stdout.matchAll(/^FAIL \[([a-z-]+)\]/gm)].map((m) => m[1]);
    const dat = luat ? r.status === 1 && goi.length === 1 && goi[0] === luat : r.status === 0 && !goi.length;
    if (!dat) sai++;
    console.log(`${dat ? "PASS" : "FAIL"} ${luat ? "ĐỎ" : "XANH"}-ĐÚNG ${ten}: thoát ${r.status}, luật ${goi.join(", ") || "(không)"}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const cho = [...CAY];
await Promise.all([1, 2, 3, 4].map(async () => { while (cho.length) await cayThu(cho.shift()); }));
process.exit(loi.length || sai ? 1 : 0);
