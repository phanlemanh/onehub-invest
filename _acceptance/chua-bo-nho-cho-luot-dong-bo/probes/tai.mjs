// tai.mjs giong-goi | tai-that — HT130 E3b (AC-3), E6 (AC-6). Chạy trong cụm dùng một lần, CHỈ gọi qua tai.sh. In số đếm, giây, MB, tên bảng; không in
// giá trị nào. Lệnh gọi mới lấy khối đặt trần và tệp đo NGUYÊN VĂN từ scripts/cloud-sync.sh, nên khối ấy đổi thì phép đo đổi theo.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { khoaVaBam } from "../../../pipeline/lib/so-bam-cloud.mjs";
import * as SC from "../../../pipeline/sync-cloud.mjs";
import { FILL_CLOUD, MK, TU_DIEN, nanCloud, q, urlDb } from "../../../pipeline/tests/cum-cloud.mjs";
import { scramVerifier } from "../../../scripts/sync-swap-mat-khau.mjs";

const TOI = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(TOI), "../../..");
const LUOT = path.join(path.dirname(TOI), "tai-luot.mjs");
const pg = createRequire(path.join(ROOT, "pipeline/sync-cloud.mjs"))("pg");
const VIEC = process.argv[2];
const CT = process.env.DB_THU_CONTAINER;
const hong = [];
const dung = (ma, chu) => { console.log(chu); process.exit(ma); };
if (!CT || !process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).hostname !== "127.0.0.1") dung(2, "tai: chỉ chạy qua tai.sh");
const mo = async (db, them = {}) => { const c = new pg.Client({ connectionString: urlDb(db), ...them }); await c.connect(); return c; };
const GIO = "2026-12-24T03:00:00Z"; // 10:00 giờ VN, cố định: không lượt nào tự thành lượt trọn vì qua 03:00

/** Khối đặt trần và tệp đo của tệp bọc, từ dòng TRAN_HEAP= tới dòng export NODE_OPTIONS=. */
function khoiBoNho() {
  const dong = readFileSync(path.join(ROOT, "scripts/cloud-sync.sh"), "utf8").split("\n");
  const a = dong.findIndex((d) => d.startsWith("TRAN_HEAP="));
  const b = dong.findIndex((d) => d.startsWith("export NODE_OPTIONS="));
  if (a < 0 || b <= a) dung(1, "ĐỎ không rút được khối bộ nhớ từ scripts/cloud-sync.sh");
  return dong.slice(a, b + 1).join("\n");
}
const KHOI = khoiBoNho();
const TAM = mkdtempSync(path.join(tmpdir(), "ht130-tai-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
let dem = 0;

/** Một lượt. `goi`: "cu" (node không cờ) | "moi" (qua khối của tệp bọc, `heap` là CLOUD_SYNC_HEAP_MB) | "tran" (node thẳng với trần `heap`). */
function luot({ may, cloud, goi, heap, ...them }) {
  const u = new URL(process.env.DATABASE_URL);
  const ra = path.join(TAM, `luot-${++dem}.json`);
  const V = { may: urlDb(may), cloud: urlDb(cloud), gio: GIO, ra, swap: { host: u.hostname, port: Number(u.port), user: "sync_swap", password: MK, database: cloud }, ...them };
  const env = { PATH: process.env.PATH, HOME: "/khong-co", TMPDIR: tmpdir() };
  const lenh = [process.execPath, ...(goi === "tran" ? [`--max-old-space-size=${heap}`] : []), LUOT, JSON.stringify(V)];
  if (goi === "moi" && heap) env.CLOUD_SYNC_HEAP_MB = String(heap);
  const [tep, doi] = goi === "moi" ? ["/bin/bash", ["-c", `set -uo pipefail\nROOT=$1; shift\n${KHOI}\nexec "$@"`, "_", ROOT, ...lenh]] : [lenh[0], lenh.slice(1)];
  return new Promise((ok) => {
    let out = "", err = "";
    const t0 = Date.now();
    const p = spawn(tep, doi, { env, stdio: ["ignore", "pipe", "pipe"] });
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (ma, hieu) => {
      let kq = null;
      try { kq = JSON.parse(readFileSync(ra, "utf8")); } catch { /* lượt chết trước khi ghi kết quả */ }
      rmSync(ra, { force: true });
      const bn = [...err.matchAll(/^BO NHO \[cloud-sync\] ma (\d+) giu (\d+) MB tran (\d+) MB ti-le (\d+) rss (\d+) MB don (\d+)$/gm)];
      const [, maBn, giu, tran, tiLe, rss, don] = (bn[0] ?? []).map(Number);
      ok({ ma: ma ?? (hieu === "SIGABRT" ? 134 : `tín hiệu ${hieu}`), giay: (Date.now() - t0) / 1000, kq, out, err, soDong: bn.length, bn: bn.length === 1 ? { ma: maBn, giu, tran, tiLe, rss, don } : null,
        tranThat: Number(out.match(/^tai-luot: tran that (\d+) MB$/m)?.[1]), tranBoNho: /heap out of memory/.test(err) });
    });
  });
}
const loiLuot = (r) => `${r.out}\n${r.err}`.split("\n").filter((d) => /SYNC FAIL|Error|CHẶN/.test(d)).slice(0, 3).map((d) => d.trim().slice(0, 260)).join(" · ");
const cong = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

// ───── giong-goi: lệnh gọi cũ và mới gửi cùng gói ─────
/** Nhật ký bỏ giờ, mã lượt, thời lượng và dòng BO NHO. */
const nhatKy = (chu, runId) => (runId ? chu.split(runId).join("<LUOT>") : chu).split("\n").filter((d) => !/^BO NHO |^tai-luot: tran that /.test(d))
  .map((d) => d.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "<GIO>").replace(/\d+\.\d+ ?(s|giây|giờ)\b/g, "<T>$1")).join("\n");
