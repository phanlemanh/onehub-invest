#!/usr/bin/env node
// may-thu.mjs — HT48 AC-8 (E8): số chạy thử của migration 140 trên BẢN CHÉP DB máy thu hiện tại.
// Chạy: bash db/db-thu.sh oneinvest_suite_ht48 --chay node _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs
// (config:executors.script.ht48_may_thu — S4, trên Mac mini, dưới khoá s4 theo lời GS 29/11).
// Không ghi DB chung: chỉ đọc nó (default_transaction_read_only) để băm source_registry trước/sau. Mọi ghi ở bản chép.
// Kỳ vọng tính bằng luật viết lại ở đây (36/192), KHÔNG import haiNguong — đo độc lập với mã đang chấm.
// Chỉ in mã S0x, không in real_name/source_ids.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(GOC, "app/package.json"));
const pg = require("pg");
const { DB_THU, doc140 } = await import(pathToFileURL(path.join(GOC, "scripts/lib/so-nguon-122.mjs")).href);

const NHIP_AN_HAN = 12; // luật hợp đồng AC-2: nhịp + 12 giờ
const now = new Date();
const tuoi = (t) => Math.floor((now.getTime() - new Date(t).getTime()) / 3.6e6);
const dung = (ma, dong) => {
  console.log(dong);
  process.exit(ma);
};

const url = process.env.DATABASE_URL;
if (!url) dung(2, "THIEU DATABASE_URL — chạy qua db/db-thu.sh --chay");
const c = new pg.Client({ connectionString: url });
await c.connect();
const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
if (!DB_THU.test(db)) dung(2, `TU-CHOI DB «${db}» không phải bản chép DB thử`);
const { rows: [{ co }] } = await c.query(
  `SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('public.source_registry') AND attname = 'slo_hours'
                  AND NOT attisdropped) AS co`,
);
if (co) dung(2, "DA-AP-140 — bản chép đã có slo_hours; AC-8 là số chạy thử trước áp");

// DB chung: cùng máy chủ, tên oneinvest, chỉ đọc.
const urlChung = url.replace(/\/[^/?]+(\?.*)?$/, "/oneinvest$1");
const BAM = "SELECT md5(string_agg(row_to_json(r)::text, '|' ORDER BY code)) AS h FROM public.source_registry r";
async function bamChung() {
  const k = new pg.Client({ connectionString: urlChung, options: "-c default_transaction_read_only=on" });
  await k.connect();
  try {
    return (await k.query(BAM)).rows[0].h;
  } finally {
    await k.end();
  }
}
const bam1 = await bamChung();

// Bản trước vòng (merge-base) của định nghĩa độ tươi.
const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8" }).trim();
let base = null;
for (const ref of ["origin/main", "main"]) {
  try {
    base = git("merge-base", "HEAD", ref);
    break;
  } catch { /* thử ref sau */ }
}
if (!base) dung(1, "LOI không tìm được merge-base");
const tam = mkdtempSync(path.join(tmpdir(), "ht48-may-thu-"));
const tepTruoc = path.join(tam, "freshness-truoc.mjs");
writeFileSync(tepTruoc, git("show", `${base}:scripts/lib/freshness.mjs`));
const truocMod = await import(pathToFileURL(tepTruoc).href);
const truoc = await truocMod.readFreshness(c, { now });
const s02Truoc = truoc.find((r) => r.code === "S02" && r.city === "vn");
console.log(`TRUOC S02/vn ${s02Truoc?.status ?? "—"} slo=${s02Truoc?.sloHours ?? "—"}`);

await c.query(`SET search_path TO public; ${doc140()}; RESET search_path`);

