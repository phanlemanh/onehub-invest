// do-that.mjs — E12 (AC-10): chạy bước đo trên máy thu thật mà không ghi, đối chiếu với lệnh chuẩn đầu ra cùng giờ mốc và với số đếm riêng từ đĩa.
// CHỈ ĐỌC, cần khoá s4. Hai lệnh chạy trong hộp cấm ghi tệp và cấm nối ra ngoài. Không in tên nguồn, mã tin hay tên thư mục.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../../pipeline/lib/source-name-entries.mjs";

const REPO = process.cwd();
const GOC = path.dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim());
const DB = (process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest").replace("@localhost:", "@127.0.0.1:");
const KHO = [["scan", path.join(GOC, "collector/snapshots")], ["tail", path.join(GOC, "state/thu-duoi-s06/snapshots")], ["seller", path.join(homedir(), ".oneinvest/thu-so-s06/seller-v5")]];
const O = ["shape", "freshness", "completeness", "pacing"];
const now = Date.now(), H = 3600e3;
let hong = 0;
const xet = (ten, dat, so) => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}: ${so}`); };
const tam = mkdtempSync(path.join(tmpdir(), "c2-e12-")), HOP = path.join(tam, "hop.sb");
writeFileSync(HOP, `(version 1)(allow default)(deny network*)(allow network* (remote ip "localhost:*"))(deny file-write*)(allow file-write* (literal "/dev/null"))`);
const env = { ...process.env, DATABASE_URL: DB };
for (const k of ["C2_NOW", "C2_TRAN_GIAY"]) delete env[k];
const chay = (args) => { const t0 = Date.now(); const r = spawnSync("sandbox-exec", ["-f", HOP, process.execPath, ...args, "--now", new Date(now).toISOString(), "--goc", GOC], { encoding: "utf8", env, maxBuffer: 1 << 27, timeout: 300e3 }); return { ...r, giay: (Date.now() - t0) / 1e3 }; };

const MOI = KHO.flatMap(([kenh, k]) => readdirSync(k).filter((tp) => !tp.startsWith(".") && statSync(path.join(k, tp)).isDirectory())
  .flatMap((tp) => readdirSync(path.join(k, tp)).map((x) => ({ kenh, x, d: path.join(k, tp, x) }))));
const BAN = MOI.filter(({ x, d }) => { const s = statSync(d); return !x.endsWith(".partial") && s.isDirectory() && s.mtimeMs <= now - 600e3; });
const dauKho = () => { let n = 0, max = 0; for (const { d } of BAN) for (const f of readdirSync(d)) { n++; max = Math.max(max, statSync(path.join(d, f)).mtimeMs); } return `${BAN.length} bản, ${n} tệp, giờ sửa lớn nhất ${new Date(max).toISOString()}`; };

const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const c = new pg.Client({ connectionString: DB, options: "-c default_transaction_read_only=on -c statement_timeout=30000" });
await c.connect();
const demDong = async () => (await c.query("SELECT count(*)::int n, coalesce(max(id), 0) m FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra'")).rows[0];
try {
  const [kho0, dong0] = [dauKho(), await demDong()];
  const thu = chay(["scripts/chuan-dau-ra/moi-dem.mjs", "--thu"]), goc = chay(["scripts/chuan-dau-ra/chuan-dau-ra.mjs", "--json"]);
  xet("bước đo chạy xong", thu.status === 0, `mã ${thu.status} ${thu.stderr.trim()}`);
  xet("thời gian", thu.giay <= 120, `${thu.giay.toFixed(1)} giây, mức 120`);
  xet("kho bản thu không đổi", kho0 === dauKho() && BAN.length > 0, kho0);
  const dong1 = await demDong();
  xet("bảng kết quả không thêm dòng", dong0.n === dong1.n && dong0.m === dong1.m, `${dong0.n} và ${dong1.n}`);
  const dong = thu.stdout.trim().split("\n").map((l) => JSON.parse(l)), j = JSON.parse(goc.stdout);
  const active = (await c.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY 1")).rows.map((x) => x.code);
  xet("mỗi nguồn đang thu một dòng", dong.map((d) => d.entity).join() === active.join(), `${dong.length} và ${active.length}`);
  let o = 0; const lech = [], khongThay = [];
  const vn = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
  for (const d of dong) for (const k of O) {
    const [x, y] = [d.detail.cells[k], j.sources.find((s) => s.code === d.entity).cells[k]];
    o++; if (x.verdict !== y.verdict) lech.push(`${d.entity}/${k}`);
    // mọi số khác null phải đọc được trong chữ của chính ô ấy ở lệnh gốc; hàng tươi đạt gộp nhiều thành phố chỉ in thành phố cũ nhất
    const chu = [...y.reasons, y.note].join(" ").replaceAll(/(\d)\.(?=\d{3}(?!\d))/g, "$1");
    const thay = (n) => n === null || chu.includes(vn.format(n).replaceAll(".", "")) || chu.includes(String(n));
    const dungKhan = x.measures.some((m) => m.measure === "watchdog.max_emergency_stops_7d" && m.verdict === "lech");
    for (const m of x.measures) {
      if (m.measure === "watchdog.silent_minutes" && dungKhan) continue;
      if (m.verdict === "dat" && x.measures.some((z) => z !== m && z.measure === m.measure && (z.verdict !== "dat" || z.value > m.value))) continue;
      if (x.verdict !== "dat" && m.verdict === "dat" && k === "freshness") continue; // chữ của ô lệch chỉ nêu phần lệch
      if (k === "freshness" && m.measure === "newest_age_hours" && x.measures.some((z) => z.measure === "oldest_age_hours")) continue; // chữ của nguồn hai ngưỡng chỉ nêu phần quyết định
      for (const n of [m.value, m.limit]) if (!thay(n)) khongThay.push(`${d.entity}/${k}/${m.measure}=${n}`);
    }
  }
  xet("kết luận trùng lệnh chuẩn đầu ra", o === active.length * 4 && !lech.length, `${o} ô, lệch ${lech.length} ${lech.join(" ")}`);
  xet("số có cấu trúc đọc được trong chữ của ô", !khongThay.length, khongThay.join(" ") || "đủ");

  // Số thu hôm qua đếm riêng: ngày theo giờ bắt đầu trong tệp mô tả (không có thì giờ trong tên thư mục), kể cả bản còn tên tạm; mục trong tệp mô tả
  const ngay = (ms) => new Date(ms + 7 * H).toISOString().slice(0, 10), homQua = ngay(now - 24 * H);
  const ids = Object.fromEntries((await c.query("SELECT code, source_ids FROM source_registry WHERE code IN ('S01','S06')")).rows.map((r) => [r.code, new Set(r.source_ids)]));
  for (const code of ["S01", "S06"]) for (const [kenh] of KHO.filter(([k]) => k === "scan" || code === "S06")) {
    let snapshots = 0, items = 0, hongTep = 0;
    for (const b of MOI) {
      const p = b.x.split("__"), g = /^(\d{4})-?(\d\d)-?(\d\d)T(\d\d)-?(\d\d)-?(\d\d)/.exec(p.at(-1));
      if (b.kenh !== kenh || !ids[code].has(p[1]) || !g) continue;
      const luc = Date.UTC(+g[1], g[2] - 1, +g[3], +g[4], +g[5], +g[6]);
      if (now - luc > 4 * 24 * H || luc > now) continue;
      const t = path.join(b.d, "manifest.json"), m = existsSync(t) ? JSON.parse(readFileSync(t, "utf8")) : {}, n = m.counts?.items;
      if (ngay(Date.parse(m.startedAt) || luc) !== homQua) continue;
      snapshots++; if (Number.isInteger(n)) items += n; else hongTep++;
    }
    const v = dong.find((d) => d.entity === code).detail.volume, k = v.channels.find((x) => x.channel === kenh);
    xet(`số thu hôm qua ${code}/${kenh}`, v.day === homQua && k.snapshots === snapshots && k.unreadable === hongTep && k.items === (snapshots && snapshots === hongTep ? null : items), `${k.snapshots} bản, ${k.items} mục; đếm riêng ${snapshots} bản, ${items} mục`);
  }
  const ten = await docSourceNameEntries(c);
  xet("tên nguồn thật trong đầu ra", ten.length > 0 && [thu.stdout, thu.stderr].flatMap((x) => findSourceNames(x, ten)).length === 0, `soát ${ten.length} tên`);
  console.log(dong.map((d) => `${d.entity} ${d.status}`).join(" · "));
} finally { await c.end(); rmSync(tam, { recursive: true, force: true }); }
console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
process.exitCode = hong ? 1 : 0;
