#!/usr/bin/env node
// ap-cloud.mjs — NG5: lệnh áp, kiểm, lùi cho phần chạm cloud của hồ sơ danh-ba-nguoi-len-cloud. KHÔNG nạp pipeline/sync-cloud.mjs (sự cố
// 22/12 17:08: một lệnh `node -e import(...)` đã khởi lượt đồng bộ thật). Mã dự án Supabase đọc từ chữ của tệp ấy, không chạy tệp.
//
//   node _acceptance/danh-ba-nguoi-len-cloud/ap-cloud.mjs --xem <phần>              in SQL, không gọi cloud, không đọc khoá
//   node _acceptance/danh-ba-nguoi-len-cloud/ap-cloud.mjs --chay <phần>             phần chỉ đọc: truoc, kiem-bang, kiem-dat, kiem-quyen, kiem-cot
//   node _acceptance/danh-ba-nguoi-len-cloud/ap-cloud.mjs --chay <phần> --loi "…"   phần đổi cloud: bang, dat, quyen, cot, lui-bang, lui-dat, lui-quyen, lui-cot
//
// `bang` = tệp DDL trừ hai câu trên sale_offers. Hai câu ấy ở phần `cot`: cột originating_system_key đã nằm trong danh sách duyệt của
// sale_offers, nên cloud có cột là lượt đồng bộ kế tự gửi mã tin gốc, dù công tắc danh bạ Người đang tắt.
// `dat` = migration 184 của PB44 (đã áp ở máy thu): giá trị chuẩn của loại hình «Đất» trong ref_lookup. Bảng này không nằm trong đường đồng bộ.
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = fileURLToPath(new URL("../..", import.meta.url));
const doc = (p) => readFileSync(path.join(GOC, p), "utf8");
export const SAU = ["parties", "party_aliases", "party_roles", "party_contacts", "party_activity_stats", "party_activity_weeks"];
const DS = SAU.map((t) => `'${t}'`).join(", ");
const NHAN = "'registry_status', 'alias_kind', 'assertion_method', 'evidence_tier', 'registry_event_kind', 'contact_kind'";
const DAT = "SELECT count(*)::int AS dong, max(standard_lookup_value) AS gia_tri FROM ref_lookup WHERE lookup_name = 'property_type' AND lookup_value = 'land'";
const RONG = SAU.map((t) => `EXISTS (SELECT 1 FROM public.${t})`).join(" OR ");

/** Tách tệp DDL thành [câu của sáu bảng, câu của sale_offers]. Đòi đúng hai câu sale_offers, sai thì ném (tệp đã đổi). */
export function tachDdl(sql) {
  const cau = sql.replace(/^--.*$/gm, "").split(/;\s*$/m).map((s) => s.trim()).filter(Boolean);
  const tin = cau.filter((s) => /\bON sale_offers\b|\bTABLE sale_offers\b/.test(s));
  if (tin.length !== 2) throw new Error(`tệp DDL có ${tin.length} câu trên sale_offers, cần đúng 2 — tệp đã đổi, dừng`);
  const bang = cau.filter((s) => !tin.includes(s));
  if (bang.some((s) => /sale_offers/.test(s))) throw new Error("còn sale_offers trong phần sáu bảng — dừng");
  return [bang, tin].map((x) => x.map((s) => `${s};`).join("\n"));
}

