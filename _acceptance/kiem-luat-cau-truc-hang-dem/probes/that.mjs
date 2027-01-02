// that.mjs — LC3 E1: chạy lệnh `do-luat-danh-ba.mjs --thu` và câu đếm độc lập dem-so.sql trên CÙNG bản chép DB máy thu, tám số phải bằng nhau.
// Thoát 0 lệch 0 · 1 lệch, nêu luật · 2 sai máy hay thiếu bản chép · 3 bản chép quá 7 ngày. Kết quả: .acceptance-runs/<hồ sơ>/that.json (ap.sh đọc).
// Kèm phép đếm dự án con: L7 chưa tính dự án cha của dự án con, nên danh bạ có dự án con là thoát 1, phải sửa L7 trước.
// Chiều đỏ trong cùng lượt: bản mã đếm L4 theo v_toa_l4 phải lệch, và chỉ lệch ở L4.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LUAT } from "../../../pipeline/lib/luat-danh-ba.mjs";
import { dotBien } from "../../../pipeline/tests/luat-danh-ba-dot-bien.mjs";

const GOC = fileURLToPath(new URL("../../..", import.meta.url));
const SLUG = "kiem-luat-cau-truc-hang-dem";
const SQL = path.join(GOC, `_acceptance/${SLUG}/dem/dem-so.sql`);
const DB = "oneinvest_may_thu", URL_DB = `postgres://oneinvest:oneinvest@localhost:5433/${DB}`;
/** Mọi kết nối của phép đo này chỉ đọc, kể cả lệnh đo và bản mã chiều đỏ. */
const CHI_DOC = "-c default_transaction_read_only=on";
const MOC = { L1: "3", L2: "≥ 12", L3: "4", L4: "25 (cách đếm cũ)", L5: "5", L6: "17", L7: "3 nút, 7 tin", L8: "0" };
const SO_3012 = { L1: 3, L2: 26, L3: 4, L4: 41, L5: 5, L6: 19, L7: 5, L8: 0 };
const MA = LUAT.map((l) => l.ma).sort();
const dung = (ma, chu) => { console.error(`that: ${chu}`); process.exit(ma); };

const vai = path.join(homedir(), ".config/onehub/hai-may.env");
if (!existsSync(vai) || !/^VAI=.?may-phat-trien/m.test(readFileSync(vai, "utf8"))) dung(2, "chỉ chạy trên M5");
const psql = (args, input) => execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "-e", `PGOPTIONS=${CHI_DOC}`, "one-invest-db",
  "psql", "-U", "oneinvest", "-h", "localhost", "-d", DB, "-X", ...args], { input, encoding: "utf8", maxBuffer: 1 << 26 });

let chep;
try { chep = psql(["-Atc", "SELECT shobj_description(oid, 'pg_database')::jsonb ->> 'chep_luc' FROM pg_database WHERE datname = current_database()"]).trim(); } catch { dung(2, "không đọc được bản chép DB máy thu"); }
const tuoi = (Date.now() - Date.parse(chep)) / 864e5;
if (!(tuoi >= 0 && tuoi <= 7)) dung(3, `bản chép lấy lúc ${chep || "không rõ"}, phải trong 7 ngày`);

// Câu đếm độc lập có từ trước mã, và không nhắc tới mã.
const luc = (tep) => execFileSync("git", ["-C", GOC, "log", "--reverse", "--format=%ct", "--", tep], { encoding: "utf8" }).split("\n")[0];
if (!(Number(luc(`_acceptance/${SLUG}/dem/dem-so.sql`)) < Number(luc("pipeline/lib/luat-danh-ba.mjs")))) dung(1, "dem-so.sql phải có commit trước mã");

const ra = psql(["-v", "ON_ERROR_STOP=1"], readFileSync(SQL, "utf8"));
const docLap = Object.fromEntries([...ra.matchAll(/^luat\s*\|\s*(L\d)\s*\nso\s*\|\s*(\d+)\s*$/gm)].map((m) => [m[1], Number(m[2])]));
const r = spawnSync(process.execPath, [path.join(GOC, "pipeline/do-luat-danh-ba.mjs"), "--thu"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: URL_DB, LC3_NOW: undefined, PGOPTIONS: CHI_DOC }, timeout: 180e3 });
if (r.status !== 0) dung(1, `lệnh đo thoát ${r.status}: ${r.stderr.trim()}`);
const dong = r.stdout.trim().split("\n").map((l) => JSON.parse(l));
const lenh = Object.fromEntries(dong.map((d) => [d.check_name.split(":")[1], d.detail.so]));
const lech = (a) => MA.filter((m) => !Number.isInteger(docLap[m]) || a[m] !== docLap[m]);

