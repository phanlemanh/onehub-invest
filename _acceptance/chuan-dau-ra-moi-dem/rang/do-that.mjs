// do-that.mjs — E12 (AC-10): chạy bước đo trên máy thu thật mà không ghi, đối chiếu với lệnh chuẩn đầu ra cùng giờ mốc và với số đếm riêng từ đĩa.
// CHỈ ĐỌC, cần khoá s4. Hai lệnh chạy trong hộp cấm ghi tệp và cấm nối ra ngoài. Không in tên nguồn, mã tin hay tên thư mục.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { findSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../../pipeline/lib/source-name-entries.mjs";
import { LUON_TINH_RIENG, soCuaChu, xetSo } from "./so-trong-chu.mjs";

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

const goCua = (j, code) => j.sources.find((s) => s.code === code).cells;
// ---------- đường so riêng cho số không in trong chữ, và cho mọi số của ô tươi, ô đúng khuôn, số phút im (lời Mạnh duyệt 27/12) ----------
// Không nhập hàm nào của scripts/chuan-dau-ra hay scripts/lib/freshness.mjs. Trả { ten, n }, hay null khi không có đường so (là đỏ).
const DA_KY = execFileSync("git", ["show", "1f98ef2bb:scripts/chuan-dau-ra/xet.mjs"], { encoding: "utf8" });
const PHUT_IM = Number(/CANH_IM_PHUT = (\d+);/.exec(DA_KY)[1]), KHUON_TRAN = Number(/bản lệch khuôn, mức (\d+) /.exec(DA_KY)[1]);
const AN_HAN = 12; // giờ ân hạn cộng vào nhịp của mã hai ngưỡng (HT48, docs của migration 140)
const BANG_NAP = { S01: null, S06: "stg_chotot_ads", S08: "stg_s08_inventory", S10: "stg_s10_stock" };
let SO_NGUON = null; const nho = new Map(), TUOI_TRUOC = new Map();
const motLan = (k, f) => { if (!nho.has(k)) nho.set(k, f()); return nho.get(k); };
const soNguon = async (code) => (SO_NGUON ??= (await c.query("SELECT code, source_ids, cadence_hours, slo_hours FROM source_registry WHERE status = 'active'")).rows).find((r) => r.code === code);

/** Tuổi theo thành phố: { <thành phố>: { moi, cu } } tính bằng giờ tròn xuống. */
async function tuoi(code) {
  const s = await soNguon(code), GIO = (x) => `greatest(0, floor(extract(epoch FROM $1::timestamptz - ${x}) / 3600))::int`;
  const moc = new Date(now).toISOString();
  if (code === "S02") return (await c.query(`SELECT country_code tp, ${GIO("max(captured_at)")} moi, ${GIO("min(captured_at)")} cu FROM airdna_markets GROUP BY 1`, [moc])).rows;
  const tu = code === "S03"
    ? "s.snapshot_id IN (SELECT p.snapshot_id FROM stg_zalo_posts p WHERE p.agent_id = ANY($2)) OR s.source = ANY($2)"
    // sổ để trống source_ids của S09: bản thu nào có dòng ở hai bảng nạp của nó là của nó
    : code === "S09" ? "$2::text[] IS NOT NULL AND s.snapshot_id IN (SELECT snapshot_id FROM stg_s09_item UNION SELECT snapshot_id FROM stg_s09_danh_ba)"
    : BANG_NAP[code] === undefined ? null : `s.source = ANY($2)${BANG_NAP[code] ? ` AND s.snapshot_id IN (SELECT snapshot_id FROM ${BANG_NAP[code]})` : ""}`;
  if (!tu) return null;
  return (await c.query(`SELECT regexp_replace(s.city, '^vn-(.)', '\\1') tp, ${GIO("max(s.collected_at)")} moi FROM airbnb_snapshots s WHERE ${tu} GROUP BY 1`, [moc, s.source_ids])).rows;
}

