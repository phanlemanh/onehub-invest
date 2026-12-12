#!/usr/bin/env node
// E2 (AC-2): ba tệp test thuần dùng địa chỉ giả mới vẫn giữ sức kiểm.
// Bản chép cây HEAD (git archive) vào thư mục tạm, node_modules mượn qua symlink. Trước hết: nạp được pg thật, docAiCallsPg
// với địa chỉ của test ra ECONNREFUSED tới cổng 1, thước in «không nối được DB (ECONNREFUSED)». Rồi ba tệp xanh, rồi bốn đột
// biến, mỗi đột biến so tập ca đỏ với tập viết sẵn. Mọi tiến trình nạp một rào chuyển lời nối tới cổng 5433 sang cổng 1 và ghi
// sổ: lượt không mở kết nối nào tới DB máy thu.
// Chạy: node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/dot-bien-thuan.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP_TEST = ["scripts/canh-bao-day.test.mjs", "pipeline/scripts/nhan-bai-s03.test.mjs", "scripts/thuoc-dang-den-invest.test.mjs"];

// Bốn đột biến: tệp, chuỗi gốc (phải có đúng một lần), chuỗi thay, tập tên ca đỏ viết sẵn.
const DOT_BIEN = [
  {
    ten: "bỏ bắt lỗi docAiCalls",
    tep: "scripts/lib/canh-bao/doc-nguon.mjs",
    cu: "    try {\n      aiCalls = await docAiCalls();\n    } catch {\n      vang.push(\"ai_calls\");\n    }\n",
    moi: "    aiCalls = await docAiCalls();\n",
    do: null, // điền bên dưới
  },
  {
    ten: "canDbThu nhận mọi URL",
    tep: "pipeline/scripts/do-ro-quang-cao-db.mjs",
    cu: "  if (!/\\/oneinvest_[a-z0-9_]+$/.test(url)) throw loi(2,",
    moi: "  if (false) throw loi(2,",
    do: null,
  },
  {
    ten: "dbUrlCuaLuot luôn trả mặc định",
    tep: "scripts/canh-bao-day.mjs",
    cu: "export const dbUrlCuaLuot = (env) => env.DATABASE_URL || DB_MAC_DINH;",
    moi: "export const dbUrlCuaLuot = (env) => DB_MAC_DINH;",
    do: null,
  },
  {
    ten: "bỏ thoát 2 của thước ở nhánh lỗi nối",
    tep: "scripts/thuoc-dang-den-invest.mjs",
    cu: "    return thoat2(`không nối được DB (${e.code ?? \"lỗi nối\"})`);",
    moi: "    return;",
    do: null,
  },
];
// Bốn ca đi qua nhánh DB không đọc được: hai ca dùng địa chỉ cổng 1, một ca 20 cặp tiến trình (DATABASE_URL cổng 1), một ca
// lối vào symlink (gốc tạm không có pg nên docAiCallsPg ném trước khi nối).
DOT_BIEN[0].do = [
  "VH1-AC-10 lối vào chạy qua symlink (launchd gọi qua ~/dev/one-invest) không câm",
  "VH1-AC-10 nguồn vắng và DB chết: WARN, không issue giả, điều kiện khác vẫn xét",
  "VH1-AC-10 thiếu DATABASE_URL: dùng DB máy thu mặc định, không tắt im model-hong",
  "VH1C-AC-5 (c) 20 cặp tiến trình thật cùng lúc: mỗi cặp đúng một lượt gửi",
];
DOT_BIEN[1].do = ["AC-4 rào DB: chỉ nhận DB oneinvest_<…>"];
DOT_BIEN[2].do = ["VH1-AC-10 thiếu DATABASE_URL: dùng DB máy thu mặc định, không tắt im model-hong"];
DOT_BIEN[3].do = [
  "E8 DB cổng chết → thoát 2, một dòng lý do, stdout rỗng",
  "E8 --json không cứu được lỗi: vẫn thoát 2",
];

const RAO = `import net from "node:net";
import { appendFileSync } from "node:fs";
const goc = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) {
  const o = Array.isArray(a[0]) ? a[0][0] : a[0];
  const cong = o !== null && typeof o === "object" ? o.port : o;
  if (Number(cong) === 5433) {
    appendFileSync(process.env.CKNG_RAO_LOG, process.pid + "\\n");
    if (o !== null && typeof o === "object") o.port = 1; else a[0] = 1;
  }
  return goc.apply(this, a);
};
`;