/** Kỳ vọng từ max()/min() đo độc lập và hai ngưỡng của sổ. */
async function kyVong() {
  const { rows: [m] } = await c.query(
    "SELECT max(captured_at) AS moi, min(captured_at) AS cu FROM airdna_markets WHERE country_code = 'vn'",
  );
  const { rows: [s] } = await c.query("SELECT cadence_hours, slo_hours FROM source_registry WHERE code = 'S02'");
  const moi = tuoi(m.moi);
  const cu = tuoi(m.cu);
  const nguong = s.cadence_hours + NHIP_AN_HAN;
  if (moi > nguong) return { status: "stale", ageHours: moi, sloHours: nguong, ly_do: "lỡ nhịp" };
  if (cu > s.slo_hours) return { status: "stale", ageHours: cu, sloHours: s.slo_hours, ly_do: "vòng quay" };
  return { status: "fresh", ageHours: cu, sloHours: s.slo_hours, ly_do: "—" };
}
/** Hàng đầu ra của CLI thật (--json) trên bản chép. */
function chayCli() {
  const r = spawnSync(process.execPath, [path.join(GOC, "scripts/check-freshness.mjs"), "--json", "--now", now.toISOString()], {
    env: { ...process.env, WEBHOOK_URL: "" },
    encoding: "utf8",
  });
  let rows;
  try {
    rows = JSON.parse(r.stdout);
  } catch {
    dung(1, `LOI CLI không ra --json (thoát ${r.status}): ${r.stderr.split("\n")[0]}`);
  }
  return rows;
}
const lyDo = (row) => (row?.reason?.startsWith("lỡ nhịp") ? "lỡ nhịp" : row?.reason?.startsWith("vòng quay") ? "vòng quay" : "—");
const dongSo = (o) => `status=${o.status} ageHours=${o.ageHours} sloHours=${o.sloHours} ly_do=${o.ly_do}`;
function soSau(rows) {
  const r = rows.find((x) => x.code === "S02" && x.city === "vn");
  return r ? { status: r.status, ageHours: r.ageHours, sloHours: r.sloHours, ly_do: lyDo(r) } : null;
}

const kv = await kyVong();
console.log(`KY-VONG ${dongSo(kv)}`);
const rowsSau = chayCli();
const sau = soSau(rowsSau);
console.log(`SAU ${sau ? dongSo(sau) : "không có hàng S02/vn"}`);
let hong = !sau || JSON.stringify(sau) !== JSON.stringify(kv);
if (hong) console.log("LECH kỳ vọng và CLI khác nhau");

const khoa = (r) => JSON.stringify([r.code, r.city, r.ageHours, r.sloHours, r.status]);
const a = truoc.filter((r) => r.code !== "S02").map(khoa).sort();
const b = rowsSau.filter((r) => r.code !== "S02").map(khoa).sort();
const khac = [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))];
console.log(`KHAC ${khac.length}`);
for (const x of khac) console.log(`  ${x}`);
if (khac.length) hong = true;

// Chiều đỏ trong cùng lệnh: đổi ngưỡng đang quyết → kỳ vọng và CLI cùng đổi, vẫn bằng nhau.
// Đang tươi thì siết SLO về 1 giờ (phải đỏ); đang đỏ thì nới đúng ngưỡng đang quyết về 10000 (phải hết đỏ lý do đó).
const [cot, gt] = kv.status === "fresh" ? ["slo_hours", 1] : kv.ly_do === "lỡ nhịp" ? ["cadence_hours", 10000] : ["slo_hours", 10000];
await c.query(`UPDATE source_registry SET ${cot} = ${gt} WHERE code = 'S02'`);
const kv2 = await kyVong();
const sau2 = soSau(chayCli());
const doChung = sau2 && JSON.stringify(sau2) === JSON.stringify(kv2) && JSON.stringify(kv2) !== JSON.stringify(kv);
console.log(doChung ? `DO-CHUNG ok (${cot} = ${gt}: ${dongSo(kv2)})` : `DO-CHUNG hong — kỳ vọng ${dongSo(kv2)} · CLI ${sau2 ? dongSo(sau2) : "—"}`);
if (!doChung) hong = true;

const bam2 = await bamChung();
console.log(bam1 === bam2 ? "DB-CHUNG khong doi" : "DB-CHUNG DOI — source_registry DB chung bị ghi");
if (bam1 !== bam2) hong = true;
await c.end();
process.exit(hong ? 1 : 0);