/** Số bản hỏng khuôn: chạy lại bộ kiểm BT3 trên bản mới nhất của từng loại, từng thành phố, và mọi bản trong 24 giờ. */
async function banHong(code) {
  const s = await soNguon(code), ten = new Set(s.source_ids), han = Math.max(s.cadence_hours ?? 0, s.slo_hours ?? 0) + 24;
  const ban = MOI.flatMap((b) => {
    const p = b.x.split("__"), g = /^(\d{4})-?(\d\d)-?(\d\d)T(\d\d)-?(\d\d)-?(\d\d)/.exec(p.at(-1));
    if (!g || b.x.endsWith(".partial") || !(ten.has(p[1]) || p[1].toUpperCase().startsWith(`${code}-`))) return [];
    const luc = Date.UTC(+g[1], g[2] - 1, +g[3], +g[4], +g[5], +g[6]);
    return luc <= now && existsSync(path.join(b.d, "manifest.json")) ? [{ d: b.d, luc, loai: `${b.kenh} ${p[1]}`, noi: `${b.kenh} ${p[0]} ${p[1]}` }] : [];
  }).sort((x, y) => y.luc - x.luc);
  const chon = new Set(ban.filter((b) => now - b.luc <= 24 * H).map((b) => b.d));
  for (const [cot, hanGio] of [["loai", Infinity], ["noi", han]]) { const thay = new Set(); for (const b of ban) if (!thay.has(b[cot])) { thay.add(b[cot]); if (now - b.luc <= hanGio * H) chon.add(b.d); } }
  const ds = [...chon]; let i = 0, hongKhuon = 0;
  const e = { ...env, ZK_SNAPSHOT_ROOT: path.join(REPO, "collector/snapshots"), PGOPTIONS: "-c default_transaction_read_only=on" };
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < ds.length) { const d = ds[i++]; const ma = await new Promise((x) => spawn(process.execPath, ["collector/contract/kiem.mjs", d], { env: e, stdio: "ignore" }).on("close", x)); if (ma !== 0) hongKhuon++; } }));
  console.log(`      ${code}: chạy lại bộ kiểm khuôn trên ${ds.length} bản, ${hongKhuon} bản không đạt`);
  return ds.length ? hongKhuon : null;
}

/** Số phút từ dòng cuối của nhật ký bộ canh tới giờ mốc; dòng cuối phải là dòng «ok». */
function phutIm() {
  const b = new Date(now + 7 * H).toISOString().slice(0, 19);
  const [luc, chu] = execFileSync("awk", ["-v", `b=${b}`, "substr($1,1,19)<=b {x=$1; y=$2} END {print x, y}", path.join(GOC, "pipeline/logs/zalo-watchdog.log")], { encoding: "utf8" }).trim().split(" ");
  const phut = (now - Date.parse(luc)) / 60e3;
  return chu !== "ok" || Number.isNaN(phut) ? null : phut <= PHUT_IM ? Math.floor(phut) : Math.ceil(phut);
}

async function duongRieng({ code, m, t, n }) {
  if (m.measure === "bad_snapshots") return t === "limit" ? { ten: "mức BT21 đã ký", n: KHUON_TRAN } : { ten: "bộ kiểm khuôn", n: await motLan(`khuon ${code}`, () => banHong(code)) };
  if (m.measure === "watchdog.silent_minutes") return t === "limit" ? { ten: "mức BT21 đã ký", n: PHUT_IM } : { ten: "nhật ký bộ canh", n: motLan("im", phutIm) };
  if (m.measure === "newest_age_hours" || m.measure === "oldest_age_hours") {
    const s = await soNguon(code), cu = m.measure === "oldest_age_hours";
    if (t === "limit") return { ten: "mức ở sổ nguồn", n: cu ? s.slo_hours : s.slo_hours === null ? s.cadence_hours : s.cadence_hours + AN_HAN };
    // Bộ thu vẫn nạp trong lúc đo: bước đo đọc DB ở giữa hai lần đọc này, nên số của nó phải bằng một trong hai.
    const [t0, t1] = [TUOI_TRUOC.get(code), await motLan(`tuoi ${code}`, () => tuoi(code))].map((ds) => ds?.find((x) => x.tp === m.key)).map((r) => (r ? (cu ? r.cu : r.moi) : null));
    return t1 === null ? null : { ten: "tuổi bằng SQL", n: t0 !== null && t0 === n ? t0 : t1, hai: [t0, t1] };
  }
  return null;
}

