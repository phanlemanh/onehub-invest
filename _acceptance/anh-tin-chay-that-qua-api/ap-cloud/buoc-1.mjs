#!/usr/bin/env node
// PB40 anh-tin-chay-that-qua-api — bước 1: DDL media_public + quyền sync_swap trên cloud (Supabase), một giao dịch.
//
// Câu áp = BEGIN + tệp DDL đã ký + tệp quyền đã ký + COMMIT, đọc từ kho lúc chạy và đối chiếu sha256 với bản ghim dưới:
// tệp lệch một byte thì lệnh từ chối, nên bản áp đúng là bản AC1 đã ký. Hai tệp đi chung một giao dịch vì sync cloud chạy
// mỗi 15 phút bằng vai sync_swap: có bảng mà thiếu quyền thì lượt tráo kế tiếp hỏng «permission denied» (ghi chú đầu tệp quyền).
//
//   node buoc-1.mjs do-truoc            chỉ đọc cloud (giao dịch READ ONLY); ghi ảnh chụp ra ~/onehub-backups/cloud/
//   node buoc-1.mjs chay-thu-docker     chạy thử trên Postgres 17 tạm (container riêng, cổng không mở, xoá sau lượt)
//   node buoc-1.mjs ap --da-co-loi-manh áp lên cloud (CHỈ sau lời Mạnh gõ ở phiên giữ việc PB40)
//   node buoc-1.mjs kiem-sau            chỉ đọc cloud: đối chiếu bảng, cột, ràng buộc, quyền với kỳ vọng
//   node buoc-1.mjs lui --da-co-loi-manh  DROP TABLE IF EXISTS media_public (cũng cần lời riêng)
//
// Token Management API đọc từ ~/.oneinvest/cloud.env, không in. Mọi câu SQL đi trong thân HTTP hoặc stdin của psql, không argv.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const REF = "smqpqiigzulwpmrsrhci";
const TEP = [
  ["docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql", "89c7a263edacfcb83dee28b8ef838b521b8b53edd8193c041e693d953e93657e"],
  ["docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql", "d78decff9966477b9a9e008f5f152f5f95f63dafdfdf1573467d9a568c0021e0"],
];

export function cauAp({ ketThuc = "COMMIT", goc = ROOT } = {}) {
  const than = TEP.map(([p, sha]) => {
    const t = readFileSync(join(goc, p), "utf8");
    const h = createHash("sha256").update(t).digest("hex");
    if (h !== sha) throw new Error(`${p} lệch bản đã ký: ${h} ≠ ${sha}`);
    return t;
  });
  return `BEGIN;\nSET LOCAL lock_timeout = '5s';\n${than.join("\n")}\n${ketThuc};\n`;
}

export const CAU_LUI = "BEGIN;\nSET LOCAL lock_timeout = '5s';\nDROP TABLE IF EXISTS media_public;\nCOMMIT;\n";

// Ảnh chụp catalog — dùng cho do-truoc, kiem-sau và chạy thử (một câu, ba nơi).
export const CAU_DOC = `SELECT json_build_object(
 'bang', to_regclass('public.media_public')::text,
 'ten_trung', (SELECT coalesce(json_agg(relname ORDER BY relname), '[]') FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND relname IN ('media_public', 'media_public_pkey', 'media_public_mot_anh')),
 'vai', (SELECT json_agg(json_build_object('r', rolname, 'bypassrls', rolbypassrls) ORDER BY rolname) FROM pg_roles
   WHERE rolname IN ('anon', 'authenticated', 'service_role', 'sync_swap')),
 'cot', (SELECT coalesce(json_agg(column_name || ' ' || data_type || CASE WHEN is_nullable = 'NO' THEN ' not null' ELSE '' END
   ORDER BY ordinal_position), '[]') FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'media_public'),
 'rang_buoc', (SELECT coalesce(json_agg(conname::text ORDER BY conname), '[]') FROM pg_constraint
   WHERE conrelid = to_regclass('public.media_public')),
 'rls', (SELECT relrowsecurity FROM pg_class WHERE oid = to_regclass('public.media_public')),
 'quyen', (SELECT json_object_agg(r, p) FROM (SELECT r, string_agg(p, ',' ORDER BY p) AS p FROM unnest(ARRAY['anon','authenticated','service_role','sync_swap']) r
   CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) p
   WHERE to_regclass('public.media_public') IS NOT NULL AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r)
     AND has_table_privilege(r, 'public.media_public', p) GROUP BY r) q),
 'trigger_ddl', (SELECT coalesce(json_agg(json_build_object('ten', t.evtname, 'su_kien', t.evtevent, 'tags', t.evttags,
   'ham', t.evtfoid::regproc::text) ORDER BY t.evtname), '[]') FROM pg_event_trigger t WHERE t.evtenabled <> 'D'),
 'so_dong', (SELECT CASE WHEN to_regclass('public.media_public') IS NULL THEN NULL
   ELSE (xpath('//n/text()', query_to_xml('SELECT count(*) AS n FROM public.media_public', false, false, '')))[1]::text::int END)
) AS r`;