function loi(msg) {
  console.log(`E2 FAIL — ${msg}`);
  process.exit(1);
}

function chepCay() {
  const d = mkdtempSync(path.join(tmpdir(), "ckng-e2-"));
  const tar = path.join(d, "cay.tar");
  execFileSync("git", ["-C", ROOT, "archive", "-o", tar, "HEAD", "scripts", "pipeline", "db", "app/package.json", "app/src/lib"]);
  execFileSync("tar", ["-xf", tar, "-C", d]);
  rmSync(tar);
  for (const m of ["app", "pipeline"]) {
    const nm = path.join(ROOT, m, "node_modules");
    if (!existsSync(nm)) loi(`${m}/node_modules vắng ở cây chạy`);
    symlinkSync(realpathSync(nm), path.join(d, m, "node_modules"));
  }
  return d;
}

/** Chạy ba tệp test trong bản chép; trả tập tên ca đỏ ở mức trên cùng và số ca. */
function chayBaTep(cay, raoUrl, raoLog) {
  const env = { ...process.env, NODE_OPTIONS: `--import=${raoUrl}`, CKNG_RAO_LOG: raoLog };
  delete env.DATABASE_URL;
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "--test-concurrency=1", ...TEP_TEST], { cwd: cay, env, encoding: "utf8", maxBuffer: 1 << 28, timeout: 15 * 60_000 });
  const ra = r.stdout ?? "";
  const tong = Number(ra.match(/^# tests (\d+)/m)?.[1] ?? NaN);
  const qua = Number(ra.match(/^# pass (\d+)/m)?.[1] ?? NaN);
  const hong = Number(ra.match(/^# fail (\d+)/m)?.[1] ?? NaN);
  const boQua = Number(ra.match(/^# skipped (\d+)/m)?.[1] ?? NaN);
  // node --test bọc mỗi tệp thành một ca cấp ngoài khi chạy nhiều tệp; tên ca thật nằm ở mức thụt một bậc.
  const doSet = new Set();
  for (const m of ra.matchAll(/^ {0,4}not ok \d+ - (.*)$/gm)) {
    const ten = m[1].replace(/ # .*$/, "");
    if (!TEP_TEST.some((t) => ten.endsWith(t))) doSet.add(ten);
  }
  return { tong, qua, hong, boQua, do: [...doSet].sort(), ma: r.status };
}

async function main() {
  const cay = chepCay();
  const raoTep = path.join(cay, "rao-5433.mjs");
  writeFileSync(raoTep, RAO);
  const raoUrl = pathToFileURL(raoTep).href;
  const raoLog = path.join(cay, "rao-5433.log");
  writeFileSync(raoLog, "");
  try {
    // 0. Đối chứng rào: một lời nối tới 127.0.0.1:5433 dưới rào phải ghi sổ và nhận ECONNREFUSED ở cổng 1.
    const thuRao = spawnSync(process.execPath, ["--import", raoUrl, "-e",
      "require('node:net').connect(5433, '127.0.0.1').on('error', (e) => { console.log(e.code + ' ' + e.port); });"],
      { encoding: "utf8", env: { ...process.env, CKNG_RAO_LOG: raoLog }, timeout: 30_000 });
    if (thuRao.stdout.trim() !== "ECONNREFUSED 1" || readFileSync(raoLog, "utf8").trim() === "") loi(`rào :5433 không chạy: ${thuRao.stdout.trim()} ${thuRao.stderr.trim()}`);
    writeFileSync(raoLog, "");
    console.log("đối chứng rào: lời nối tới :5433 bị ghi sổ và chuyển sang cổng 1 (ECONNREFUSED 1)");
    // 1. Trước: pg thật, docAiCallsPg ECONNREFUSED tới cổng 1, thước «không nối được DB (ECONNREFUSED)».
    const pg = createRequire(path.join(cay, "app/package.json"))("pg");
    if (typeof pg.Client !== "function") loi("không nạp được pg thật");
    const cbd = readFileSync(path.join(cay, "scripts/canh-bao-day.test.mjs"), "utf8");
    const urlCong1 = cbd.match(/docAiCallsPg\("(postgres:\/\/[^"]+)"/)?.[1];
    if (!urlCong1 || !/:1\//.test(urlCong1)) loi("không thấy địa chỉ cổng 1 của docAiCallsPg trong canh-bao-day.test.mjs");
    const { docAiCallsPg } = await import(pathToFileURL(path.join(cay, "scripts/lib/canh-bao/doc-nguon.mjs")).href);
    const e = await docAiCallsPg(urlCong1, cay).then(() => null, (x) => x);
    if (!e || e.code !== "ECONNREFUSED" || e.port !== 1) loi(`docAiCallsPg phải ra ECONNREFUSED tới cổng 1, ra ${e?.code ?? "không lỗi"} cổng ${e?.port}`);
    console.log("docAiCallsPg(địa chỉ của test): ECONNREFUSED cổng 1 — pg thật, không phải lỗi thiếu pg");
    const tdd = readFileSync(path.join(cay, "scripts/thuoc-dang-den-invest.test.mjs"), "utf8");
    const urlThuoc = tdd.match(/DATABASE_URL: "(postgres:\/\/[^"]+)"/)?.[1];
    if (!urlThuoc) loi("không thấy DATABASE_URL của hàm chay trong thuoc-dang-den-invest.test.mjs");
    const t = spawnSync(process.execPath, [path.join(cay, "scripts/thuoc-dang-den-invest.mjs")], {
      encoding: "utf8", timeout: 60_000,
      env: { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: urlThuoc, CLOUD_SYNC_LOG: path.join(cay, "scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt") },
    });
    if (t.status !== 2 || !/không nối được DB \(ECONNREFUSED\)/.test(t.stderr)) loi(`thước phải thoát 2 với «không nối được DB (ECONNREFUSED)», ra ${t.status}: ${t.stderr.trim()}`);
    console.log("thước với địa chỉ của test: thoát 2, «không nối được DB (ECONNREFUSED)»");

    // 2. Ba tệp xanh trên bản chép.
    const goc = chayBaTep(cay, raoUrl, raoLog);
    if (goc.do.length || goc.hong !== 0 || goc.ma !== 0 || !(goc.tong > 0)) loi(`ba tệp phải xanh trên bản chép: ${goc.qua}/${goc.tong} qua, ${goc.hong} đỏ: ${goc.do.join(" | ")}`);
    console.log(`ba tệp xanh trên bản chép: ${goc.qua}/${goc.tong} ca qua, ${goc.boQua} bỏ qua (ca tự khai cần tập audit ở research-local), 0 đỏ`);
    const noiGoc = readFileSync(raoLog, "utf8").split("\n").filter(Boolean).length;
    if (noiGoc) loi(`lượt xanh định nối :5433 ${noiGoc} lần (đã chuyển sang cổng 1)`);

    // 3. Bốn đột biến.
    let sai = 0;
    for (const db of DOT_BIEN) {
      const tep = path.join(cay, db.tep);
      const nd = readFileSync(tep, "utf8");
      if (nd.split(db.cu).length !== 2) loi(`đột biến «${db.ten}»: chuỗi gốc không khớp đúng một lần trong ${db.tep}`);
      writeFileSync(tep, nd.replace(db.cu, db.moi));
      const kq = chayBaTep(cay, raoUrl, raoLog);
      writeFileSync(tep, nd);
      const mong = [...db.do].sort();
      const khop = JSON.stringify(kq.do) === JSON.stringify(mong);
      console.log(`${khop ? "khớp" : "LỆCH"} — đột biến «${db.ten}»: ${kq.do.length} ca đỏ${khop ? "" : `\n  ra:   ${kq.do.join(" | ")}\n  mong: ${mong.join(" | ")}`}`);
      if (!khop) sai++;
    }
    const noi = readFileSync(raoLog, "utf8").split("\n").filter(Boolean).length;
    console.log(`lời nối tới :5433 bị rào chuyển sang cổng 1 (cả lượt): ${noi}; kết nối mở tới :5433: 0`);
    if (DOT_BIEN[0].do.length < 2) loi("đột biến bỏ bắt lỗi docAiCalls phải đỏ nhiều hơn một ca");
    if (sai) loi(`${sai} đột biến lệch tập ca đỏ viết sẵn`);
    console.log("E2 OK");
  } finally {
    rmSync(cay, { recursive: true, force: true });
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => loi(e?.stack ?? String(e)));
}