const maLuot = (r) => r.out.match(/\(run ([^)]+)\)/)?.[1];
/** Chỗ khác nhau giữa hai lượt; rỗng là giống. */
function khac(a, b) {
  const ra = [];
  if (a.ma !== b.ma) ra.push(`mã thoát ${a.ma} và ${b.ma}`);
  const [x, y] = [a.kq?.goi ?? [], b.kq?.goi ?? []];
  if (x.length !== y.length) ra.push(`số gói ${x.length} và ${y.length}`);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) ra.push(`gói ${i + 1} (${(x[i] ?? y[i]).split(" ")[0]})`);
  for (const k of ["out", "err"]) if (nhatKy(a[k], maLuot(a)) !== nhatKy(b[k], maLuot(b))) ra.push(`nhật ký ${k === "out" ? "đầu ra" : "đầu ra lỗi"}`);
  return ra;
}
async function giongGoi() {
  const goc = new URL(process.env.DATABASE_URL).pathname.slice(1);
  const sys = await mo("postgres");
  // Đứng yên: không quét song song, không quét ghép, không dọn tự động (kế hoạch đọc không đổi giữa hai bản).
  for (const s of ["autovacuum = off", "synchronize_seqscans = off", "max_parallel_workers_per_gather = 0"]) await sys.query(`ALTER SYSTEM SET ${s}`);
  await sys.query("SELECT pg_reload_conf()");
  const L = await mo(goc);
  await L.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN'), ('vn-b', 'ward', 'B', 'VN') ON CONFLICT (id) DO NOTHING");
  await L.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, source)
    SELECT 'o' || i, 'sale', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', CASE WHEN i % 3 = 0 THEN 'vn-b' ELSE 'vn-a' END, 1000000000 + i, 'S06' FROM generate_series(1, 20000) i`);
  await L.query("INSERT INTO offer_price_rank (offer_id, kind, run_id, computed_at) SELECT 'o' || i, 'sale', 'r0', '2026-12-01T00:00:00Z' FROM generate_series(1, 20000) i");
  await L.query("INSERT INTO listing_records (id, area_id, last_seen) SELECT 'l' || i, 'vn-a', '2026-12-20' FROM generate_series(1, 200) i");
  await L.query("INSERT INTO nights (listing_id, night, available) SELECT 'l' || i, date '2026-12-01' + d, (i + d) % 2 = 0 FROM generate_series(1, 200) i, generate_series(0, 99) d");
  await L.query("ANALYZE");
  await L.end();
  /** Chép DB từ một DB mẫu. Mẫu còn phiên nối thì Postgres từ chối (55006): ngắt phiên ấy, in loại phiên, thử lại tối đa ba lần. */
  const chepTu = async (mau, ten) => {
    for (let lan = 1; ; lan++) {
      const { rows } = await sys.query("SELECT backend_type, application_name, state, left(query, 80) q, pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [mau]);
      for (const x of rows) console.log(`  ngắt phiên nối vào ${mau}: ${x.backend_type} · ${x.application_name || "không tên"} · ${x.state ?? ""} · ${x.q}`);
      try { await sys.query(`CREATE DATABASE ${q(ten)} TEMPLATE ${q(mau)}`); return; } catch (e) { if (e.code !== "55006" || lan === 3) throw e; }
    }
  };
  await chepTu(goc, "cloud_goc");
  const C = await mo("cloud_goc");
  await nanCloud(C);
  await C.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
  await C.query(`TRUNCATE ${FILL_CLOUD.map((t) => `public.${q(t)}`).join(", ")} CASCADE`);
  await C.end();
  const doi = async (db, sql) => { const c = await mo(db); await c.query("SET session_replication_role = replica"); const r = await c.query(sql); await c.end(); return r.rowCount; };
  const ket = {};
  for (const [ten, goi] of [["cu", "cu"], ["moi", "moi"], ["sua", "moi"]]) {
    for (const loai of ["may", "cloud"]) await chepTu(loai === "may" ? goc : "cloud_goc", `${loai}_${ten}`);
    const chung = { may: `may_${ten}`, cloud: `cloud_${ten}`, goi, goiNap: true, tuDien: TU_DIEN };
    // Sửa dòng cuối của bảng: bản mới của dòng nằm ở cuối, nên thứ tự đọc và cách chia gói không đổi; sửa dòng ở giữa thì mọi gói sau nó xê dịch.
    if (ten === "sua" && (await doi("may_sua", "UPDATE sale_offer_records SET price_vnd = price_vnd + 1 WHERE offer_id = 'o20000'")) !== 1) hong.push("chiều đỏ: không đổi được một dòng");
    const tron = await luot(chung);
    ket[ten] = { tron };
    if (ten === "sua") continue;
    const n = await doi(`may_${ten}`, "UPDATE sale_offer_records SET price_vnd = price_vnd + 5 WHERE substr(offer_id, 2)::int % 7 = 0");
    const m = await doi(`may_${ten}`, "DELETE FROM nights WHERE listing_id = 'l7' AND night < '2026-12-31'");
    if (!n || !m) hong.push("không đổi được dữ liệu cho lượt tăng dần");
    ket[ten].dan = await luot(chung);
  }
  for (const [k, ten, kieu] of [["tron", "lượt trọn", "tron"], ["dan", "lượt tăng dần", "tang-dan"]]) {
    const [a, b] = [ket.cu[k], ket.moi[k]];
    const k2 = khac(a, b);
    console.log(`${ten}: lệnh cũ mã ${a.ma}, lệnh mới mã ${b.ma}; ${a.kq?.goi.length} và ${b.kq?.goi.length} gói; gửi ${a.kq?.gui} dòng, xoá ${a.kq?.xoa} khoá; trần ${a.tranThat} và ${b.tranThat} MB; ${k2.length ? `KHÁC ${k2.slice(0, 6).join(", ")}` : "giống nhau từng gói, mã thoát và nhật ký"}`);
    if (k2.length) hong.push(`${ten}: lệnh cũ và mới khác nhau`);
    if (a.ma !== 0) hong.push(`${ten}: lượt hỏng — ${loiLuot(a)}`);
    if (!(a.kq?.goi.length > 0)) hong.push(`${ten}: không có gói nào`);
    if (a.kq?.kieu !== kieu) hong.push(`${ten}: kiểu ${a.kq?.kieu}, phải là ${kieu}`);
    if (a.soDong !== 0 || b.soDong !== 1) hong.push(`${ten}: dòng BO NHO phải có 0 ở lệnh cũ và 1 ở lệnh mới, có ${a.soDong} và ${b.soDong}`);
  }
  if (!(ket.cu.dan?.kq?.xoa > 0)) hong.push("lượt tăng dần không có khoá xoá nào");
  const do1 = khac(ket.cu.tron, ket.sua.tron);
  console.log(`chiều đỏ, đổi một ký tự ở một dòng: ${do1.join(", ") || "phép so KHÔNG thấy"}`);
  if (do1.length !== 1 || !/^gói \d+ \(sale_offers\)$/.test(do1[0])) hong.push("chiều đỏ: phép so phải nêu đúng một gói của sale_offers");
  await sys.end();
}

