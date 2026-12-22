// e9.mjs — hồ sơ pipeline-that-chia-phan, E9 (AC-2 trên container thật). CHỈ chạy trên máy phát triển, trong khe giám sát cấp.
// Danh sách ca giả: mỗi ca mở giao dịch trên DB của thợ và giữ pg_sleep. Hai thợ (một DB phụ). Các kịch bản:
//   SIGTERM mẹ khi thợ phụ đang chạy ca → sau 15 giây không còn DB nào của lượt, không còn node --test của lượt;
//   SIGKILL mẹ khi thợ phụ đang chạy ca → như trên;
//   SIGTERM và SIGKILL mẹ khi máy chủ đang chép DB phụ → như trên sau 90 giây;
//   dừng cả cây như bộ chấm (SIGTERM mọi tiến trình, 10 giây sau SIGKILL thứ còn sống) khi máy chủ đang chép DB phụ, và khi đang chép DB
//   của chính lượt → như trên sau 90 giây. Kịch bản cuối là ca sót DB thật ngày 22/12 (evidence/m5-dut-mang-2212.txt);
//   hai tín hiệu dừng, tín hiệu thứ hai rơi đúng đầu bước dọn (bản sao db-thu.sh chờ 1 giây ở đầu xoa_db) → như trên; chiều đỏ: bản sao để
//   bẫy tín hiệu tự `exit` → DB còn, rồi tự dọn. Đây là lỗi E9 đỏ ở vòng chấm 2.
// Kịch bản «đang dựng» dừng chờ khi 10 giây liền không còn phiên chép, DB, tiến trình test nào của lượt.
// Đối chứng: trước khi giết thấy tiến trình node --test của lượt; hai kịch bản đầu đếm được ít nhất hai DB của lượt, bốn kịch bản sau
// thấy phiên CREATE DATABASE của DB ấy đang chạy trên cụm (kịch bản cuối chưa có tiến trình test để thấy). Chiều đỏ: bản sao bỏ phần theo dõi mẹ và lệnh giết nhóm → DB phụ và tiến
// trình test còn sau SIGKILL; rồi tự dọn của chính nó.
// `node e9.mjs --lap <n>`: chỉ lặp cảnh dừng cả cây n lần, thời điểm rải đều 0 tới 8 giây từ lúc thấy phiên chép, đổi thứ tự gửi tín hiệu (mẹ
// trước, con trước, xáo trộn); hai làn song song, tối đa bốn DB (trần của chay-that.mjs); đỏ khi sót DB hay tiến trình ở bất kỳ lần nào. Dùng cho lỗi tranh nhau mà một lần chạy không thấy.
// Bộ chạy không mở thợ phụ khi cụm đã có bốn DB pipeline_that, nên kịch bản cần DB phụ phải chờ tới lượt: `choCho` đợi khe khác xong (tối đa
// 45 phút), chỗ bị chiếm giữa chừng thì chạy lại. Hết giờ chờ: «KHÔNG ĐO ĐƯỢC», mã 3, không phải đỏ của mã (lượt lặp 22/12: 24/78 lần như vậy).
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, openSync, closeSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const GOC = path.resolve(import.meta.dirname, "../../..");
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const DX = ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-d", "postgres", "-c"];
const sql = (q) => execFileSync("docker", [...DX, q], { encoding: "utf8" }).trim();
const coDb = (ten) => ten.length ? sql(`SELECT string_agg(datname, ',') FROM pg_database WHERE datname IN (${ten.map((t) => `'${t}'`).join(",")})`).split(",").filter(Boolean) : [];
const con = (pid) => spawnSync("pgrep", ["-P", String(pid)], { encoding: "utf8" }).stdout.split("\n").filter(Boolean).map(Number);
const caCay = (pid) => [pid, ...con(pid).flatMap(caCay)];
const gio = () => new Date().toISOString().slice(0, 19) + "Z";
/** Ghi giờ, tín hiệu, pid/nhóm của từng tiến trình sắp nhận. Bộ chạy tự giết nhóm của tiến trình test nên in cả nhóm ấy. */
const ghiTin = (tin, ds) => {
  const r = spawnSync("ps", ["-ww", "-o", "pid=,pgid=,command=", "-p", [...ds].join(",") || "0"], { encoding: "utf8" }).stdout.trim();
  console.log(`E9 tín hiệu ${gio()} ${tin} → ${r.split("\n").filter(Boolean).map((l) => { const [p, g, ...c] = l.trim().split(/\s+/); return `${p}/nhóm ${g} ${path.basename(c[0])} ${path.basename(c[1] ?? "")}`; }).join(" · ") || "không tiến trình nào"}`);
};
const guiCay = (ds, tin) => { ghiTin(tin, ds); for (const p of ds) { try { process.kill(p, tin); } catch { /* đã hết */ } } };
/** Như pkill -f, nhưng in danh sách trước khi gửi. */
const guiMau = (mau, tin) => guiCay(spawnSync("pgrep", ["-f", mau], { encoding: "utf8" }).stdout.split("\n").filter(Boolean).map(Number), tin);
const lenhCua = (pid) => spawnSync("ps", ["-ww", "-o", "command=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim();
// Mẫu mở bằng `[-]`: bắt đầu bằng `--` thì pgrep đọc là cờ, thoát 2 và không in gì.
const mauTest = (kho) => `[-]-test.*${kho}`;
const testCua = (kho) => {
  const r = spawnSync("pgrep", ["-f", mauTest(kho)], { encoding: "utf8" });
  if (r.status !== 0 && r.status !== 1) throw new Error(`pgrep hỏng (mã ${r.status}): ${r.stderr}`);
  return r.stdout.trim();
};
const dangChep = (ten) => Number(sql(`SELECT count(*) FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND state = 'active' AND query LIKE 'CREATE DATABASE ${ten} %'`));

const vai = spawnSync(process.execPath, ["-e", `import("${path.join(GOC, "scripts/lib/vai-may.mjs")}").then((m) => console.log(m.vaiMay()))`], { encoding: "utf8" }).stdout.trim();
if (vai !== "may-phat-trien") { console.log(`E9 ĐỎ: vai «${vai}» — eval này chỉ chạy trên máy phát triển, trong khe giám sát cấp`); process.exit(3); }

/** Bản sao cây chạy (tuỳ chọn đột biến). */
function cay(doi, tep = "pipeline/chay-that.mjs") {
  if (!doi) return GOC;
  const g = mkdtempSync(path.join(tmpdir(), "ptc-e9-cay-"));
  for (const f of ["pipeline/chay-that.mjs", "scripts/lib/ci-can-du-lieu.mjs", "scripts/lib/vai-may.mjs", "scripts/ci-bo-qua.json", "db/db-thu.sh", "db/dau-luoc-do.sql"]) {
    mkdirSync(path.dirname(path.join(g, f)), { recursive: true });
    copyFileSync(path.join(GOC, f), path.join(g, f));
  }
  const p = path.join(g, tep);
  const goc = readFileSync(p, "utf8");
  const moi = doi(goc);
  if (moi === goc) throw new Error("đột biến không đổi mã");
  writeFileSync(p, moi);
  return g;
}

function khoGia() {
  const k = mkdtempSync(path.join(tmpdir(), "ptc-e9-kho-"));
  mkdirSync(path.join(k, "pipeline"));
  const urlLog = path.join(k, "url.log");
  writeFileSync(urlLog, "");
  const ten = ["E9-CA-1 giữ giao dịch", "E9-CA-2 giữ giao dịch", "E9-CA-3 giữ giao dịch"];
  writeFileSync(path.join(k, "pipeline/e9.test.mjs"), `import { test } from "node:test";
import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
const pg = createRequire(${JSON.stringify(path.join(GOC, "pipeline/package.json"))})("pg");
${ten.map((t) => `test(${JSON.stringify(t)}, async () => {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  appendFileSync(${JSON.stringify(urlLog)}, process.env.DATABASE_URL + "\\t" + process.pid + "\\n");
  await c.query("BEGIN");
  await c.query("SELECT pg_sleep(600)");
});`).join("\n")}
`);
  const ds = path.join(k, "ds.json");
  writeFileSync(ds, JSON.stringify({ pipeline: ten.map((t) => ({ tep: "pipeline/e9.test.mjs", ca: t, ly_do: "E9" })) }));
  return { k, ds, urlLog, ten };
}

const TRAN_DB = 4, CHO_TOI_DA = 45 * 60_000;
const cuaMinh = new Set();
let dangGiu = 0; // số DB các kịch bản đang chạy của tiến trình này được phép dựng
class KhongDo extends Error {}
/** Chờ tới khi thêm `can` DB vẫn không quá trần của bộ chạy, rồi giữ chỗ. */
async function choCho(can) {
  const t0 = Date.now();
  for (let bao = 0; ; ) {
    const khac = sql("SELECT string_agg(datname, ',') FROM pg_database WHERE datname ~ '^oneinvest_suite_pipeline_that_(p[0-9]+_)?[0-9]+$'").split(",").filter((d) => d && !cuaMinh.has(d));
    if (khac.length + dangGiu + can <= TRAN_DB) { dangGiu += can; return; }
    if (Date.now() - t0 > CHO_TOI_DA) throw new KhongDo(`chờ ${CHO_TOI_DA / 60_000} phút mà cụm vẫn có ${khac.length} DB pipeline_that của khe khác (${khac.join(", ")})`);
    if (Date.now() - bao > 300_000) { bao = Date.now(); console.log(`E9 chờ ${gio()}: cần ${can} DB, khe khác đang giữ ${khac.length} (${khac.join(", ")})`); }
    await ngu(5000);
  }
}
async function kichBan(o) {
  const can = o.luc === "dang-dung-chinh" ? 1 : 2;
  for (;;) {
    await choCho(can);
    try {
      const kq = await motLan(o);
      if (kq) return kq;
      console.log(`E9 ${gio()}: cụm đầy giữa chừng, bộ chạy không mở thợ phụ — chạy lại kịch bản này`);
    } finally { dangGiu -= can; }
  }
}

/** Một kịch bản; null khi bộ chạy bớt thợ vì cụm đầy. `luc`: "dang-chay" | "dang-dung" (DB phụ) | "dang-dung-chinh" (DB của chính lượt). `tin` "CAY" là dừng cả cây như bộ chấm. Trả { con: DB còn, test: tiến trình test còn, truoc: số DB trước khi giết, chep: thấy phiên chép, testTruoc: thấy tiến trình test trước khi giết }. */
async function motLan({ tin, luc, han, doi = null, tre = 0, thuTu = "me-truoc", tep, khoa, hai = false }) {
  console.log(`E9 bắt đầu ${gio()} ${tin} · ${luc}`);
  const g = cay(doi, tep);
  const kho = khoGia();
  const env = { ...process.env, CHAY_THAT_CA_NANG: JSON.stringify(kho.ten), CHAY_THAT_SO_THO: "2" };
  for (const k of ["NODE_TEST_CONTEXT", "DATABASE_URL", "TEST_DATABASE_URL_ADMIN", "DB_THU_DB"]) delete env[k];
  if (khoa) env.CHAY_THAT_KHOA = khoa;
  const nhatKy = path.join(kho.k, "loi.log"), fd = openSync(nhatKy, "a");
  const ngoai = spawn("bash", [path.join(g, "db/db-thu.sh"), "oneinvest_suite_pipeline_that", "--chay", process.execPath, path.join(g, "pipeline/chay-that.mjs"),
    "--danh-sach", kho.ds, "--goc", kho.k], { env, stdio: ["ignore", "ignore", fd] });
  closeSync(fd);
  const ten = [`oneinvest_suite_pipeline_that_${ngoai.pid}`];
  cuaMinh.add(ten[0]);
  const chinh = luc === "dang-dung-chinh";
  let me = null, phu = null;
  for (let i = 0; i < 900 && !chinh && !(me && phu); i++) {
    await ngu(200);
    // Chỉ nhận tiến trình node của bộ chạy: lúc dựng DB, db-thu.sh tách bash con mang cùng dòng lệnh (có chữ chay-that.mjs) rồi thoát.
    me = con(ngoai.pid).find((p) => /^\S*node\s+\S*chay-that\.mjs\s+--danh-sach\s/.test(lenhCua(p))) ?? null;
    if (me) phu ??= con(me).find((p) => /^bash\s+\S*db-thu\.sh\s+oneinvest_suite_pipeline_that_p2\s/.test(lenhCua(p))) ?? null;
    if (!phu && me && readFileSync(nhatKy, "utf8").includes("bớt thợ — cụm đã có")) {
      guiCay([me], "SIGTERM");
      for (let j = 0; j < 30 && coDb(ten).length; j++) await ngu(1000);
      return null;
    }
  }
  if (!chinh && (!me || !phu)) {
    const thay = (pid) => con(pid).map((p) => `${p} ${lenhCua(p).slice(0, 160)}`).join(" | ");
    console.log(`E9 dò: ngoài ${ngoai.pid} (${ngoai.exitCode ?? "đang chạy"}) con: ${thay(ngoai.pid)}${me ? ` · con của mẹ: ${thay(me)}` : ""}`);
    guiCay(me ? [me] : con(ngoai.pid), "SIGTERM");
    await ngu(15_000);
    throw new Error(`không thấy tiến trình mẹ (${me ?? "không"}) hay thợ phụ (${phu ?? "không"}) sau 180 giây — đã gửi SIGTERM để dọn; bộ chạy nói: ${readFileSync(nhatKy, "utf8").trim().split("\n").slice(-2).join(" | ")}`);
  }
  if (!chinh) { ten.push(`oneinvest_suite_pipeline_that_p2_${phu}`); cuaMinh.add(ten[1]); }
  let truoc = 0;
  if (luc === "dang-chay") {
    for (let i = 0; i < 900; i++) {
      await ngu(200);
      const url = new Set(readFileSync(kho.urlLog, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")[0]));
      if (url.size >= 2) break;
    }
    truoc = coDb(ten).length;
  }
  let chep = false;
  if (luc === "dang-dung") {
    for (let i = 0; i < 1200 && !chep; i++) { chep = dangChep(ten[1]) > 0 && testCua(kho.k) !== ""; if (!chep) await ngu(100); }
  }
  if (chinh) for (let i = 0; i < 1200 && !chep; i++) { chep = dangChep(ten[0]) > 0; if (!chep) await ngu(100); }
  if (tre) await ngu(tre);
  const conChep = luc !== "dang-chay" && dangChep(ten.at(-1)) > 0;
  const testTruoc = testCua(kho.k) !== "";
  const t0 = Date.now();
  let donXong = null; // ms từ tín hiệu tới khi mọi tiến trình của cây đã tự hết
  if (tin === "CAY") {
    const goc = chinh ? ngoai.pid : me;
    const cu = caCay(goc);
    if (thuTu === "con-truoc") cu.reverse();
    if (thuTu === "xao") cu.sort(() => Math.random() - 0.5);
    guiCay(cu, "SIGTERM");
    if (hai) { await ngu(300); guiCay(cu, "SIGTERM"); }
    while (Date.now() - t0 < 10_000) {
      await ngu(100);
      if (donXong === null && !cu.some((p) => { try { process.kill(p, 0); return true; } catch { return false; } })) donXong = Date.now() - t0;
    }
    guiCay(new Set([...cu, ...cu.flatMap(caCay)]), "SIGKILL");
  } else {
    ghiTin("cây trước khi giết", caCay(me));
    guiCay([me], tin);
  }
  let conDb = ten, conTest = "x", yen = 0;
  while (Date.now() - t0 < han) {
    await ngu(1000);
    conDb = coDb(ten);
    conTest = testCua(kho.k);
    if (luc === "dang-chay" && !conDb.length && !conTest) break;
    if (luc !== "dang-chay") { yen = !conDb.length && !conTest && !dangChep(ten.at(-1)) ? yen + 1 : 0; if (yen >= 10) break; }
  }
  return { g, kho, ten, con: coDb(ten), test: testCua(kho.k), truoc, chep, testTruoc, ngoai, conChep, donXong };
}

const khongDo = (e) => { if (!(e instanceof KhongDo)) throw e; console.log(`E9 KHÔNG ĐO ĐƯỢC: ${e.message}`); process.exit(3); };
process.on("uncaughtException", khongDo);

const LAP = process.argv.includes("--lap") ? Number(process.argv[process.argv.indexOf("--lap") + 1]) : 0;
if (LAP) {
  const THU_TU = ["me-truoc", "con-truoc", "xao"];
  let hong = 0, dangChepDem = 0, ke = 0, ngung = null; const gio10 = [];
  const lan = async (so) => {
    while (ke < LAP) {
      const i = ke++;
      const luc = i % 3 === 2 ? "dang-dung-chinh" : "dang-dung", tre = Math.round((((i * 37) % LAP) / LAP) * 8000), thuTu = THU_TU[Math.floor(i / 2) % 3];
      let kq;
      try { kq = await kichBan({ tin: "CAY", luc, han: 90_000, tre, thuTu, khoa: path.join(tmpdir(), `ptc-e9-khoa-${process.pid}-${so}`) }); }
      catch (e) { if (e instanceof KhongDo) { ngung ??= e; ke = LAP; return; } hong++; gio10.push(Infinity); console.log(`E9 lặp ${i + 1}/${LAP} — ĐỎ: ${e.message}`); continue; }
      const xau = kq.con.length || kq.test || !kq.chep || kq.donXong === null;
      if (xau) hong++;
      if (kq.conChep) dangChepDem++;
      gio10.push(kq.donXong ?? Infinity);
      console.log(`E9 lặp ${i + 1}/${LAP} · ${luc} · trễ ${tre} ms (${kq.conChep ? "còn đang chép" : "vừa chép xong"}) · ${thuTu}: DB còn ${kq.con.length}${kq.con.length ? ` (${kq.con.join(", ")})` : ""}, tiến trình test còn ${kq.test ? "có" : "không"}, dọn xong sau ${kq.donXong ?? "HƠN 10000"} ms${xau ? " — ĐỎ" : ""}`);
    }
  };
  await Promise.all([lan(1), lan(2)]); // hết giờ chờ ở một làn: làn kia chạy nốt kịch bản dở để tự dọn rồi mới dừng
  if (ngung) khongDo(ngung);
  gio10.sort((a, b) => a - b);
  console.log(`E9 lặp: ${LAP - hong}/${LAP} sạch · ${dangChepDem} lần tín hiệu tới lúc còn đang chép · dọn xong trung vị ${gio10[LAP >> 1]} ms, lâu nhất ${gio10.at(-1)} ms (ân hạn của bộ chấm 10000)`);
  process.exit(hong ? 1 : 0);
}

const loi = [];
ghiTin("(không gửi) chính E9 và tiến trình cha", [process.pid, process.ppid]);
for (const [tin, luc, han] of [["SIGTERM", "dang-chay", 15_000], ["SIGKILL", "dang-chay", 15_000], ["SIGTERM", "dang-dung", 90_000], ["SIGKILL", "dang-dung", 90_000],
  ["CAY", "dang-dung", 90_000], ["CAY", "dang-dung-chinh", 90_000]]) {
  const kq = await kichBan({ tin, luc, han });
  const nhan = `${tin === "CAY" ? "dừng cả cây" : `${tin} mẹ`} khi ${{ "dang-chay": "thợ phụ đang chạy ca", "dang-dung": "DB phụ đang dựng", "dang-dung-chinh": "DB của chính lượt đang dựng" }[luc]}`;
  if (luc !== "dang-dung-chinh" && !kq.testTruoc) loi.push(`${nhan}: đối chứng — trước khi giết không thấy tiến trình node --test nào của lượt`);
  if (luc !== "dang-chay" && !kq.chep) loi.push(`${nhan}: đối chứng — không bắt được phiên CREATE DATABASE của DB ấy`);
  if (luc === "dang-chay" && kq.truoc < 2) loi.push(`${nhan}: đối chứng — trước khi giết chỉ đếm được ${kq.truoc} DB của lượt`);
  if (kq.con.length) loi.push(`${nhan}: DB của lượt còn sau ${han / 1000} giây: ${kq.con.join(", ")}`);
  if (kq.test) loi.push(`${nhan}: còn tiến trình node --test của lượt: ${kq.test.replace(/\n/g, " ")}`);
  const truoc = luc === "dang-chay" ? `DB trước ${kq.truoc}` : `phiên chép DB ấy ${kq.chep ? "đang chạy lúc giết" : "KHÔNG thấy"}`;
  console.log(`E9 ${nhan}: ${truoc}, DB còn ${kq.con.length}; tiến trình test trước ${kq.testTruoc ? "có" : "không"}, còn ${kq.test ? "có" : "không"}`);
}

// Chiều đỏ: bỏ phần theo dõi mẹ (tiến trình giữ DB vẫn sống) và lệnh giết nhóm → DB phụ, tiến trình test còn sau SIGKILL. Rồi tự dọn.
const dot = await kichBan({ tin: "SIGKILL", luc: "dang-chay", han: 15_000,
  doi: (s) => s.replace("setInterval(() => { if (!conSong(me)) process.exit(0); }, 500);", "setInterval(() => {}, 500);")
    .replace("{ nhom('SIGKILL'); process.exit(137); }", "{ process.exit(137); }") });
if (!dot.test) loi.push("tự kiểm: bản sao bỏ lệnh giết nhóm mà không còn tiến trình test sau SIGKILL — chiều đỏ rỗng");
if (!dot.con.some((d) => d.includes("_p2_"))) loi.push("tự kiểm: bản sao bỏ theo dõi mẹ mà DB thợ phụ không còn sau SIGKILL — chiều đỏ rỗng");
else console.log(`E9 chiều đỏ: bản sao bỏ theo dõi mẹ để lại ${dot.con.join(", ")}${dot.test ? " và tiến trình test" : ""} (đúng kỳ vọng) — tự dọn`);
guiMau(`${dot.g}/pipeline/chay-that.mjs --giu-db`, "SIGTERM");
for (let i = 0; i < 60 && coDb(dot.ten).length; i++) await ngu(1000);
if (coDb(dot.ten).length) loi.push(`tự dọn hỏng: còn ${coDb(dot.ten).join(", ")}`);
guiMau(mauTest(dot.kho.k), "SIGKILL");
await ngu(1000);
if (testCua(dot.kho.k)) loi.push("tự dọn hỏng: còn tiến trình test của chiều đỏ");

// Hai tín hiệu dừng, tín hiệu thứ hai rơi đúng đầu bước dọn: xanh với bản hiện hành, đỏ với bẫy tín hiệu tự `exit`.
const choDauDon = (s) => s.replace("    trap '' TERM INT  # bên gọi", "    sleep 1\n    trap '' TERM INT  # bên gọi");
const haiXanh = await kichBan({ tin: "CAY", luc: "dang-dung", han: 90_000, hai: true, tep: "db/db-thu.sh", doi: choDauDon });
if (!haiXanh.chep) loi.push("hai tín hiệu: đối chứng — không bắt được phiên CREATE DATABASE");
if (haiXanh.con.length || haiXanh.test) loi.push(`hai tín hiệu dừng: còn ${haiXanh.con.join(", ") || "tiến trình test"}`);
console.log(`E9 hai tín hiệu dừng, tín hiệu sau rơi vào đầu bước dọn: DB còn ${haiXanh.con.length}`);
const haiDo = await kichBan({ tin: "CAY", luc: "dang-dung", han: 90_000, hai: true, tep: "db/db-thu.sh",
  doi: (s) => choDauDon(s).replace("trap 'nhan_dung 143' TERM", "trap 'exit 143' TERM") });
if (!haiDo.con.length) loi.push("tự kiểm: bẫy tín hiệu tự exit mà DB vẫn được dọn — chiều đỏ rỗng");
else console.log(`E9 chiều đỏ: bẫy tín hiệu tự exit để lại ${haiDo.con.join(", ")} (đúng kỳ vọng) — tự dọn`);
for (const d of haiDo.con) execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "dropdb", "-U", "oneinvest", "-h", "localhost", "--force", "--if-exists", d]);
if (coDb(haiDo.ten).length) loi.push(`tự dọn hỏng: còn ${coDb(haiDo.ten).join(", ")}`);

for (const l of loi) console.log(`E9 ĐỎ: ${l}`);
if (!loi.length) console.log("E9 xanh");
process.exit(loi.length ? 1 : 0);