const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const c = new pg.Client({ connectionString: DB, options: "-c default_transaction_read_only=on -c statement_timeout=30000" });
await c.connect();
const demDong = async () => (await c.query("SELECT count(*)::int n, coalesce(max(id), 0) m FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra'")).rows[0];
try {
  const [kho0, dong0] = [dauKho(), await demDong()];
  for (const { code } of (await c.query("SELECT code FROM source_registry WHERE status = 'active'")).rows) TUOI_TRUOC.set(code, await tuoi(code));
  const thu = chay(["scripts/chuan-dau-ra/moi-dem.mjs", "--thu"]), goc = chay(["scripts/chuan-dau-ra/chuan-dau-ra.mjs", "--json"]);
  xet("bước đo chạy xong", thu.status === 0, `mã ${thu.status} ${thu.stderr.trim()}`);
  xet("thời gian", thu.giay <= 120, `${thu.giay.toFixed(1)} giây, mức 120`);
  xet("kho bản thu không đổi", kho0 === dauKho() && BAN.length > 0, kho0);
  const dong1 = await demDong();
  xet("bảng kết quả không thêm dòng", dong0.n === dong1.n && dong0.m === dong1.m, `${dong0.n} và ${dong1.n}`);
  const dong = thu.stdout.trim().split("\n").map((l) => JSON.parse(l)), j = JSON.parse(goc.stdout);
  const active = (await c.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY 1")).rows.map((x) => x.code);
  xet("mỗi nguồn đang thu một dòng", dong.map((d) => d.entity).join() === active.join(), `${dong.length} và ${active.length}`);
  const o = active.length * O.length, lech = [];
  for (const d of dong) for (const k of O) if (d.detail.cells[k].verdict !== goCua(j, d.entity)[k].verdict) lech.push(`${d.entity}/${k}`);
  xet("kết luận trùng lệnh chuẩn đầu ra", dong.length * O.length === o && !lech.length, `${o} ô, lệch ${lech.length} ${lech.join(" ")}`);
  const so = dong.flatMap((d) => O.flatMap((k) => d.detail.cells[k].measures.flatMap((m) => ["value", "limit"].filter((t) => m[t] !== null)
    .map((t) => ({ code: d.entity, k, m, t, n: m[t], o: { ...goCua(j, d.entity)[k], ten: k } })))));
  const sai = [], theo = {}; let coIn = 0;
  for (const x of so) {
    const chu = soCuaChu(x.o, x.m, x.t), can = chu === undefined || LUON_TINH_RIENG.has(x.m.measure);
    x.rieng = can ? await duongRieng(x) : null;
    if (chu !== undefined) coIn++;
    if (x.rieng) theo[x.rieng.ten] = (theo[x.rieng.ten] ?? 0) + 1;
    if (!xetSo(x, x.n, x.rieng)) sai.push(`${x.code}/${x.k}/${x.m.measure}${x.m.key ? `[${x.m.key}]` : ""}.${x.t}=${x.n}, chữ nói ${chu ?? "không nói"}, ${x.rieng ? `tính riêng ${x.rieng.n}` : can ? "không có đường so" : "không cần tính riêng"}`);
  }
  xet("số có in khớp chữ ở đúng chỗ của nó, số không in bằng số tính riêng", so.length > 0 && !sai.length, `${so.length} số, ${coIn} có in, ${so.length - coIn} không in; tính riêng: ${Object.entries(theo).map(([t, n]) => `${t} ${n}`).join(", ")}; sai ${sai.length}${sai.map((x) => `\n        ${x}`).join("")}`);
  // Chiều đỏ: cấy sai từng số một rồi xét lại từ đầu, kể cả đường tính riêng: cộng một tỉ; từng số khác của cùng ô (hoán số đo với mức, lấy số của
  // kênh khác); với tuổi thì lệch đúng một giờ ra ngoài khoảng trước–sau, và −1 giờ.
  let lot = 0, lan = 0, lechMot = 0, haiSo = 0; const lotO = [];
  for (const x of so) {
    const hai = x.rieng?.hai?.filter((n) => n !== null) ?? [], ngoai = hai.length ? [Math.min(...hai) - 1, Math.max(...hai) + 1, -1] : [];
    if (new Set(hai).size > 1) haiSo++;
    for (const n of new Set([x.n + 1e9, ...ngoai, ...so.filter((y) => y.code === x.code && y.k === x.k && y.n !== x.n && !hai.includes(y.n)).map((y) => y.n)])) {
      lan++; if (ngoai.includes(n)) lechMot++;
      if (xetSo(x, n, x.rieng && await duongRieng({ ...x, n }))) { lot++; lotO.push(`${x.code}/${x.k}/${x.m.measure}.${x.t}: ${x.n} thành ${n}`); }
    }
  }
  xet("cấy sai từng số thì đều bị bắt", lot === 0 && lan > so.length && lechMot > 0, `${lan - lot} trên ${lan} lần cấy, ${so.length} số; ${lechMot} lần tuổi lệch một giờ hay âm; ${haiSo} tuổi đổi trong lúc đo${lotO.map((x) => `\n        ${x}`).join("")}`);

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
