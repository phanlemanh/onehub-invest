// doc-catalog-cloud.mjs — HT47 Task 0a: đọc catalog cloud của 22 bảng FILL (RLS, policy, trigger, chủ bảng, FK từ bảng ngoài FILL
// vào FILL) cùng hai bảng sync_stage, để bộ đồ thử của DB thử dựng đúng như cloud (AC-11, E12). CHỈ ĐỌC:
//   - mỗi lời gọi là MỘT câu SELECT, bọc `BEGIN READ ONLY; SET LOCAL statement_timeout = '20s'; …; COMMIT;`;
//   - câu có từ ghi hay dấu `;` thì ném trước khi gửi;
//   - chỉ chạy trong cửa sổ: lượt sync cuối đã có dòng kết thúc và còn ≥ 12′ tới lượt kế (người chạy tự xét, lệnh in lại giờ).
// Đầu ra: catalog-cloud.json (khoá xếp ổn định, tên nguồn thật che bằng mã S0x trước khi ghi), in sha256 của tệp. Đọc hai lần phải ra
// cùng băm (trừ khoá `doc_luc`, không nằm trong tệp).
//   node _acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/doc-catalog-cloud.mjs [--out <tệp>]
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILL, RENAME, mgmtExec } from "../../../pipeline/sync-cloud.mjs";
import { findSourceNames, maskSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../../pipeline/lib/source-name-entries.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
const TU_GHI = /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|merge|call|do|set)\b/i;

export const boc = (sql) => `BEGIN READ ONLY; SET LOCAL statement_timeout = '20s'; ${sql}; COMMIT;`;

/** Rào: đúng một SELECT, không từ ghi ngoài chuỗi literal, không `;`. */
export function chiDoc(exec) {
  let dem = 0;
  const f = async (sql) => {
    const bo = sql.replace(/'(?:[^']|'')*'/g, "''");
    if (!/^\s*select\b/i.test(sql) || TU_GHI.test(bo) || sql.includes(";")) throw new Error("doc-catalog-cloud: câu không phải một SELECT — không gửi");
    dem++;
    return exec(boc(sql));
  };
  f.dem = () => dem;
  return f;
}

export function cauHoi(fillCloud) {
  const arr = `ARRAY[${fillCloud.map(lit).join(",")}]::text[]`;
  const bang = `(n.nspname = 'public' AND c.relname = ANY(${arr})) OR (n.nspname = 'sync_stage' AND c.relname IN ('rows','swaps'))`;
  return {
    bang: `SELECT n.nspname AS schema, c.relname AS bang, pg_get_userbyid(c.relowner) AS chu, c.relrowsecurity AS rls,
      c.relforcerowsecurity AS rls_ep, c.relkind::text AS loai
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE ${bang} ORDER BY 1, 2`,
    policy: `SELECT schemaname AS schema, tablename AS bang, policyname AS ten, permissive AS kieu, roles::text[] AS roles, cmd,
      qual, with_check FROM pg_policies
      WHERE (schemaname = 'public' AND tablename = ANY(${arr})) OR schemaname = 'sync_stage' ORDER BY 1, 2, 3`,
    trigger: `SELECT n.nspname AS schema, c.relname AS bang, t.tgname AS ten, t.tgenabled::text AS bat,
      pn.nspname || '.' || p.proname AS ham, p.prosecdef AS security_definer, pg_get_userbyid(p.proowner) AS chu_ham,
      pg_get_triggerdef(t.oid) AS dinh_nghia
      FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc p ON p.oid = t.tgfoid JOIN pg_namespace pn ON pn.oid = p.pronamespace
      WHERE NOT t.tgisinternal AND (${bang}) ORDER BY 1, 2, 3`,
    fk_vao: `SELECT ns.nspname || '.' || src.relname AS tu, nd.nspname || '.' || dst.relname AS toi, k.conname AS ten,
      k.confdeltype::text AS khi_xoa, k.convalidated AS da_kiem, k.condeferrable AS hoan
      FROM pg_constraint k JOIN pg_class src ON src.oid = k.conrelid JOIN pg_namespace ns ON ns.oid = src.relnamespace
      JOIN pg_class dst ON dst.oid = k.confrelid JOIN pg_namespace nd ON nd.oid = dst.relnamespace
      WHERE k.contype = 'f' AND nd.nspname = 'public' AND dst.relname = ANY(${arr}) ORDER BY 1, 2, 3`,
    vai: `SELECT current_user AS toi, r.rolsuper AS super, r.rolcreaterole AS tao_role, r.rolbypassrls AS bypassrls,
      EXISTS (SELECT 1 FROM pg_roles x WHERE x.rolname = 'sync_swap') AS co_sync_swap,
      EXISTS (SELECT 1 FROM pg_roles x WHERE x.rolname = 'ht47_thu') AS co_ht47_thu,
      current_setting('server_version') AS phien_ban
      FROM pg_roles r WHERE r.rolname = current_user`,
  };
}