console.log(`bản chép lấy lúc ${chep}\nluật | mốc 02/12 | số 30/12 | câu đếm | lệnh`);
for (const m of MA) console.log(`${m} | ${MOC[m]} | ${SO_3012[m]} | ${docLap[m] ?? "không có"} | ${lenh[m] ?? `không đo được: ${dong.find((d) => d.check_name.endsWith(m))?.detail.ly_do}`}`);
for (const d of dong) console.log(`${d.check_name.split(":")[1]}: đã xét ${d.detail.da_xet} · kèm ${JSON.stringify(d.detail.phu)} · ví dụ ${d.detail.vi_du.map((v) => v.ten).join("; ")}`);

const M = await dotBien([["count(DISTINCT u.unit_key) FILTER (WHERE k.cao = 'LOW_RISE')::int AS thap", "(EXISTS (SELECT 1 FROM v_toa_l4 l WHERE l.building_key = b.building_key))::int AS thap"]]);
const c = new (createRequire(path.join(GOC, "pipeline/package.json"))("pg").Client)({ connectionString: URL_DB, options: CHI_DOC });
await c.connect();
let doSo;
try { doSo = Object.fromEntries((await M.demLuat(c, { hetLuc: Date.now() + 90e3 })).map((x) => [x.ma, x.khoa?.length ?? null])); } finally { await c.end(); }
console.log(`chiều đỏ, L4 theo v_toa_l4: L4 = ${doSo.L4}, lệch ở ${lech(doSo).join(", ") || "không luật nào"}`);

/** Dự án có dự án cha, và số tin có lời khai dự án hay phân khu còn sống thuộc về chúng. Nguồn tin như L7. */
const DU_AN_CON = `WITH RECURSIVE goc AS (
  SELECT id AS nut, id AS cur, node_type, parent_id, 0 AS sau FROM asset_nodes
  UNION ALL SELECT g.nut, n.id, n.node_type, n.parent_id, g.sau + 1 FROM goc g JOIN asset_nodes n ON n.id = g.parent_id WHERE g.node_type <> 'project' AND g.sau < 16
), con AS (SELECT nut FROM goc WHERE node_type = 'project' AND parent_id IS NOT NULL)
SELECT (SELECT count(*) FROM asset_nodes WHERE node_type = 'project'), (SELECT count(*) FROM asset_nodes WHERE node_type = 'project' AND parent_id IS NOT NULL),
  (SELECT count(DISTINCT o.offer_id) FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
     JOIN field_assertions f ON f.subject_key = o.source || ':' || p.post_id AND f.field IN ('project_node_id', 'subzone_node_id') AND f.retracted_at IS NULL
    WHERE o.source IN ('S03', 'S05') AND f.value IN (SELECT nut::text FROM con))`;
const [duAn, duAnCon, tinCon] = psql(["-v", "ON_ERROR_STOP=1", "-Atc", DU_AN_CON]).trim().split("|").map(Number);
console.log(`dự án con: ${duAnCon}/${duAn} dự án có dự án cha · ${tinCon} tin gắn vào chúng`);

mkdirSync(path.join(GOC, `.acceptance-runs/${SLUG}`), { recursive: true });
writeFileSync(path.join(GOC, `.acceptance-runs/${SLUG}/that.json`), JSON.stringify({ chep, so: lenh, duAn, duAnCon, tinCon }));
if (lech(lenh).length) dung(1, `lệch ở ${lech(lenh).join(", ")}`);
if (lech(doSo).join() !== "L4") dung(1, "bản đếm L4 theo v_toa_l4 phải lệch đúng ở L4");
if (!(duAn > 0)) dung(1, "không đếm được dự án nào, số dự án con không dùng được");
if (duAnCon !== 0) dung(1, `danh bạ có ${duAnCon} dự án con: sửa L7 theo cây dự án trước khi chấm`);
console.log("that: tám số bằng câu đếm độc lập, lệch 0");
