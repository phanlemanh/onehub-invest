// HT97: sáu phép đo E1 đến E6. Gọi qua chay.sh. Thoát 0 đạt, 1 không đạt, 2 không đo được.
// Mọi vế «so với bản gốc» đọc commit cố định ở moc.json: goc (main lúc mở hàng), nen (main đã lấy về gần nhất), chot (commit cuối
// trước lượt ghim), chot_ghim và run_id (lượt ghim của so-cuoc-goi-ai).
import { spawnSync, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
let soNoi = 0;
class Client {
  constructor(o) { this.db = ten(o.connectionString); this.noi = process.pid + "." + ++soNoi; ghi({ url: o.connectionString, noi: this.noi }) }
  async connect() {} async end() {} on() {}
  async query(q) { const s = typeof q === "string" ? q : q.text; ghi({ db: this.db, sql: s, noi: this.noi }); if (process.env.HT97_HONG && s.includes(process.env.HT97_HONG)) throw new Error("lỗi tiêm"); return { rows: /current_database\\(\\)/.test(s) ? [{ d: this.db, db: this.db, co: true }] : [] } }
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
  const goi = (doi, env = {}, cwd = d) => {
    writeFileSync(so, "");
    const r = chay(process.execPath, doi, { cwd, env: { PATH: `${path.join(d, "bin")}:${process.env.PATH}`, SCA_PG_SERVER: CUM, ...env } });
    return { ...r, so: dong(readFileSync(so, "utf8")).map((x) => JSON.parse(x)) };
  };
  return { d, viet, goi };
}
const LENH_GHI = /(^|;)\s*(insert|update|delete|create|drop|alter|truncate|begin|do)\b/i;
const boChuThich = (s) => s.replace(/--.*$/gm, "").trim();
const cauGhi = (r) => r.so.filter((x) => x.sql && LENH_GHI.test(boChuThich(x.sql)));
const tenDb = (u) => new URL(u).pathname.slice(1);

/** Mọi phép đo của PL29, viết trước: lệnh nó chạy và nơi nó được ghi. Thêm, bớt hay đổi lệnh một phép đo thì E5 đỏ. */
const SCA_AGENT = "cd agent && node --import tsx --test tests/ai-call-log.test.ts";
const PHEP_DO_PL29 = {
  E1: ["script.sca_migration", `node ${PROBES}/migration.mjs`, "hoàn tác"],
  E2: ["test.sca_agent", SCA_AGENT, "DB thử"], E3: ["test.sca_agent", SCA_AGENT, "DB thử"],
  E4: ["test.sca_agent", SCA_AGENT, "DB thử"], E13: ["test.sca_agent", SCA_AGENT, "DB thử"],
  E5: ["test.sca_tong_hop", "node --test pipeline/lib/ai-calls.test.mjs", "không DB"],
  E6: ["design.ui_check", null, "DB thử, mồi bằng seed.mjs"],
  E7: ["script.sca_trang", `node ${PROBES}/trang.mjs`, "DB thử"],
  E8: ["script.sca_facts", `node ${PROBES}/facts.mjs`, "DB thử"],
  E9: ["test.app_ui", "cd app && npm test", "DB của lượt"],
  E10: ["design.sca_gate", null, "không DB"],
  E11: ["script.sca_duong", `bash ${PROBES}/duong.sh`, "không DB"],
  E12: ["script.sca_pham_vi", `bash ${PROBES}/pham-vi.sh`, "không DB"],
};
/** Mọi tệp trong probes/ của PL29. doi-chieu.mjs không là phép đo, chỉ đọc. */
const TEP_PROBES = ["_db.mjs", "_render.mts", "doi-chieu.mjs", "duong.sh", "facts.mjs", "migration.mjs", "pham-vi.sh", "seed.mjs", "trang.mjs"];
/** Lệnh executors.<nhóm>.<khoá> của _acceptance/config.yaml. */
function lenhCauHinh(khoa) {
  const [nhom, ten] = khoa.split(".");
  const y = readFileSync(path.join(KHO, "_acceptance/config.yaml"), "utf8");
  const khoi = (y.match(/^executors:.*\n((?:[ #].*\n|\n)*)/m) ?? [])[1] ?? "";
  const phan = (khoi.match(new RegExp(`^  ${nhom}:.*\\n((?:    .*\\n|\\s*#.*\\n|\\n)*)`, "m")) ?? [])[1] ?? "";
  const m = phan.match(new RegExp(`^    ${ten}: ("(?:[^"\\\\]|\\\\.)*")`, "m"));
  return m ? JSON.parse(m[1]) : null;
}
/** Phép đo và lệnh khai trong evals.yaml của PL29, theo thứ tự tệp. */
const phepDoKhai = (chu) => chu.split(/^  - id: /m).slice(1).map((k) => [k.match(/^\S+/)[0], (k.match(/^    cmd: config:executors\.(\S+)$/m) ?? [])[1], k]);

const LENH_GIAO_DICH = /(^|;)\s*(begin|start\s+transaction|commit|end|rollback|abort|savepoint|release|prepare\s+transaction)\b/i;
/** Lỗi của các kết nối tự hứa «lược đồ tạm trong giao dịch luôn hoàn tác»; rỗng là đạt. */
function loiHoanTac(so) {
  const loi = [], noi = [...new Set(so.map((x) => x.noi))];
  for (const n of noi) {
    const cau = so.filter((x) => x.noi === n && x.sql).map((x) => boChuThich(x.sql));
    const [mo, tao, dat, ...con] = cau, cuoiCung = con.pop();
    const ld = (tao ?? "").match(/^CREATE SCHEMA (sca_tam_[a-z0-9_]+)$/)?.[1];
    if (mo !== "BEGIN") loi.push(`không mở giao dịch trước câu đầu: ${mo}`);
    if (!ld || dat !== `SET LOCAL search_path TO ${ld}`) loi.push(`không vào lược đồ tạm trước khi ghi: ${tao} · ${dat}`);
    if (cuoiCung !== "ROLLBACK") loi.push(`câu cuối không hoàn tác: ${cuoiCung}`);
    for (const c of con) {
      if (LENH_GIAO_DICH.test(c)) loi.push(`lệnh giao dịch chen giữa: ${c.slice(0, 60)}`);
      if (/\bpublic\s*\./i.test(c) || /\bsearch_path\b/i.test(c)) loi.push(`ra ngoài lược đồ tạm: ${c.slice(0, 60)}`);
    }
  }
  if (!noi.length) loi.push("không có kết nối nào");
  return loi;
}

/** Lớp phép đo của PL29: đủ mọi phép đo và mọi tệp, mỗi phép đo ghi đúng nơi AC-5 cho. */
function e5LopPl29({ d, viet, goi }) {
  const chuEvals = readFileSync(path.join(KHO, `${PL29}evals.yaml`), "utf8");
  const khai = phepDoKhai(chuEvals);
  const lechKhai = (k) => [
    ...k.filter(([id, cmd]) => PHEP_DO_PL29[id]?.[0] !== cmd).map(([id, cmd]) => `${id} ${cmd}`),
    ...Object.keys(PHEP_DO_PL29).filter((id) => !k.some(([x]) => x === id)).map((id) => `${id} vắng`),
  ];
  dat(khai.length === 13 && !lechKhai(khai).length, `đủ ${khai.length} phép đo của PL29 trong bảng nơi ghi`, lechKhai(khai).join(", "));
  const themE14 = phepDoKhai(`${chuEvals}\n  - id: E14\n    cmd: config:executors.script.sca_moi\n`);
  dat(lechKhai(themE14).join() === "E14 script.sca_moi", "chiều đỏ, thêm một phép đo ngoài bảng: đỏ, gọi tên E14", lechKhai(themE14).join());
  const lenhLech = Object.entries(PHEP_DO_PL29).filter(([, [k, l]]) => l && lenhCauHinh(k) !== l).map(([id, [k]]) => `${id} «${lenhCauHinh(k)}»`);
  dat(!lenhLech.length, "lệnh của từng phép đo đúng như bảng", lenhLech.join(", "));
  const tep = readdirSync(path.join(KHO, PROBES)).sort();
  dat(tep.join() === TEP_PROBES.join(), `đủ ${tep.length} tệp trong probes/`, tep.filter((f) => !TEP_PROBES.includes(f)).join(", "));

  // E1: ngoại lệ có tên. Ghi trong lược đồ tạm, giao dịch nào cũng kết bằng hoàn tác, kể cả khi câu áp lỗi giữa chừng.
  const M = `${PROBES}/migration.mjs`, goc = readFileSync(path.join(KHO, M), "utf8");
  const e1 = (env = {}) => goi([M], { DATABASE_URL: undefined, ...env });
  let r = e1();
  const noi = new Set(r.so.map((x) => x.noi)).size;
  dat(noi === 2 && cauGhi(r).length >= 6 && !loiHoanTac(r.so).length, `E1 (migration.mjs): ${noi} kết nối, ${cauGhi(r).length} câu ghi, giao dịch nào cũng hoàn tác`, loiHoanTac(r.so).join(" · ") || cuoi(r.ra));
  r = e1({ HT97_HONG: "CREATE TABLE IF NOT EXISTS ai_calls" });
  const hong = [...new Set(r.so.map((x) => x.noi))].map((n) => r.so.filter((x) => x.noi === n && x.sql).at(-1)?.sql);
  dat(r.ra.includes("AP LOI: lỗi tiêm") && hong.length === 2 && hong.every((c) => c === "ROLLBACK"), "E1, câu áp lỗi giữa chừng: vẫn hoàn tác", `${hong.join()} ${cuoi(r.ra)}`);
  for (const [ten, a, b, mong] of [
    ["kết bằng COMMIT", 'c.query("ROLLBACK")', 'c.query("COMMIT")', "câu cuối không hoàn tác: COMMIT"],
    ["không mở giao dịch", '    await c.query("BEGIN")\n', "", "không mở giao dịch trước câu đầu"],
    ["COMMIT chen giữa", "    await c.query(sql) // lần hai", '    await c.query("COMMIT")\n    await c.query(sql) // lần hai', "lệnh giao dịch chen giữa: COMMIT"],
    ["bỏ search_path", "    await c.query(`SET LOCAL search_path TO ${schema}`)\n", "", "không vào lược đồ tạm trước khi ghi"],
  ]) {
    viet(M, goc);
    thay(path.join(d, M), [a, b]);
    const l = loiHoanTac(e1().so);
    dat(l.some((x) => x.includes(mong)), `chiều đỏ, E1 ${ten}: đỏ, nêu «${mong}»`, l.join(" · "));
  }
  viet(M, goc);

  // E2, E3, E4, E13: một tệp test, chép sang cây tạm với pg giả. Ca «DB treo» nối vào cổng TCP do chính test mở.
  for (const t of ["src", "config", "package.json", "tsconfig.json", "tests/ai-call-log.test.ts"]) cpSync(path.join(KHO, "agent", t), path.join(d, "agent", t), { recursive: true });
  for (const g of readdirSync(path.join(KHO, "agent/node_modules"))) if (g !== "pg") {
    mkdirSync(path.join(d, "agent/node_modules"), { recursive: true });
    symlinkSync(path.join(KHO, "agent/node_modules", g), path.join(d, "agent/node_modules", g));
  }
  cpSync(path.join(d, "app/node_modules/pg"), path.join(d, "agent/node_modules/pg"), { recursive: true });
  const agent = () => goi(["--import", "tsx", "--test", "tests/ai-call-log.test.ts"], { DATABASE_URL: `${CUM}/oneinvest` }, path.join(d, "agent"));
  r = agent();
  const cuaTreo = (u) => { const x = new URL(u); return x.hostname === "127.0.0.1" && x.port !== "5433" && x.pathname === "/treo"; };
  const ngoaiDbThu = (us) => us.filter((u) => !cuaTreo(u) && !/^(postgres|oneinvest_p4_sca_test_\d+)$/.test(tenDb(u)));
  const url = r.so.filter((x) => x.url).map((x) => x.url), lac = ngoaiDbThu(url);
  const quanTri = r.so.filter((x) => x.db === "postgres" && x.sql && !/^(DROP DATABASE IF EXISTS|CREATE DATABASE) oneinvest_p4_sca_test_\d+$/.test(x.sql));
  dat(url.length > 4 && cauGhi(r).length > 5 && !lac.length && !quanTri.length, `E2, E3, E4, E13 (ai-call-log.test.ts): ${url.length} lần nối, chỉ ghi vào DB thử oneinvest_p4_sca_test_*`, `${lac.join(", ")} ${quanTri.map((x) => x.sql).join(" ; ")} ${cuoi(r.ra)}`);
  thay(path.join(d, "agent/tests/ai-call-log.test.ts"), ["const TEST_DB_URL = `${SERVER}/${TEN_DB}`", "const TEST_DB_URL = `${SERVER}/oneinvest`"]);
  const lacDo = ngoaiDbThu(agent().so.filter((x) => x.url).map((x) => x.url));
  dat(lacDo.length > 0 && lacDo.every((u) => tenDb(u) === "oneinvest"), "chiều đỏ, ai-call-log.test.ts trỏ oneinvest: đỏ, gọi tên DB", lacDo.join(", "));

  // Phép đo không DB: E5 chạy với pg giả thì sổ trống; ba phép đo kia không có lối nào tới DB trong lệnh hay tệp.
  r = goi(["--test", "pipeline/lib/ai-calls.test.mjs"], { DATABASE_URL: `${CUM}/oneinvest` });
  dat(r.ma === 0 && !r.so.length, "E5 (ai-calls.test.mjs): không nối DB nào", cuoi(r.ra));
  const LOI_DB = /\bpsql\b|\bdocker\b|DATABASE_URL|db-thu|require\(["']pg["']\)|from ["']pg["']|_db\.mjs|postgres(ql)?:/i;
  for (const [id, chu] of [["E10", lenhCauHinh("design.sca_gate") ?? "DATABASE_URL"], ["E11", readFileSync(path.join(KHO, PROBES, "duong.sh"), "utf8")], ["E12", readFileSync(path.join(KHO, PV), "utf8")]])
    dat(!LOI_DB.test(chu), `${id}: không có lối nào tới DB`, chu.match(LOI_DB)?.[0]);
  dat(["docker exec one-invest-db psql -c x", 'import pg from "pg"', "node x.mjs --url $DATABASE_URL"].every((c) => LOI_DB.test(c)), "chiều đỏ, lệnh có lối tới DB: mẫu dò bắt được");
  // E9: bộ test app chạy qua db-thu.sh trên DB của lượt.
  const npmTest = JSON.parse(readFileSync(path.join(KHO, "app/package.json"), "utf8")).scripts.test;
  dat(npmTest.startsWith("bash ../db/db-thu.sh oneinvest_suite_app --chay "), "E9 (bộ test app): chạy trên DB của lượt oneinvest_suite_app_*", npmTest.slice(0, 80));
  // E6: phép đo giao diện, các bước chỉ nêu DB thử.
  const dbE6 = [...(khai.find(([id]) => id === "E6")?.[2] ?? "").matchAll(/postgres:\/\/[^\s"')]+/g)].map((m) => tenDb(m[0]));
  dat(dbE6.length > 0 && dbE6.every((x) => /^oneinvest_p4_sca_/.test(x)), `E6 (giao diện): các bước chỉ nêu DB thử ${[...new Set(dbE6)].join(", ")}`, dbE6.join(", "));
  // doi-chieu.mjs không là phép đo, đọc sổ thật: không câu ghi nào.
  r = goi([`${PROBES}/doi-chieu.mjs`], { DATABASE_URL: undefined });
  dat(r.so.some((x) => x.sql) && !cauGhi(r).length, "doi-chieu.mjs: chỉ đọc", cuoi(r.ra));
}

function e5ChonDb() {
  const gia = cayGia(), { d, viet, goi } = gia;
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
    e5LopPl29(gia);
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
