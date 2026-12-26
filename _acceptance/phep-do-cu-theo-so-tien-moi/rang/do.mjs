// HT97: sáu phép đo E1 đến E6. Gọi qua chay.sh. Thoát 0 đạt, 1 không đạt, 2 không đo được.
// Mọi vế «so với bản gốc» đọc commit cố định ở moc.json: goc (main lúc mở hàng), nen (main đã lấy về gần nhất), chot (commit cuối
// trước lượt ghim), chot_ghim và run_id (lượt ghim của so-cuoc-goi-ai).
import { spawnSync, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const NHANH = "fix/phep-do-cu-theo-so-tien-moi";
const HO_SO = "_acceptance/phep-do-cu-theo-so-tien-moi/";
const PL29 = "_acceptance/so-cuoc-goi-ai/";
const PROBES = `${PL29}probes`;
const TEST_MOC = "pipeline/lib/ops-facts-moc.test.mjs";
const MOC = JSON.parse(readFileSync(path.join(DAY, "moc.json"), "utf8"));
const CUM = "postgres://oneinvest:oneinvest@localhost:5433";

let bad = 0;
const dat = (dk, ten, them = "") => {
  console.log(`${dk ? "ok" : "ĐỎ"} ${ten}${!dk && them ? ` — ${them}` : ""}`);
  if (!dk) bad = 1;
};
class KhongDo extends Error {}
const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 }).trimEnd();
const thu = (f) => { try { return f(); } catch { return null; } };
const dong = (s) => s.split("\n").filter(Boolean);
const commit = (c, ten) => {
  if (!c || thu(() => git(KHO, "cat-file", "-e", `${c}^{commit}`)) === null) throw new KhongDo(`thiếu commit ${ten} (${c ?? "chưa ghi"})`);
  return c;
};
const coMain = () => thu(() => git(KHO, "rev-parse", "--verify", "origin/main^{commit}"));
/** Đang đứng ở nhánh của hàng, chưa gộp: xét tới HEAD. Ngược lại xét tới commit chốt. */
const dangLam = () => git(KHO, "branch", "--show-current") === NHANH && coMain() !== null
  && thu(() => git(KHO, "merge-base", "--is-ancestor", "HEAD", "origin/main")) === null;
const dauXet = () => (dangLam() ? git(KHO, "rev-parse", "HEAD") : commit(MOC.chot, "chốt"));
const noiDung = (c, f) => git(KHO, "show", `${c}:${f}`);