// ───── tai-that: bốn lượt trên bản chép DB máy thu ─────
/** Chép bằng ống pg_dump | psql giữa hai container; hỏng một đầu là hỏng. Nguồn chỉ được đọc. */
function chep(db, coDuLieu) {
  const r = spawnSync("bash", ["-c", `set -o pipefail; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --no-owner --no-acl \
    --exclude-extension=pg_cron --exclude-schema=cron ${coDuLieu ? "--exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights" : "--schema-only"} oneinvest_may_thu \
    | docker exec -i -e PGPASSWORD=oneinvest "$1" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$2" >/dev/null`, "_", CT, db], { encoding: "utf8" });
  if (r.status !== 0) dung(2, `tai: chép ${db} hỏng (mã ${r.status}): ${String(r.stderr).split("\n").filter(Boolean).slice(-2).join(" · ").slice(0, 300)}`);
}
const khoaCloud = async (C, bang) => {
  const o = {};
  for (const x of (await C.query(`SELECT c.relname t, a.attname c FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = ANY (i.indkey)
    WHERE i.indisprimary AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY ($1) ORDER BY 1, array_position(i.indkey::int2[], a.attnum)`, [bang])).rows) (o[x.t] ??= []).push(x.c);
  return o;
};

/** `so`: so từng bảng theo dòng, chạy ở tiến trình riêng vì giữ cả hai phía trong bộ nhớ. Dòng lượt khô sẽ gửi (đã che) với dòng cloud; khác chữ mà cùng
 *  giá trị JSON (4.70 và 4.7) thì đếm riêng. In JSON { lech, cachViet, soBang }, không kèm giá trị. */
