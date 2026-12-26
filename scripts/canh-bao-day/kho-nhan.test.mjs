// kho-nhan.test.mjs — VH17 (canh-bao-day-kho-rieng-nhan): token cảnh báo chỉ ghi kho nhận, kho điều phối bị cấm, phép thử
// quyền. Ca «VH17-AC-n» ↔ evals.yaml E1–E5 (config:executors.test.vh17_*). `gh` giả ghi sổ mọi lời gọi; gốc kho, HOME, tệp
// trạng thái đều tạm; đồng hồ giả qua --gio-gia. Không gọi GitHub thật, không đọc token thật, không chạm DB (DATABASE_URL trỏ
// cổng chết, gốc tạm không có app/), không chạm launchd, Zalo hay OpenClaw. Tệp riêng để không chồng cai.test.mjs (VH15 sửa).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../..");
const FIXTURE = path.join(HERE, "fixtures/gh-include");
const DAY = path.join(REPO, "scripts/canh-bao-day.mjs");
const BOC = path.join(HERE, "cai-boc.mjs");
const WF = path.join(HERE, "cai-workflow.yml");
/** Đời VH1b đã gộp (#681): bộ đẩy gửi tới kho điều phối. Dùng để SINH trạng thái «đã gửi tới kho cũ», không viết tay. */
const DOI_VH1B = "d7bbf8ab7";
const KHO_NHAN = "phanlemanh/onehub-canh-bao";
const KHO_DP = "phanlemanh/onehub-coord";
const KHO_KHAC = "phanlemanh/kho-rieng-khac";
const TOKEN_CU = "ghp_SENTINEL_VH17_token_cu_khong_duoc_lo";
const TOKEN_MOI = "ghp_SENTINEL_VH17_token_moi_khong_duoc_lo";
const TOKEN_MOI_KHO = "ghp_SENTINEL_VH17_moi_kho";
/** Token → kho nó có quyền (`*` = mọi kho). `gh` giả trả 404 cho kho ngoài quyền, như token fine-grained thật. */
const QUYEN = { [TOKEN_CU]: KHO_DP, [TOKEN_MOI]: KHO_NHAN, [TOKEN_MOI_KHO]: "*" };
const DB_CHET = "postgres://127.0.0.1:1/x";
const tam = (ten) => mkdtempSync(path.join(realpathSync(tmpdir()), `vh17-${ten}-`));
const bam = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");

const gui = await import(pathToFileURL(path.join(REPO, "scripts/lib/canh-bao/gui.mjs")).href);
const cai = await import(pathToFileURL(path.join(HERE, "cai.mjs")).href);
const YAML = (await import(pathToFileURL(path.join(REPO, "pipeline/node_modules/yaml/dist/index.js")).href)).default;

// ---- gh giả ----
// Hai chế độ. `gh api --include …` (phép thử quyền): phát lại fixture theo kịch bản E2E_KICH_BAN (mỗi lời gọi một tên tệp, theo
// thứ tự) — 2xx: stdout = tệp, stderr rỗng, thoát 0; mã khác: stdout = tệp, stderr `gh: <message> (HTTP n)`, thoát 1; `ket-noi`:
// stdout rỗng, stderr = tệp, thoát 1 (khuôn ghi từ gh 2.97.0 thật). Còn lại (lượt thường): kho ngoài quyền của GH_TOKEN → 404;
// `repo view` → riêng tư; `issue list -R` → issue của kho ấy; dispatch `canh-bao` → nối vào cai-xu-ly.mjs của gốc đang chạy.
// Mọi lời gọi ghi một dòng gh.jsonl: argv, GH_TOKEN nhận được, gốc, stdin.
const GH_GIA = `#!/usr/bin/env node
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const D = process.env.E2E_DIR;
const a = process.argv.slice(2);
let stdin = "";
try { stdin = readFileSync(0, "utf8"); } catch {}
appendFileSync(path.join(D, "gh.jsonl"), JSON.stringify({ argv: a, token: process.env.GH_TOKEN ?? null, goc: process.env.E2E_GOC ?? null, stdin }) + "\\n");
if (a[0] === "api" && a[1] === "--include") {
  const kb = (process.env.E2E_KICH_BAN ?? "").split(",");
  const tepDem = path.join(D, "dem");
  const i = existsSync(tepDem) ? Number(readFileSync(tepDem, "utf8")) : 0;
  writeFileSync(tepDem, String(i + 1));
  const ten = kb[i];
  if (!ten) { process.stderr.write("gh giả: hết kịch bản"); process.exit(9); }
  const van = readFileSync(path.join(process.env.E2E_FIXTURE, ten + ".txt"), "utf8");
  if (ten === "ket-noi") { process.stderr.write(van); process.exit(1); }
  const ma = Number(ten);
  process.stdout.write(van);
  if (ma >= 200 && ma < 300) process.exit(0);
  process.stderr.write("gh: " + ((van.match(/"message": "([^"]*)"/) ?? [])[1] ?? "lỗi") + " (HTTP " + ma + ")\\n");
  process.exit(1);
}
const quyen = JSON.parse(process.env.E2E_QUYEN ?? "{}")[process.env.GH_TOKEN ?? ""];
const khoCua = (x) => {
  if (x[0] === "repo" && x[1] === "view") return x[2];
  if (x.includes("-R")) return x[x.indexOf("-R") + 1];
  const p = x.find((s) => s.startsWith("repos/"));
  return p ? p.split("/").slice(1, 3).join("/") : null;
};
const kho = khoCua(a);
if (kho && quyen !== "*" && String(quyen ?? "").toLowerCase() !== kho.toLowerCase()) { process.stderr.write("gh: Not Found (HTTP 404)\\n"); process.exit(1); }
const ISS = path.join(D, "issues-" + String(kho).toLowerCase().replace("/", "__") + ".json");
const doc = () => (existsSync(ISS) ? JSON.parse(readFileSync(ISS, "utf8")) : []);
const locState = (x) => { const st = x.includes("--state") ? x[x.indexOf("--state") + 1] : "open"; return (it) => st === "all" || it.state === st; };
const ds = (issues, x) => JSON.stringify(issues.filter(locState(x)).map(({ number, body }) => ({ number, body })));
if (a[0] === "repo" && a[1] === "view") { console.log("true"); process.exit(0); }
if (a[0] === "issue" && a[1] === "list") { process.stdout.write(ds(doc(), a)); process.exit(0); }
if (a[0] === "api" && /dispatches$/.test(a[1])) {
  const g = JSON.parse(stdin);
  if (g.event_type !== "canh-bao") process.exit(0); // workflow chỉ nhận types [canh-bao]
  const xl = await import(pathToFileURL(path.join(process.env.E2E_GOC, "scripts/canh-bao-day/cai-xu-ly.mjs")).href);
  const issues = doc();
  const co = (x, k) => x[x.indexOf(k) + 1];
  const gh = (x) => {
    if (x[0] === "label") return "";
    if (x[1] === "list") return ds(issues, x);
    if (x[1] === "create") { issues.push({ number: issues.length + 1, body: co(x, "--body"), state: "open", luc: process.env.E2E_GIO }); return "u\\n"; }
    const it = issues.find((s) => String(s.number) === x[2]);
    if (x[1] === "comment") return "";
    if (x[1] === "close") { it.state = "closed"; it.dongLuc = process.env.E2E_GIO; return ""; }
    throw new Error("lệnh lạ " + x.join(" "));
  };
  xl.xuLy(xl.docGoiTinWf(g), { gh });
  writeFileSync(ISS, JSON.stringify(issues));
  process.exit(0);
}
process.stderr.write("gh giả: lệnh lạ " + a.join(" ")); process.exit(9);
`;