/** Khoá xếp ổn định để băm không đổi giữa hai lần đọc. */
export function onDinh(v) {
  if (Array.isArray(v)) return v.map(onDinh);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, onDinh(v[k])]));
  return v;
}

async function main() {
  const i = process.argv.indexOf("--out");
  const out = i > 0 ? process.argv[i + 1] : path.join(HERE, "catalog-cloud.json");
  const req = createRequire(path.join(homedir(), "dev/onehub-invest/app/package.json"));
  const pg = req("pg");
  const local = new pg.Client({ connectionString: LOCAL_URL, options: "-c default_transaction_read_only=on" });
  await local.connect();
  let entries;
  try {
    entries = await docSourceNameEntries(local);
  } finally {
    await local.end();
  }
  if (!entries.length) {
    console.error("doc-catalog-cloud: source_registry không cho tên nguồn nào — không che được, dừng (đóng chặt)");
    return 2;
  }
  const env = await readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN");
  const exec = chiDoc(mgmtExec(token, { retries: 0 }));
  const fillCloud = FILL.map(RENAME);
  const c = cauHoi(fillCloud);
  const t0 = Date.now();
  const ket = { fill: [...fillCloud].sort() };
  for (const k of Object.keys(c)) ket[k] = await exec(c[k]);
  const hoSo = JSON.stringify(onDinh(ket), null, 2) + "\n";
  const truoc = findSourceNames(hoSo, entries).length;
  const che = maskSourceNames(hoSo, entries);
  if (che == null || findSourceNames(che, entries).length) throw new Error("doc-catalog-cloud: che tên nguồn không trọn — không ghi");
  await writeFile(out, che);
  const bam = createHash("sha256").update(che).digest("hex");
  const thieu = fillCloud.filter((t) => !ket.bang.some((r) => r.schema === "public" && r.bang === t));
  console.log(`doc-catalog-cloud: ${exec.dem()} câu SELECT chỉ đọc; ${((Date.now() - t0) / 1000).toFixed(1)}s; lúc ${new Date().toISOString()}`);
  console.log(`bảng: ${ket.bang.length} (public ${ket.bang.filter((r) => r.schema === "public").length}/${fillCloud.length}) · RLS bật ${ket.bang.filter((r) => r.rls).length} · policy ${ket.policy.length} · trigger ${ket.trigger.length} · FK vào FILL ${ket.fk_vao.length}`);
  console.log(`vai: ${JSON.stringify(ket.vai[0])}`);
  console.log(`tên nguồn đã che: ${truoc} chỗ`);
  console.log(`bảng FILL thiếu trên cloud: ${thieu.join(", ") || "không"}`);
  console.log(`tệp: ${path.relative(process.cwd(), out)} sha256 ${bam}`);
  return thieu.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().then((c) => process.exit(c), (e) => { console.error(`doc-catalog-cloud: ${e.message}`); process.exit(2); });
}