async function soHaiPhia() {
  const L = await mo("may_that", { types: SC.localTypes });
  const r = await SC.syncOnce({ local: L, exec: SC.execKho, log: () => {}, kho: true, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, env: {} });
  await L.end();
  r.bangSo = null;
  const C = await mo("cloud_that");
  // Cột hình học đi lên bằng hex EWKB, nên cloud cũng phải đọc như vậy.
  const hinh = new Set((await C.query("SELECT table_name || '.' || column_name k FROM information_schema.columns WHERE table_schema = 'public' AND udt_name IN ('geometry', 'geography')")).rows.map((x) => x.k));
  const khoaBang = await khoaCloud(C, Object.keys(r.counts));
  const lech = [];
  let cachViet = 0;
  for (const [b, n] of Object.entries(r.counts)) {
    const cot = r.columns[b];
    const { rows } = await C.query(`SELECT row_to_json(x)::text j FROM (SELECT ${cot.map((k) => (hinh.has(`${b}.${k}`) ? `${q(k)}::text AS ${q(k)}` : q(k))).join(", ")} FROM public.${q(b)}) x`);
    if (rows.length !== n) lech.push(`${b}: ${rows.length} dòng, máy thu ${n}`);
    const khoa = khoaBang[b];
    if (!khoa) { lech.push(`${b}: cloud thử không có khoá chính`); continue; }
    const boCot = SC.COT_GIO_CHUNG[b] ?? [];
    const may = new Map(r.data.get(b).map((j) => { const x = khoaVaBam(j, khoa, boCot); return [x.pk, { h: x.h, j }]; }));
    r.data.delete(b);
    let khac2 = 0;
    const cotLech = new Set();
    for (const { j } of rows) {
      const { pk, h } = khoaVaBam(j, khoa, boCot);
      const m = may.get(pk);
      if (m?.h === h) continue;
      const [x, y] = [JSON.parse(j), m ? JSON.parse(m.j) : null];
      const ck = y ? cot.filter((k) => !boCot.includes(k) && !isDeepStrictEqual(x[k], y[k])) : ["(khoá không có ở máy thu)"];
      if (!ck.length) { cachViet++; continue; }
      khac2++;
      for (const k of ck) cotLech.add(k);
    }
    if (khac2) lech.push(`${b}: ${khac2} dòng khác nội dung (${[...cotLech].join(", ")})`);
  }
  await C.end();
  console.log(JSON.stringify({ lech, cachViet, soBang: Object.keys(r.counts).length }));
}
const soMotLan = () => {
  const p = spawnSync(process.execPath, ["--max-old-space-size=16000", TOI, "so"], { encoding: "utf8", maxBuffer: 1 << 26 });
  try { return JSON.parse(p.stdout.trim().split("\n").at(-1)); } catch { return { lech: [`phép so chết (mã ${p.status ?? p.signal}): ${p.stderr.split("\n").filter(Boolean).slice(0, 2).join(" · ").slice(0, 300)}`], cachViet: 0, soBang: 0 }; }
};