export const KY_VONG = {
  cot: [
    "media_key text not null", "originating_system_name text not null", "resource_record_key text not null",
    "media_order integer not null", "object_key text not null", "image_width integer not null", "image_height integer not null",
    "created_at timestamp with time zone not null",
  ],
  rang_buoc: [
    "media_public_height", "media_public_key_mo", "media_public_ma_nguon", "media_public_mot_anh", "media_public_object_key",
    "media_public_order_nonneg", "media_public_pkey", "media_public_width",
  ],
  // anon, authenticated: không quyền nào (REVOKE). service_role: theo quyền mặc định của owner postgres trên cloud.
  quyen: { service_role: "DELETE,INSERT,SELECT,UPDATE", sync_swap: "DELETE,INSERT,SELECT" },
};

/** So ảnh chụp sau áp với kỳ vọng; trả danh sách lệch (rỗng = đạt). `soDong` = số dòng mong đợi (bước 1: 0). */
export function soSau(r, { soDong = 0 } = {}) {
  const lech = [];
  if (r.bang !== "media_public") lech.push(`bảng: ${r.bang}`);
  if (JSON.stringify(r.cot) !== JSON.stringify(KY_VONG.cot)) lech.push(`cột: ${JSON.stringify(r.cot)}`);
  if (JSON.stringify(r.rang_buoc) !== JSON.stringify(KY_VONG.rang_buoc)) lech.push(`ràng buộc: ${JSON.stringify(r.rang_buoc)}`);
  const q = r.quyen ?? {};
  for (const v of ["anon", "authenticated"]) if (q[v]) lech.push(`${v} có quyền ${q[v]}`);
  for (const [v, p] of Object.entries(KY_VONG.quyen)) if (q[v] !== p) lech.push(`${v}: ${q[v] ?? "không"} ≠ ${p}`);
  if (soDong !== null && r.so_dong !== soDong) lech.push(`số dòng ${r.so_dong} ≠ ${soDong}`);
  return lech;
}

// Event trigger trên cloud được phép khi câu áp CREATE TABLE + REVOKE + GRANT chạy: chỉ chạy với CREATE/DROP EXTENSION (thẻ khai),
// hoặc là hai bộ báo PostgREST nạp lại lược đồ (mã chỉ NOTIFY pgrst — đọc mã 16/12). Trigger khác → do-truoc đỏ, gọi tên.
const TRIGGER_CHI_NOTIFY = new Set(["pgrst_ddl_watch", "pgrst_drop_watch"]);
export function triggerLa(ds = []) {
  return ds.filter((t) => !TRIGGER_CHI_NOTIFY.has(t.ham)
    && !(Array.isArray(t.tags) && t.tags.length && t.tags.every((g) => g === "CREATE EXTENSION" || g === "DROP EXTENSION")))
    .map((t) => `${t.ten} (${t.su_kien}, ${t.ham})`);
}