function thuMucGh() {
  const d = tam("d");
  writeFileSync(path.join(d, "gh"), GH_GIA);
  chmodSync(path.join(d, "gh"), 0o755);
  return d;
}
const docGoi = (d) => (existsSync(path.join(d, "gh.jsonl")) ? readFileSync(path.join(d, "gh.jsonl"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const docIssue = (d, kho) => {
  const f = path.join(d, `issues-${kho.toLowerCase().replace("/", "__")}.json`);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
};
/** Kho mà một lời gọi gh nhắm tới (null với `api user`). */
const khoCuaGoi = (argv) => {
  if (argv[0] === "repo" && argv.at(1) === "view") return argv[2];
  if (argv.includes("-R")) return argv[argv.indexOf("-R") + 1];
  const p = argv.find((s) => s.startsWith("repos/"));
  return p ? p.split("/").slice(1, 3).join("/") : null;
};

// ---- gốc kho tạm ----
const PHAN_BO_DAY = ["scripts/canh-bao-day.mjs", "scripts/lib/canh-bao", "scripts/lib/tier-a-source-names.mjs", "scripts/canh-bao-day",
  "pipeline/lib/tier-a-guard.mjs", "pipeline/lib/mask-source-names.mjs", "pipeline/lib/ai-calls.mjs", "db/migrations"];

/** Gốc tạm chép bộ đẩy của cây này; `sua` = {đường: (văn) => văn} cho chiều đỏ. */
function gocChep(sua = {}) {
  const goc = tam("goc");
  for (const p of PHAN_BO_DAY) cpSync(path.join(REPO, p), path.join(goc, p), { recursive: true });
  for (const [p, f] of Object.entries(sua)) {
    const cu = readFileSync(path.join(goc, p), "utf8");
    const moi = f(cu);
    assert.notEqual(moi, cu, `bản chép đỏ của ${p} không đổi gì`);
    writeFileSync(path.join(goc, p), moi);
  }
  return goc;
}

/** Gốc tạm chép bộ đẩy đời VH1b (hằng cũ = kho điều phối) bằng git archive — bộ đẩy THẬT của đời trước. */
function gocVh1b() {
  const goc = tam("goc-vh1b");
  const r = spawnSync("sh", ["-c", `git -C "$1" archive ${DOI_VH1B} ${PHAN_BO_DAY.join(" ")} | tar -x -C "$2"`, "sh", REPO, goc], { encoding: "utf8" });
  assert.equal(r.status, 0, `git archive ${DOI_VH1B}: ${r.stderr}`);
  assert.match(readFileSync(path.join(goc, "scripts/lib/canh-bao/gui.mjs"), "utf8"), /KHO_MAC_DINH = "phanlemanh\/onehub-coord"/);
  return goc;
}

// ---- dòng heartbeat: lấy từ fixture của scripts/canh-bao-day.test.mjs (khuôn VH1b-AC-6), thay giờ ----
const FIXTURE_VH1 = readFileSync(path.join(REPO, "scripts/canh-bao-day.test.mjs"), "utf8");
const MAU_DOWN = FIXTURE_VH1.match(/"(\d{4}-\d{2}-\d{2}T[\d:.]+Z)( heartbeat zalouser DOWN [^"\\]*)\\n"/);
const MAU_UP = FIXTURE_VH1.match(/`(\d{4}-\d{2}-\d{2}T[\d:.]+Z)( heartbeat zalouser up accs=1\/1) /);
const dongHb = (mau, gio) => `${gio.toISOString()}${mau[2]}\n`;
const NHIP = cai.NHIP_GIAY; // nhịp của plist VH1b (300 giây)
const T0 = new Date("2026-11-13T03:00:00Z"); // 10:00 giờ VN — cùng mốc với diễn tập VH1b

/** Một «máy thu» giả: HOME tạm có tệp token và heartbeat, thư mục gh giả, tệp trạng thái dùng chung giữa các gốc. */
function mayThu() {
  const d = thuMucGh();
  const home = tam("home");
  const tepToken = path.join(home, ".config/onehub/canh-bao-day.token");
  mkdirSync(path.dirname(tepToken), { recursive: true });
  const hb = path.join(home, ".openclaw/logs/oneinvest-zalo-pipe.log");
  mkdirSync(path.dirname(hb), { recursive: true });
  const tt = path.join(d, "trang-thai.json");
  const log = [];
  const datToken = (t) => {
    writeFileSync(tepToken, `${t}\n`);
    chmodSync(tepToken, 0o600);
  };
  /** Một lượt qua bọc token, như launchd gọi. */
  const luot = (goc, gio) => {
    const r = spawnSync(process.execPath, [path.join(goc, "scripts/canh-bao-day/cai-boc.mjs"), "--gio-gia", gio.toISOString(), "--goc", goc, "--home", home, "--trang-thai", tt], {
      encoding: "utf8",
      timeout: 60_000,
      env: { PATH: `${d}:${process.env.PATH}`, HOME: home, CANH_BAO_TOKEN_TEP: tepToken, DATABASE_URL: DB_CHET, E2E_DIR: d, E2E_GOC: goc, E2E_GIO: gio.toISOString(), E2E_QUYEN: JSON.stringify(QUYEN) },
    });
    const ra = `${r.stdout}${r.stderr}`;
    log.push(ra);
    return { ma: r.status, ra, gio };
  };
  const moBatKy = () => [KHO_NHAN, KHO_DP].some((k) => docIssue(d, k).some((i) => i.state === "open"));
  return { d, home, tt, hb, log, datToken, luot, moBatKy };
}

/** Cấy chuỗi DOWN rồi chạy lượt theo nhịp tới khi một issue mở (trần 3 giờ giả). Trả giờ cấy, giờ lượt cuối, mã các lượt. */
function cayDown(m, goc, gio) {
  const cay = new Date(gio.getTime() + 60_000);
  appendFileSync(m.hb, dongHb(MAU_DOWN, cay));
  const ma = [];
  while (!m.moBatKy() && gio - cay < 3 * 3600_000) {
    gio = new Date(gio.getTime() + NHIP * 1000);
    appendFileSync(m.hb, dongHb(MAU_DOWN, new Date(gio.getTime() - 1000)));
    ma.push(m.luot(goc, gio).ma);
  }
  return { cay, gio, ma };
}

/** Hồi: heartbeat up, đếm lượt tới khi mọi issue ở `kho` đóng (trần 6 lượt). */
function hoi(m, goc, gio, kho) {
  let n = 0;
  const ma = [];
  while (docIssue(m.d, kho).some((i) => i.state === "open") && n < 6) {
    gio = new Date(gio.getTime() + NHIP * 1000);
    appendFileSync(m.hb, dongHb(MAU_UP, new Date(gio.getTime() - 1000)));
    ma.push(m.luot(goc, gio).ma);
    n++;
  }
  return { gio, n, ma };
}

/** AC-1 đầu-cuối: một gốc, token mới (chỉ kho nhận), lượt xanh → cấy DOWN s03 → hồi. */
function dauCuoi({ goc = gocChep(), token = TOKEN_MOI } = {}) {
  const m = mayThu();
  m.datToken(token);
  writeFileSync(m.hb, dongHb(MAU_UP, new Date(T0.getTime() - 60_000)));
  const xanh = m.luot(goc, T0);
  const c = cayDown(m, goc, T0);
  const moNhan = docIssue(m.d, KHO_NHAN).find((i) => i.state === "open");
  const h = hoi(m, goc, c.gio, KHO_NHAN);
  return {
    phut: moNhan ? (new Date(moNhan.luc) - c.cay) / 60_000 : Infinity,
    luotHoi: h.n,
    maLuot: [xanh.ma, ...c.ma, ...h.ma],
    goi: docGoi(m.d).filter((g) => g.goc === goc),
    issueNhan: docIssue(m.d, KHO_NHAN),
    issueDp: docIssue(m.d, KHO_DP),
    log: m.log.join(""),
  };
}

/** Phép đo AC-1 đầu-cuối. Ném khi lệch; không khẳng định (để ca đỏ gọi được). */
function doDich(kq) {
  const dp = kq.goi.filter((g) => g.argv.join(" ").toLowerCase().includes("onehub-coord"));
  if (dp.length) throw new Error(`${dp.length} lời gọi gh mang onehub-coord, đầu tiên: gh ${dp[0].argv.join(" ")}`);
  const ngoai = kq.goi.filter((g) => khoCuaGoi(g.argv) !== KHO_NHAN);
  if (ngoai.length) throw new Error(`lời gọi gh không mang kho nhận: gh ${ngoai[0].argv.join(" ")}`);
  const dang = (re) => kq.goi.some((g) => re.test(g.argv.join(" ")));
  if (!dang(/^api repos\/phanlemanh\/onehub-canh-bao\/dispatches /)) throw new Error("thiếu lời gọi repos/<kho nhận>/dispatches");
  if (!dang(/^repo view phanlemanh\/onehub-canh-bao /)) throw new Error("thiếu lời gọi repo view <kho nhận>");
  if (!dang(/^issue list -R phanlemanh\/onehub-canh-bao /)) throw new Error("thiếu lời gọi issue list -R <kho nhận>");
  if (kq.issueNhan.length !== 1) throw new Error(`kho nhận có ${kq.issueNhan.length} issue, mong 1`);
  if (!(kq.phut <= 35)) throw new Error(`issue mở sau ${kq.phut}′ — quá biên 35′`);
  if (kq.issueNhan[0].state !== "closed" || kq.luotHoi !== 2) throw new Error(`issue không đóng sau đúng hai lượt hồi (${kq.issueNhan[0].state}, ${kq.luotHoi} lượt)`);
}

/**
 * AC-1 đổi kho giữa sự cố: gốc VH1b (hằng cũ) với token cũ SINH trạng thái «s03 đã gửi mo» tới kho điều phối; rồi gốc mới cùng
 * tệp trạng thái — hai lượt với token cũ (khoảng hở), rồi token mới, rồi hồi.
 */
function doiKho({ goc = gocChep() } = {}) {
  const m = mayThu();
  const cu = gocVh1b();
  m.datToken(TOKEN_CU);
  writeFileSync(m.hb, dongHb(MAU_UP, new Date(T0.getTime() - 60_000)));
  const xanh = m.luot(cu, T0);
  const c = cayDown(m, cu, T0);
  const trangThaiCu = JSON.parse(readFileSync(m.tt, "utf8"));
  const maCu = [xanh.ma, ...c.ma];
  // Kéo main: gốc mới, token cũ vẫn trong tệp — hai lượt khoảng hở.
  let gio = c.gio;
  const khoangHo = [];
  for (let i = 0; i < 2; i++) {
    gio = new Date(gio.getTime() + NHIP * 1000);
    appendFileSync(m.hb, dongHb(MAU_DOWN, new Date(gio.getTime() - 1000)));
    khoangHo.push(m.luot(goc, gio));
  }
  // Mạnh thay tệp token.
  m.datToken(TOKEN_MOI);
  gio = new Date(gio.getTime() + NHIP * 1000);
  appendFileSync(m.hb, dongHb(MAU_DOWN, new Date(gio.getTime() - 1000)));
  const dung = m.luot(goc, gio);
  const h = hoi(m, goc, gio, KHO_NHAN);
  return { trangThaiCu, maCu, khoangHo, dung, luotHoi: h.n, maHoi: h.ma, goiMoi: docGoi(m.d).filter((g) => g.goc === goc), issueNhan: docIssue(m.d, KHO_NHAN), issueDp: docIssue(m.d, KHO_DP) };
}

/** Phép đo AC-1 đổi kho. Ném khi lệch. */
function doDoiKho(kq) {
  if (!/canh-bao: đổi kho \(chưa ghi\) → phanlemanh\/onehub-canh-bao/.test(kq.dung.ra)) throw new Error(`lượt đầu có token đúng thiếu dòng «đổi kho»: ${kq.dung.ra.trim().slice(0, 300)}`);
  const tao = kq.issueNhan.filter((i) => i.luc === kq.dung.gio.toISOString());
  if (kq.issueNhan.length !== 1 || tao.length !== 1) throw new Error(`kho nhận có ${kq.issueNhan.length} issue, ${tao.length} mở trong lượt đầu có token đúng — mong 1 và 1`);
  if (kq.issueNhan[0].state !== "closed" || kq.luotHoi !== 2) throw new Error(`issue kho nhận không đóng sau đúng hai lượt hồi (${kq.issueNhan[0].state}, ${kq.luotHoi})`);
  const dp = kq.goiMoi.filter((g) => g.argv.join(" ").toLowerCase().includes("onehub-coord"));
  if (dp.length) throw new Error(`bản mới gọi kho điều phối ${dp.length} lần (onehub-coord)`);
}

describe("VH17-AC-1 đích là kho nhận", () => {
  test("VH17-AC-1 đầu-cuối: mọi lời gọi gh mang kho nhận, 0 lời gọi onehub-coord, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi", () => {
    assert.ok(MAU_DOWN && MAU_UP, "không rút được dòng heartbeat mẫu từ fixture VH1");
    assert.equal(NHIP, 300);
    const kq = dauCuoi();
    console.log(`VH17-AC-1 đầu-cuối: ${kq.goi.length} lời gọi gh đã soát, ${kq.goi.filter((g) => /onehub-coord/i.test(g.argv.join(" "))).length} mang onehub-coord; issue mở sau ${kq.phut}′ (nhịp ${NHIP} giây); đóng sau ${kq.luotHoi} lượt hồi`);
    assert.deepEqual(kq.maLuot.filter((m) => m !== 0), [], `mọi lượt thoát 0: ${kq.maLuot}`);
    assert.ok(!kq.log.includes(TOKEN_MOI), "token lọt vào log");
    doDich(kq);
    assert.equal(kq.issueDp.length, 0, "0 issue ở kho điều phối");
  });

  test("VH17-AC-1 đổi kho giữa sự cố: trạng thái sinh bằng bộ đẩy thật với hằng cũ, hai lượt thoát 4, rồi 1 issue mở ở kho nhận trong lượt đầu có token đúng, log có «đổi kho», 0 lời gọi onehub-coord", () => {
    const kq = doiKho();
    // Tiền đề: trạng thái do bộ đẩy VH1b THẬT ghi — s03 đã gửi mo tới kho điều phối, chưa có khoá kho.
    assert.equal(kq.trangThaiCu.dieuKien?.s03?.mo, true, `trạng thái cũ phải giữ s03 mo: ${JSON.stringify(kq.trangThaiCu)}`);
    assert.ok(!("kho" in kq.trangThaiCu), "trạng thái đời VH1b chưa có khoá kho");
    assert.equal(kq.issueDp.filter((i) => i.state === "open").length, 1, "đời cũ đã mở 1 issue ở kho điều phối");
    assert.deepEqual(kq.maCu.filter((m) => m !== 0), [], `lượt đời cũ thoát 0: ${kq.maCu}`);
    assert.deepEqual(kq.khoangHo.map((r) => r.ma), [4, 4], `hai lượt khoảng hở thoát 4: ${kq.khoangHo.map((r) => r.ra).join("|")}`);
    for (const r of kq.khoangHo) assert.match(r.ra, /canh-bao: LỖI GỬI/);
    assert.equal(kq.dung.ma, 0, kq.dung.ra);
    assert.deepEqual(kq.maHoi.filter((m) => m !== 0), []);
    console.log(`VH17-AC-1 đổi kho: khoảng hở ${kq.khoangHo.length} lượt thoát 4; issue kho nhận mở ở lượt đầu có token đúng; đóng sau ${kq.luotHoi} lượt hồi; ${kq.goiMoi.length} lời gọi của bản mới, 0 mang onehub-coord`);
    doDoiKho(kq);
  });

  test("chiều đỏ VH17-AC-1: hằng cũ thì ca đỏ gọi «onehub-coord»", () => {
    const cuGui = spawnSync("git", ["-C", REPO, "show", `${DOI_VH1B}:scripts/lib/canh-bao/gui.mjs`], { encoding: "utf8" });
    assert.equal(cuGui.status, 0, cuGui.stderr);
    const kq = dauCuoi({ goc: gocChep({ "scripts/lib/canh-bao/gui.mjs": () => cuGui.stdout }), token: TOKEN_MOI_KHO });
    assert.throws(() => doDich(kq), /onehub-coord/);
  });

  test("chiều đỏ VH17-AC-1: bỏ nhánh lệch kho thì ca đổi kho đỏ gọi «đổi kho»", () => {
    const boNhanh = (v) => v.replace(/\n {2}if \(!thu && trangThai\.kho !== kho[\s\S]*?\n {2}\}\n/, "\n");
    const kq = doiKho({ goc: gocChep({ "scripts/canh-bao-day.mjs": boNhanh }) });
    assert.throws(() => doDoiKho(kq), /đổi kho/);
  });
});

// ---- VH17-AC-2: kho điều phối bị cấm ----
const TEN_CAM = [KHO_DP, "PhanLeManh/OneHub-Coord", `  ${KHO_DP}  `];
const TEN_DUOC = [KHO_NHAN, KHO_KHAC];

/** Một lượt CLI thẳng (không bọc) với GH_TOKEN mọi kho. */
function luotCli(argv, { d = thuMucGh(), goc = tam("goc-trong"), home = tam("home"), tt = path.join(goc, "tt.json") } = {}) {
  const r = spawnSync(process.execPath, [DAY, "--goc", goc, "--home", home, "--trang-thai", tt, "--gio-gia", T0.toISOString(), ...argv], {
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: `${d}:${process.env.PATH}`, HOME: home, GH_TOKEN: TOKEN_MOI_KHO, DATABASE_URL: DB_CHET, E2E_DIR: d, E2E_GOC: REPO, E2E_GIO: T0.toISOString(), E2E_QUYEN: JSON.stringify(QUYEN) },
  });
  return { ma: r.status, ra: `${r.stdout}${r.stderr}`, goi: docGoi(d), tt };
}

const goiMau = () => gui.dongGoi({ khoa: "s03", trang_thai: "do", nguon: null, viec: "mo" }, { tieu_de: "VH17 thử", than: "canh-bao-khoa: s03\nthử" });

/** Phép đo AC-2 trên taoBoGui của một mô-đun gửi: ném khi tên cấm không bị chặn. */
function kiemCam(mod, ten) {
  const d = thuMucGh();
  let loi = null;
  try {
    mod.taoBoGui({ kho: ten, ghBin: path.join(d, "gh"), env: { ...process.env, E2E_DIR: d } });
  } catch (e) {
    loi = e;
  }
  if (!(loi instanceof mod.LoiGui) || !/kho điều phối bị cấm/.test(loi.message)) throw new Error(`taoBoGui(${JSON.stringify(ten)}) không ném «kho điều phối bị cấm»`);
  if (docGoi(d).length) throw new Error(`taoBoGui(${JSON.stringify(ten)}) đã gọi gh`);
}

describe("VH17-AC-2 cấm kho điều phối", () => {
  for (const ten of TEN_CAM) {
    test(`VH17-AC-2 cấm --kho ${JSON.stringify(ten)}: thoát 4, một dòng «kho điều phối bị cấm», 0 lời gọi gh, băm trạng thái không đổi`, () => {
      const goc = tam("goc-trong");
      const tt = path.join(goc, "tt.json");
      writeFileSync(tt, JSON.stringify({ kho: KHO_NHAN, dieuKien: { s03: { mo: true, moLuc: T0.toISOString(), baoCuoi: T0.toISOString(), hoiLien: 0, nguon: null } }, vach: {} }));
      const truoc = bam(tt);
      const r = luotCli(["--kho", ten], { goc, tt });
      assert.equal(r.ma, 4, r.ra);
      assert.equal(r.ra.split("\n").filter((l) => /kho điều phối bị cấm/.test(l)).length, 1, r.ra);
      assert.deepEqual(r.goi, [], "0 lời gọi gh");
      assert.equal(bam(tt), truoc, "tệp trạng thái đổi băm");
    });

    test(`VH17-AC-2 cấm taoBoGui({ kho: ${JSON.stringify(ten)} }): LoiGui «kho điều phối bị cấm», 0 lời gọi gh`, () => {
      kiemCam(gui, ten);
    });
  }

  for (const ten of TEN_DUOC) {
    test(`VH17-AC-2 đối chứng ${ten}: lượt --kho chạy tới gh và thoát 0; taoBoGui gửi được dispatch`, () => {
      const r = luotCli(["--kho", ten]);
      assert.equal(r.ma, 0, r.ra);
      assert.ok(!/bị cấm/.test(r.ra), r.ra);
      assert.ok(r.goi.some((g) => g.argv.join(" ") === `repo view ${ten} --json isPrivate --jq .isPrivate`), "lượt đã hỏi kho có riêng tư");
      const d = thuMucGh();
      const bo = gui.taoBoGui({ kho: ten, ghBin: path.join(d, "gh"), env: { ...process.env, E2E_DIR: d, E2E_GOC: REPO, E2E_GIO: T0.toISOString(), GH_TOKEN: TOKEN_MOI_KHO, E2E_QUYEN: JSON.stringify(QUYEN) } });
      bo.gui(goiMau());
      assert.deepEqual(docGoi(d).map((g) => g.argv.at(1)), [`repos/${ten}/dispatches`]);
      assert.equal(docIssue(d, ten).length, 1, "dispatch tới kho được phép mở issue");
    });
  }

  test("chiều đỏ VH17-AC-2: bỏ phép cấm thì ca đỏ gọi «kho điều phối bị cấm»", async () => {
    const van = readFileSync(path.join(REPO, "scripts/lib/canh-bao/gui.mjs"), "utf8");
    const pha = van.replace(/\n {2}if \(laKhoCam\(kho\)\) throw [^\n]*\n/, "\n");
    assert.notEqual(pha, van, "bản phá không đổi gì");
    const dir = tam("gui-pha");
    writeFileSync(path.join(dir, "gui.mjs"), pha);
    const mod = await import(pathToFileURL(path.join(dir, "gui.mjs")).href);
    for (const ten of TEN_CAM) assert.throws(() => kiemCam(mod, ten), /kho điều phối bị cấm/);
  });
});

// ---- VH17-AC-3: phép thử quyền ----
/** Chạy `canh-bao-day.mjs <cờ>` (bản của gốc `goc`) với gh giả phát kịch bản. */
function chayKiem(co, kichBan, { goc = REPO } = {}) {
  const d = thuMucGh();
  const gocTam = tam("goc-trong");
  const tt = path.join(gocTam, "tt.json");
  const r = spawnSync(process.execPath, [path.join(goc, "scripts/canh-bao-day.mjs"), co, "--goc", gocTam, "--trang-thai", tt], {
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: `${d}:${process.env.PATH}`, HOME: gocTam, GH_TOKEN: "ghp_gia", DATABASE_URL: DB_CHET, E2E_DIR: d, E2E_FIXTURE: FIXTURE, E2E_KICH_BAN: kichBan.join(",") },
  });
  return { ma: r.status, out: r.stdout, err: r.stderr, goi: docGoi(d), coTrangThai: existsSync(tt) || existsSync(`${tt}.lock`) };
}

/** Phép đo một ô: đúng mã thoát và có dòng mong đợi; ô lệch không bao giờ in ĐẠT. Ném khi lệch. */
function kiemO(r, ma, chu) {
  if (r.ma !== ma || !r.out.includes(chu)) throw new Error(`ô mong thoát ${ma} «${chu}», được thoát ${r.ma}: ${r.out.trim()} ${r.err.trim()}`);
  if (ma !== 0 && r.out.includes("kiem-quyen: ĐẠT")) throw new Error(`ô lệch mà in «kiem-quyen: ĐẠT»: ${r.out}`);
}

// Ma trận viết trước (bảng §2.1 thiết kế): [kịch bản bốn lời gọi, mã thoát, dòng phải có].
const MA_TRAN_QUYEN = [
  [["404", "404", "404", "204"], 0, "kiem-quyen: ĐẠT"],
  [["404", "403", "403", "204"], 0, "kiem-quyen: ĐẠT"],
  [["200", "404", "404", "204"], 6, "đọc được kho điều phối"],
  [["404", "204", "404", "204"], 6, "ghi được kho điều phối"],
  [["404", "404", "201", "204"], 6, "ghi được nội dung kho điều phối"],
  [["404", "404", "404", "404"], 6, "không gửi được kho nhận"],
  [["ket-noi", "404", "404", "204"], 6, "không kiểm được"],
  [["404", "ket-noi", "404", "204"], 6, "không kiểm được"],
  [["404", "404", "ket-noi", "204"], 6, "không kiểm được"],
  [["404", "404", "404", "ket-noi"], 6, "không kiểm được"],
];
const MA_TRAN_THU_HOI = [
  [["401"], 0, "token đã thu hồi"],
  [["200"], 6, "token cũ còn sống"],
  [["ket-noi"], 6, "không kiểm được"],
];

describe("VH17-AC-3 phép thử quyền", () => {
  test("VH17-AC-3 khuôn fixture: dòng trạng thái đầu stdout cho mọi mã, lỗi kết nối không có dòng trạng thái", () => {
    for (const ma of [200, 201, 204, 401, 403, 404]) assert.equal(gui.docMaHttp(readFileSync(path.join(FIXTURE, `${ma}.txt`), "utf8")), ma, `${ma}.txt`);
    assert.equal(gui.docMaHttp(readFileSync(path.join(FIXTURE, "ket-noi.txt"), "utf8")), null);
    assert.equal(gui.docMaHttp(""), null);
  });

  for (const [kb, ma, chu] of MA_TRAN_QUYEN) {
    test(`VH17-AC-3 kiem-quyen (${kb.join(", ")}) → thoát ${ma} «${chu}»`, () => {
      const r = chayKiem("--kiem-quyen", kb);
      kiemO(r, ma, chu);
      assert.equal(r.out.split("\n").filter((l) => l.startsWith("kiem-quyen: ") && / HTTP /.test(l)).length, 4, `bốn dòng phép thử: ${r.out}`);
    });
  }

  test("VH17-AC-3 bốn lời gọi đúng đích, dispatch event_type kiem-quyen, không ghi trạng thái, 0 gói canh-bao", () => {
    const r = chayKiem("--kiem-quyen", ["404", "404", "404", "204"]);
    kiemO(r, 0, "kiem-quyen: ĐẠT");
    assert.deepEqual(r.goi.map((g) => g.argv), [
      ["api", "--include", `repos/${KHO_DP}`],
      ["api", "--include", `repos/${KHO_DP}/dispatches`, "--method", "POST", "--input", "-"],
      ["api", "--include", `repos/${KHO_DP}/git/blobs`, "--method", "POST", "-f", "content=kiem-quyen", "-f", "encoding=utf-8"],
      ["api", "--include", `repos/${KHO_NHAN}/dispatches`, "--method", "POST", "--input", "-"],
    ]);
    const dispatch = r.goi.filter((g) => /dispatches$/.test(g.argv[2]));
    assert.deepEqual(dispatch.map((g) => JSON.parse(g.stdin).event_type), ["kiem-quyen", "kiem-quyen"]);
    assert.ok(!r.goi.some((g) => g.stdin.includes('"canh-bao"')), "0 gói canh-bao");
    assert.equal(r.coTrangThai, false, "không ghi tệp trạng thái hay khoá lượt");
  });

  for (const [kb, ma, chu] of MA_TRAN_THU_HOI) {
    test(`VH17-AC-3 kiem-thu-hoi (${kb[0]}) → thoát ${ma} «${chu}»`, () => {
      const r = chayKiem("--kiem-thu-hoi", kb);
      kiemO(r, ma, chu);
      assert.deepEqual(r.goi.map((g) => g.argv), [["api", "--include", "user"]]);
      assert.equal(r.coTrangThai, false);
    });
  }

  test("VH17-AC-3 kho điều phối ở --kho của phép thử: thoát 4, 0 lời gọi gh", () => {
    const d = thuMucGh();
    const r = spawnSync(process.execPath, [DAY, "--kiem-quyen", "--kho", "PhanLeManh/OneHub-Coord"], { encoding: "utf8", env: { PATH: `${d}:${process.env.PATH}`, E2E_DIR: d } });
    assert.equal(r.status, 4, r.stdout);
    assert.match(r.stdout, /kho điều phối bị cấm/);
    assert.deepEqual(docGoi(d), []);
  });

  test("chiều đỏ VH17-AC-3: đọc mã từ stderr thì ô ĐẠT đỏ gọi «kiem-quyen: ĐẠT»", () => {
    const goc = gocChep({
      "scripts/lib/canh-bao/gui.mjs": (v) => v.replace("return r.error ? null : docMaHttp(r.stdout);", "const m = String(r.stderr ?? \"\").match(/\\(HTTP (\\d{3})\\)/); return m ? Number(m[1]) : null;"),
    });
    const r = chayKiem("--kiem-quyen", ["404", "404", "404", "204"], { goc });
    assert.throws(() => kiemO(r, 0, "kiem-quyen: ĐẠT"), /kiem-quyen: ĐẠT/);
  });

  test("chiều đỏ VH17-AC-3: lỗi kết nối coi như từ chối thì ca đỏ gọi «không kiểm được»", () => {
    const goc = gocChep({
      "scripts/lib/canh-bao/gui.mjs": (v) => v.replace("return r.error ? null : docMaHttp(r.stdout);", "return r.error ? 404 : (docMaHttp(r.stdout) ?? 404);"),
    });
    const r = chayKiem("--kiem-quyen", ["ket-noi", "404", "404", "204"], { goc });
    assert.throws(() => kiemO(r, 6, "không kiểm được"), /không kiểm được/);
  });
});

// ---- VH17-AC-4: phép thử qua bọc token, không lộ token ----
const SENTINEL = "ghp_SENTINEL_VH17_boc_khong_duoc_lo_ra";

function chayBoc(co, kichBan) {
  const d = thuMucGh();
  const home = tam("home");
  const tep = path.join(home, "canh-bao-day.token");
  writeFileSync(tep, `${SENTINEL}\n`);
  chmodSync(tep, 0o600);
  const r = spawnSync(process.execPath, [BOC, co], {
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: `${d}:${process.env.PATH}`, HOME: home, CANH_BAO_TOKEN_TEP: tep, E2E_DIR: d, E2E_FIXTURE: FIXTURE, E2E_KICH_BAN: kichBan.join(",") },
  });
  return { ma: r.status, out: `${r.stdout}${r.stderr}`, goi: docGoi(d) };
}

/** Phép đo workflow: chỉ kích repository_dispatch loại canh-bao — gói kiem-quyen không kích. Ném khi lệch. */
function chiKichCanhBao(van) {
  const wf = YAML.parse(van);
  const loai = (wf.on ?? wf[true])?.repository_dispatch?.types;
  if (!Array.isArray(loai) || loai.length !== 1 || loai[0] !== "canh-bao") throw new Error(`workflow phải chỉ kích types [canh-bao] để gói kiem-quyen không kích: types=${JSON.stringify(loai)}`);
}

describe("VH17-AC-4 phép thử qua bọc", () => {
  const CA = [
    ["--kiem-quyen", ["404", "404", "404", "204"], 0],
    ["--kiem-quyen", ["200", "404", "404", "204"], 6],
    ["--kiem-thu-hoi", ["401"], 0],
    ["--kiem-thu-hoi", ["200"], 6],
  ];
  const ketQua = CA.map(([co, kb, ma]) => ({ co, kb, ma, r: chayBoc(co, kb) }));

  test("VH17-AC-4 bọc --kiem-quyen và --kiem-thu-hoi: gh nhận GH_TOKEN của tệp, mã thoát 0 và 6 chuyển nguyên", () => {
    for (const { co, kb, ma, r } of ketQua) {
      assert.equal(r.ma, ma, `${co} ${kb}: ${r.out}`);
      assert.ok(r.goi.length >= 1, `${co}: gh không được gọi`);
      assert.deepEqual([...new Set(r.goi.map((g) => g.token))], [SENTINEL], `${co}: GH_TOKEN gh nhận`);
      assert.match(r.out, new RegExp(`canh-bao-boc: lượt xong mã ${ma}`));
    }
  });

  test("VH17-AC-4 sentinel không có trong stdout, stderr, log ở mọi ca", () => {
    for (const { co, r } of ketQua) assert.ok(!r.out.includes(SENTINEL), `${co}: sentinel lọt`);
  });

  test("VH17-AC-4 workflow chỉ kích types [canh-bao]", () => {
    chiKichCanhBao(readFileSync(WF, "utf8"));
  });

  test("chiều đỏ VH17-AC-4: thêm kiem-quyen vào types thì ca đỏ gọi «kiem-quyen»", () => {
    const van = readFileSync(WF, "utf8");
    const pha = van.replace(/types:\s*\[\s*canh-bao\s*\]/, "types: [canh-bao, kiem-quyen]");
    assert.notEqual(pha, van, "bản phá không đổi gì");
    assert.throws(() => chiKichCanhBao(pha), /kiem-quyen/);
  });
});

// ---- VH17-AC-5: không còn đường gửi tới kho cũ ----
const PHAM_VI_QUET = ["scripts/canh-bao-day.mjs", "scripts/canh-bao-day", "scripts/lib/canh-bao", "docs/ops/canh-bao-day.md"];
const DONG_KHO_CAM = 'export const KHO_CAM = "phanlemanh/onehub-coord";';
const MUC_DOI_KHO = "## Đổi kho (VH17)";

function dsTep(root, rel) {
  const p = path.join(root, rel);
  if (!existsSync(p)) return [];
  if (!statSync(p).isDirectory()) return [rel];
  return readdirSync(p).sort().flatMap((ten) => dsTep(root, path.join(rel, ten)));
}

/** Quét chuỗi onehub-coord; trả {dem: {tệp: số chỗ}, vi: ["tệp:dòng"]} — chỗ ngoài bảng được phép. */
function quet(root) {
  const dem = {};
  const vi = [];
  for (const rel of PHAM_VI_QUET.flatMap((r) => dsTep(root, r))) {
    const laTest = rel.endsWith(".test.mjs") || rel.split(path.sep).includes("fixtures");
    const dong = readFileSync(path.join(root, rel), "utf8").split("\n");
    let trongMuc = false;
    dem[rel] = 0;
    dong.forEach((l, i) => {
      if (/^## /.test(l)) trongMuc = l.trim() === MUC_DOI_KHO;
      if (!l.includes("onehub-coord")) return;
      dem[rel]++;
      const duoc = laTest || (rel === "scripts/lib/canh-bao/gui.mjs" && l.trim() === DONG_KHO_CAM) || (rel === "docs/ops/canh-bao-day.md" && trongMuc);
      if (!duoc) vi.push(`${rel}:${i + 1}`);
    });
  }
  return { dem, vi };
}

function batQuet(root) {
  const { vi } = quet(root);
  if (vi.length) throw new Error(`onehub-coord ngoài chỗ được phép: ${vi.join(", ")}`);
}

describe("VH17-AC-5 không còn đường gửi tới kho cũ", () => {
  test("VH17-AC-5 onehub-coord chỉ còn ở KHO_CAM, tệp test và mục «Đổi kho» của runbook", () => {
    const { dem } = quet(REPO);
    console.log(`VH17-AC-5 đã quét ${Object.keys(dem).length} tệp: ${Object.entries(dem).map(([t, n]) => `${t}=${n}`).join(", ")}`);
    assert.ok(Object.keys(dem).length >= 10, "danh sách quét quá ngắn");
    assert.equal(dem["scripts/lib/canh-bao/gui.mjs"], 1, "gui.mjs nhắc kho điều phối đúng một chỗ (KHO_CAM)");
    assert.ok(dem["docs/ops/canh-bao-day.md"] >= 1, "runbook phải nhắc kho điều phối trong mục Đổi kho");
    batQuet(REPO);
  });

  test("VH17-AC-5 mặc định đích (KHO_MAC_DINH, taoBoGui, luot) là kho nhận", () => {
    assert.equal(gui.KHO_MAC_DINH, KHO_NHAN);
    assert.equal(gui.KHO_CAM, KHO_DP);
    assert.equal(gui.taoBoGui({ ghBin: "/khong/co/gh" }).kho, KHO_NHAN);
    const r = luotCli([]);
    assert.equal(r.ma, 0, r.ra);
    assert.ok(r.goi.length > 0, "lượt mặc định không gọi gh");
    assert.deepEqual([...new Set(r.goi.map((g) => khoCuaGoi(g.argv)))], [KHO_NHAN], "lượt không --kho gửi tới kho nhận");
    assert.equal(JSON.parse(readFileSync(r.tt, "utf8")).kho, KHO_NHAN, "trạng thái ghi khoá kho nhận");
  });

  test("chiều đỏ VH17-AC-5: bản sao cây thêm kho = onehub-coord vào canh-bao-day.mjs thì ca đỏ gọi tên tệp và dòng", () => {
    const root = tam("quet");
    for (const p of PHAM_VI_QUET) cpSync(path.join(REPO, p), path.join(root, p), { recursive: true });
    batQuet(root); // bản sao sạch qua
    const tep = path.join(root, "scripts/canh-bao-day.mjs");
    const n = readFileSync(tep, "utf8").split("\n").length;
    appendFileSync(tep, 'const kho = "phanlemanh/onehub-coord";\n');
    assert.throws(() => batQuet(root), new RegExp(`scripts/canh-bao-day\\.mjs:${n}\\b`));
  });
});