const chay = (lenh, doi, them = {}) => {
  const r = spawnSync(lenh, doi, { cwd: KHO, encoding: "utf8", maxBuffer: 1 << 28, ...them, env: { ...process.env, ...them.env } });
  return { ma: r.status, ra: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const cuoi = (s, n = 5) => dong(s).slice(-n).join(" | ").slice(-700);

/** Cây tạm mang bản sao probes của PL29; phần còn lại của kho là symlink. `that`: các thư mục gốc trỏ về bản thật. */
function cay({ that = ["app", "pipeline", "db", "agent", "scripts"], sua = {} } = {}) {
  const d = mkdtempSync(path.join(os.tmpdir(), "ht97-"));
  mkdirSync(path.join(d, PL29), { recursive: true });
  cpSync(path.join(KHO, PROBES), path.join(d, PROBES), { recursive: true });
  for (const t of that) symlinkSync(path.join(KHO, t), path.join(d, t));
  for (const [f, cap] of Object.entries(sua)) thay(path.join(d, f), cap);
  return d;
}
/** Thay đúng một chỗ; không thấy thì không phá được, phép đo đỏ. */
function thay(tep, [a, b]) {
  const s = readFileSync(tep, "utf8");
  if (s.split(a).length !== 2) throw new Error(`không phá được ${path.basename(tep)}: không thấy đúng một chỗ «${a.slice(0, 60)}»`);
  writeFileSync(tep, s.replace(a, () => b));
}
const xoa = (d) => rmSync(d, { recursive: true, force: true });

async function sql(db, cau, ts = []) {
  const pg = createRequire(path.join(KHO, "app/package.json"))("pg");
  const c = new pg.Client({ connectionString: `${CUM}/${db}` });
  await c.connect();
  try { return (await c.query(cau, ts)).rows; } finally { await c.end(); }
}
const dbTheoMau = async (mau) => (await sql("postgres", "select datname from pg_database where datname like $1 order by 1", [mau])).map((r) => r.datname);

// ── E1 ──
const CA_HT68 = [
  "HT68 AC-4 readRecords24h có mốc gửi câu không còn now(), cửa sổ (mốc − 24 giờ, mốc]; không mốc giữ câu cũ",
  "HT68 AC-4 push-ops-facts thật: records24h và aiCalls đếm theo mốc OPS_FACTS_NOW — M1 ra 2 và 1, M2 = M1 + 2 giờ ra 3 và 2",
  "HT68 AC-4 chiều đỏ: bản sao push-ops-facts bỏ mốc ở records24h hoặc aiCalls thì phép đo bắt đúng khối",
];
const DONG_183 = '      await c.query(readFileSync(path.join(HERE, "..", "..", "db/migrations/183_tran_chung_tien_model.sql"), "utf8"));\n';
/** Thay đổi được phép ở test HT68: áp 183, và chốt chỉ nhận DB của lượt (AC-5). Không gì khác. */
const THEM_MOC = [
  'import { chotDbThu } from "./db-thu-chot.mjs";',
  "// Tệp này dựng và xoá lược đồ: chỉ nhận DB của lượt.",
  'const admin = new pg.Client({ connectionString: chotDbThu({ ten: "ops-facts-moc", url: localDbUrl() }) });',
  "      // HT87: hàm đọc sổ cần thêm bảng ai_spend và cột bậc giá.",
  DONG_183.trimEnd(),
];
const BO_MOC = ["const admin = new pg.Client({ connectionString: localDbUrl() });"];

function tap(cwd) {
  const r = chay(process.execPath, ["--test", "--test-reporter=tap", TEST_MOC], { cwd });
  const ca = {};
  for (const m of r.ra.matchAll(/^\s*(not ok|ok) \d+ - (.+?)( # (?:SKIP|TODO).*)?$/gm)) ca[m[2]] = m[3] ? "skip" : m[1];
  return { ...r, ca: CA_HT68.map((t) => ca[t] ?? "vắng"), so: (r.ra.match(/^# tests (\d+)$/m) ?? [])[1], bo: (r.ra.match(/^# skipped (\d+)$/m) ?? [])[1] };
}

function e1() {
  const goc = commit(MOC.goc, "gốc"), dau = dauXet();
  const d = dong(git(KHO, "diff", "-U0", goc, dau, "--", TEST_MOC)).filter((x) => /^[+-]/.test(x) && !/^(\+\+\+|---)/.test(x));
  const them = d.filter((x) => x[0] === "+").map((x) => x.slice(1)), bo = d.filter((x) => x[0] === "-").map((x) => x.slice(1));
  dat(JSON.stringify(them) === JSON.stringify(THEM_MOC) && JSON.stringify(bo) === JSON.stringify(BO_MOC),
    "tệp test HT68 chỉ thêm dòng áp 183 và chốt DB của lượt", `thêm ${JSON.stringify(them)} bỏ ${JSON.stringify(bo)}`);
  const mong = (c) => noiDung(c, TEST_MOC).split("\n").find((x) => x.startsWith("const MONG = "));
  dat(Boolean(mong(goc)) && mong(goc) === mong(dau), "bảng số mong giữ nguyên từng chữ");

  const x = tap(KHO);
  dat(x.ma === 0 && x.ca.every((c) => c === "ok") && x.so === "3" && x.bo === "0", `ba ca của HT68: ${x.ca.join(", ")}, bỏ qua ${x.bo}`, cuoi(x.ra));

  const t = mkdtempSync(path.join(os.tmpdir(), "ht97-e1-"));
  try {
    mkdirSync(path.join(t, "pipeline/lib"), { recursive: true });
    for (const s of ["db", "scripts"]) symlinkSync(path.join(KHO, s), path.join(t, s));
    for (const s of ["scripts", "node_modules"]) symlinkSync(path.join(KHO, "pipeline", s), path.join(t, "pipeline", s));
    symlinkSync(path.join(KHO, "pipeline/lib/db-thu-chot.mjs"), path.join(t, "pipeline/lib/db-thu-chot.mjs"));
    cpSync(path.join(KHO, TEST_MOC), path.join(t, TEST_MOC));
    thay(path.join(t, TEST_MOC), [DONG_183, ""]);
    const r = tap(t);
    dat(r.ma !== 0 && r.ca.join() === "ok,not ok,not ok" && r.ra.includes("aiCalls không đo được"),
      `chiều đỏ, không áp 183: ${r.ca.join(", ")}, nêu «aiCalls không đo được»`, cuoi(r.ra));
  } finally { xoa(t); }
}

// ── E2 ──
async function e2() {
  const truoc = await dbTheoMau("oneinvest\\_p4\\_sca\\_trang\\_%");
  const x = chay("node", [`${PROBES}/trang.mjs`]);
  dat(x.ma === 0 && /^TRANG OK$/m.test(x.ra) && x.ra.includes("ban moi them mot cuoc: do LECH SO"), "E7 của PL29: TRANG OK, thêm một cuộc thì lệch số", cuoi(x.ra));
  const ca = [
    ["không áp 183", { [`${PROBES}/trang.mjs`]: ["  await them183(c)\n", ""] }, (r) => r.ma !== 0 && /ai_spend|nguong_token|gia_vao_tren/.test(r.ra)],
    ["hàm tổng hợp thiếu một dòng mồi", { [`${PROBES}/trang.mjs`]: ["const ky = tongHopDong(calls, GIA)", "const ky = tongHopDong(calls.slice(1), GIA)"] },
      (r) => r.ma === 1 && r.ra.includes("LECH SO: trang")],
  ];
  for (const [ten, sua, mong] of ca) {
    const d = cay({ sua });
    try {
      const r = chay("node", [path.join(d, PROBES, "trang.mjs")], { cwd: d });
      dat(mong(r), `chiều đỏ, ${ten}: thoát ${r.ma}`, cuoi(r.ra));
    } finally { xoa(d); }
  }
  const sau = (await dbTheoMau("oneinvest\\_p4\\_sca\\_trang\\_%")).filter((d) => !truoc.includes(d));
  dat(sau.length === 0, "không còn DB thử nào của lượt", sau.join(", "));
}

// ── E3 ──
const DB_FACTS = "oneinvest_p4_sca_facts";
const DONG_FACTS = [
  "ok push-ops-facts --kho: soat tang A sach", "ok khoi aiCalls:", "ok khoi chi co so + ngay/viec/model", "ban chen truong prompt: do CHU TU DO",
  "ok may chu co so: bang khop ham tong hop", "ok may chu so cu: canh bao so cu", "ok may chu vang khoi: Chi do o may thu", "ban doi ten khoa tokenVao: do LECH KHUON",
];
async function e3() {
  const dbThu = (...a) => chay("bash", ["db/db-thu.sh", DB_FACTS, ...a]);
  const co183 = async () => (await sql(DB_FACTS, "select to_regclass('public.ai_spend') is not null as co"))[0].co;
  const lan = (ten) => {
    const r = chay("node", [`${PROBES}/facts.mjs`]);
    const thieu = DONG_FACTS.filter((d) => !r.ra.includes(d));
    const byte = Number((r.ra.match(/ok dau ra trang (\d+) byte, vuot 65536/) ?? [])[1] ?? 0);
    dat(r.ma === 0 && /^FACTS OK$/m.test(r.ra) && !thieu.length && byte > 65536, `E8 của PL29 trên ${ten}: FACTS OK, trang ${byte} byte`, `thiếu ${JSON.stringify(thieu)} ${cuoi(r.ra)}`);
  };
  const dung = dbThu();
  try {
    if (dung.ma !== 0) throw new KhongDo(`không chép được DB nguồn: ${cuoi(dung.ra, 2)}`);
    const [n] = await sql(DB_FACTS, "select (select count(*) from source_registry)::int as so, (select count(*) from airbnb_snapshots)::int as ban_thu");
    if (!n.so || !n.ban_thu) throw new KhongDo(`DB nguồn rỗng: ${JSON.stringify(n)}`);
    console.log(`DB nguồn: ${n.ban_thu} bản thu, ${(await co183()) ? "đã" : "chưa"} có 183`);
    // Máy thu đã áp 183 thì bản chép cũng có: gỡ hai bảng tiền để về đúng lúc chưa có, 052 dựng lại bảng giá đời cũ.
    await sql(DB_FACTS, "drop table if exists ai_spend, ai_model_prices cascade");
    lan("DB thử chưa có 183");
    if (!(await co183())) dat(false, "lượt đầu phải để lại DB thử đã có 183");
    lan("DB thử đã có 183");
    const ca = [
      ["_render.mts thoát trước khi in hết", { [`${PROBES}/_render.mts`]: [", () => process.exit(0))", ")\nprocess.exit(0)"] }, (r) => /JSON/.test(r.ra)],
      ["không có bảng của 183", { [`${PROBES}/facts.mjs`]: ["  await them183(thu)\n", '  await thu.query("drop table if exists ai_spend cascade")\n'] }, (r) => r.ra.includes("KHOI aiCalls VANG/LOI")],
    ];
    for (const [ten, sua, mong] of ca) {
      const d = cay({ sua });
      try {
        const r = chay("node", [path.join(d, PROBES, "facts.mjs")], { cwd: d });
        dat(r.ma === 1 && mong(r) && !/^FACTS OK$/m.test(r.ra), `chiều đỏ, ${ten}: thoát ${r.ma}`, cuoi(r.ra));
      } finally { xoa(d); }
    }
  } finally { dbThu("--xoa"); }
  const con = [...(await dbTheoMau("oneinvest\\_p4\\_sca\\_facts")), ...(await dbTheoMau("oneinvest\\_p4\\_sca\\_cloud\\_%"))];
  dat(con.length === 0, "không còn DB thử nào của lượt", con.join(", "));
}

// ── E4 ──
const PV = `${PROBES}/pham-vi.sh`;
/** Bản chép kho tạm chỉ mang thư mục probes, dùng chung kho đối tượng. */
function khoTam() {
  const d = mkdtempSync(path.join(os.tmpdir(), "ht97-kho-"));
  git(KHO, "clone", "-q", "--shared", "--no-checkout", KHO, d);
  git(d, "config", "core.hooksPath", "/dev/null");
  git(d, "config", "user.name", "ht97");
  git(d, "config", "user.email", "ht97@example.invalid");
  git(d, "sparse-checkout", "set", "--no-cone", `/${PROBES}/`);
  return d;
}
const ghi = (d, f, chu) => { mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); writeFileSync(path.join(d, f), chu); git(d, "add", "--sparse", "--", f); git(d, "commit", "-qm", f); return git(d, "rev-parse", "HEAD"); };

function e4() {
  const goc = commit(MOC.goc, "gốc"), dau = dauXet();
  const ham = (c) => (noiDung(c, PV).match(/^cho_phep\(\) \{\n[\s\S]*?^\}$/m) ?? [])[0];
  dat(Boolean(ham(goc)) && ham(goc) === ham(dau), "danh sách tệp của PL29 giữ nguyên từng chữ");
  const xanh = (r) => r.ma === 0 && /^PHAM-VI OK$/m.test(r.ra) && (r.ra.match(/^ok /gm) ?? []).length === 57;
  const x = chay("bash", [PV]);
  dat(xanh(x), "E12 của PL29 trong cây đang đứng: PHAM-VI OK, 57 tệp", cuoi(x.ra));
  const d = khoTam();
  try {
    const { chotCu } = { chotCu: (readFileSync(path.join(KHO, PV), "utf8").match(/^CHOT=([0-9a-f]{40})$/m) ?? [])[1] };
    git(d, "checkout", "-q", "--detach", chotCu);
    const lac = ghi(d, "collector/x.ts", "x\n");
    git(d, "checkout", "-q", "-B", "nhanh-khac", git(KHO, "rev-parse", "HEAD"));
    ghi(d, "app/src/lib/khac.ts", "x\n");
    const tep = path.join(d, PV);
    const ban = readFileSync(path.join(KHO, PV), "utf8");
    const voi = (a, b) => { writeFileSync(tep, ban); if (a) thay(tep, [a, b]); return chay("bash", [tep], { cwd: d }); };
    const k = voi();
    dat(xanh(k), "nhánh khác có thêm commit ngoài danh sách: vẫn PHAM-VI OK, 57 tệp", cuoi(k.ra));
    const n = voi(`CHOT=${chotCu}`, `CHOT=${lac}`);
    dat(n.ma === 1 && /^NGOAI PHAM VI collector\/x\.ts$/m.test(n.ra), "chiều đỏ, collector/x.ts lọt vào khoảng: thoát 1, gọi tên tệp", cuoi(n.ra));
    const m = voi(`CHOT=${chotCu}`, `CHOT=${"0".repeat(39)}1`);
    dat(m.ma === 2 && !m.ra.includes("PHAM-VI OK"), "chiều đỏ, thiếu commit mốc: thoát 2", cuoi(m.ra));
  } finally { xoa(d); }
}

// ── E5 ──
const DUOC = [
  TEST_MOC, ...["_db.mjs", "trang.mjs", "facts.mjs", "seed.mjs", "_render.mts", "pham-vi.sh"].map((f) => `${PROBES}/${f}`),
  `${PL29}run-log.jsonl`, `${PL29}evidence-report.md`,
  "docs/superpowers/specs/2026-12-26-phep-do-cu-theo-so-tien-moi-design.md", "docs/superpowers/plans/2026-12-27-phep-do-cu-theo-so-tien-moi.md",
  "PRODUCT-MAP.md", "LO-TRINH.html",
];
const DA_KY = [`${PL29}contract.md`, `${PL29}evals.yaml`, "_acceptance/nhip-song-db-khong-ghi-cay-kho/contract.md", "_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml"];

/** Tệp ngoài danh sách trong phần nhánh thêm so với `nen` (commit main đã nằm trong nhánh), gồm từng commit riêng của nhánh. */
function ngoaiPhamVi(kho, nen, dau) {
  const tep = new Set(dong(git(kho, "diff", "--name-only", "--no-renames", nen, dau)));
  for (const c of dong(git(kho, "rev-list", "--no-merges", dau, `^${nen}`)))
    for (const f of dong(git(kho, "show", "--format=", "--name-only", "--no-renames", c))) tep.add(f);
  return [...tep].filter((f) => !DUOC.includes(f) && !f.startsWith(HO_SO));
}

/** Cây tạm với pg, docker, tsx và push-ops-facts giả: mọi câu lệnh DB chỉ vào sổ, không chạm máy chủ nào. */
function cayGia() {
  const d = cay({ that: ["db", "scripts"] });
  const so = path.join(d, "so.jsonl");
  const viet = (f, chu, mode) => { mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); writeFileSync(path.join(d, f), chu, { mode }); };
  const GHI = `require("node:fs").appendFileSync(${JSON.stringify(so)}, JSON.stringify(o) + "\\n")`;
  const PG = `const ten = (u) => { try { return new URL(u).pathname.slice(1) } catch { return "?" } };
const ghi = (o) => ${GHI};
class Client {
  constructor(o) { this.db = ten(o.connectionString); ghi({ url: o.connectionString }) }
  async connect() {} async end() {} on() {}
  async query(q) { const s = typeof q === "string" ? q : q.text; ghi({ db: this.db, sql: s }); return { rows: /current_database\\(\\)/.test(s) ? [{ d: this.db, db: this.db, co: true }] : [] } }
}
module.exports = { Client, Pool: Client };\n`;
  for (const g of ["app", "pipeline"]) { viet(`${g}/package.json`, "{}\n"); viet(`${g}/node_modules/pg/index.js`, PG); }
  viet("app/node_modules/tsx/index.js", `const ghi = (o) => ${GHI}; ghi({ url: process.env.DATABASE_URL, ben: "dựng trang" });
process.stdout.write(JSON.stringify({ state: "fresh", nhom: [], tong: {}, html: "" }) + "\\n", () => process.exit(0));\n`);
  symlinkSync(path.join(KHO, "pipeline/lib"), path.join(d, "pipeline/lib"));
  viet("pipeline/push-ops-facts.mjs", `import { appendFileSync, writeFileSync } from "node:fs";
appendFileSync(${JSON.stringify(so)}, JSON.stringify({ url: process.env.DATABASE_URL, ben: "push-ops-facts" }) + "\\n");
writeFileSync(process.argv[process.argv.indexOf("--ra") + 1], JSON.stringify({ blocks: { aiCalls: { nhom: [{ ngay: "2001-01-01", viec: "x", model: "y", tokenVao: 1 }] } } }));
console.log("ops-facts khô: sạch, 0 chỗ chặn");\n`);
  viet("bin/docker", "#!/bin/sh\necho 1\n", 0o755);
  const goi = (doi, env = {}) => {
    writeFileSync(so, "");
    const r = chay(process.execPath, doi, { cwd: d, env: { PATH: `${path.join(d, "bin")}:${process.env.PATH}`, SCA_PG_SERVER: CUM, ...env } });
    return { ...r, so: dong(readFileSync(so, "utf8")).map((x) => JSON.parse(x)) };
  };
  return { d, viet, goi };
}
const LENH_GHI = /(^|;)\s*(insert|update|delete|create|drop|alter|truncate|begin|do)\b/i;
const boChuThich = (s) => s.replace(/--.*$/gm, "").trim();
const cauGhi = (r) => r.so.filter((x) => x.sql && LENH_GHI.test(boChuThich(x.sql)));
const tenDb = (u) => new URL(u).pathname.slice(1);

function e5ChonDb() {
  const { d, viet, goi } = cayGia();
  try {
    // Tệp test HT68: bản thật đứng trong cây tạm, pg giả.
    rmSync(path.join(d, "pipeline/lib"));
    mkdirSync(path.join(d, "pipeline/lib"));
    symlinkSync(path.join(KHO, "pipeline/lib/db-thu-chot.mjs"), path.join(d, "pipeline/lib/db-thu-chot.mjs"));
    symlinkSync(path.join(KHO, "pipeline/scripts"), path.join(d, "pipeline/scripts"));
    cpSync(path.join(KHO, TEST_MOC), path.join(d, TEST_MOC));
    const moc = (db) => goi([TEST_MOC], { TEST_DATABASE_URL_ADMIN: `${CUM}/${db}` });
    let r = moc("oneinvest");
    dat(r.ma === 2 && r.so.length === 0 && r.ra.includes("DB 'oneinvest' không phải DB thử oneinvest_suite_*"), "ops-facts-moc.test.mjs trỏ oneinvest: dừng trước khi nối", cuoi(r.ra));
    r = moc("oneinvest_suite_ht97_1");
    dat(r.so.length > 1 && r.so.every((x) => (x.db ?? tenDb(x.url)) === "oneinvest_suite_ht97_1"), "ops-facts-moc.test.mjs trỏ DB của lượt: chạy qua chốt", cuoi(r.ra));

    rmSync(path.join(d, "pipeline/lib"), { recursive: true });
    symlinkSync(path.join(KHO, "pipeline/lib"), path.join(d, "pipeline/lib"));

    const seed = (db) => goi([`${PROBES}/seed.mjs`], { DATABASE_URL: `${CUM}/${db}` });
    r = seed("oneinvest");
    dat(r.ma === 2 && cauGhi(r).length === 0 && r.ra.includes("phải trỏ DB thử oneinvest_p4_sca_*"), "seed.mjs trỏ oneinvest: dừng trước câu ghi đầu", cuoi(r.ra));
    r = seed("oneinvest_p4_sca_facts");
    dat(r.ma === 0 && cauGhi(r).length > 3, "seed.mjs trỏ DB thử: chạy qua", cuoi(r.ra));

    for (const [ham, goiHam] of [["dbRong", "await m.dbRong(ten)"], ["xoaDb", "await m.xoaDb(ten)"], ["them183", 'const c = new m.pg.Client({ connectionString: m.SERVER + "/" + ten }); await m.them183(c)']]) {
      viet(`${PROBES}/_thu.mjs`, `import * as m from "./_db.mjs"\nconst ten = process.argv[2]\n${goiHam}\n`);
      const sai = goi([`${PROBES}/_thu.mjs`, "oneinvest"]), dung = goi([`${PROBES}/_thu.mjs`, "oneinvest_p4_sca_thu"]);
      dat(sai.ma !== 0 && cauGhi(sai).length === 0 && sai.ra.includes("chỉ nhận oneinvest_p4_sca_*"), `_db.mjs ${ham} với oneinvest: dừng trước câu ghi đầu`, cuoi(sai.ra));
      dat(dung.ma === 0 && cauGhi(dung).length > 0, `_db.mjs ${ham} với DB thử: chạy qua`, cuoi(dung.ra));
    }

    for (const f of ["trang.mjs", "facts.mjs"]) {
      r = goi([`${PROBES}/${f}`]);
      const url = r.so.filter((x) => x.url).map((x) => tenDb(x.url)), quanTri = r.so.filter((x) => x.db === "postgres").map((x) => x.sql);
      const lac = url.filter((t) => t !== "postgres" && !/^oneinvest_p4_sca_[a-z0-9_]+$/.test(t));
      const cauLac = quanTri.filter((q) => !/^(DROP DATABASE IF EXISTS|CREATE DATABASE) oneinvest_p4_sca_[a-z0-9_]+$/.test(q));
      const ben = r.so.some((x) => x.ben === "dựng trang") && (f === "trang.mjs" || r.so.some((x) => x.ben === "push-ops-facts"));
      dat(url.length > 2 && ben && !lac.length && !cauLac.length, `${f}: ${url.length} lần nối đều vào DB thử oneinvest_p4_sca_*`, `${lac.join(", ")} ${cauLac.join(" ; ")} ${cuoi(r.ra)}`);
    }
  } finally { xoa(d); }
}

function e5() {
  const goc = commit(MOC.goc, "gốc"), dau = dauXet();
  const nen = dangLam() ? git(KHO, "merge-base", "HEAD", "origin/main") : commit(MOC.nen, "nền");
  if (dangLam()) {
    const ban = git(KHO, "status", "--porcelain", "--", ".", `:(exclude)${HO_SO}`);
    dat(!ban, "không còn sửa chưa commit ngoài hồ sơ", ban);
  }
  const lac = ngoaiPhamVi(KHO, nen, dau);
  dat(!lac.length, `tệp đổi nằm trọn trong danh sách của AC-5 (${nen.slice(0, 9)}..${dau.slice(0, 9)})`, lac.join(", "));
  for (const f of DA_KY) dat(noiDung(goc, f) === noiDung(dau, f), `${f} giữ nguyên từng chữ`);
  const ky = (c) => dong(noiDung(c, `${PL29}evidence-report.md`)).filter((x) => /^human_signoff:/.test(x)).join();
  dat(/^human_signoff: \S/.test(ky(goc)) && ky(goc) === ky(dau), "chữ ký của so-cuoc-goi-ai còn nguyên", ky(dau));

  const d = khoTam();
  try {
    git(d, "checkout", "-q", "-B", "viec", dau);
    const ca = (ten, n, c, mong) => { const l = ngoaiPhamVi(d, n, c); dat(mong ? l.includes(mong) : !l.length, `kho tạm, ${ten}`, l.join(", ")); };
    ca("sau chốt thêm app/src/lib/x.ts: đỏ, gọi tên", nen, ghi(d, "app/src/lib/x.ts", "x\n"), "app/src/lib/x.ts");
    git(d, "checkout", "-q", "-B", "viec", dau);
    ca("sửa evals.yaml của so-cuoc-goi-ai: đỏ, gọi tên", nen, ghi(d, `${PL29}evals.yaml`, "x\n"), `${PL29}evals.yaml`);
    git(d, "checkout", "-q", "-B", "nhanh-main", nen);
    const mainMoi = ghi(d, "app/src/lib/y.ts", "y\n");
    git(d, "checkout", "-q", "-B", "viec", dau);
    git(d, "merge", "-q", "--no-edit", "nhanh-main");
    ca("lấy main về giữa chừng: không đỏ", mainMoi, git(d, "rev-parse", "HEAD"), null);
  } finally { xoa(d); }
  e5ChonDb();
}

// ── E6 ──
const MAY = ["E1", "E2", "E3", "E4", "E5", "E7", "E8", "E9", "E10", "E11", "E12", "E13"];
/** Lỗi của một dòng ghim so với commit chốt của lượt ghim. */
function loiGhim(r, { verified, laToTien }) {
  const loi = [];
  if (!Array.isArray(r.suites_exit) || !r.suites_exit.length || r.suites_exit.some((x) => x !== 0)) loi.push(`bộ kiểm ${JSON.stringify(r.suites_exit)}`);
  for (const e of MAY) if (r.evals_exit?.[e] !== 0) loi.push(`${e} ${r.evals_exit?.[e] ?? "vắng"}`);
  if (r.sha !== verified) loi.push(`sha ${r.sha} khác verified_commit ${verified}`);
  if (!laToTien(r.sha)) loi.push(`sha ${r.sha} không nằm trong nhánh`);
  return loi;
}
function e6() {
  const chot = commit(MOC.chot_ghim, "chốt của lượt ghim");
  if (!MOC.run_id) throw new KhongDo("moc.json chưa ghi run_id của lượt ghim");
  const r = dong(noiDung(chot, `${PL29}run-log.jsonl`)).map((x) => JSON.parse(x)).find((x) => x.kind === "repin" && x.run_id === MOC.run_id);
  dat(Boolean(r), `có dòng ghim ${MOC.run_id}`);
  if (!r) return;
  const doi = {
    verified: (noiDung(chot, `${PL29}evidence-report.md`).match(/^verified_commit: (\S+)/m) ?? [])[1],
    laToTien: (s) => thu(() => git(KHO, "merge-base", "--is-ancestor", s, "HEAD")) !== null,
  };
  const loi = loiGhim(r, doi);
  dat(!loi.length, `mọi bộ kiểm và 12 phép đo máy của PL29 đạt ở ${r.sha.slice(0, 9)}`, loi.join(" · "));
  const lech = dong(git(KHO, "diff", "--name-only", r.sha, chot, "--", PROBES, TEST_MOC));
  dat(!lech.length, "phép đo không đổi từ lúc ghim tới commit chốt", lech.join(", "));
  const { E12: _bo, ...thieu } = r.evals_exit;
  for (const [ten, ban, mong] of [
    ["E7 mang mã 1", { ...r, evals_exit: { ...r.evals_exit, E7: 1 } }, "E7 1"],
    ["thiếu E12", { ...r, evals_exit: thieu }, "E12 vắng"],
    ["sha lệch", { ...r, sha: "0".repeat(40) }, "khác verified_commit"],
  ]) dat(loiGhim(ban, doi).some((l) => l.includes(mong)), `chiều đỏ, ${ten}: đỏ, gọi tên`);
}

const viec = { E1: [e1, "AC-1"], E2: [e2, "AC-2"], E3: [e3, "AC-3"], E4: [e4, "AC-4"], E5: [e5, "AC-5"], E6: [e6, "AC-6"] }[process.argv[2]];
if (!viec) { console.error("dùng: do.mjs E1|E2|E3|E4|E5|E6"); process.exit(2); }
if (["E1", "E2", "E3"].includes(process.argv[2]) && !existsSync(path.join(KHO, "app/node_modules/pg"))) { console.log("không đo được: thiếu app/node_modules"); process.exit(2); }
try {
  await viec[0]();
} catch (e) {
  console.log(e instanceof KhongDo ? `không đo được: ${e.message}` : `ĐỎ ${e.message}`);
  process.exit(e instanceof KhongDo ? 2 : 1);
}
console.log(bad ? `KHÔNG ĐẠT ${viec[1]}` : `ĐẠT ${viec[1]}`);
process.exit(bad);