async function mgmt(sql, { fetchImpl = fetch } = {}) {
  const env = readFileSync(join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const res = await fetchImpl(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`mgmt ${res.status}: ${body.slice(0, 300)}`);
  return JSON.parse(body);
}
const docVoi = (gui) => async () => (await gui(`BEGIN READ ONLY;\n${CAU_DOC};\nROLLBACK;`))[0].r;

const ts = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
function ghiAnhChup(ten, r) {
  const d = join(homedir(), "onehub-backups/cloud");
  mkdirSync(d, { recursive: true });
  const p = join(d, `${ten}-${ts()}.json`);
  writeFileSync(p, JSON.stringify({ at: new Date().toISOString(), project: REF, r }, null, 2) + "\n");
  return p;
}

// ---- chạy thử trên Postgres 17 tạm ----
function psql(ten, sql, { user = "postgres", onErr = true } = {}) {
  const r = spawnSync("docker", ["exec", "-i", ten, "psql", "-U", user, "-d", "postgres", "-X", "-At", "-v", `ON_ERROR_STOP=${onErr ? 1 : 0}`],
    { input: sql, encoding: "utf8" });
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() };
}
// Dựng lại đúng phần cloud mà bước 1 chạm (số đo do-truoc 16/12): bốn vai, sync_swap BYPASSRLS, quyền mặc định của owner
// postgres trên bảng public = postgres + service_role (anon, authenticated không có).
const CAU_DUNG_CLOUD = `CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE ROLE sync_swap LOGIN BYPASSRLS;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;`;

async function chayThuDocker() {
  const ten = `pb40-chay-thu-${process.pid}`;
  const up = spawnSync("docker", ["run", "-d", "--rm", "--name", ten, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "postgres:17-alpine"], { encoding: "utf8" });
  if (up.status !== 0) throw new Error(`không dựng được container: ${up.stderr}`);
  const ket = [];
  const ghi = (ca, ok, chi) => { ket.push({ ca, ok, chi }); console.log(`${ok ? "ĐẠT" : "ĐỎ "}  ${ca}${chi ? " — " + chi : ""}`); };
  try {
    // Ảnh chính thức chạy một server tạm lúc khởi tạo rồi khởi động lại: chờ dòng «init process complete» rồi mới hỏi.
    const xong = () => /init process complete/.test(spawnSync("docker", ["logs", ten], { encoding: "utf8" }).stdout ?? "");
    for (let i = 0; i < 120 && !xong(); i++) await new Promise((r) => setTimeout(r, 500));
    for (let i = 0; i < 60 && psql(ten, "SELECT 1").code !== 0; i++) await new Promise((r) => setTimeout(r, 500));
    const v = psql(ten, "SHOW server_version").out;
    console.log(`Postgres tạm: ${v}`);
    psql(ten, CAU_DUNG_CLOUD);
    const doc = () => JSON.parse(psql(ten, CAU_DOC).out);

    const truoc = doc();
    ghi("trước: chưa có bảng, tên trống", truoc.bang === null && truoc.ten_trung.length === 0, `bang=${truoc.bang}`);

    const r1 = psql(ten, cauAp({ ketThuc: "ROLLBACK" }));
    ghi("câu áp chạy hết trong giao dịch ROLLBACK", r1.code === 0, r1.err.split("\n").filter((l) => /ERROR/.test(l)).join(" "));
    ghi("sau ROLLBACK: không để lại gì", doc().bang === null);

    const r2 = psql(ten, cauAp());
    ghi("áp thật (COMMIT)", r2.code === 0, r2.err.split("\n").filter((l) => /ERROR/.test(l)).join(" "));
    const sau = doc();
    const lech = soSau(sau);
    ghi("kiểm sau: cột, ràng buộc, quyền, 0 dòng đúng kỳ vọng", lech.length === 0, lech.join("; "));
    ghi("RLS tắt như tệp đã ký", sau.rls === false, `rls=${sau.rls}`);

    const r3 = psql(ten, cauAp());
    ghi("áp lần hai không lỗi (lặp được)", r3.code === 0 && soSau(doc()).length === 0, r3.err);

    const dong = `INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
      VALUES ('AAAAAAAAAAAAAAAAAAAAAA', 'S03', 'k1', 0, 'BBBBBBBBBBBBBBBBBBBBBB.webp', 320, 240);`;
    const sw = psql(ten, `SET ROLE sync_swap;\n${dong}\nSELECT count(*) FROM media_public;\nDELETE FROM media_public;\n`);
    ghi("sync_swap chèn, đọc, xoá được (đường tráo của sync)", sw.code === 0 && sw.out.includes("1"), sw.err);
    const an = psql(ten, "SET ROLE anon;\nSELECT count(*) FROM media_public;\n", { onErr: false });
    ghi("anon bị từ chối", /permission denied/.test(an.err), an.err.split("\n")[0]);
    const au = psql(ten, `SET ROLE authenticated;\n${dong}\n`, { onErr: false });
    ghi("authenticated không chèn được", /permission denied/.test(au.err), au.err.split("\n")[0]);
    const sai = psql(ten, dong.replace("'S03'", "'tenthat'"), { onErr: false });
    ghi("CHECK mã nguồn chặn tên nguồn thật", /media_public_ma_nguon/.test(sai.err), sai.err.split("\n")[0]);

    const l = psql(ten, CAU_LUI);
    ghi("lùi: DROP TABLE xoá sạch", l.code === 0 && doc().bang === null, l.err);
    const r4 = psql(ten, cauAp());
    ghi("áp lại sau lùi được", r4.code === 0 && soSau(doc()).length === 0, r4.err);
  } finally {
    spawnSync("docker", ["rm", "-f", ten], { encoding: "utf8" });
  }
  const do_ = ket.filter((k) => !k.ok).length;
  console.log(`\nchạy thử: ${ket.length - do_}/${ket.length} ca đạt`);
  return do_ ? 1 : 0;
}

