// man-nap.mjs — nạp dữ liệu cho man.sh: danh mục đúng 17 nguồn của sổ quyền với TÊN GIẢ, 777 bản ghi S02 và 555 bản ghi S06 trong 24 giờ.
// Chỉ nhận cụm dùng một lần. Chỗ đếm của từng nguồn (khoá bản thu, bảng nạp) đọc từ mã của trang, không chép vào đây.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GOC } from "./ban-sao.mjs";

const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_bt11_man$/.test(url) || url.includes(":5433/")) { console.error("man-nap: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const { SOURCE_RIGHTS } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/vocab.generated.mjs")).href);
const ma = readFileSync(path.join(GOC, "app/src/lib/ops-queries.ts"), "utf8");
const rut = (re, ten) => re.exec(ma)?.[1] ?? (() => { throw new Error(`man-nap: không rút được ${ten} từ ops-queries.ts`); })();
const thu = { S02: rut(/S02: \["([\w-]+)"/, "khoá bản thu S02"), S06: rut(/S06: \["([\w-]+)"/, "khoá bản thu S06") };
const VAI = { S01: "Thuê ngắn hạn tự thu", S02: "Hiệu chuẩn", S03: "Cộng đồng", S06: "Tin rao công khai", S08: "Danh mục dự án", S16: "Chủ đầu tư công bố" };

const c = new (createRequire(path.join(GOC, "pipeline/package.json"))("pg").Client)({ connectionString: url });
await c.connect();
try {
  await c.query("BEGIN");
  const codes = SOURCE_RIGHTS.map((m) => m.code);
  await c.query("DELETE FROM source_registry WHERE NOT (code = ANY($1))", [codes]);
  for (const s of codes) await c.query(
    `INSERT INTO source_registry (code, real_name, label_vi) VALUES ($1, $2, $3)
     ON CONFLICT (code) DO UPDATE SET real_name = EXCLUDED.real_name, label_vi = EXCLUDED.label_vi, note = NULL`, [s, `nguon-gia-${s}`, VAI[s] ?? "Nguồn thử"]);
  const { rows: cot } = await c.query(`SELECT column_name AS c, data_type AS t FROM information_schema.columns
    WHERE table_name = 'airbnb_snapshots' AND table_schema = 'public' AND is_nullable = 'NO' AND column_default IS NULL AND column_name NOT IN ('snapshot_id', 'collected_at', 'source')`);
  const gia = { text: "'bt11'", integer: "1", bigint: "1", jsonb: "'{}'::jsonb", "timestamp with time zone": "now()", ARRAY: "'{}'" };
  for (const x of cot) if (!gia[x.t]) throw new Error(`man-nap: cột ${x.c} kiểu ${x.t} chưa có giá trị mẫu`);
  for (const [s, n] of [["S02", 777], ["S06", 555]]) await c.query(
    `INSERT INTO airbnb_snapshots (snapshot_id, collected_at, source${cot.map((x) => `, ${x.c}`).join("")})
     SELECT 'bt11__${s}__' || i, now() - interval '1 hour', $1${cot.map((x) => `, ${gia[x.t]}`).join("")} FROM generate_series(1, ${n}) i`, [thu[s]]);
  await c.query("COMMIT");
  console.log(`man-nap: ${codes.length} nguồn tên giả · S02 777 · S06 555 bản ghi`);
} finally { await c.end(); }
