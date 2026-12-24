// do-that.mjs — E10 (AC-10): chạy lệnh chuẩn đầu ra trên máy thu thật, đối chiếu bằng cách đếm độc lập. CHỈ ĐỌC. Cần khoá s4.
// Không in tên nguồn, mã tin, tên thư mục bản thu: chỉ số đếm và đầu ra của chính lệnh.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../../pipeline/lib/source-name-entries.mjs";

const REPO = process.cwd();
const GOC = process.env.BT21_GOC ?? path.dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim());
const DB = (process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest").replace("@localhost:", "@127.0.0.1:"); // khỏi tra tên trong sandbox
const KHO = [path.join(GOC, "collector/snapshots"), path.join(GOC, "state/thu-duoi-s06/snapshots"), path.join(homedir(), ".oneinvest/thu-so-s06/seller-v5")];
const now = Date.now();
let hong = 0;
const xet = (ten, dat, so) => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}: ${so}`); };

const tam = mkdtempSync(path.join(tmpdir(), "bt21-e10-"));
const HOP = path.join(tam, "hop.sb");
writeFileSync(HOP, `(version 1)(allow default)(deny network*)(allow network* (remote ip "localhost:*"))(deny file-write*)(allow file-write* (literal "/dev/null"))`);
const env = { ...process.env, DATABASE_URL: DB };
const trongHop = (args) => spawnSync("sandbox-exec", ["-f", HOP, process.execPath, ...args], { encoding: "utf8", env, maxBuffer: 1 << 27, timeout: 300e3 });

/** Bản đã đóng gói trước lượt đo 10 phút. Chốt danh sách một lần: bộ thu vẫn ghi và đổi tên thư mục tạm trong lúc đo. */
const BAN = KHO.flatMap((k) => readdirSync(k).filter((tp) => !tp.startsWith(".") && statSync(path.join(k, tp)).isDirectory())
  .flatMap((tp) => readdirSync(path.join(k, tp)).filter((x) => !x.endsWith(".partial")).map((x) => path.join(k, tp, x))))
  .filter((d) => { const s = statSync(d); return s.isDirectory() && s.mtimeMs <= now - 600e3; });
/** Số tệp và mtime lớn nhất của các bản ấy. */
function dauKho() {
  let n = 0, max = 0;
  for (const d of BAN) for (const f of readdirSync(d)) { n++; max = Math.max(max, statSync(path.join(d, f)).mtimeMs); }
  return `${BAN.length} bản, ${n} tệp, mtime lớn nhất ${new Date(max).toISOString()}`;
}

const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const c = new pg.Client({ connectionString: DB, options: "-c default_transaction_read_only=on -c statement_timeout=30000" });
await c.connect();
try {
  const truoc = dauKho();
  const LENH = ["scripts/chuan-dau-ra/chuan-dau-ra.mjs", "--now", new Date(now).toISOString(), "--goc", GOC];
  const t0 = Date.now();
  const r = trongHop([...LENH, "--json"]);
  const giay = (Date.now() - t0) / 1000;
  const chu = trongHop(LENH);
  console.log(chu.stdout.trimEnd(), chu.stderr, "\n");
  const j = JSON.parse(r.stdout);
  xet("mã thoát và dòng cuối", [0, 1].includes(r.status) && r.status === chu.status, `mã ${r.status}, ${chu.stdout.trimEnd().split("\n").at(-1)}`);
  xet("thời gian", giay <= 120, `${giay.toFixed(1)} giây, mức 120`);
  xet("kho bản thu không đổi", dauKho() === truoc && BAN.length > 0, truoc);

  const active = (await c.query("SELECT code FROM source_registry WHERE status='active' ORDER BY 1")).rows.map((x) => x.code);
  const co = j.sources.filter((s) => s.cells && Object.keys(s.cells).length === 4).map((s) => s.code);
  xet("đủ bốn ô cho mọi nguồn đang thu", co.join() === active.join(), `${co.length}/${active.length}`);

  // S01: đếm mã căn từ tệp trên đĩa, trên đúng tập bản đã nạp
  const ids = new Set((await c.query("SELECT unnest(source_ids) t FROM source_registry WHERE code='S01'")).rows.map((x) => x.t));
  const daNap = new Set((await c.query("SELECT snapshot_id i FROM airbnb_snapshots WHERE collected_at > $1::timestamptz - interval '35 days' AND collected_at <= $1", [new Date(now)])).rows.map((x) => x.i));
  const can = new Set(); let chuaNap = 0;
  for (const tp of readdirSync(KHO[0])) for (const x of tp.startsWith(".") ? [] : readdirSync(path.join(KHO[0], tp))) {
    const d = path.join(KHO[0], tp, x), mf = path.join(d, "manifest.json");
    if (!ids.has(x.split("__")[1]) || !existsSync(mf)) continue;
    const m = JSON.parse(readFileSync(mf, "utf8"));
    if (!daNap.has(m.snapshotId)) { if (Date.parse(m.finishedAt) > now - 35 * 864e5) chuaNap++; continue; }
    for (const f of m.files) if (/^items/.test(f.name)) { const t = JSON.parse(gunzipSync(readFileSync(path.join(d, f.name)))); for (const i of Array.isArray(t) ? t : t.items) can.add(String(i.sourceId)); }
  }
  const s01 = j.sources.find((s) => s.code === "S01").cells.completeness;
  const so01 = Number((s01.note || s01.reasons[0]).split(" ")[0].replaceAll(".", ""));
  xet("số căn S01 từ DB bằng số đếm từ đĩa", so01 === can.size && can.size > 0, `${so01} và ${can.size}; ${chuaNap} bản trên đĩa chưa nạp, không tính`);

  const f = spawnSync(process.execPath, ["scripts/check-freshness.mjs", "--json", "--now", new Date(now).toISOString()], { encoding: "utf8", env: { ...env, WEBHOOK_URL: "" } });
  const g = {};
  for (const h of JSON.parse(f.stdout)) g[h.code] = (g[h.code] ?? true) && h.status === "fresh";
  const khac = active.filter((x) => g[x] !== (j.sources.find((s) => s.code === x).cells.freshness.verdict === "dat"));
  xet("ô tươi trùng check-freshness", khac.length === 0 && Object.keys(g).length === active.length, `${active.length - khac.length}/${active.length} mã`);

  // S03: đếm lại bằng awk trên nhật ký thật (giờ trong tệp đều +07:00, so chuỗi được)
  const L = path.join(GOC, "pipeline/logs");
  const gioVn = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 19);
  const dung = Number(execFileSync("awk", ["-v", `a=${gioVn(now - 7 * 864e5)}`, "-v", `b=${gioVn(now)}`, 'substr($1,1,19)>=a && substr($1,1,19)<=b && ($2=="KILL:" || ($2=="KILL" && $3=="TAY:")) {n++} END {print n+0}', path.join(L, "zalo-watchdog-alerts.log")], { encoding: "utf8" }));
  const cuoi = execFileSync("awk", ["-v", `b=${gioVn(now)}`, 'substr($1,1,19)<=b {x=$1} END {print x}', path.join(L, "zalo-watchdog.log")], { encoding: "utf8" }).trim();
  const phut = Math.floor((now - Date.parse(cuoi)) / 60e3);
  const s03 = j.sources.find((s) => s.code === "S03").cells.pacing;
  const chu03 = s03.note || s03.reasons.join("; ");
  // có dừng khẩn thì lệnh báo lệch và chỉ in số lần
  xet("bộ canh S03 bằng số đọc bằng awk", new RegExp(`(?:^|[^\\d.])${dung}/0 lần dừng khẩn`).test(chu03) && (dung ? s03.verdict === "lech" : chu03.includes(`còn chạy ${phut} phút trước`)), `${dung} lần, ${phut} phút; lệnh in «${chu03}»`);

  // Giao dịch của lệnh chỉ đọc: thay câu 470 bằng một câu ghi rỗng (WHERE false) thì chính Postgres phải từ chối (25006)
  const ban = path.join(tam, "ban");
  mkdirSync(path.join(ban, "scripts"), { recursive: true }); mkdirSync(path.join(ban, "pipeline/sql"), { recursive: true });
  for (const [t, d] of [["scripts/chuan-dau-ra", "scripts/chuan-dau-ra"], ["scripts/lib", "scripts/lib"], ["pipeline/lib", "pipeline/lib"], ["app", "app"], ["collector", "collector"]]) {
    if (t === "scripts/chuan-dau-ra") execFileSync("cp", ["-R", path.join(REPO, t), path.join(ban, d)]); else symlinkSync(path.join(REPO, t), path.join(ban, d));
  }
  writeFileSync(path.join(ban, "pipeline/sql/470_chuan_dau_ra.sql"), "UPDATE source_registry SET note = note WHERE false AND $1::timestamptz IS NULL");
  const ghi = spawnSync(process.execPath, [path.join(ban, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), "--goc", GOC], { encoding: "utf8", env });
  xet("đối chứng: câu ghi trong giao dịch của lệnh bị từ chối", ghi.status === 2 && ghi.stderr.includes("25006"), `mã ${ghi.status}, ${ghi.stderr.trim()}`);
  const ra = trongHop(["-e", `require("net").connect(443,"1.1.1.1").on("connect",()=>process.exit(0)).on("error",(e)=>{console.log(e.code);process.exit(7)})`]);
  xet("đối chứng: nối ra ngoài trong cùng hộp bị chặn", ra.status === 7 && ra.stdout.trim() === "EPERM", `mã ${ra.status} ${ra.stdout.trim()}`);
  const gh = trongHop(["-e", `try{require("fs").writeFileSync(${JSON.stringify(path.join(tam, "x"))},"x");process.exit(0)}catch(e){console.log(e.code);process.exit(7)}`]);
  xet("đối chứng: ghi tệp trong cùng hộp bị chặn", gh.status === 7, `mã ${gh.status} ${gh.stdout.trim()}`);

  const ten = await docSourceNameEntries(c);
  const trung = [r.stdout, r.stderr, chu.stdout, chu.stderr].flatMap((x) => findSourceNames(x, ten));
  xet("tên nguồn thật trong đầu ra", trung.length === 0 && ten.length > 0, `${trung.length} trúng trên ${ten.length} tên soát`);
} finally {
  await c.end();
  rmSync(tam, { recursive: true, force: true });
}
console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
process.exitCode = hong ? 1 : 0;