/** Đường lệnh. `gui(sql)` = lời gọi Management API (test tiêm bản giả); `ghiAnh` = ghi ảnh chụp, trả đường tệp. */
export async function chay(argv, { gui = (sql) => mgmt(sql), ghiAnh = ghiAnhChup, log = console.log, loi: inLoi = console.error } = {}) {
  const [lenh, ...co] = argv;
  const coLoi = co.includes("--da-co-loi-manh");
  const docCloud = docVoi(gui);
  if (lenh === "do-truoc") {
    const r = await docCloud();
    log(JSON.stringify(r, null, 2));
    log(`ảnh chụp: ${ghiAnh("truoc-pb40-buoc1", r)}`);
    const la = triggerLa(r.trigger_ddl);
    log(la.length ? `trigger lạ: ${la.join("; ")}` : `event trigger: ${r.trigger_ddl?.length ?? 0}, không cái nào chạm CREATE TABLE hay GRANT`);
    return r.bang === null && r.ten_trung.length === 0 && r.vai?.some((v) => v.r === "sync_swap") && la.length === 0 ? 0 : 1;
  }
  if (lenh === "chay-thu-docker") return chayThuDocker();
  if (lenh === "kiem-sau") {
    const r = await docCloud();
    log(JSON.stringify(r, null, 2));
    const lech = soSau(r, { soDong: co.includes("--bo-qua-so-dong") ? null : 0 });
    log(lech.length ? `LỆCH: ${lech.join("; ")}` : "kiểm sau: đạt");
    return lech.length ? 1 : 0;
  }
  if (lenh === "ap" || lenh === "lui") {
    if (!coLoi) { inLoi(`từ chối: ${lenh} cần --da-co-loi-manh (lời riêng của Mạnh gõ ở phiên giữ việc PB40)`); return 2; }
    const truoc = await docCloud();
    log(`ảnh chụp trước: ${ghiAnh(`truoc-pb40-buoc1-${lenh}`, truoc)}`);
    if (lenh === "ap" && truoc.bang !== null) { inLoi("dừng: cloud đã có media_public — đo lại, không áp chồng"); return 1; }
    const la = triggerLa(truoc.trigger_ddl);
    if (lenh === "ap" && la.length) { inLoi(`dừng: trigger lạ trên cloud: ${la.join("; ")}`); return 1; }
    await gui(lenh === "ap" ? cauAp() : CAU_LUI);
    log(`${lenh}: xong — chạy kiem-sau`);
    return 0;
  }
  inLoi("dùng: do-truoc | chay-thu-docker | ap --da-co-loi-manh | kiem-sau | lui --da-co-loi-manh");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  chay(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => { console.error(e.message); process.exitCode = 1; });
}