async function taiThat() {
  const gio = async (ten, f) => { const t = Date.now(); const r = await f(); console.log(`${ten}: ${((Date.now() - t) / 1000).toFixed(0)} s`); return r; };
  const sys = await mo("postgres");
  for (const d of ["may_that", "cloud_that"]) await sys.query(`CREATE DATABASE ${d} TEMPLATE template0`);
  await gio("chép dữ liệu máy thu", async () => chep("may_that", true));
  chep("cloud_that", false);
  console.log(`chép xong ${new Date().toISOString()}: từ đây không còn kết nối nào tới oneinvest_may_thu`);
  const M = await mo("may_that");
  await gio("ANALYZE", () => M.query("ANALYZE"));
  const C = await mo("cloud_that");
  await C.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN')");
  await nanCloud(C);
  await C.query("DROP TABLE public.ref_thu");
  const co = new Set((await C.query("SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND relname = ANY($1)", [FILL_CLOUD])).rows.map((x) => x.relname));
  const bang = FILL_CLOUD.filter((t) => co.has(t));
  const thieu = FILL_CLOUD.filter((t) => !co.has(t));
  // Bảng cloud mà máy thu là view: khoá chính theo docs/ops/cloud-schema-catchup-*.sql. Thiếu khoá thì lượt tráo trọn bảng ấy, sai đường thật.
  const coKhoa = await khoaCloud(C, bang);
  for (const [b, cot] of [["registry_projects", "project_node_id"], ["offer_area_band", "offer_id"], ["registry_buildings", "building_key"], ["offer_registry_link", "offer_id"],
    ["project_public_profiles", "project_node_id"]]) if (co.has(b) && !coKhoa[b]) await C.query(`ALTER TABLE public.${q(b)} ADD PRIMARY KEY (${q(cot)})`);
  const khoaNay = await khoaCloud(C, bang);
  for (const b of bang) if (!khoaNay[b]) hong.push(`cloud thử thiếu khoá chính ở ${b}`);
  await C.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
  await M.query("SET session_replication_role = replica");
  const NGUOI = SC.BANG_NGUOI.map(SC.RENAME);
  /** Bảng có ở cloud thử mà lượt này không đọc: sync-cloud bỏ qua bảng chưa tươi với mã 0, và tải nhẹ đi thì tỉ lệ bộ nhớ không còn là của lượt thật. */
  const boQua = (so, counts) => bang.filter((t) => !(t in (counts ?? {})) && !(so === "1" && NGUOI.includes(t)));
  const sachCloud = async () => {
    await C.query(`TRUNCATE ${bang.map((t) => `public.${q(t)}`).join(", ")}, sync_stage.swaps, sync_stage.rows CASCADE`);
    await M.query("TRUNCATE cloud_sync_ledger, cloud_sync_ledger_meta");
  };
  const congTac = (bat) => SC.ghiCongTacNguoi(M, { bat, lyDo: "HT130 đo bộ nhớ trên bản chép" });
  const dongNguoi = async () => (await C.query(NGUOI.map((t) => `SELECT '${t}' t, count(*)::int n FROM public.${q(t)}`).join(" UNION ALL "))).rows;
  const dauCloud = async () => {
    const o = {};
    for (const t of bang) { const { rows: [x] } = await C.query(`SELECT count(*)::bigint n, coalesce(sum(hashtextextended(x::text, 0)::numeric), 0)::text h FROM public.${q(t)} x`); o[t] = `${x.n}:${x.h}`; }
    return o;
  };
  const bangIn = [];
  const chung = { may: "may_that", cloud: "cloud_that", goi: "moi" };
  const KICH = [
    ["1 trọn, công tắc Người tắt", {}, async () => { await sachCloud(); await congTac(false); }],
    ["2 bật công tắc, tự đổi sang trọn", {}, () => congTac(true)],
    ["3 tăng dần, không gì đổi, công tắc bật", {}, null],
    ["4 ép trọn, công tắc bật", { tron: true }, null],
  ];
  const ghiBang = (ten, heap, r) => {
    bangIn.push([ten, heap, r.ma, `${r.kq?.kieu ?? ""}${/đổi kiểu: tron/.test(r.out) ? " (tự đổi)" : ""}`, r.kq ? cong(r.kq.counts) : "", r.bn?.giu ?? "", r.bn?.tran ?? "", r.bn?.tiLe ?? "", r.bn?.rss ?? "", r.giay.toFixed(0)]);
    console.log(`  xong ${ten} ở trần ${heap}: mã ${r.ma}, ${r.giay.toFixed(0)} s${r.ma === 0 ? "" : ` — ${r.tranBoNho ? "tràn bộ nhớ" : loiLuot(r)}`}`);
  };

  for (const [ten, them, truoc] of KICH) {
    await truoc?.();
    const r = await luot({ ...chung, ...them });
    ghiBang(ten, 8192, r);
    if (r.ma !== 0) { hong.push(`lượt ${ten}: mã ${r.ma}`); break; } // lượt sau đứng trên trạng thái của lượt này
    if (!r.bn || r.bn.ma !== 0) hong.push(`lượt ${ten}: phải có đúng một dòng BO NHO mang mã 0, có ${r.soDong}`);
    else if (!(r.bn.tiLe < 70)) hong.push(`lượt ${ten}: tỉ lệ ${r.bn.tiLe}, từ 70 trở lên: lối 1 không đủ, báo giám sát và Mạnh để xét lối 2a`);
    const so = ten[0];
    const kieu = so === "3" ? "tang-dan" : "tron";
    if (r.kq?.kieu !== kieu) hong.push(`lượt ${ten}: kiểu ${r.kq?.kieu}, phải là ${kieu}`);
    if (so === "2" && !/đổi kiểu: tron/.test(r.out)) hong.push("lượt 2: nhật ký không có dòng «đổi kiểu: tron»");
    if (so === "3" && r.kq?.gui + r.kq?.xoa !== 0) hong.push(`lượt 3: gửi ${r.kq?.gui}, xoá ${r.kq?.xoa}, phải là 0`);
    const vang = boQua(so, r.kq?.counts);
    console.log(`  đọc ${Object.keys(r.kq?.counts ?? {}).length} bảng${vang.length ? `, BỎ QUA ${vang.join(", ")}` : ", không bỏ qua bảng nào"}`);
    if (vang.length) hong.push(`lượt ${ten}: bỏ qua ${vang.length} bảng, tải nhẹ hơn lượt thật: ${vang.join(", ")}`);
    const n = await dongNguoi();
    const tong = n.reduce((a, x) => a + x.n, 0);
    if (so === "1" ? tong !== 0 : !(tong > 500000)) hong.push(`lượt ${ten}: sáu bảng Người ${tong} dòng trên cloud thử`);
    if (so === "2") console.log(`  sáu bảng Người: ${n.map((x) => `${x.t} ${x.n}`).join(" · ")}; tổng ${tong}`);
    const { lech, cachViet, soBang } = soMotLan();
    console.log(`  hai phía sau lượt ${so}: ${lech.length ? `LỆCH ${lech.join(" · ")}` : `${soBang} bảng bằng nhau`}${cachViet ? ` (${cachViet} dòng chỉ khác cách viết số)` : ""}`);
    if (lech.length || !soBang) hong.push(`lượt ${ten}: hai phía lệch`);
  }

  // Chiều đỏ: trần 2.048 phải tràn, và tràn trước khi tráo thì cloud không đổi dòng nào.
  const truoc = await dauCloud();
  const d = await luot({ ...chung, goi: "tran", heap: 2048, tron: true });
  const sau = await dauCloud();
  const doi = bang.filter((t) => truoc[t] !== sau[t]);
  console.log(`chiều đỏ, trần 2048 (trong tiến trình đọc được ${d.tranThat} MB): mã ${d.ma}, ${d.tranBoNho ? "có" : "KHÔNG có"} chữ tràn bộ nhớ, ${d.giay.toFixed(0)} s; cloud thử ${doi.length ? `ĐỔI ở ${doi.join(", ")}` : `giữ nguyên ${bang.length} bảng`}`);
  if (d.ma !== 134 || !d.tranBoNho) hong.push("chiều đỏ: trần 2048 không tràn với mã 134");
  if (doi.length) hong.push("chiều đỏ: lượt tràn làm cloud thử đổi");

  // Để đọc, không chấm: cùng bốn lượt ở trần 4.096 của hôm nay. Lượt 1 tràn thì lượt 2 trọn ngay từ đầu, cột kiểu không có «tự đổi».
  for (const i of [0, 1, 2, 3]) {
    const [ten, them, chuan] = KICH[i];
    await chuan?.();
    ghiBang(ten, 4096, await luot({ ...chung, ...them, heap: 4096 }));
  }
  console.log("\nlượt | trần đặt | mã | kiểu | dòng đọc | giữ MB | trần MB | tỉ lệ | RSS MB | giây");
  for (const x of bangIn) console.log(x.join(" | "));
  for (const c of [M, C, sys]) await c.end();
  if (thieu.length) { console.log(`bản chép thiếu ${thieu.length} bảng của lượt thật: ${thieu.join(", ")}`); hong.push("bản chép thiếu bảng, phép đo không đủ"); }
}

if (VIEC === "so") await soHaiPhia();
else if (VIEC === "giong-goi" || VIEC === "tai-that") {
  await (VIEC === "giong-goi" ? giongGoi() : taiThat());
  for (const h of hong) console.log(`ĐỎ ${h}`);
  console.log(`tai ${VIEC}: ${hong.length ? "ĐỎ" : "đạt"}. Mạng và cloud thật: chưa đo`);
  process.exitCode = hong.length ? 1 : 0;
} else dung(2, "tai.mjs: giong-goi | tai-that");