export function cacPhan() {
  const [bang, cot] = tachDdl(doc("docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql"));
  const tep = (p) => doc(p).replace(/^--.*$/gm, "").trim();
  const gd = (s) => `BEGIN;\nSET LOCAL lock_timeout = '10s';\n${s}\nCOMMIT;`;
  return {
    truoc: `SELECT (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (${DS}))::int AS bang_da_co,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'originating_system_key')::int AS cot_tin_da_co,
  (SELECT count(*) FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_schema = 'public' AND table_name IN (${DS}))::int AS quyen_da_co,
  (SELECT count(*) FROM pg_roles WHERE rolname = 'sync_swap')::int AS co_role,
  (SELECT standard_lookup_value FROM ref_lookup WHERE lookup_name = 'property_type' AND lookup_value = 'land') AS dat,
  (SELECT coalesce(json_agg(json_build_object('ten', lookup_name, 'gia_tri', lookup_value) ORDER BY 1::text), '[]') FROM ref_lookup WHERE lookup_name IN (${NHAN})) AS nhan;`,
    bang: gd(bang),
    "kiem-bang": `SELECT (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (${DS}))::int AS bang,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN (${DS}))::int AS cot,
  (${SAU.map((t) => `(SELECT count(*) FROM public.${t})`).join(" + ")})::int AS dong,
  (SELECT count(*) FROM unnest(ARRAY[${DS}]) t, unnest(ARRAY['anon', 'authenticated']) r, unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) p
     WHERE has_table_privilege(r, 'public.' || t, p))::int AS quyen_khach,
  (SELECT count(*) FROM ref_lookup WHERE lookup_name IN (${NHAN}))::int AS nhan,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'originating_system_key')::int AS cot_tin;`,
    "lui-bang": gd(`DO $$ BEGIN IF ${RONG} THEN RAISE EXCEPTION 'sáu bảng đã có dòng — lùi bằng xoá bảng cần lời riêng'; END IF; END $$;\nDROP TABLE ${SAU.join(", ")};`),
    dat: gd(tep("db/migrations/184_loai_hinh_dat_nhom_land.sql")),
    "kiem-dat": `${DAT};`,
    "lui-dat": gd(tep("db/migrations/lui/lui-184.sql")),
    quyen: gd(tep("docs/ops/cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql")),
    "kiem-quyen": `SELECT count(*)::int AS quyen, count(*) FILTER (WHERE privilege_type NOT IN ('SELECT', 'INSERT', 'DELETE'))::int AS quyen_thua,
  count(DISTINCT table_name)::int AS bang FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_schema = 'public' AND table_name IN (${DS});`,
    "lui-quyen": gd(`REVOKE ALL ON ${SAU.join(", ")} FROM sync_swap;`),
    cot: gd(cot),
    "kiem-cot": `SELECT count(*)::int AS cot_tin FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'originating_system_key';`,
    "lui-cot": gd("DROP INDEX IF EXISTS sale_offers_nguon_khoa_idx;\nALTER TABLE sale_offers DROP COLUMN IF EXISTS originating_system_key;"),
  };
}
const CHI_DOC = new Set(["truoc", "kiem-bang", "kiem-dat", "kiem-quyen", "kiem-cot"]);

async function main() {
  const a = process.argv.slice(2);
  const sau = (co) => (a.includes(co) ? a[a.indexOf(co) + 1] : undefined);
  const phan = cacPhan();
  const ten = sau("--xem") ?? sau("--chay");
  if (!Object.hasOwn(phan, ten ?? "")) throw new Error(`cần --xem hoặc --chay với một trong: ${Object.keys(phan).join(", ")}`);
  if (a.includes("--xem")) return void console.log(phan[ten]);
  const loi = sau("--loi");
  if (!CHI_DOC.has(ten) && !loi?.trim()) throw new Error(`phần «${ten}» đổi cloud: cần --loi "<câu Mạnh gõ, nguyên văn>"`);
  const ref = doc("pipeline/sync-cloud.mjs").match(/^const REF = "([a-z]{20})";$/m)?.[1];
  if (!ref) throw new Error("không đọc được mã dự án Supabase từ chữ của pipeline/sync-cloud.mjs");
  const khoa = readFileSync(path.join(homedir(), ".oneinvest/cloud.env"), "utf8").match(/^SUPABASE_MGMT_TOKEN=(\S+)/m)?.[1];
  if (!khoa) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${khoa}`, "content-type": "application/json" },
    body: JSON.stringify({ query: phan[ten] }),
  });
  const chu = await res.text();
  if (!res.ok) throw new Error(`cloud trả ${res.status}: ${chu.slice(0, 300)}`);
  console.log(`${new Date().toISOString()} ${ten}${loi ? ` · lời: ${loi}` : ""}\n${chu}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`ap-cloud: ${e.message}`);
    process.exit(1);
  });
}
