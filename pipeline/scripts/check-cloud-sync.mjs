// check-cloud-sync.mjs — thước của cloud-sync-atomic (_acceptance/cloud-sync-atomic).
// Mỗi lượt chạy dựng MỘT container Postgres tạm riêng (cùng image với one-invest-db, cổng ngẫu
// nhiên trên 127.0.0.1) và xoá nó khi xong — role anon/authenticated (đối tượng cấp cluster)
// không lọt sang DB local dùng chung. Từ one-invest-db chỉ ĐỌC (pg_dump). KHÔNG gọi cloud.
//
//   node scripts/check-cloud-sync.mjs <ca>
//   stage     migration 038 — quyền anon/authenticated, catalog ngoài sync_stage không đổi
//   atomic    nhát tráo nguyên tử — luồng đọc không bao giờ thấy 0 / lẫn
//   fail      lượt gãy giữ dữ liệu cũ, staging được dọn
//   fidelity  cloud khớp local (md5, ngày), lệch schema vẫn chạy
//   keep      saved_markets giữ nguyên, chặn tụt
//   pii       payload không mang cột loại
//   overlap   hai lượt chồng nhau
//   allow     cột cho phép, chuẩn hoá seller_ref, soát tên nguồn
//   anon      leak gate kiểm quyền đọc công khai anon/authenticated (leak-gate-kiem-anon, AU1)
//   pii-cot   leak gate đỏ khi bảng người bán ở cloud có cột ngoài CLOUD_ALLOW / bảng tầng A có dòng (NT2)
//   so-ghep   nhãn số chưa xác minh từ view 070 lên cloud, thiếu cột vẫn chạy, field_provenance không tới (so-ghep-s06-nhan-danh-ba E6)
//   (anon --nua 1|2: nửa đầu tới hết loại quan hệ, nửa sau từ đường cấp quyền; không cờ thì chạy trọn)
//   sellers-view  nguồn sau 060/059 dựng được DB mô phỏng; sellers là bảng ở hai phía, sync đổ đủ dòng (check-cloud-sync-sellers-view)
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import v8 from "node:v8";
import pg from "pg";
import { dungTen, dungTuDau, taoDoGoi, xetOHaiVe } from "../lib/check-cloud-sync-chia.mjs";
import { cauCoHan, FK_BO, kemThongKe, khoaCloud, moKhoiTrao, QUAN_HE_DOC_THEM, tachCauTrao, TRIGGER_059, TRIGGER_BO } from "../lib/check-cloud-sync-khai.mjs";

// Ca overlap giữ hai lượt đẩy trong một tiến trình, đỉnh 8,2 GB (đo 27/12); trần mặc định của Node khoảng 4 GB. Lời gọi không khai trần thì
// tự chạy lại chính mình với trần 12 GB, để mọi khoá lệnh cũ dùng tiếp được.
const TRAN_MB = 12288;
if (process.argv[2] !== "__child" && v8.getHeapStatistics().heap_size_limit < TRAN_MB * 0.9e6) {
  const con = spawn(process.execPath, [`--max-old-space-size=${TRAN_MB}`, ...process.argv.slice(1)], { stdio: "inherit" });
  for (const th of ["SIGTERM", "SIGINT"]) process.on(th, () => con.kill(th));
  process.exit(await new Promise((xong) => con.on("exit", (ma, th) => xong(ma ?? (th ? 143 : 1)))));
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PIPE = path.join(HERE, "..");
const ROOT = path.join(PIPE, "..");
const MIGRATION = path.join(ROOT, "db/migrations/038_sync_stage.sql");
const LOCK_037 = path.join(ROOT, "db/migrations/037_lock_anon_enable_rls.sql");
const POSTGIS_RELS = ["spatial_ref_sys", "geometry_columns", "geography_columns"];
const CT_SRC = process.env.CLOUD_SYNC_SRC_CT ?? "one-invest-db"; // nguồn dữ liệu — chỉ đọc
// Lệnh gộp đặt: nhãn lượt để nó dọn đúng container của lượt mình; nguồn dữ liệu gieo tay thì bảng Người 0 dòng không phải lỗi.
const LUOT = process.env.CCS_LUOT ?? null;
const NGUON_GIEO = process.env.CCS_NGUON_GIEO === "1";
// Bản phá của lệnh gộp (--rang atomic): "tach-cau-cu" trả hàm tách câu về trước HT107; "khoi-khong-chen" bỏ mọi câu chèn khỏi khối tráo.
const PHA = process.env.CCS_PHA ?? null;
const IMAGE = "kartoza/postgis:17-3.5";
let CT = null; // container tạm của lượt này
let PORT = null;
// Chuỗi kết nối DB local dùng chung (đúng dạng đã có trong sync-cloud.mjs); DB tạm thay tên cuối.
const LOCAL_URL = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const urlOf = (db) => LOCAL_URL.replace(/:5433\/oneinvest$/, `:${PORT}/${db}`);

function startTemp(tag) {
  const name = `acc-cloudsync-${tag}-${process.pid}`;
  execFileSync("docker", ["run", "-d", "--rm", "--name", name, ...(LUOT ? ["--label", `ccs-luot=${LUOT}`] : []), "-e", "POSTGRES_USER=oneinvest", "-e", "POSTGRES_PASS=oneinvest",
    "-e", "POSTGRES_DB=oneinvest", "-e", "ALLOW_IP_RANGE=0.0.0.0/0", "-p", "127.0.0.1::5432", IMAGE], { stdio: "pipe" });
  CT = name;
  PORT = execFileSync("docker", ["port", name, "5432/tcp"], { encoding: "utf8" }).trim().split("\n")[0].split(":").pop();
  // image kartoza khởi động postgres, dừng, rồi khởi động lại khi dựng xong — đòi 5 lần
  // liên tiếp (cách nhau 1s) mới coi là sẵn sàng.
  let ok = 0;
  for (let i = 0; i < 240; i++) {
    try {
      psql("oneinvest", "SELECT 1;");
      if (++ok >= 5) {
        // container dùng một lần: không cần bền đĩa, tắt để chép dữ liệu nhanh hơn
        for (const k of ["fsync", "synchronous_commit", "full_page_writes"]) psql("oneinvest", `ALTER SYSTEM SET ${k} = off;`);
        // Hai lượt đẩy chung một tiến trình: lượt này che tên, băm cả phút không nhả vòng lặp thì kết nối đang mở của lượt kia quá 60 giây
        // đăng nhập và bị Postgres đóng («Connection terminated unexpectedly», thử riêng 27/12 ra đúng câu ấy). Lượt thật mỗi lượt một tiến trình.
        psql("oneinvest", "ALTER SYSTEM SET authentication_timeout = '600s';");
        psql("oneinvest", "SELECT pg_reload_conf();");
        return;
      }
    } catch {
      ok = 0;
    }
    execFileSync("sleep", ["1"]);
  }
  throw new Error(`container tạm ${name} không sẵn sàng sau 180s`);
}
/** Ca đỏ thì in dấu vết của cụm thử trước khi xoá: hết bộ nhớ, tiến trình Postgres bị giết, kết nối quá hạn đăng nhập. Chỉ in số đếm. */
function dauVetCum() {
  try {
    const tt = execFileSync("docker", ["inspect", "-f", "chạy {{.State.Running}}, mã thoát {{.State.ExitCode}}, hết bộ nhớ {{.State.OOMKilled}}", CT], { encoding: "utf8" }).trim();
    const nk = execFileSync("bash", ["-c", `{ docker logs "$1" 2>&1; docker exec "$1" bash -c 'cat $(find / -name "*.log" -path "*postgres*" -size -50M 2>/dev/null) /dev/null'; docker exec "$1" bash -c 'grep -h "^oom_kill " /sys/fs/cgroup/memory.events 2>/dev/null; true'; } 2>/dev/null || true`, "_", CT], { encoding: "utf8", maxBuffer: 1 << 28 });
    const dem = (m) => (nk.match(m) ?? []).length;
    note(`cụm thử lúc ca đỏ: ${tt}; tiến trình Postgres bị giết ${dem(/terminated by signal/g)}, dựng lại sau sự cố ${dem(/reinitializing|automatic recovery in progress/g)}, quá hạn đăng nhập ${dem(/authentication timeout|canceling authentication/g)}, oom_kill ${nk.match(/^oom_kill (\d+)/m)?.[1] ?? "không đọc được"}`);
  } catch (e) {
    note(`không đọc được dấu vết cụm thử: ${String(e.message).split("\n")[0].slice(0, 160)}`);
  }
}
function stopTemp() {
  if (!CT) return;
  if (FAILED) dauVetCum();
  try {
    execFileSync("docker", ["rm", "-f", CT], { stdio: "pipe" });
  } catch (e) {
    console.log(`note: không xoá được container ${CT}: ${e.message}`);
  }
  CT = null;
}
const PREFIX = "acc_cloudsync_";

let FAILED = false;
export const pass = (m) => console.log(`PASS ${m}`);
export const fail = (m) => {
  console.log(`FAIL ${m}`);
  FAILED = true;
};
const note = (m) => console.log(`note: ${m}`);

function psql(db, sql) {
  return execFileSync(
    "docker",
    ["exec", "-i", "-e", "PGPASSWORD=oneinvest", CT, "psql", "-U", "oneinvest", "-h", "localhost", "-d", db, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
    { input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] },
  );
}

const created = new Set();
/** `goc`: chép nguyên DB ấy của lượt; lúc chép không kết nối nào được đang mở vào nó. */
export function makeDb(name, goc = null) {
  const full = PREFIX + name;
  psql("oneinvest", `DROP DATABASE IF EXISTS ${full};\nCREATE DATABASE ${full}${goc ? ` TEMPLATE ${goc} STRATEGY file_copy` : ""};`);
  created.add(full);
  return full;
}
export function dropDb(full) {
  psql("oneinvest", `DROP DATABASE IF EXISTS ${full} WITH (FORCE);`);
  created.delete(full);
}
export async function client(db, opts = {}) {
  const c = new pg.Client({ connectionString: urlOf(db), ...opts });
  await c.connect();
  return c;
}

// Bảng FILL đọc từ sync-cloud.mjs (import không chạy main — khối realpath).
const sync = await import(pathToFileURL(path.join(PIPE, "sync-cloud.mjs")).href);
const FILL = sync.FILL;

// DB nguồn để dump (mặc định DB local dùng chung). CLOUD_SYNC_SRC_DB cho phép chạy thước trên một bản sao trong cùng
// container (vd bản sao đã áp 044 trước khi DB thật áp) — vẫn chỉ ĐỌC.
const SRC_DB = process.env.CLOUD_SYNC_SRC_DB ?? "oneinvest";

// PL14 (044): ở local, sale_offers/listings là VIEW sống trên bảng bản ghi. pg_dump -t <view> chỉ ra câu CREATE VIEW,
// nên thước dump bảng bản ghi rồi vẽ lại hình cũ trong DB mô phỏng (veHinhCu). Rỗng khi nguồn chưa áp 044.
function bangBanGhi() {
  const out = execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "psql", "-U", "oneinvest", "-h", "localhost",
    "-d", SRC_DB, "-At", "-c", "SELECT relkind FROM pg_class WHERE oid = to_regclass('public.sale_offers')"], { encoding: "utf8" }).trim();
  return out === "v" ? { sale_offers: "sale_offer_records", listings: "listing_records" } : {};
}
const BAN_GHI = bangBanGhi();

// SD3 (060): ở local, sellers là VIEW trên bí danh `sdt` + bản ghi tin; pg_dump -t sellers chỉ ra câu CREATE VIEW đọc
// registry_aliases/sale_offer_records mà thước không dump — psql ON_ERROR_STOP chết, cả thước gãy (đo 31/10). Cloud vẫn giữ
// sellers là BẢNG (sellers-view-len-cloud). Nên thước bỏ sellers khỏi dump và dựng bảng bằng câu CREATE TABLE nguyên văn
// của 022; DB local mô phỏng nạp thêm dòng của view (COPY), DB cloud mô phỏng để rỗng như mọi bảng FILL. Rỗng khi nguồn
// chưa áp 060 (sellers còn là bảng → dump như cũ).
const SELLERS_COT = ["phone_hash", "name", "sources", "n_ads", "first_seen", "last_seen", "flags"];
function sellersLaView() {
  const out = execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "psql", "-U", "oneinvest", "-h", "localhost",
    "-d", SRC_DB, "-At", "-c", "SELECT relkind FROM pg_class WHERE oid = to_regclass('public.sellers')"], { encoding: "utf8" }).trim();
  return out === "v";
}
const SELLERS_VIEW = sellersLaView();
const DDL_SELLERS_022 = readFileSync(path.join(ROOT, "db/migrations/022_chotot_source.sql"), "utf8")
  .match(/CREATE TABLE IF NOT EXISTS sellers \([\s\S]*?\n\);/)?.[0];
if (!DDL_SELLERS_022) throw new Error("không rút được CREATE TABLE sellers từ 022");

/** Dựng public.sellers thành bảng theo 022 trong DB mô phỏng; `data` → chép dòng view sellers của nguồn (chỉ đọc nguồn). */
function veSellersBang(db, { data }) {
  if (!SELLERS_VIEW) return;
  psql(db, DDL_SELLERS_022);
  if (!data) return;
  const dong = execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "psql", "-U", "oneinvest", "-h", "localhost",
    "-d", SRC_DB, "-X", "-q", "-v", "ON_ERROR_STOP=1", "-c", `COPY (SELECT ${SELLERS_COT.join(", ")} FROM public.sellers) TO STDOUT`],
    { encoding: "utf8", maxBuffer: 1 << 30 });
  psql(db, `COPY public.sellers (${SELLERS_COT.join(", ")}) FROM STDIN;\n${dong}\\.\n`);
}

// Bảng FILL nay là VIEW ở nguồn: bản dump bỏ chúng, DB mô phỏng dựng thành bảng cùng cột (cloud giữ chúng là bảng).
const nguonSql = (sql) => execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "psql", "-U", "oneinvest", "-h", "localhost",
  "-d", SRC_DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-c", sql], { encoding: "utf8", maxBuffer: 1 << 30 });
const VIEW_FILL = nguonSql(`SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind IN ('v','m')
  AND relname = ANY(ARRAY[${FILL.map((t) => `'${t}'`).join(",")}]) ORDER BY 1`).trim().split("\n").filter((t) => t && !BAN_GHI[t] && t !== "sellers");
// Khoá chính trên cloud của bảng dựng từ view: đọc từ chính tệp lệnh cloud đã khai, không chép tay.
const KHOA_CLOUD = khoaCloud(ROOT);
function veViewBang(db, { data }) {
  for (const t of VIEW_FILL) {
    const cot = nguonSql(`SELECT quote_ident(attname) || '|' || format_type(atttypid, atttypmod) FROM pg_attribute
      WHERE attrelid = 'public.${t}'::regclass AND attnum > 0 AND NOT attisdropped ORDER BY attnum`).trim().split("\n").map((d) => d.split("|"));
    const khoa = data ? sync.KHOA_VIEW[t] : KHOA_CLOUD[t];
    if (!data && !khoa) throw new Error(`bảng ${t} chưa có khoá chính trong docs/ops/cloud-schema-catchup-*.sql`);
    psql(db, `CREATE TABLE public.${t} (${cot.map((c) => c.join(" ")).join(", ")}${khoa ? `, PRIMARY KEY (${khoa.join(", ")})` : ""});`);
    if (!data) continue;
    const ten = cot.map(([c]) => c).join(", ");
    psql(db, `COPY public.${t} (${ten}) FROM STDIN;\n${nguonSql(`COPY (SELECT ${ten} FROM public.${t}) TO STDOUT`)}\\.\n`);
  }
}

// Trigger, khoá ngoại ra ngoài đã bỏ khỏi bản dump — ca sellers-view so với danh sách khai (lib/check-cloud-sync-khai.mjs). Ca khác vẫn dựng
// được khi nguồn có thêm trigger, view hay khoá ngoại: một chỗ lệch chỉ làm đỏ một ca, có tên.
const triggerDaBo = [];
const fkDaBo = [];
function thamSoDump(tables, them) {
  const args = ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "pg_dump", "-U", "oneinvest", "-h", "localhost", "-d", SRC_DB, "--no-owner", "--no-acl", ...them];
  for (const t of tables) if (!(SELLERS_VIEW && t === "sellers") && !VIEW_FILL.includes(t)) args.push("-t", `public.${BAN_GHI[t] ?? t}`);
  return args;
}
/** Nạp trọn bảng vào DB mô phỏng: lược đồ qua chuỗi (còn lọc trigger, khoá ngoại), dữ liệu chảy thẳng từ pg_dump sang psql.
 * Dữ liệu qua một chuỗi thì vỡ trần 512 MB của Node (đo 27/12). Thứ tự như pg_dump: trước dữ liệu, dữ liệu, sau dữ liệu. */
function napDump(db, tables) {
  psql(db, dump(tables, { schemaOnly: true, muc: "pre-data" }));
  const a = thamSoDump(tables, ["--section=data"]);
  const b = ["exec", "-i", "-e", "PGPASSWORD=oneinvest", CT, "psql", "-U", "oneinvest", "-h", "localhost", "-d", db, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"];
  execFileSync("bash", ["-c", 'set -o pipefail; n=$1; shift; docker "${@:1:n}" | docker "${@:n+1}" >/dev/null', "_", String(a.length), ...a, ...b], { stdio: ["ignore", "pipe", "pipe"] });
  psql(db, dump(tables, { schemaOnly: true, muc: "post-data" }));
}
function dump(tables, { schemaOnly, giuTrigger = false, muc = null }) {
  if (!schemaOnly) throw new Error("dữ liệu đi qua napDump, không qua chuỗi");
  const args = thamSoDump(tables, muc ? [`--section=${muc}`] : ["-s"]);
  // 059: trigger lịch sử trên sale_offer_records gọi hàm public.history_*() mà pg_dump -t không kèm — DB mô phỏng chỉ
  // cần hình bảng + dữ liệu, nên bỏ câu CREATE TRIGGER (một dòng mỗi câu trong đầu ra pg_dump).
  const ra = execFileSync("docker", args, { encoding: "utf8", maxBuffer: 1 << 30 });
  if (giuTrigger) return ra;
  const co = new Set(tables.map((t) => BAN_GHI[t] ?? t).filter((t) => !VIEW_FILL.includes(t)));
  return ra
    .replace(/^CREATE (?:CONSTRAINT )?TRIGGER (\S+) .* ON public\.(\S+) .*;$/gm, (_, ten, bang) => (triggerDaBo.push(`${bang}.${ten}`), ""))
    .replace(/^ALTER TABLE ONLY public\.(\S+)\n {4}ADD CONSTRAINT \S+ FOREIGN KEY \(([^)]*)\) REFERENCES public\.([a-z0-9_]+)\(.*;$/gm, (m, bang, cot, dich) => {
      if (co.has(dich)) return m;
      fkDaBo.push(`${bang}.${cot} -> ${dich}`);
      return "";
    });
}

/** Vẽ lại hình trước 044 trong DB mô phỏng: bảng bản ghi đổi tên về sale_offers/listings, bỏ bốn cột 044 (cột ở lại
 * máy, cloud không có — đo 26/10, docs/ops/cloud-schema-catchup-2026-10-26-044.sql). `cloud`: khoá ngoại như cloud thật
 * (nights/listing_stats → listings CASCADE; property_offers không khoá ngoại). Không làm gì khi nguồn chưa áp 044. */
function veHinhCu(db, { cloud }) {
  if (!Object.keys(BAN_GHI).length) return;
  psql(db, `ALTER TABLE public.sale_offer_records RENAME TO sale_offers;
    ALTER TABLE public.listing_records RENAME TO listings;
    ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS superseded_by, DROP COLUMN IF EXISTS retired_at,
      DROP COLUMN IF EXISTS retired_reason, DROP COLUMN IF EXISTS originating_system_key;
    ALTER TABLE public.listings DROP COLUMN IF EXISTS retired_at, DROP COLUMN IF EXISTS retired_reason,
      DROP COLUMN IF EXISTS originating_system_key;`);
  if (!cloud) return;
  psql(db, `ALTER TABLE public.nights DROP CONSTRAINT IF EXISTS nights_listing_id_fkey,
      ADD CONSTRAINT nights_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;
    ALTER TABLE public.listing_stats DROP CONSTRAINT IF EXISTS listing_stats_listing_id_fkey,
      ADD CONSTRAINT listing_stats_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;
    ALTER TABLE public.property_offers DROP CONSTRAINT IF EXISTS property_offers_offer_id_fkey;`);
}

/** Bảng của DB local mô phỏng: FILL cộng các bảng sync-cloud đọc thêm ở máy thu. */
const BANG_LOCAL = [...FILL, ...QUAN_HE_DOC_THEM];
/** DB «local mô phỏng»: bảng FILL + source_registry chép nguyên từ local (được sửa thoải mái). */
export function buildLocalSim(name = "local") {
  const db = makeDb(name);
  psql(db, "CREATE EXTENSION IF NOT EXISTS postgis;");
  napDump(db, BANG_LOCAL);
  veHinhCu(db, { cloud: false });
  veSellersBang(db, { data: true });
  veViewBang(db, { data: true });
  return db;
}

/** DB «cloud mô phỏng»: schema FILL theo tên cloud (RENAME), bảng người bán chỉ mang cột trong CLOUD_ALLOW,
 * thêm users/saved_markets (FK ON DELETE CASCADE như 002_auth), role anon/authenticated +
 * default ACL như Supabase (đo 23/10: pg_default_acl cấp arwdDxtm cho anon/authenticated),
 * hai view ruler, rồi áp migration 038 (trừ khi migrate=false). `lock` (mặc định) áp thêm 037 — cloud như prod
 * sau khi Mạnh áp — rồi cấp SELECT ba quan hệ PostGIS cho anon (Known limit của 037 trên prod). Ca chỉ đo 038
 * cần default ACL trước 037 thì truyền lock:false. */
export function buildCloudSim(name = "cloud", { roles = true, defaultAcl = true, migrate = true, migration = MIGRATION, lock = true } = {}) {
  const db = makeDb(name);
  psql(db, "CREATE EXTENSION IF NOT EXISTS postgis;");
  if (roles) {
    psql(db, `DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
    END $$;`);
    if (defaultAcl) {
      psql(db, `ALTER DEFAULT PRIVILEGES GRANT ALL ON TABLES TO anon, authenticated;
        ALTER DEFAULT PRIVILEGES GRANT ALL ON SCHEMAS TO anon, authenticated;
        GRANT USAGE ON SCHEMA public TO anon, authenticated;`);
    }
  }
  let ddl = dump(FILL, { schemaOnly: true });
  // chỉ đổi TÊN BẢNG như cloud thật (cột airdna_id… giữ nguyên tên, đo 23/10)
  ddl = ddl.replace(/\bairdna_(markets|scores|market_metrics|sub_monthly|future_daily|listings|submarket_metrics)\b/g, "ref_calib_$1");
  psql(db, ddl);
  veHinhCu(db, { cloud: true });
  veSellersBang(db, { data: false });
  veViewBang(db, { data: false });
  // bảng người bán trên cloud chỉ mang cột trong CLOUD_ALLOW (trạng thái đích NT2 — leak gate đỏ khi có cột khác)
  const extra = psql(db, `SELECT format('ALTER TABLE public.%I DROP COLUMN %I;', table_name, column_name)
    FROM information_schema.columns WHERE table_schema = 'public' AND (${Object.entries(sync.CLOUD_ALLOW)
      .map(([t, cols]) => `(table_name = '${t}' AND column_name <> ALL(ARRAY[${cols.map((c) => `'${c}'`).join(",")}]))`).join(" OR ")});`);
  if (extra.trim()) psql(db, extra);
  psql(db, `CREATE TABLE users (id bigserial PRIMARY KEY, email text);
    CREATE TABLE saved_markets (user_id bigint REFERENCES users(id) ON DELETE CASCADE,
      area_id text REFERENCES areas(id) ON DELETE CASCADE, PRIMARY KEY (user_id, area_id));`);
  const views = readFileSync(path.join(ROOT, "db/migrations/034_ruler_p2_views.sql"), "utf8");
  psql(db, views);
  if (migrate) psql(db, readFileSync(migration, "utf8"));
  if (lock && roles) {
    psql(db, readFileSync(LOCK_037, "utf8"));
    psql(db, `GRANT SELECT ON ${POSTGIS_RELS.map((r) => `public.${r}`).join(", ")} TO anon;`);
  }
  return db;
}

async function cleanup() {
  created.clear();
  stopTemp();
}
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => (stopTemp(), process.exit(130)));

// ─── ca stage (AC-6 / E6) ────────────────────────────────────────────────
const CATALOG_SQL = `SELECT n.nspname || '.' || c.relname || ':' || c.relkind::text || ':' || coalesce(c.relacl::text, '')
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname NOT IN ('pg_catalog','information_schema','sync_stage','pg_toast')
  UNION ALL SELECT 'schema:' || nspname || ':' || coalesce(nspacl::text, '') FROM pg_namespace WHERE nspname <> 'sync_stage'
  ORDER BY 1`;

async function privs(db) {
  const c = await client(db);
  try {
    const { rows } = await c.query(`SELECT r.rolname,
        has_schema_privilege(r.rolname, 'sync_stage', 'USAGE') AS usage,
        has_table_privilege(r.rolname, 'sync_stage.rows', 'SELECT') AS sel_rows,
        has_table_privilege(r.rolname, 'sync_stage.swaps', 'SELECT') AS sel_swaps
      FROM pg_roles r WHERE r.rolname IN ('anon','authenticated') ORDER BY 1`);
    return rows;
  } finally {
    await c.end();
  }
}

async function caseStage() {
  // DB KHÔNG có role anon/authenticated — chạy TRƯỚC mọi bước tạo role trong container tạm
  const bare = makeDb("stage_bare");
  const pre = psql(bare, "SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated');").trim();
  if (pre === "0") pass("tiền điều kiện: container tạm chưa có role anon/authenticated");
  else fail(`tiền điều kiện sai: đã có ${pre} role anon/authenticated trước ca «không role»`);
  for (const i of [1, 2]) {
    try {
      psql(bare, readFileSync(MIGRATION, "utf8"));
      pass(`migration 038 lần ${i} exit 0 (DB không có anon/authenticated)`);
    } catch (e) {
      fail(`migration 038 lần ${i} lỗi trên DB không role: ${e.stderr || e.message}`);
    }
  }
  dropDb(bare);

  // DB có role + default ACL như cloud
  const db = buildCloudSim("stage", { migrate: false, lock: false });
  const before = psql(db, CATALOG_SQL);
  for (const i of [1, 2]) {
    try {
      psql(db, readFileSync(MIGRATION, "utf8"));
      pass(`migration 038 lần ${i} exit 0 (DB có anon/authenticated + default ACL)`);
    } catch (e) {
      fail(`migration 038 lần ${i} lỗi: ${e.stderr || e.message}`);
    }
  }
  const after = psql(db, CATALOG_SQL);
  if (before === after) pass("catalog ngoài sync_stage (quan hệ, schema, ACL) trước = sau");
  else fail("migration đổi catalog ngoài sync_stage");
  // đối chứng của phép so catalog: một thay đổi ngoài sync_stage phải bị thấy
  psql(db, "CREATE TABLE public.zz_catalog_probe (x int);");
  const probe = psql(db, CATALOG_SQL);
  psql(db, "DROP TABLE public.zz_catalog_probe;");
  if (probe !== after) pass("đối chứng: một bảng mới ngoài sync_stage làm catalog khác — phép so có răng");
  else fail("phép so catalog không thấy một bảng mới ngoài sync_stage");
  const p = await privs(db);
  if (p.length !== 2) fail(`thiếu role trong DB mô phỏng: ${JSON.stringify(p)}`);
  for (const r of p) {
    if (!r.usage && !r.sel_rows && !r.sel_swaps) pass(`${r.rolname} không USAGE sync_stage, không SELECT rows/swaps`);
    else fail(`${r.rolname} có quyền trên sync_stage: ${JSON.stringify(r)}`);
  }
  // đối chứng dương: role chủ ghi được
  const c = await client(db);
  try {
    await c.query(`INSERT INTO sync_stage.rows (run_id, tbl, payload) VALUES ('probe', 't', '{}')`);
    await c.query(`DELETE FROM sync_stage.rows WHERE run_id = 'probe'`);
    pass("đối chứng dương: role chủ ghi được sync_stage.rows");
  } catch (e) {
    fail(`role chủ không ghi được sync_stage.rows: ${e.message}`);
  } finally {
    await c.end();
  }
  dropDb(db);

  // chiều đỏ: bỏ mọi câu REVOKE → anon đọc được
  const dir = mkdtempSync(path.join(tmpdir(), "cloudsync-acl-"));
  try {
    const src = readFileSync(MIGRATION, "utf8");
    const mutated = src
      .split("\n")
      .filter((l) => !/\bREVOKE\b/i.test(l))
      .join("\n");
    if (mutated === src) {
      fail("không cấy được đột biến — migration không có câu REVOKE nào");
    } else {
      const mp = path.join(dir, "038_mut.sql");
      writeFileSync(mp, mutated);
      const red = buildCloudSim("stage_red", { migration: mp, lock: false });
      const rp = await privs(red);
      if (rp.some((r) => r.sel_rows)) pass("ĐỎ-ĐÚNG acl: bỏ REVOKE thì anon/authenticated SELECT được sync_stage.rows");
      else fail("thước không bắt được migration thiếu REVOKE (anon vẫn không đọc được dù đã bỏ REVOKE)");
      dropDb(red);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ─── hạ tầng chung cho các ca sync ───────────────────────────────────────
const CLOUD = FILL.map(sync.RENAME);
const VIEWS = ["v_ruler_p2", "v_ruler_p2_area"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isDdl = (sql) => /^\s*(CREATE|ALTER|DROP|TRUNCATE)\b/im.test(sql);

/** exec giống Management API: MỘT kết nối mỗi lời gọi (lỗi giữa giao dịch → đóng kết nối =
 * rollback), trả dòng của câu cuối có dòng. `hook(sql)` chạy trước mỗi lời gọi (ném = lỗi). */
export function cloudExec(db, { log, hook } = {}) {
  return async (sql) => {
    log?.push(sql);
    if (hook) await hook(sql);
    const c = await client(db);
    try {
      const res = await c.query(sql);
      const list = Array.isArray(res) ? res : [res];
      const last = [...list].reverse().find((r) => r.rows?.length) ?? list[list.length - 1];
      return last?.rows ?? [];
    } finally {
      await c.end().catch(() => {});
    }
  };
}

const dongNguoi = Object.fromEntries(sync.BANG_NGUOI.map((t) => [t, 0]));
let soLuotXong = 0;
let nghe = null; // { gui, nhatKy }: ca nào cần soát câu gửi và nhật ký của lượt mặc định thì đặt
async function runSync(localDb, cloudDb, opts = {}) {
  const local = await client(localDb, { types: opts.rawTypes ? undefined : sync.localTypes });
  try {
    const kq = await (opts.mod ?? sync).syncOnce({ local, exec: opts.exec ?? cloudExec(cloudDb, { log: nghe?.gui }), log: opts.log ?? ((m) => nghe?.nhatKy.push(m)), batNguoi: true, ...opts.sync });
    soLuotXong++;
    for (const t of sync.BANG_NGUOI) dongNguoi[t] = Math.max(dongNguoi[t], kq.counts[t] ?? 0);
    return kq;
  } finally {
    await local.end();
  }
}

async function md5Map(db) {
  const c = await client(db);
  try {
    const out = {};
    for (const t of [...CLOUD, "saved_markets"]) {
      const { rows } = await c.query(
        `SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM ${t} x`,
      );
      out[t] = `${rows[0].n}:${rows[0].h}`;
    }
    return out;
  } finally {
    await c.end();
  }
}
const choToi = async (dat, tranGiay) => {
  const han = Date.now() + tranGiay * 1000;
  while (!(await dat())) { if (Date.now() > han) return false; await sleep(100); }
  return true;
};
const sameMap = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);

async function stagingCount(db, runId) {
  const c = await client(db);
  try {
    const { rows } = await c.query(
      runId ? "SELECT count(*)::int AS n FROM sync_stage.rows WHERE run_id = $1" : "SELECT count(*)::int AS n FROM sync_stage.rows",
      runId ? [runId] : [],
    );
    return rows[0].n;
  } finally {
    await c.end();
  }
}

async function countsOf(db) {
  const c = await client(db);
  try {
    const sql = [...CLOUD, ...VIEWS].map((t) => `SELECT '${t}' AS t, count(*)::int AS n FROM ${t}`).join(" UNION ALL ");
    const { rows } = await c.query(sql);
    return Object.fromEntries(rows.map((r) => [r.t, r.n]));
  } finally {
    await c.end();
  }
}

/** Một lần đếm thường dưới vài giây; hạn 300 giây bằng hạn mỗi câu của lượt đẩy thật. */
const HAN_DOC_GIAY = 300;
/** Luồng đọc: mỗi `everyMs` một snapshot REPEATABLE READ đếm mọi bảng + view; gắn pha
 * «tráo-mở» khi có phiên đang giữ khoá advisory của lượt tráo. */
function startReader(db, everyMs = 50) {
  const reads = [];
  let stop = false;
  const done = (async () => {
    const c = await client(db);
    const sql = [...CLOUD, ...VIEWS].map((t) => `SELECT '${t}' AS t, count(*)::int AS n FROM ${t}`).join(" UNION ALL ");
    try {
      while (!stop) {
        await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const { rows: lk } = await c.query(
          `SELECT EXISTS (SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND objid = ${sync.ADVISORY_KEY} AND granted
            AND database = (SELECT oid FROM pg_database WHERE datname = current_database())) AS open`,
        );
        const { rows } = await cauCoHan(c, sql, HAN_DOC_GIAY, "câu đếm của luồng đọc");
        await c.query("COMMIT");
        reads.push({ open: lk[0].open, counts: Object.fromEntries(rows.map((r) => [r.t, r.n])) });
        await sleep(everyMs);
      }
    } finally {
      await c.end();
    }
  })();
  done.catch(() => {}); // luồng đọc gãy giữa lượt đẩy thì lỗi ra ở stop(), không làm sập cả tiến trình
  return { reads, stop: async () => ((stop = true), await done) };
}

/** Xếp một lần đọc: old / new / zero / mixed so với hai trạng thái đã biết. */
function classify(read, oldC, newC) {
  let o = 0;
  let n = 0;
  for (const t of Object.keys(oldC)) {
    const v = read.counts[t];
    if (v === 0 && (oldC[t] > 0 || newC[t] > 0)) return "zero";
    if (oldC[t] === newC[t]) continue;
    if (v === oldC[t]) o++;
    else if (v === newC[t]) n++;
    else return "mixed";
  }
  if (o && n) return "mixed";
  return n ? "new" : "old";
}

/** Tách SQL tráo thành câu cấp cao nhất (câu bắt đầu ở cột 0; thân DO thụt lề). */
const splitSwap = (sql) => {
  if (PHA === "tach-cau-cu") return tachCauTrao(sql);
  const s = PHA === "khoi-khong-chen" ? sql.replace(/^  INSERT INTO public\.[^;]*;\n/gm, "") : sql;
  return tachCauTrao(s).flatMap((x) => (x.startsWith("DO $chk$") ? moKhoiTrao(x) : [x]));
};

/** exec giả lập bộ nạp KIỂU CŨ: gặp SQL tráo thì TRUNCATE … CASCADE rồi INSERT từng bảng
 * có nghỉ (đúng hình dạng cửa sổ trống của sync-cloud cũ). */
function legacyExec(db) {
  const base = cloudExec(db);
  return async (sql, opts) => {
    if (!sql.startsWith("BEGIN;")) return base(sql, opts);
    await base(`TRUNCATE ${CLOUD.join(", ")} RESTART IDENTITY CASCADE`);
    for (const st of splitSwap(sql)) {
      if (!st.startsWith("INSERT INTO public.")) continue;
      await base(kemThongKe(st));
      await base("SELECT pg_sleep(0.3)");
    }
    return [];
  };
}

/** exec giả lập tráo KHÔNG nguyên tử: chính các câu của SQL tráo, mỗi câu tự COMMIT. */
function splitExec(db) {
  const base = cloudExec(db);
  return async (sql, opts) => {
    if (!sql.startsWith("BEGIN;")) return base(sql, opts);
    for (const st of splitSwap(sql)) {
      if (st === "BEGIN;" || st === "COMMIT;" || st.startsWith("SET LOCAL") || st.startsWith("SELECT pg_advisory")) continue;
      await base(kemThongKe(st));
    }
    return [];
  };
}

async function q1(db, sql, params) {
  const c = await client(db);
  try {
    return (await c.query(sql, params)).rows;
  } finally {
    await c.end();
  }
}

/** Làm lượt cũ khác lượt mới ở mọi bảng có ≥2 dòng: xoá một dòng mỗi bảng trên cloud
 * (bỏ qua FK bằng session_replication_role — trạng thái cũ chỉ để so số). */
async function makeOldDiffer(cloudDb) {
  const c = await client(cloudDb);
  try {
    await c.query("SET session_replication_role = replica");
    for (const t of CLOUD) {
      await c.query(`DELETE FROM ${t} WHERE ctid = (SELECT ctid FROM ${t} LIMIT 1) AND (SELECT count(*) FROM ${t}) >= 2`);
    }
    // view ruler đổi theo: bỏ ~30% property_offers
    await c.query("DELETE FROM property_offers WHERE ctid IN (SELECT ctid FROM property_offers TABLESAMPLE BERNOULLI (30))");
  } finally {
    await c.end();
  }
}

// ─── ca atomic (AC-1 / E1) ───────────────────────────────────────────────
async function phaseTable(reads, oldC, newC) {
  const tbl = {};
  for (const r of reads) {
    const k = `${r.open ? "tráo-mở" : "ngoài"}×${classify(r, oldC, newC)}`;
    tbl[k] = (tbl[k] ?? 0) + 1;
  }
  return tbl;
}

/** Lượt đẩy thật dưới luồng đọc: không lần đọc nào thấy bảng rỗng hay lẫn cũ, mới. */
async function doLuotThat(L, C, oldC, newC) {
  const rd = startReader(C);
  await runSync(L, C, { sync: { swapPause: 2 } });
  // Lần đọc đang dở lúc tráo xong vẫn thấy bản cũ (REPEATABLE READ): chờ hết một lần đọc BẮT ĐẦU sau lượt đẩy.
  const daDoc = rd.reads.length;
  await choToi(() => rd.reads.length >= daDoc + 2, 180);
  await rd.stop();
  const tbl = await phaseTable(rd.reads, oldC, newC);
  console.log(`  bảng đọc (pha × trạng thái): ${JSON.stringify(tbl)}`);
  const openOld = tbl["tráo-mở×old"] ?? 0;
  const bad = rd.reads.filter((r) => ["zero", "mixed"].includes(classify(r, oldC, newC))).length;
  const openNew = tbl["tráo-mở×new"] ?? 0;
  if (rd.reads.length >= 20) pass(`luồng đọc ${rd.reads.length} lần`);
  else fail(`luồng đọc chỉ ${rd.reads.length} lần (< 20)`);
  if (openOld >= 5 && openNew === 0) pass(`${openOld} lần đọc trong lúc giao dịch tráo mở — tất cả thấy bản cũ`);
  else fail(`đọc trong lúc tráo mở: cũ ${openOld}, mới ${openNew} (cần ≥5 cũ, 0 mới)`);
  if (bad === 0) pass("0 lần thấy 0, 0 lần lẫn cũ/mới");
  else fail(`${bad} lần đọc thấy 0 hoặc lẫn`);
  if ((tbl["ngoài×new"] ?? 0) > 0) pass("sau COMMIT luồng đọc thấy bản mới");
  else fail("luồng đọc không bao giờ thấy bản mới");
}

async function caseAtomic() {
  const L = buildLocalSim("atomic_local");
  const C = buildCloudSim("atomic_cloud");
  await runSync(L, C);
  const newC = await countsOf(C);
  await makeOldDiffer(C);
  const oldC = await countsOf(C);
  const differ = [...CLOUD, ...VIEWS].filter((t) => oldC[t] !== newC[t]);
  const same = [...CLOUD, ...VIEWS].filter((t) => oldC[t] === newC[t] && newC[t] >= 2);
  if (!same.length) pass(`fixture: số dòng cũ ≠ mới ở ${differ.length} bảng/view (mọi bảng ≥2 dòng + 2 view)`);
  else fail(`fixture: cũ = mới ở ${same.join(", ")} — thước không phân biệt được ở các bảng này`);
  if (!PHA) await doLuotThat(L, C, oldC, newC);

  // chiều đỏ (i): bộ nạp kiểu cũ trên cùng fixture
  await makeOldDiffer(C);
  const oldC2 = await countsOf(C);
  const r1 = startReader(C);
  await runSync(L, C, { exec: legacyExec(C) });
  await r1.stop();
  const z1 = r1.reads.filter((r) => ["zero", "mixed"].includes(classify(r, oldC2, newC))).length;
  if (z1 > 0) pass(`ĐỎ-ĐÚNG truncate: bộ nạp kiểu cũ — luồng đọc thấy 0/lẫn ${z1} lần`);
  else fail("thước không bắt được bộ nạp TRUNCATE kiểu cũ");

  if (PHA) await runSync(L, C); // bản phá để cloud trống sau bộ nạp kiểu cũ: nạp lại rồi mới đo phần dưới

  // chiều đỏ (ii): chính SQL tráo, gửi từng câu tự COMMIT, cùng móc thử
  await makeOldDiffer(C);
  const oldC3 = await countsOf(C);
  const r2 = startReader(C);
  await runSync(L, C, { exec: splitExec(C), sync: { swapPause: 2 } });
  await r2.stop();
  const z2 = r2.reads.filter((r) => ["zero", "mixed"].includes(classify(r, oldC3, newC))).length;
  if (z2 > 0) pass(`ĐỎ-ĐÚNG non-atomic: tráo từng câu tự COMMIT — luồng đọc thấy 0/lẫn ${z2} lần`);
  else fail("thước không bắt được tráo không nguyên tử");
}

// ─── ca fail (AC-2 / E2) ─────────────────────────────────────────────────
async function expectFail(promise, phase) {
  try {
    await promise;
    return { ok: false, msg: "lượt KHÔNG gãy" };
  } catch (e) {
    return { ok: e.phase === phase, msg: `[${e.phase}] ${e.message}` };
  }
}

async function caseFail() {
  const L = buildLocalSim("fail_local");
  const C = buildCloudSim("fail_cloud");
  await runSync(L, C);
  // local đổi sau lượt seed → lượt lành cuối phải đổi md5 (thước không hằng-đúng)
  await q1(L, "DELETE FROM nights WHERE ctid IN (SELECT ctid FROM nights LIMIT 50)");
  const base = await md5Map(C);

  // (a) gãy lúc nạp staging
  let n = 0;
  const ra = await expectFail(
    runSync(L, C, {
      exec: cloudExec(C, {
        hook: (sql) => {
          if (sql.startsWith("INSERT INTO sync_stage.rows") && ++n === 3) throw new Error("mạng đứt (cấy)");
        },
      }),
      sync: { runId: "failstage" },
    }),
    "stage",
  );
  const sa = await stagingCount(C, "failstage");
  if (ra.ok && sameMap(base, await md5Map(C)) && sa === 0) pass(`(a) gãy-staging: md5 không đổi, 0 dòng staging, ${ra.msg}`);
  else fail(`(a) gãy-staging: ${ra.msg}; staging ${sa}`);

  // (b) gãy trong tráo — cột NOT NULL không mặc định mà local không gửi
  await q1(C, "ALTER TABLE listings ADD COLUMN must_have int NOT NULL DEFAULT 0; ALTER TABLE listings ALTER COLUMN must_have DROP DEFAULT");
  const before = await md5Map(C);
  const rb = await expectFail(runSync(L, C, { sync: { runId: "failswap" } }), "swap");
  const sb = await stagingCount(C, "failswap");
  if (rb.ok && sameMap(before, await md5Map(C)) && sb === 0) pass(`(b) gãy-tráo: md5 không đổi, 0 dòng staging, ${rb.msg.slice(0, 120)}`);
  else fail(`(b) gãy-tráo: ${rb.msg}; staging ${sb}`);
  // chiều đỏ cùng chỗ gãy: tráo gửi từng câu tự COMMIT thì dữ liệu cloud đổi, phép so md5 phải thấy
  const rd = await expectFail(runSync(L, C, { exec: splitExec(C), sync: { runId: "failsplit" } }), "swap");
  if (rd.ok && !sameMap(before, await md5Map(C))) pass("ĐỎ-ĐÚNG tráo từng câu gãy giữa chừng: dữ liệu cloud đổi, phép so md5 thấy");
  else fail(`thước không bắt được tráo từng câu gãy giữa chừng: ${rd.msg.slice(0, 160)}`);
  await q1(C, "ALTER TABLE listings DROP COLUMN must_have");
  await runSync(L, C); // trả cloud về trạng thái lành cho các vế sau

  // (c) cloud chưa có sync_stage
  await q1(C, "DROP SCHEMA sync_stage CASCADE");
  const sent = [];
  const before2 = await md5Map(C);
  const rc = await expectFail(runSync(L, C, { exec: cloudExec(C, { log: sent }) }), "catalog");
  const ddl = sent.filter(isDdl);
  if (rc.ok && sameMap(before2, await md5Map(C)) && ddl.length === 0)
    pass(`(c) chưa có sync_stage: dừng pha catalog, md5 không đổi, ${sent.length} câu gửi đi không câu nào là DDL`);
  else fail(`(c) chưa có sync_stage: ${rc.msg}; DDL gửi: ${ddl.length}`);
  psql(C, readFileSync(MIGRATION, "utf8"));

  // (d) kill -9 giữa pha nạp → lượt sau dọn khi quá 2 giờ; staging trẻ của lượt khác còn nguyên
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "__child", L, C, "killed", CT, PORT], { stdio: "ignore" });
  const ra1 = new Promise((r) => child.on("exit", r));
  const thayDong = await choToi(async () => (await stagingCount(C, "killed")) > 0 || child.exitCode !== null, 900);
  if (!thayDong || child.exitCode !== null) fail(`(d) không ngắt được giữa pha nạp: thấy dòng ${thayDong}, tiến trình con tự thoát ${child.exitCode}`);
  child.kill("SIGKILL");
  await ra1;
  const left = await stagingCount(C, "killed");
  await q1(C, "UPDATE sync_stage.rows SET staged_at = now() - interval '3 hours' WHERE run_id = 'killed'");
  await q1(C, "INSERT INTO sync_stage.rows (run_id, tbl, payload, staged_at) VALUES ('young', 'x', '{}', now() - interval '10 minutes')");
  await runSync(L, C);
  const killedAfter = await stagingCount(C, "killed");
  const youngAfter = await stagingCount(C, "young");
  if (left > 0 && killedAfter === 0 && youngAfter === 1)
    pass(`(d) kill -9: ${left} dòng staging bỏ dở bị lượt sau dọn (quá 2 giờ); staging 10 phút của lượt khác còn nguyên`);
  else fail(`(d) kill -9: bỏ dở ${left}, sau dọn ${killedAfter}, lượt khác ${youngAfter}`);

  // đối chứng: lượt lành sau cùng đổi md5
  if (!sameMap(base, await md5Map(C))) pass("đối chứng: lượt lành sau cùng đổi md5 (thước không hằng-đúng)");
  else fail("lượt lành không đổi md5 — fixture không phân biệt được");
}

// ─── ca fidelity (AC-3 / E3) ─────────────────────────────────────────────
async function compareToLocal(L, C) {
  const lc = await client(L);
  const cc = await client(C);
  const bad = [];
  try {
    const { rows: cols } = await lc.query(
      `SELECT table_name AS t, column_name AS c FROM information_schema.columns
       WHERE table_schema = 'public' AND data_type = 'date' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [FILL]);
    const co = new Set((await cc.query("SELECT table_name || '.' || column_name AS k FROM information_schema.columns WHERE table_schema = 'public'")).rows.map((r) => r.k));
    for (const { t, c } of cols) {
      const ct = sync.RENAME(t);
      if (!co.has(`${ct}.${c}`) || !sync.selectList(t, [c]).cols.length) continue;
      const x = (await lc.query(`SELECT min("${c}")::text||'..'||max("${c}")::text AS r FROM ${t}`)).rows[0].r;
      const y = (await cc.query(`SELECT min("${c}")::text||'..'||max("${c}")::text AS r FROM ${ct}`)).rows[0].r;
      if (x !== y) bad.push(`date ${ct}.${c}: local ${x} ≠ cloud ${y}`);
    }
  } finally {
    await lc.end();
    await cc.end();
  }
  const chia = await chiaLyDo(L, C);
  for (const [ct, o] of Object.entries(chia)) if (khongRo(o)) bad.push(`${ct} ${JSON.stringify(o)}`);
  const lech = Object.entries(chia).filter(([, o]) => o.vang || o.thua || o.dongLech);
  note(`so ${Object.keys(chia).length} bảng, ${Object.keys(chia).length - lech.length} giống hệt, lệch có lý do: ${lech.map(([t, o]) => `${t} ${JSON.stringify(o)}`).join(" · ") || "0"}`);
  const danhBa = Object.keys(sync.COT_BAN_CHIEU);
  note(`năm bảng chiếu danh bạ (máy thu/cloud, chỗ không rõ): ${danhBa.map((t) => `${t} ${chia[t].may}/${chia[t].cloud}, ${khongRo(chia[t])}`).join(" · ")}`);
  return bad;
}

async function caseFidelity() {
  const L = buildLocalSim("fid_local");
  await q1(L, "DELETE FROM dq_check_results"); // một bảng rỗng ở cả hai phía
  const C = buildCloudSim("fid_cloud");
  await runSync(L, C);
  const bad = await compareToLocal(L, C);
  if (!bad.length) pass(`${CLOUD.length}/${CLOUD.length} bảng cùng số dòng + md5 cột gửi, mọi cột date khớp local (gồm một bảng rỗng)`);
  else fail(`lệch local: ${bad.join("; ")}`);

  // chiều đỏ cùng fixture: phá vật thật trên bản sao cloud — lùi một ngày (đúng lỗi cũ của
  // node-pg) và cắt độ chính xác số trong jsonb (đúng lỗi JSON.parse) → thước phải đỏ
  const C2 = buildCloudSim("fid_red");
  await runSync(L, C2);
  // xoá một dòng, sửa một ô: phép chia lý do phải thấy đúng hai chỗ không rõ, đúng bảng
  const cay = await q1(C2, `WITH d AS (DELETE FROM party_aliases WHERE id = (SELECT min(id) FROM party_aliases) RETURNING 1),
    u AS (UPDATE listings SET name = coalesce(name, '') || ' x' WHERE id = (SELECT min(id) FROM listings) RETURNING 1)
    SELECT (SELECT count(*)::int FROM d) AS d, (SELECT count(*)::int FROM u) AS u`);
  const saiHai = await chiaLyDo(L, C2, ["party_aliases", "listings"]);
  const thay = [khongRo(saiHai.party_aliases), khongRo(saiHai.listings)];
  if (cay[0].d === 1 && cay[0].u === 1 && thay[0] === 1 && thay[1] === 1) pass("ĐỎ-ĐÚNG dòng mất, ô đổi: mỗi bảng đúng một chỗ không rõ lý do");
  else fail(`thước không bắt đúng dòng mất, ô đổi: cấy ${JSON.stringify(cay[0])}, thấy ${thay.join(", ")}`);
  await q1(C2, "ALTER TABLE nights DROP CONSTRAINT nights_pkey; UPDATE nights SET night = night - 1");
  await q1(C2, `UPDATE area_breakdowns SET payload = jsonb_set(payload, '{adr}', to_jsonb(round((payload->>'adr')::numeric, 2)))
    WHERE payload ? 'adr' AND (payload->>'adr') ~ '\\.[0-9]{3,}'`);
  const red = await compareToLocal(L, C2);
  if (red.some((b) => b.startsWith("date nights.night"))) pass(`ĐỎ-ĐÚNG date: ngày lùi một ngày trên bản sao → thước bắt (${red.find((b) => b.startsWith("date nights"))})`);
  else fail("thước không bắt được ngày lùi một ngày");
  if (red.some((b) => /^area_breakdowns .*"payload":\{[^}]*"khac":[1-9]/.test(b))) pass("ĐỎ-ĐÚNG số: số jsonb bị cắt độ chính xác trên bản sao → area_breakdowns lệch, gọi tên cột payload");
  else fail("thước không bắt được số jsonb bị cắt");
  dropDb(C2);

  // lệch schema (i): cloud thiếu một cột local có
  await q1(C, "ALTER TABLE listings DROP COLUMN last_seen");
  const w = [];
  await runSync(L, C, { log: (m) => w.push(m) });
  if (w.some((m) => m.includes("lệch schema") && m.includes("listings.last_seen"))) pass("(i) cloud thiếu cột: lượt lành + WARN 'lệch schema' nêu listings.last_seen");
  else fail(`(i) không có WARN lệch schema: ${w.join(" | ")}`);
  // (ii) cột generated + cột có mặc định chỉ cloud có
  await q1(C, "ALTER TABLE listings ADD COLUMN gen int GENERATED ALWAYS AS (1) STORED, ADD COLUMN extra text DEFAULT 'cloud'");
  try {
    await runSync(L, C);
    const r = await q1(C, "SELECT count(*)::int AS n, count(*) FILTER (WHERE extra = 'cloud' AND gen = 1)::int AS k FROM listings");
    if (r[0].n > 0 && r[0].n === r[0].k) pass(`(ii) cloud thêm cột generated + cột mặc định: lượt lành, ${r[0].k}/${r[0].n} dòng giữ giá trị cloud`);
    else fail(`(ii) giá trị cột chỉ-cloud sai: ${JSON.stringify(r[0])}`);
  } catch (e) {
    fail(`(ii) lượt gãy khi cloud có cột generated/mặc định: [${e.phase}] ${e.message}`);
  }
}

// ─── phép chia lý do: mỗi dòng, mỗi ô lệch thuộc đúng một lý do; chỉ in số đếm, tên bảng, tên cột ───
/** Dòng mà luật đã ký giữ ở lại máy thu, viết lại độc lập với LOCAL_ONLY_ROWS của đường đẩy. */
const GIU_LAI = {
  party_aliases: "kind = 'tai_khoan_nguon' AND source = 'S03'",
  party_contacts: "kind <> 'sdt'",
  dq_check_results: "check_name = 's03-moc-ngay'",
};
async function chiaLyDo(L, C, chiBang = null) {
  const lc = await client(L);
  const cc = await client(C);
  const kq = {};
  try {
    const soNguon = (await lc.query("SELECT real_name AS ten, match_whole AS ca FROM source_registry UNION SELECT unnest(source_ids), match_whole FROM source_registry")).rows.filter((x) => x.ten);
    const ten = dungTen(soNguon.map((x) => x.ten));
    const tuDau = dungTuDau(soNguon);
    const cot = async (c) => {
      const o = {};
      for (const { t, c: k } of (await c.query("SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position")).rows) (o[t] ??= []).push(k);
      return o;
    };
    const [ml, mc] = [await cot(lc), await cot(cc)];
    for (const t of FILL) {
      if (chiBang && !chiBang.includes(t)) continue;
      const ct = sync.RENAME(t);
      // Danh sách cột gửi lấy từ sync; biểu thức che thì không (cheJs): vế máy thu để chữ gốc.
      const gui = sync.selectList(t, ml[t], [], [], { cheJs: true }).cols.filter((c) => mc[ct].includes(c));
      const dong = `SELECT ${sync.selectList(t, gui, [], [], { cheJs: true }).sql} FROM public."${t}"`;
      const cdong = `SELECT ${gui.map((c) => `"${c}"`).join(", ")} FROM public."${ct}"`;
      const giuLai = GIU_LAI[t] ? (await lc.query(`SELECT count(*)::int AS n FROM public."${t}" WHERE ${GIU_LAI[t]}`)).rows[0].n : 0;
      const o = { may: 0, cloud: 0, khoa: true, vang: 0, thua: 0, giuLai, giuLaiVang: 0, dongLech: 0, o: {} };
      kq[ct] = o;
      // Tổng băm không phụ thuộc thứ tự: bảng giống hệt thì khỏi kéo băm từng dòng.
      const gon = (d) => `SELECT count(*)::int AS n, coalesce(sum(hashtextextended(row_to_json(x)::text, 0)::numeric), 0)::text AS h FROM (${d}) x`;
      const [ga, gb] = (await Promise.all([lc.query(gon(dong)), cc.query(gon(cdong))])).map((x) => x.rows[0]);
      [o.may, o.cloud] = [ga.n, gb.n];
      if (ga.n === gb.n && ga.h === gb.h) continue;
      const pk = (await cc.query(`SELECT a.attname AS c FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey)
        WHERE i.indisprimary AND i.indrelid = $1::regclass`, [`public."${ct}"`])).rows.map((x) => x.c);
      // Không khoá chính thì không ghép được dòng: dòng khác băm là dòng thừa một phía, tính trọn là không rõ.
      o.khoa = pk.length > 0 && pk.every((c) => gui.includes(c));
      const khoa = o.khoa ? `jsonb_build_array(${pk.map((c) => `x."${c}"`).join(", ")})::text` : "md5(row_to_json(x)::text)";
      const bam = (d) => ({ text: `SELECT ${khoa} AS k, md5(row_to_json(x)::text) AS h FROM (${d}) x`, rowMode: "array" });
      const [a, b] = await Promise.all([lc.query(bam(dong)), cc.query(bam(cdong))]);
      const [ma, mb] = [new Map(a.rows), new Map(b.rows)];
      const vang = [...ma.keys()].filter((k) => !mb.has(k));
      const lech = [...ma].filter(([k, h]) => mb.has(k) && mb.get(k) !== h).map(([k]) => k);
      o.vang = vang.length;
      o.thua = [...mb.keys()].filter((k) => !ma.has(k)).length;
      o.dongLech = lech.length;
      if (vang.length && GIU_LAI[t] && o.khoa) o.giuLaiVang = (await lc.query(`SELECT count(*)::int AS n FROM (${dong}) x WHERE ${GIU_LAI[t]} AND ${khoa} = ANY ($1)`, [vang])).rows[0].n;
      for (let i = 0; i < lech.length; i += 2000) {
        const ks = lech.slice(i, i + 2000);
        const lay = (c, d) => c.query({ text: `SELECT ${khoa}, ${gui.map((x) => `to_jsonb(x."${x}")::text`).join(", ")} FROM (${d}) x WHERE ${khoa} = ANY ($1)`, values: [ks], rowMode: "array" });
        const [x, y] = await Promise.all([lay(lc, dong), lay(cc, cdong)]);
        const my = new Map(y.rows.map((d) => [d[0], d]));
        for (const d of x.rows) gui.forEach((c, j) => {
          const k = xetOHaiVe(d[j + 1], my.get(d[0])[j + 1], ten, tuDau, true);
          if (k !== "giong") (o.o[c] ??= {})[k] = (o.o[c][k] ?? 0) + 1;
        });
      }
    }
  } finally {
    await lc.end();
    await cc.end();
  }
  return kq;
}
/** Số chỗ không giải thích được: dòng thừa ở cloud, dòng mất ngoài luật giữ lại, dòng luật bảo giữ mà vẫn lên cloud, ô lệch không vì che tên. */
const khongRo = (o) => o.thua + (o.vang - o.giuLaiVang) + (o.giuLai - o.giuLaiVang) + Object.values(o.o).reduce((n, x) => n + (x.khac ?? 0), 0);

// ─── ca keep (AC-4 / E4) ─────────────────────────────────────────────────
async function freeArea(L) {
  const fks = await q1(L, `SELECT conrelid::regclass::text AS t, a.attname AS c FROM pg_constraint k
    JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
    WHERE k.contype = 'f' AND k.confrelid = 'areas'::regclass`);
  const conds = fks.map((f) => `NOT EXISTS (SELECT 1 FROM ${f.t} x WHERE x.${f.c} = a.id)`).join(" AND ");
  return (await q1(L, `SELECT id FROM areas a WHERE ${conds || "true"} LIMIT 1`))[0]?.id;
}

async function caseKeep() {
  const L = buildLocalSim("keep_local");
  const C = buildCloudSim("keep_cloud");
  await runSync(L, C);
  const gone = await freeArea(L);
  const two = (await q1(L, "SELECT id FROM areas WHERE id <> $1 ORDER BY id LIMIT 2", [gone])).map((r) => r.id);
  await q1(C, "INSERT INTO users (id, email) VALUES (1, 'u@test')");
  for (const a of [...two, gone]) await q1(C, "INSERT INTO saved_markets (user_id, area_id) VALUES (1, $1)", [a]);
  await runSync(L, C);
  const n1 = (await q1(C, "SELECT count(*)::int AS n FROM saved_markets"))[0].n;
  if (n1 === 3) pass("saved_markets 3 dòng trỏ area còn ở local — còn nguyên, tổng không đổi sau lượt sync");
  else fail(`saved_markets sau sync: ${n1} (mong 3)`);

  if (gone) {
    await q1(L, "DELETE FROM areas WHERE id = $1", [gone]);
    await runSync(L, C);
    const left = (await q1(C, "SELECT area_id FROM saved_markets ORDER BY area_id")).map((r) => r.area_id);
    if (left.length === 2 && !left.includes(gone)) pass(`area biến mất khỏi local → saved_markets trỏ nó bị xoá theo FK (Hỏi-2 = a), 2 dòng còn lại`);
    else fail(`area biến mất: saved_markets còn ${JSON.stringify(left)}`);
  } else {
    fail("fixture: không tìm được area nào không bị bảng local tham chiếu");
  }

  // chặn tụt: local areas còn 30%
  const before = await md5Map(C);
  const lc = await client(L);
  await lc.query("SET session_replication_role = replica");
  await lc.query("DELETE FROM areas WHERE ctid IN (SELECT ctid FROM areas TABLESAMPLE BERNOULLI (70))");
  await lc.end();
  const daGui = [];
  const nhatKy = [];
  nghe = { gui: daGui, nhatKy };
  const r = await expectFail(runSync(L, C), "shrink");
  nghe = null;
  if (r.ok && sameMap(before, await md5Map(C))) pass(`chặn tụt: dừng trước tráo, md5 cloud + saved_markets không đổi — ${r.msg.slice(0, 90)}`);
  else fail(`chặn tụt: ${r.msg}`);
  // HT85: chặn trước khi gửi, gọi đúng một bảng. DB mô phỏng không có sổ băm nên đây là vế tổng số dòng; vế đếm khoá theo sổ do test của HT85 đo.
  const nap = daGui.filter((x) => /^(INSERT INTO sync_stage\.rows|BEGIN;)/.test(x)).length;
  const bangChan = nhatKy.map((m) => m.match(/CHẶN XOÁ (\S+): (\d+) khoá trên (\d+)/)).filter(Boolean);
  if (nap === 0 && daGui.length > 0 && bangChan.length === 1 && bangChan[0][1] === "areas" && Number(bangChan[0][2]) > Number(bangChan[0][3]) / 2)
    pass(`chặn quá nửa số khoá: 0 câu nạp hay tráo trong ${daGui.length} câu gửi cloud, gọi đúng areas (mất ${bangChan[0][2]} trên ${bangChan[0][3]})`);
  else fail(`chặn quá nửa số khoá: ${nap} câu nạp hay tráo, bảng bị gọi ${bangChan.map((m) => m[1]).join(", ") || "(không)"}`);

  // chiều đỏ: bộ nạp kiểu cũ (TRUNCATE CASCADE) trên cùng fixture
  const L2 = buildLocalSim("keep_local2");
  await runSync(L2, C, { exec: legacyExec(C) }).catch(() => {});
  const n2 = (await q1(C, "SELECT count(*)::int AS n FROM saved_markets"))[0].n;
  if (n2 === 0) pass("ĐỎ-ĐÚNG cascade: bộ nạp TRUNCATE CASCADE kiểu cũ xoá sạch saved_markets còn hợp lệ");
  else fail(`thước không bắt được TRUNCATE CASCADE: saved_markets còn ${n2}`);
}

// ─── ca pii (AC-5 / E5) ──────────────────────────────────────────────────
const PEOPLE = ["sale_offers", "sellers", "properties"];
function captureExec(db, sink) {
  return cloudExec(db, {
    hook: (sql) => {
      const m = sql.match(/^INSERT INTO sync_stage\.rows[\s\S]*?SELECT '[^']+', '([a-z_]+)', x FROM jsonb_array_elements\((\$sync_[A-Za-z0-9]+\$)([\s\S]*)\2::jsonb\) x$/);
      if (m && PEOPLE.includes(m[1])) for (const row of JSON.parse(m[3])) sink.push([m[1], Object.keys(row)]);
    },
  });
}

async function casePii() {
  const L = buildLocalSim("pii_local");
  const C = buildCloudSim("pii_cloud");
  const seen = [];
  await runSync(L, C, { exec: captureExec(C, seen) });
  const forbidden = { sale_offers: ["listing_url"], sellers: ["name"], properties: ["seller_name"] };
  const hits = seen.filter(([t, keys]) => keys.some((k) => forbidden[t].includes(k)));
  const KEYCOL = { sale_offers: "offer_id", sellers: "phone_hash", properties: "id" };
  for (const [t, k] of Object.entries(KEYCOL)) {
    const rows = seen.filter(([x]) => x === t);
    if (rows.length && rows.every(([, keys]) => keys.includes(k))) pass(`đối chứng dương: bắt được ${rows.length} payload ${t}, mang ${k}`);
    else fail(`không bắt được payload ${t} (hoặc thiếu ${k}) — thước mù với bảng này`);
  }
  if (!hits.length) pass("không payload nào mang sale_offers.listing_url / sellers.name / properties.seller_name");
  else fail(`${hits.length} payload mang cột loại`);
  const leaks = await sync.leakGate(cloudExec(C));
  if (!leaks.length) pass("leak gate sau tráo PASS (vế cũ + seller_ref + quyền sync_stage)");
  else fail(`leak gate: ${leaks.join(", ")}`);

  // chiều đỏ: bản sao sync-cloud bỏ ba cột này khỏi cả hai lớp chặn
  const dir = mkdtempSync(path.join(tmpdir(), "cloudsync-pii-"));
  try {
    copyFileSync(path.join(PIPE, "sync-cloud.mjs"), path.join(dir, "sync-cloud.mjs"));
    symlinkSync(path.join(PIPE, "node_modules"), path.join(dir, "node_modules"));
    symlinkSync(path.join(PIPE, "lib"), path.join(dir, "lib")); // sync-cloud import ./lib/tier-a-guard.mjs (NT2)
    const p = path.join(dir, "sync-cloud.mjs");
    const src = readFileSync(p, "utf8");
    // bỏ cả hai lớp chặn cho đủ ba cột của ba bảng
    const mut = src
      .replace('sale_offers: ["listing_url"]', "sale_offers: []")
      .replace('sellers: ["name"],', "sellers: [],")
      .replace('properties: ["seller_name"],', "properties: [],")
      .replace('"offer_id", "area_id",', '"offer_id", "listing_url", "area_id",')
      .replace('sellers: ["phone_hash",', 'sellers: ["name", "phone_hash",')
      .replace('"id", "geo", "area_id",', '"id", "seller_name", "geo", "area_id",');
    const changed = ["sale_offers: []", "sellers: [],", "properties: [],", '"listing_url", "area_id"', '"name", "phone_hash"', '"seller_name", "geo"'].every((x) => mut.includes(x));
    if (!changed) throw new Error("không cấy được đủ đột biến PII — khuôn sync-cloud.mjs đổi?");
    writeFileSync(p, mut);
    const m = await import(pathToFileURL(p).href);
    const C2 = buildCloudSim("pii_red");
    // cloud mô phỏng không có cột loại (cột bảng người bán ⊆ CLOUD_ALLOW) — bản sao đỏ thêm cột để đột biến gửi được
    await q1(C2, "ALTER TABLE properties ADD COLUMN seller_name text; ALTER TABLE sale_offers ADD COLUMN listing_url text; ALTER TABLE sellers ADD COLUMN name text");
    const red = [];
    const local = await client(L, { types: m.localTypes });
    try {
      await m.syncOnce({ local, exec: captureExec(C2, red), log: () => {} });
    } finally {
      await local.end();
    }
    for (const [t, c] of [["sale_offers", "listing_url"], ["sellers", "name"], ["properties", "seller_name"]]) {
      if (red.some(([x, k]) => x === t && k.includes(c))) pass(`ĐỎ-ĐÚNG pii: bỏ ${t}.${c} khỏi danh sách loại + thêm vào cho phép → thước bắt được trong payload`);
      else fail(`thước không bắt được ${t}.${c} lọt vào payload`);
    }
    dropDb(C2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ─── ca overlap (AC-7 / E7) ──────────────────────────────────────────────
async function caseOverlap() {
  const L = buildLocalSim("ov_local");
  const C = buildCloudSim("ov_cloud");
  await runSync(L, C);
  // PL22: hai lượt cùng máy thu xếp hàng bằng khoá của DB máy thu. Lượt cũ còn đến được từ DB khác, hay từ câu tráo đã gửi trước khi chính lượt ấy đứt; ca này
  // dựng lối thứ nhất: lượt A chạy trên bản sao, khoá tư vấn tính theo từng DB nên hai lượt chồng nhau thật ở cloud, có hay không có khoá ấy.
  const M = makeDb("ov_may_hai", L);
  const rd = startReader(C, 50);
  let aStaged = false;
  let doiB1;
  const xongB1 = new Promise((xong) => (doiB1 = xong)); // lượt A đợi ở ngay trước câu tráo: máy chậm mấy thì B vẫn tráo trước
  const slowA = cloudExec(C, {
    hook: async (sql) => {
      if (sql.startsWith("INSERT INTO sync_stage.rows")) {
        aStaged = true;
        await sleep(150);
      }
      if (sql.startsWith("BEGIN;")) await xongB1;
    },
  });
  const A = runSync(M, C, { exec: slowA, sync: { runId: "lane_a" } }).then(
    () => ({ ok: true }),
    (e) => ({ ok: false, e }),
  );
  let aXong = false;
  A.then(() => (aXong = true));
  await choToi(() => aStaged || aXong, 900);
  await q1(L, "DELETE FROM nights WHERE ctid IN (SELECT ctid FROM nights LIMIT 77)");
  const B = await runSync(L, C, { sync: { runId: "lane_b" } }).then(
    () => ({ ok: true }),
    (e) => ({ ok: false, e }),
  );
  doiB1();
  const a = await A;
  await rd.stop();
  if (B.ok) pass("lượt B (đọc muộn) tráo xong");
  else fail(`lượt B gãy: [${B.e.phase}] ${B.e.message}`);
  if (!a.ok && a.e.phase === "swap" && /cũ hơn lượt đã tráo/.test(a.e.message)) pass("lượt A (đọc sớm, tráo sau) bị từ chối: 'cũ hơn lượt đã tráo'");
  else fail(`lượt A: ${a.ok ? "tráo được — bản cũ đè bản mới" : `[${a.e.phase}] ${a.e.message}`}`);
  const zero = rd.reads.filter((r) => Object.entries(r.counts).some(([t, n]) => n === 0 && t !== "dq_check_results")).length;
  if (zero === 0 && rd.reads.length > 0) pass(`luồng đọc ${rd.reads.length} lần, 0 lần thấy bảng rỗng`);
  else fail(`luồng đọc thấy bảng rỗng ${zero} lần`);
  const bad = await compareToLocal(L, C);
  if (!bad.length) pass("cloud cuối cùng khớp lần đọc muộn (local hiện tại)");
  else fail(`cloud lệch local: ${bad.join("; ")}`);
  const st = await stagingCount(C);
  if (st === 0) pass("0 dòng staging còn lại");
  else fail(`còn ${st} dòng staging`);

  // chiều đỏ: bản sao bỏ phép từ chối lượt cũ hơn → lượt A đọc sớm, tráo sau, đè dữ liệu mới bằng dữ liệu cũ
  const { mod, dir } = await loadSyncMutant("ov-bo-chan", (src) => src.replaceAll("SELECT 1 FROM sync_stage.swaps WHERE read_at > ", "SELECT 1 FROM sync_stage.swaps WHERE false AND read_at > "));
  try {
    const dem = async (db) => (await q1(db, "SELECT count(*)::int AS n FROM nights"))[0].n;
    const cu = await dem(M); // bản sao chưa bị bớt đêm nào: là «lượt cũ» so với máy thu
    let doiB;
    const xongB = new Promise((xong) => (doiB = xong));
    let bat = false; // lượt A đã đọc và nạp xong, đứng ngay trước câu tráo
    const cham = cloudExec(C, { hook: async (sql) => { if (sql.startsWith("BEGIN;")) { bat = true; await xongB; } } });
    const luotA = expectFail(runSync(M, C, { mod, exec: cham, sync: { runId: "lane_a_pha" } }), "khong-gay");
    let xongA = false;
    luotA.then(() => (xongA = true));
    await choToi(() => bat || xongA, 900);
    try {
      await runSync(L, C, { sync: { runId: "lane_b_pha" } });
    } finally {
      doiB();
    }
    const rA = await luotA;
    const [moi, tren] = [await dem(L), await dem(C)];
    if (bat && moi === cu - 77 && tren === cu) pass(`ĐỎ-ĐÚNG bỏ phép từ chối lượt cũ: dữ liệu cũ đè dữ liệu mới (cloud ${tren} đêm, máy thu ${moi})`);
    else fail(`thước không bắt được lượt cũ đè lượt mới: cloud ${tren}, cũ ${cu}, mới ${moi}; ${rA.msg.slice(0, 160)}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ─── ca anon (leak-gate-kiem-anon AU1 — AC-1…AC-8, AC-11) ────────────────
const asRole = async (db, role, sql) => {
  const c = await client(db);
  try {
    await c.query(`SET ROLE ${role}`);
    return (await c.query(sql)).rows;
  } finally {
    await c.end();
  }
};
const GATE_PRE = "(trước khi gửi)";
const GATE_POST = "(sau tráo)";
/** Tách lệnh gỡ ra khỏi thông điệp gate: mỗi vi phạm «<role> đọc được … (…; gỡ: <lệnh>)», nối bằng ", ". */
function goCommands(msg) {
  const body = msg.replace(/^.*?LEAK GATE FAIL \([^)]*\): /, "");
  const out = [];
  for (const piece of body.split(/, (?=(?:anon|authenticated) đọc được )/)) {
    const m = piece.match(/; gỡ: (REVOKE .*)\)$/);
    if (m && !out.includes(m[1])) out.push(m[1]);
  }
  return out;
}
/** Bản sao sync-cloud.mjs bỏ chốt trước khi gửi (dòng mang mốc AU1:kiem-truoc-khi-gui) — đối chứng đỏ của AC-2. */
async function loadMutant() {
  const dir = mkdtempSync(path.join(tmpdir(), "au1-mut-"));
  const lines = readFileSync(path.join(PIPE, "sync-cloud.mjs"), "utf8").split("\n");
  const at = lines.findIndex((l) => l.includes("AU1:kiem-truoc-khi-gui"));
  if (at < 0) throw new Error("không thấy mốc AU1:kiem-truoc-khi-gui trong sync-cloud.mjs — đột biến không dựng được");
  lines.splice(at, 1);
  writeFileSync(path.join(dir, "sync-cloud.mjs"), lines.join("\n"));
  symlinkSync(path.join(PIPE, "node_modules"), path.join(dir, "node_modules"));
  symlinkSync(path.join(PIPE, "lib"), path.join(dir, "lib")); // sync-cloud import ./lib/tier-a-guard.mjs (NT2)
  return { mod: await import(pathToFileURL(path.join(dir, "sync-cloud.mjs")).href), dir };
}

async function caseAnon() {
  const nua = process.argv.includes("--nua") ? Number(process.argv[process.argv.indexOf("--nua") + 1]) : 0;
  if (![0, 1, 2].includes(nua)) throw new Error("--nua chỉ nhận 1 hoặc 2");
  const [dau, sau] = [nua !== 2, nua !== 1];
  const L = buildLocalSim("anon_local");
  // AC-6 — cloud không có role anon. Role là đối tượng cấp cluster: ô này chạy TRƯỚC khi dựng cloud có role.
  const pre = dau ? psql("oneinvest", "SELECT count(*) FROM pg_roles WHERE rolname = 'anon';").trim() : null;
  if (!dau) note("nửa 2: ô «không role» đo ở nửa 1");
  else if (pre === "0") {
    const N = buildCloudSim("anon_norole", { roles: false });
    const r6 = await expectFail(runSync(L, N, { sync: { runId: "anon_norole" } }), "gate");
    if (r6.ok && r6.msg.includes("cloud không có role anon")) pass(`ĐỎ-ĐÚNG thiếu role anon: ${r6.msg.slice(0, 160)}`);
    else fail(`thiếu role anon: ${r6.msg.slice(0, 300)}`);
  } else fail(`tiền điều kiện AC-6 sai: container tạm đã có role anon (${pre}) trước ô «không role»`);
  const C = buildCloudSim("anon_cloud");

  // AC-1 — đối chứng dương: cloud đã khoá + ba quan hệ PostGIS mở cho anon như prod
  const srs = await asRole(C, "anon", "SELECT count(*)::int AS n FROM public.spatial_ref_sys").then(() => true, () => false);
  if (srs) pass("tiền điều kiện AC-1: anon SELECT được public.spatial_ref_sys trong cloud mô phỏng (như prod sau 037)");
  else fail("tiền điều kiện AC-1: anon KHÔNG đọc được spatial_ref_sys — ô đối chứng không giống prod");
  const free = await sync.anonReadable(cloudExec(C));
  try {
    await runSync(L, C, { sync: { runId: "anon_seed" } });
    if (!free.length) pass("AC-1 cloud đã khoá + ba quan hệ PostGIS: lượt sync xanh, anonReadable 0 vi phạm");
    else fail(`AC-1 anonReadable không rỗng trên cloud sạch: ${free.join(" | ")}`);
  } catch (e) {
    fail(`AC-1 lượt sync trên cloud sạch gãy: [${e.phase}] ${e.message}`);
  }

  let red = 0;
  let healed = 0;
  /** Một ô đỏ: mở quyền → lượt dừng pha gate với đủ token → áp nguyên văn lệnh gỡ → lượt kế xanh (AC-8). */
  async function cell(label, grantSql, want, notWant = []) {
    await q1(C, grantSql);
    const r = await expectFail(runSync(L, C, { sync: { runId: `anon_${red}` } }), "gate");
    const miss = [GATE_PRE, ...want].filter((t) => !r.msg.includes(t));
    const extra = notWant.filter((t) => r.msg.includes(t));
    if (r.ok && !miss.length && !extra.length) {
      pass(`ĐỎ-ĐÚNG ${label}: ${r.msg.slice(0, 220)}`);
      red++;
    } else {
      fail(`${label}: ${r.msg.slice(0, 300)}; thiếu ${JSON.stringify(miss)}; thừa ${JSON.stringify(extra)}`);
      return;
    }
    const cmds = goCommands(r.msg);
    if (!cmds.length) return fail(`${label}: thông điệp không có lệnh «gỡ: REVOKE …»`);
    for (const g of cmds) await q1(C, g);
    try {
      await runSync(L, C, { sync: { runId: `anon_heal_${red}` } });
      healed++;
      pass(`gỡ ${label}: áp nguyên văn ${cmds.join(" ; ")} → lượt kế xanh`);
    } catch (e) {
      fail(`gỡ ${label}: sau ${cmds.join(" ; ")} lượt kế vẫn gãy [${e.phase}] ${e.message.slice(0, 200)}`);
    }
  }

  // AC-2 — bảng users; cloud lệch local trước lượt; đối chứng đỏ bằng bản đột biến bỏ chốt trước khi gửi
  if (dau) {
  const mut = await loadMutant();
  try {
    await makeOldDiffer(C);
    const baseM = await md5Map(C);
    await q1(C, "GRANT SELECT ON users TO anon");
    const lc = await client(L, { types: sync.localTypes });
    let mm;
    try {
      mm = await mut.mod.syncOnce({ local: lc, exec: cloudExec(C), log: () => {}, runId: "anon_mut" }).then(
        () => ({ ok: false, msg: "lượt KHÔNG gãy" }),
        (e) => ({ ok: e.phase === "gate", msg: `[${e.phase}] ${e.message}` }),
      );
    } finally {
      await lc.end();
    }
    if (mm.ok && !sameMap(baseM, await md5Map(C)) && mm.msg.includes(GATE_POST))
      pass("ĐỎ-ĐÚNG đột biến bỏ chốt trước khi gửi: dữ liệu đã lên cloud (md5 đổi) rồi mới đỏ sau tráo — ô AC-2 phân biệt được");
    else fail(`đột biến bỏ chốt trước khi gửi không lộ ra ở vế md5: ${mm.msg.slice(0, 200)}`);
    await q1(C, "REVOKE SELECT ON users FROM anon");
  } finally {
    rmSync(mut.dir, { recursive: true, force: true });
  }
  await makeOldDiffer(C);
  const base = await md5Map(C);
  await q1(C, "GRANT SELECT ON users TO anon");
  const r2 = await expectFail(runSync(L, C, { sync: { runId: "anon_users" } }), "gate");
  const st2 = await stagingCount(C, "anon_users");
  const same = sameMap(base, await md5Map(C));
  const t2 = [GATE_PRE, "anon đọc được public.users"].filter((t) => !r2.msg.includes(t));
  if (r2.ok && !t2.length && same && st2 === 0) {
    pass(`ĐỎ-ĐÚNG bảng users: dừng pha gate trước khi gửi, md5 các bảng sync không đổi, staging 0 dòng — ${r2.msg.slice(0, 200)}`);
    red++;
    for (const g of goCommands(r2.msg)) await q1(C, g);
    await runSync(L, C, { sync: { runId: "anon_users_heal" } });
    healed++;
    if (!sameMap(base, await md5Map(C))) pass("gỡ bảng users: áp lệnh gỡ → lượt kế xanh và đổi md5 (cloud lệch local thật — fixture phân biệt được)");
    else fail("gỡ bảng users: lượt kế không đổi md5 — fixture không lệch local, vế md5 của ô đỏ hằng-đúng");
  } else {
    fail(`bảng users: ${r2.msg.slice(0, 300)}; thiếu ${JSON.stringify(t2)}; md5 giữ ${same}; staging ${st2}`);
  }
  }

  // AC-3 — loại quan hệ
  await q1(C, `CREATE MATERIALIZED VIEW acc_mv AS SELECT 1 AS x;
    CREATE TABLE acc_part (id int) PARTITION BY RANGE (id);
    CREATE TABLE acc_part_1 PARTITION OF acc_part FOR VALUES FROM (0) TO (10);
    CREATE TABLE spatial_ref_sys_copy (id int);
    REVOKE ALL ON acc_mv, acc_part, acc_part_1, spatial_ref_sys_copy FROM anon, authenticated, PUBLIC;`);
  if (dau) {
  await cell("view v_ruler_p2_area", "GRANT SELECT ON v_ruler_p2_area TO anon", ["anon đọc được public.v_ruler_p2_area (view"]);
  await cell("materialized view", "GRANT SELECT ON acc_mv TO anon", ["anon đọc được public.acc_mv (materialized view"]);
  await cell("bảng phân vùng", "GRANT SELECT ON acc_part TO anon", ["anon đọc được public.acc_part (bảng phân vùng"]);
  }
  if (sau) {

  // AC-4 — đường cấp
  await cell("authenticated", "GRANT SELECT ON users TO authenticated", ["authenticated đọc được public.users (bảng, cấp thẳng"], ["anon đọc được"]);
  await cell("PUBLIC", "GRANT SELECT ON users TO PUBLIC", ["anon đọc được public.users (bảng, qua PUBLIC", 'gỡ: REVOKE SELECT ON public."users" FROM PUBLIC']);
  await cell("cấp cột", "GRANT SELECT (email) ON users TO anon", ["anon đọc được public.users (bảng, cấp cột email", 'gỡ: REVOKE SELECT ("email") ON public."users" FROM "anon"']);
  await cell("role thành viên", "CREATE ROLE acc_reader NOLOGIN; GRANT SELECT ON users TO acc_reader; GRANT acc_reader TO anon",
    ["anon đọc được public.users (bảng, qua role acc_reader", 'gỡ: REVOKE "acc_reader" FROM "anon"']);

  // AC-5 — chỉ ba quan hệ PostGIS thuộc extension được chừa
  await cell("spatial_ref_sys_copy", "GRANT SELECT ON spatial_ref_sys_copy TO anon", ["anon đọc được public.spatial_ref_sys_copy (bảng"],
    ["public.spatial_ref_sys (", "geometry_columns", "geography_columns"]);

  }
  // AC-8 — mọi ô đỏ đều được gỡ bằng chính lệnh nó in; chạy tách thì 4 ô ở nửa 1, 5 ô ở nửa 2, lệnh gộp cộng lại đòi đủ 9
  if (nua) {
    const kyVong = nua === 1 ? 4 : 5;
    if (red === kyVong && healed === red) pass(`AC-8 ma trận gỡ: ${healed}/${red} ô của nửa ${nua} xanh lại bằng lệnh gỡ in trong thông điệp`);
    else fail(`AC-8 ma trận gỡ, nửa ${nua}: ${healed} ô gỡ xanh / ${red} ô đỏ (kỳ vọng ${kyVong}/${kyVong})`);
  } else {
    if (red === 9 && healed === red) pass(`AC-8 ma trận gỡ: ${healed}/${red} ô đỏ xanh lại bằng lệnh gỡ in trong thông điệp`);
    else fail(`AC-8 ma trận gỡ: ${healed} ô gỡ xanh / ${red} ô đỏ (kỳ vọng 9/9)`);
  }
  if (!sau) return;

  // AC-7 — quyền mở giữa lượt (lúc tráo) → đỏ sau tráo; đối chứng hook không cấp → xanh
  let fired = false;
  const r7 = await expectFail(
    runSync(L, C, {
      exec: cloudExec(C, {
        hook: async (sql) => {
          if (!fired && sql.startsWith("BEGIN;")) {
            fired = true;
            await q1(C, "GRANT SELECT ON users TO anon");
          }
        },
      }),
      sync: { runId: "anon_mid" },
    }),
    "gate",
  );
  if (fired && r7.ok && r7.msg.includes(GATE_POST) && !r7.msg.includes(GATE_PRE) && r7.msg.includes("anon đọc được public.users"))
    pass(`ĐỎ-ĐÚNG cấp giữa lượt: qua chốt trước khi gửi, dừng ở chốt sau tráo — ${r7.msg.slice(0, 160)}`);
  else fail(`cấp giữa lượt: hook chạy ${fired}; ${r7.msg.slice(0, 300)}`);
  await q1(C, "REVOKE SELECT ON users FROM anon");
  let fired2 = false;
  try {
    await runSync(L, C, { exec: cloudExec(C, { hook: (sql) => void (sql.startsWith("BEGIN;") && (fired2 = true)) }), sync: { runId: "anon_mid_ok" } });
    if (fired2) pass("đối chứng cấp giữa lượt: cùng hook không cấp quyền → lượt xanh");
    else fail("đối chứng cấp giữa lượt: hook không chạy tới nhát tráo");
  } catch (e) {
    fail(`đối chứng cấp giữa lượt gãy: [${e.phase}] ${e.message.slice(0, 200)}`);
  }

  // AC-11 — đường chạy thật của tiến trình + --kiem-anon chỉ đọc
  await q1(C, "GRANT SELECT ON users TO anon");
  const lines = { out: [], err: [] };
  const lc = await client(L, { types: sync.localTypes });
  let codeBad, codeOk;
  try {
    codeBad = await sync.runMain({ local: lc, exec: cloudExec(C), out: (m) => lines.out.push(m), err: (m) => lines.err.push(m) });
  } finally {
    await lc.end();
  }
  if (codeBad === 1 && lines.err.some((l) => /SYNC FAIL \[gate\] .*anon đọc được public\.users/.test(l)))
    pass(`runMain cloud bẩn: mã 1, ${lines.err.find((l) => l.startsWith("SYNC FAIL")).slice(0, 160)}`);
  else fail(`runMain cloud bẩn: mã ${codeBad}; err ${JSON.stringify(lines.err).slice(0, 300)}`);
  const sentBad = [];
  const outBad = [];
  const kBad = await sync.runKiemAnon({ exec: cloudExec(C, { log: sentBad }), out: (m) => outBad.push(m) });
  await q1(C, "REVOKE SELECT ON users FROM anon");
  const sentOk = [];
  const outOk = [];
  const kOk = await sync.runKiemAnon({ exec: cloudExec(C, { log: sentOk }), out: (m) => outOk.push(m) });
  const readOnly = [...sentBad, ...sentOk].every((q) => /^\s*(SELECT|WITH)\b/i.test(q) && !/\b(INSERT|UPDATE|DELETE|GRANT|REVOKE|CREATE|ALTER|DROP|TRUNCATE)\b/i.test(q));
  if (kBad === 1 && outBad.some((l) => l.includes("anon đọc được public.users")) && kOk === 0 && readOnly)
    pass(`--kiem-anon: cloud bẩn mã 1 (${outBad.length} dòng), cloud sạch mã 0, ${sentBad.length + sentOk.length} câu gửi đều chỉ đọc`);
  else fail(`--kiem-anon: bẩn ${kBad}, sạch ${kOk}, chỉ đọc ${readOnly}; ${JSON.stringify(outBad).slice(0, 200)}`);
  lines.out.length = 0;
  lines.err.length = 0;
  const lc2 = await client(L, { types: sync.localTypes });
  try {
    codeOk = await sync.runMain({ local: lc2, exec: cloudExec(C), out: (m) => lines.out.push(m), err: (m) => lines.err.push(m) });
  } finally {
    await lc2.end();
  }
  if (codeOk === 0 && lines.out.some((l) => l.includes("leak gate PASS")) && !lines.err.length) pass("runMain cloud sạch: mã 0, «leak gate PASS»");
  else fail(`runMain cloud sạch: mã ${codeOk}; err ${JSON.stringify(lines.err).slice(0, 200)}`);

}

// ─── ca allow (AC-11 / E11) ──────────────────────────────────────────────
async function caseAllow() {
  const L = buildLocalSim("allow_local");
  const C = buildCloudSim("allow_cloud");
  await q1(L, "ALTER TABLE sale_offers ADD COLUMN fake text DEFAULT 'x'");
  const seen = [];
  const w = [];
  await runSync(L, C, { exec: captureExec(C, seen), log: (m) => w.push(m) });
  for (const t of PEOPLE) {
    const rows = seen.filter(([x]) => x === t);
    const outside = rows.filter(([, keys]) => keys.some((k) => !sync.CLOUD_ALLOW[t].includes(k)));
    if (rows.length && !outside.length) pass(`payload ${rows.length} dòng ${t} chỉ gồm cột cho phép`);
    else fail(`${t}: ${rows.length} payload, ${outside.length} mang cột ngoài danh sách cho phép`);
  }
  if (!seen.some(([, k]) => k.includes("fake"))) pass("cột giả sale_offers.fake vắng trong payload");
  else fail("cột giả sale_offers.fake lọt vào payload");
  if (w.some((m) => m.includes("cột chưa duyệt") && m.includes("sale_offers.fake"))) pass("WARN 'cột chưa duyệt' nêu sale_offers.fake");
  else fail("không có WARN cột chưa duyệt cho sale_offers.fake");
  const bad = await q1(C, `SELECT count(*)::int AS n FROM sale_offers WHERE seller_ref IS NOT NULL
    AND (seller_ref !~ '${sync.SELLER_REF_RE}' OR split_part(seller_ref, ':', 1) <> source)`);
  const nn = await q1(C, "SELECT count(*)::int AS n FROM sale_offers WHERE seller_ref IS NOT NULL");
  if (bad[0].n === 0 && nn[0].n > 0) pass(`seller_ref trên cloud: ${nn[0].n} giá trị đều dạng S0x:số, mã khớp cột source`);
  else fail(`seller_ref sai dạng ${bad[0].n} dòng (khác rỗng ${nn[0].n})`);
  const pair = await q1(L, "SELECT offer_id, seller_ref FROM sale_offers WHERE source = 'S06' AND seller_ref ~ '[0-9]+$' LIMIT 1");
  if (pair[0]) {
    const cloud = await q1(C, "SELECT seller_ref FROM sale_offers WHERE offer_id = $1", [pair[0].offer_id]);
    const digits = pair[0].seller_ref.match(/([0-9]+)$/)[1];
    if (cloud[0]?.seller_ref === `S06:${digits}`) pass("đối chứng dương: dòng S06 local mang số tài khoản → cloud 'S06:<cùng số>'");
    else fail(`S06 chuẩn hoá sai: ${cloud[0]?.seller_ref}`);
  } else fail("fixture không có dòng S06 có số");

  // HT26 (sync-cloud-che-ten-nguon-moi-cot): định danh nguồn lẫn trong giá trị — mỗi bảng người bán một ô, thêm một ô token ngắn.
  // Hai chiều trên CÙNG dữ liệu cấy: (a) có che → lượt qua scan, ô cấy thành mã, đếm che ≥ số cấy, lệnh đo (lõi + đếm thô độc lập)
  // trên cloud mô phỏng ra 0; (b) tắt che (cờ thử che:false) → bộ chặn dừng ở scan như ca cũ, nêu bảng.cột, 0 dòng staging.
  const C2 = buildCloudSim("allow_red");
  const reg = await q1(L, "SELECT code, real_name, source_ids FROM source_registry");
  // Từ điển đọc đúng như sync đọc (hàm nạp chung, kèm cờ match_whole) — thước không chặt hơn hay lỏng hơn bộ che.
  const { docSourceNameEntries } = await import(pathToFileURL(path.join(PIPE, "lib/source-name-entries.mjs")).href);
  const lc = await client(L);
  const entries = await docSourceNameEntries(lc).finally(() => lc.end());
  const { findSourceNames } = await import(pathToFileURL(path.join(PIPE, "lib/mask-source-names.mjs")).href);
  const longTok = reg.flatMap((r) => r.source_ids ?? []).find((x) => x.length >= 4);
  const shortTok = reg.map((r) => r.real_name).find((x) => x && x.length < 4);
  const plants = [
    ["sale_offers", "offer_id", "street_raw", "text", longTok, 0],
    ["properties", "id", "street", "text", longTok, 0],
    ["sellers", "phone_hash", "flags", "jsonb", longTok, 0],
  ];
  if (shortTok) plants.push(["properties", "id", "street", "text", shortTok, 1]);
  else note("source_registry local không có tên nguồn < 4 ký tự — bỏ ca token ngắn");
  const goc = [];
  for (const [t, pk, col, kind, tok, k] of plants) {
    const [row] = await q1(L, `SELECT ${pk}::text AS id, ${col}::text AS v FROM ${t} ORDER BY ${pk} OFFSET ${k} LIMIT 1`);
    const val = kind === "jsonb" ? `jsonb_build_object('ghi_chu', $1::text)` : `'ngõ ' || $1::text || ' 3'`;
    await q1(L, `UPDATE ${t} SET ${col} = ${val} WHERE ${pk}::text = $2`, [tok, row.id]);
    goc.push([t, pk, col, kind, row, tok.length < 4 ? "token ngắn" : "token dài"]);
  }
  // (a) có che
  const wa = [];
  let ra = null;
  try {
    await runSync(L, C2, { log: (m) => wa.push(m) });
  } catch (e) {
    ra = e;
  }
  if (!ra) pass(`che (a): ${plants.length} ô cấy — lượt qua pha scan, tráo xong`);
  else fail(`che (a): lượt gãy [${ra.phase}] ${ra.message}`);
  const dongChe = wa.find((m) => m.includes("che tên nguồn ")) ?? "";
  for (const [t, pk, col, , row, label] of goc) {
    const [cl] = await q1(C2, `SELECT ${col}::text AS v FROM ${t} WHERE ${pk}::text = $1`, [row.id]);
    const v = cl?.v ?? "";
    if (cl && !findSourceNames(v, entries).length && /S0\d/.test(v)) pass(`che (a) ${t}.${col} (${label}): ô cấy lên cloud dưới dạng mã S0x`);
    else fail(`che (a) ${t}.${col} (${label}): ô cấy trên cloud ${cl ? "còn tên nguồn hoặc thiếu mã" : "vắng"}`);
  }
  for (const tc of [...new Set(goc.map(([t, , col]) => `${t}.${col}`))]) {
    const cay = goc.filter(([t, , col]) => `${t}.${col}` === tc).length;
    const n = Number(dongChe.match(new RegExp(`${tc.replace(".", "\\.")} (\\d+)`))?.[1] ?? 0);
    if (n >= cay) pass(`che (a) đếm che ${tc}: ${n} ≥ ${cay} ô cấy`);
    else fail(`che (a) đếm che ${tc}: ${n} < ${cay} ô cấy`);
  }
  const { doCloud } = await import(pathToFileURL(path.join(ROOT, "scripts/do-ten-nguon-cloud.mjs")).href);
  // exec của lệnh đo trên cloud mô phỏng: kiểu thời gian giữ chuỗi như Management API trả (khoá keyset là chuỗi, không phải Date).
  const execDo = async (sql) => {
    const c = await client(C2, { types: sync.localTypes });
    try {
      const res = await c.query(sql);
      const list = Array.isArray(res) ? res : [res];
      return ([...list].reverse().find((r) => r.rows?.length) ?? list[list.length - 1])?.rows ?? [];
    } finally {
      await c.end().catch(() => {});
    }
  };
  const sach = await doCloud({ exec: execDo, entries });
  const tong = Object.values(sach.kq).reduce((a, r) => ({ cloud: a.cloud + r.cloud, tho: a.tho + r.thoCloud }), { cloud: 0, tho: 0 });
  if (tong.cloud === 0 && tong.tho === 0) pass(`che (a) lệnh đo trên cloud mô phỏng: lõi 0, đếm thô độc lập 0 (${Object.keys(sach.kq).length} bảng.cột, ${sach.soCau} câu SELECT chỉ đọc)`);
  else fail(`che (a) cloud mô phỏng còn tên nguồn: lõi ${tong.cloud}, thô ${tong.tho}`);
  // (b) cùng dữ liệu cấy, tắt che: mỗi bảng một lượt (fill riêng bảng ấy) để thông điệp nêu đúng bảng.cột của ô cấy.
  for (const t of [...new Set(goc.map(([x]) => x))]) {
    const cols = goc.filter(([x]) => x === t).map(([, , col]) => `${t}.${col}`);
    const r = await expectFail(runSync(L, C2, { sync: { che: false, fill: [t] } }), "scan");
    const st = await stagingCount(C2);
    if (r.ok && st === 0 && cols.some((c) => r.msg.includes(c))) pass(`ĐỎ-ĐÚNG tắt che ở ${t}: dừng pha scan nêu ${cols[0]}, 0 dòng staging`);
    else fail(`tắt che ở ${t}: ${r.msg}; staging ${st}`);
  }
  for (const [t, pk, col, kind, row] of goc.reverse()) {
    await q1(L, `UPDATE ${t} SET ${col} = ${kind === "jsonb" ? "$1::jsonb" : "$1"} WHERE ${pk}::text = $2`, [row.v, row.id]);
  }
  // fail-closed: source_registry rỗng → không soát được → dừng, không gửi
  await q1(L, "CREATE TABLE sr_backup AS SELECT * FROM source_registry; DELETE FROM source_registry");
  const re = await expectFail(runSync(L, C2), "scan");
  if (re.ok && (await stagingCount(C2)) === 0) pass("ĐỎ-ĐÚNG fail-closed: source_registry rỗng → dừng pha scan, không gửi");
  else fail(`source_registry rỗng mà lượt không dừng: ${re.msg}`);
  await q1(L, "INSERT INTO source_registry SELECT * FROM sr_backup; DROP TABLE sr_backup");
  dropDb(C2);

  // chiều đỏ: seller_ref thô trên cloud → leak gate đỏ
  await q1(C, "UPDATE sale_offers SET seller_ref = 'ct:1' WHERE ctid = (SELECT ctid FROM sale_offers LIMIT 1)");
  const leaks = await sync.leakGate(cloudExec(C));
  if (leaks.some((l) => l.includes("seller_ref"))) pass("ĐỎ-ĐÚNG seller_ref: seller_ref thô trên cloud → leak gate đỏ");
  else fail(`leak gate không bắt seller_ref thô: ${JSON.stringify(leaks)}`);
}

/** Bản sao sync-cloud.mjs qua `fn` (đột biến) trong thư mục tạm; lib + node_modules trỏ về bản thật. */
async function loadSyncMutant(tag, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), `${tag}-`));
  const src = readFileSync(path.join(PIPE, "sync-cloud.mjs"), "utf8");
  const out = fn(src);
  if (out === src) throw new Error(`đột biến ${tag} không đổi gì — khuôn sync-cloud.mjs đổi?`);
  writeFileSync(path.join(dir, "sync-cloud.mjs"), out);
  symlinkSync(path.join(PIPE, "node_modules"), path.join(dir, "node_modules"));
  symlinkSync(path.join(PIPE, "lib"), path.join(dir, "lib"));
  return { mod: await import(pathToFileURL(path.join(dir, "sync-cloud.mjs")).href), dir };
}

// ─── ca pii-cot (NT2 soat-tang-a-moi-duong-len-cloud AC-7 / E7) ──────────
// Phạm vi cột theo Hỏi-2 = A: ba bảng có CLOUD_ALLOW + bảng tầng A có tên (TIER_A_TABLES).
async function casePiiCot() {
  const L = buildLocalSim("piicot_local");
  const C = buildCloudSim("piicot_cloud");
  await runSync(L, C);
  const clean = await sync.leakGate(cloudExec(C));
  if (!clean.length) pass("cloud sạch → leak gate xanh (đối chứng dương: lượt sync thật đi trọn, gate không đỏ oan)");
  else fail(`cloud sạch mà leak gate đỏ: ${clean.join(", ")}`);
  await makeOldDiffer(C); // số cũ khác số local → «giữ số cũ» đo được
  let before = await countsOf(C);

  const redRun = async (label, wantMsg, after) => {
    const r = await expectFail(runSync(L, C), "gate");
    const st = await stagingCount(C);
    const kept = sameMap(before, await countsOf(C));
    const extra = after ? await after() : true;
    if (r.ok && r.msg.includes("trước khi gửi") && r.msg.includes(wantMsg) && st === 0 && kept && extra) pass(label);
    else fail(`${label} — lượt: ${r.msg}; staging ${st}; giữ số cũ ${kept}; vế riêng ${extra}`);
  };

  // (a) cột ngoài danh sách cấy thẳng trên cloud
  await q1(C, "ALTER TABLE sale_offers ADD COLUMN so_giay_to text");
  const a = await sync.leakGate(cloudExec(C));
  if (a.includes("cột ngoài danh sách cho phép: sale_offers.so_giay_to")) pass("ĐỎ-ĐÚNG cột ngoài danh sách: sale_offers.so_giay_to (leak gate nêu <bảng>.<cột>)");
  else fail(`leak gate không bắt cột sale_offers.so_giay_to: ${JSON.stringify(a)}`);
  await redRun("ĐỎ-ĐÚNG cột ngoài danh sách: lượt sync dừng ở pha gate trước khi tráo, giữ số cũ", "sale_offers.so_giay_to");
  await q1(C, "ALTER TABLE sale_offers DROP COLUMN so_giay_to");

  // (b) cột có ở LOCAL (mang giá trị) và cloud. Ba lượt: (b1) code thật — chốt trước khi gửi dừng lượt; (b2) bản sao bỏ chốt
  // ấy — lượt đi tới bên ghi: bên ghi không mang giá trị cột lên cloud, leak gate sau tráo vẫn đỏ; (b3) đối chứng của b2 —
  // bản sao bỏ chốt VÀ cho phép cột: bên ghi mang giá trị lên, thước «0 giá trị» thấy được (không hằng đúng).
  await q1(L, "ALTER TABLE sale_offers ADD COLUMN so_giay_to text DEFAULT 'B12345678'");
  await q1(C, "ALTER TABLE sale_offers ADD COLUMN so_giay_to text");
  const nonNull = async (db) => (await q1(db, "SELECT count(*)::int AS n FROM sale_offers WHERE so_giay_to IS NOT NULL"))[0].n;
  const localN = await nonNull(L);
  const b1 = await expectFail(runSync(L, C), "gate");
  const b1ok = b1.ok && b1.msg.includes("trước khi gửi") && b1.msg.includes("sale_offers.so_giay_to")
    && (await stagingCount(C)) === 0 && sameMap(before, await countsOf(C)) && (await nonNull(C)) === 0;
  const viaMutant = async (tag, fn) => {
    const { mod, dir } = await loadSyncMutant(tag, fn);
    const local = await client(L, { types: mod.localTypes });
    try {
      return await expectFail(mod.syncOnce({ local, exec: cloudExec(C), log: () => {} }), "gate");
    } finally {
      await local.end();
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const noPreGate = (src) => src.split("\n").filter((l) => !l.includes("await gatePii(exec); // NT2")).join("\n");
  const b2 = await viaMutant("nt2-bo-chot", noPreGate);
  const b2ok = b2.ok && b2.msg.includes("sau tráo") && b2.msg.includes("cột ngoài danh sách cho phép: sale_offers.so_giay_to") && (await nonNull(C)) === 0;
  if (localN > 0 && b1ok && b2ok) {
    pass("ĐỎ-ĐÚNG qua bên ghi: cột local ngoài danh sách → gate đỏ, cloud không mang cột, giữ số cũ"
      + ` (local ${localN} giá trị; chốt trước khi gửi dừng lượt và giữ số cũ; bỏ chốt ấy thì bên ghi đưa 0 giá trị lên, leak gate sau tráo đỏ)`);
  } else fail(`qua bên ghi — local ${localN} giá trị; b1 ${b1ok} (${b1.msg}); b2 ${b2ok} (${b2.msg})`);
  const b3 = await viaMutant("nt2-cho-phep", (src) => {
    const out = noPreGate(src).replace('"offer_id", "area_id",', '"offer_id", "so_giay_to", "area_id",');
    if (!out.includes('"so_giay_to", "area_id"')) throw new Error("khuôn CLOUD_ALLOW của sale_offers đổi — đột biến b3 không dựng được");
    return out;
  });
  const b3n = await nonNull(C);
  if (b3n > 0) pass(`đối chứng bên ghi: bản sao cho phép cột → bên ghi mang ${b3n} giá trị so_giay_to lên cloud (thước «0 giá trị» của b2 đo thật)`);
  else fail(`đối chứng bên ghi: bản sao cho phép cột mà cloud vẫn 0 giá trị — thước b2 có thể hằng đúng (${b3.msg})`);
  await q1(C, "ALTER TABLE sale_offers DROP COLUMN so_giay_to");
  await q1(L, "ALTER TABLE sale_offers DROP COLUMN so_giay_to");
  // b2/b3 đã tráo — dựng lại nền «số cũ khác số local» cho ca (c)
  await runSync(L, C);
  await makeOldDiffer(C);
  before = await countsOf(C);

  // (c) bảng tầng A có dòng trên cloud
  // thu quyền anon/authenticated như prod sau 037 — để chỉ vế bảng tầng A của gate được đo, không vế quyền đọc (AU1)
  await q1(C, `CREATE TABLE user_events (id bigserial PRIMARY KEY, kind text); INSERT INTO user_events (kind) VALUES ('xem');
    REVOKE ALL ON user_events FROM anon, authenticated, PUBLIC`);
  const c = await sync.leakGate(cloudExec(C));
  if (c.includes("bảng tầng A có dòng: user_events=1")) pass("ĐỎ-ĐÚNG bảng tầng A có dòng: user_events=1");
  else fail(`leak gate không bắt user_events có dòng: ${JSON.stringify(c)}`);
  await redRun("ĐỎ-ĐÚNG bảng tầng A: lượt sync dừng ở pha gate trước khi tráo, giữ số cũ", "user_events=1");
  await q1(C, "DELETE FROM user_events");
  const empty = await sync.leakGate(cloudExec(C));
  if (!empty.length) pass("đối chứng: bảng tầng A có mặt nhưng rỗng → leak gate xanh");
  else fail(`bảng tầng A rỗng mà gate đỏ: ${empty.join(", ")}`);
}

/** sellers-view (hồ sơ check-cloud-sync-sellers-view): nguồn đã áp 060 (sellers là view) và 059 (trigger lịch sử) — DB
 * mô phỏng dựng được; local mô phỏng mang sellers dạng bảng đủ dòng và đúng tập khoá của view nguồn; cloud mô phỏng mang
 * sellers dạng bảng đúng cột CLOUD_ALLOW; một lượt sync đổ đủ dòng sang cloud. Đối chứng: dump cũ (kéo view sellers, giữ
 * CREATE TRIGGER) nạp vào DB trống thì gãy — chứng bản vá chặn một lỗi có thật. */
async function caseSellersView() {
  const nguon = (sql) => execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "psql", "-U", "oneinvest", "-h", "localhost",
    "-d", SRC_DB, "-X", "-At", "-c", sql], { encoding: "utf8" }).trim();
  if (!SELLERS_VIEW) {
    fail("nguồn chưa áp 060 (sellers không phải view) — ca không đo được gì");
    return;
  }
  // Băm trọn bảy cột (không chỉ khoá): thứ tự cột hay kiểu COPY lệch DDL 022 thì băm lệch.
  const bamCot = (cols) => `SELECT count(*) || ':' || coalesce(md5(string_agg(row_to_json(x)::text, '|' ORDER BY x.phone_hash)), '')
    FROM (SELECT ${cols.join(", ")} FROM sellers) x`;
  const goc = nguon(bamCot(SELLERS_COT));
  const L = buildLocalSim("sv_local");
  const C = buildCloudSim("sv_cloud");
  const kieu = async (db) => (await q1(db, "SELECT relkind FROM pg_class WHERE oid = to_regclass('public.sellers')"))[0]?.relkind;
  if ((await kieu(L)) === "r") pass("local mô phỏng: sellers là bảng");
  else fail(`local mô phỏng: sellers relkind ${await kieu(L)}`);
  const ban = psql(L, bamCot(SELLERS_COT)).trim();
  if (ban === goc) pass(`local mô phỏng: sellers ${goc.split(":")[0]} dòng, trọn bảy cột khớp view nguồn`);
  else fail(`local mô phỏng lệch view nguồn: ${ban} ≠ ${goc}`);
  // Đối chứng: đảo hai cột ngày thì băm phải lệch — phép so phân biệt được dữ liệu sai cột.
  const dao = psql(L, bamCot(SELLERS_COT.map((c) => (c === "first_seen" ? "last_seen AS first_seen" : c === "last_seen" ? "first_seen AS last_seen" : c)))).trim();
  if (dao !== goc) pass("ĐỎ-ĐÚNG đảo first_seen/last_seen → băm lệch view nguồn");
  else fail("DOI CHUNG KHONG BAT: đảo hai cột ngày mà băm vẫn khớp");
  if ((await kieu(C)) === "r") pass("cloud mô phỏng: sellers là bảng");
  else fail(`cloud mô phỏng: sellers relkind ${await kieu(C)}`);
  const cot = (await q1(C, `SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sellers'`))
    .map((r) => r.c).sort();
  if (JSON.stringify(cot) === JSON.stringify([...sync.CLOUD_ALLOW.sellers].sort())) pass("cloud mô phỏng: sellers đúng cột CLOUD_ALLOW");
  else fail(`cloud mô phỏng: cột sellers ${cot.join(",")}`);
  await runSync(L, C);
  const choPhep = sync.CLOUD_ALLOW.sellers;
  const [bL, bC] = [psql(L, bamCot(choPhep)).trim(), psql(C, bamCot(choPhep)).trim()];
  if (bL === bC && bC.split(":")[0] === goc.split(":")[0]) pass(`sync đổ ${bC.split(":")[0]} dòng sellers sang cloud mô phỏng, các cột cho phép khớp local`);
  else fail(`sync sellers lệch: local ${bL} · cloud ${bC}`);
  // Trigger, khoá ngoại bỏ khỏi dump: đúng danh sách khai, đúng tập của nguồn. Lệch thì gọi tên; người xem rồi khai ở lib/check-cloud-sync-khai.mjs.
  const bo = [...new Set(triggerDaBo)].sort();
  const trongNguon = nguonSql(`SELECT c.relname || '.' || t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY(ARRAY[${BANG_LOCAL.map((t) => `'${BAN_GHI[t] ?? t}'`).join(",")}])`)
    .trim().split("\n").filter(Boolean).sort();
  const thieu059 = TRIGGER_059.filter((t) => !trongNguon.includes(t));
  if (JSON.stringify(bo) === JSON.stringify(trongNguon) && !thieu059.length) pass(`bỏ đúng tập trigger của nguồn (${bo.length}, có đủ ba trigger lịch sử 059)`);
  else fail(`tập trigger bỏ khỏi dump lệch nguồn: thiếu trigger 059 ${thieu059.join(", ") || "(không)"}; bỏ ${bo.length}, nguồn ${trongNguon.length}`);
  const soKhai = (ten, thay, khai) => {
    const [la, mat] = [thay.filter((x) => !khai.includes(x)), khai.filter((x) => !thay.includes(x))];
    if (!la.length && !mat.length) pass(`${ten} bỏ khỏi DB mô phỏng đúng danh sách khai (${thay.length})`);
    else fail(`${ten} lệch danh sách khai ở pipeline/lib/check-cloud-sync-khai.mjs: chưa khai ${la.join(", ") || "(không)"}; khai mà nguồn không có ${mat.join(", ") || "(không)"}`);
  };
  soKhai("trigger", trongNguon, [...TRIGGER_BO]);
  soKhai("khoá ngoại ra ngoài", [...new Set(fkDaBo)].sort(), [...FK_BO]);
  note(`view dựng thành bảng: ${VIEW_FILL.join(", ")}`);
  const conLai = dump(BANG_LOCAL, { schemaOnly: true }).match(/^CREATE (CONSTRAINT )?TRIGGER .*$/gm) ?? [];
  if (!conLai.length) pass("bản dump đã xử lý không còn câu tạo trigger");
  else fail(`bản dump còn câu tạo trigger: ${conLai[0].slice(0, 80)}`);
  // Đối chứng ghim lý do: dump cũ nạp vào DB trống (có postgis) phải gãy đúng vì phụ thuộc không được dump.
  const loiNap = (db, ddl) => {
    try {
      psql(db, ddl);
      return null;
    } catch (e) {
      return String(e.stderr || e.message);
    }
  };
  const dbV = makeDb("sv_cu_view");
  const ddlView = execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", CT_SRC, "pg_dump", "-U", "oneinvest", "-h", "localhost",
    "-d", SRC_DB, "--no-owner", "--no-acl", "-s", "-t", "public.sellers"], { encoding: "utf8", maxBuffer: 1 << 30 });
  const lV = loiNap(dbV, ddlView);
  if (lV && /does not exist/.test(lV) && /registry_aliases|sale_offer_records|sale_offers|parties|v_ruler/.test(lV)) pass("ĐỎ-ĐÚNG dump view sellers nạp vào DB trống gãy vì bảng nguồn của view không được dump");
  else fail(`DOI CHUNG KHONG BAT (view sellers): ${lV ? lV.split("\n").find((x) => /ERROR/.test(x)) : "nạp được"}`);
  dropDb(dbV);
  const dbT = makeDb("sv_cu_trigger");
  psql(dbT, "CREATE EXTENSION IF NOT EXISTS postgis;");
  const lT = loiNap(dbT, dump(["sale_offers"], { schemaOnly: true, giuTrigger: true }));
  if (lT && /history_\w+\(\) does not exist/.test(lT)) pass("ĐỎ-ĐÚNG dump giữ CREATE TRIGGER (đường dump thật của thước) gãy vì hàm history_* không được dump");
  else fail(`DOI CHUNG KHONG BAT (trigger): ${lT ? lT.split("\n").find((x) => /ERROR/.test(x)) : "nạp được"}`);
  dropDb(dbT);
}

// ─── ca so-ghep (so-ghep-s06-nhan-danh-ba AC-6 / E6) ─────────────────────
const SG_DONG = [
  ["sg-ghep", "+84900000901", { rule_id: "s06-cung-tai-khoan" }, true],
  ["sg-mat-dau", "+84900000902", {}, true],
  ["sg-truc-tiep", "+84900000903", { rule_id: "s06-so-tren-tin" }, false],
  ["sg-khong-so", null, null, false],
];
const SG_CATCHUP = path.join(ROOT, "docs/ops/cloud-schema-catchup-2026-11-03-so-ghep.sql");

async function caseSoGhep() {
  // Local mô phỏng về đúng hình máy thu sau 070: bảng bản ghi + view có nhãn (buildLocalSim vẽ hình trước 044, phải vẽ lại).
  const L = buildLocalSim("sg_local");
  await q1(L, `ALTER TABLE sale_offers RENAME TO sale_offer_records;
    ALTER TABLE sale_offer_records ADD COLUMN retired_at timestamptz, ADD COLUMN retired_reason text,
      ADD COLUMN superseded_by text, ADD COLUMN originating_system_key text,
      ALTER COLUMN property_type SET DEFAULT 'unknown'`);
  psql(L, readFileSync(path.join(ROOT, "db/migrations/070_nhan_so_ghep.sql"), "utf8"));
  for (const [id, so, rule] of SG_DONG) {
    await q1(L, `INSERT INTO sale_offer_records (offer_id, source, kind, confidence, first_seen, last_seen, post_ids, price_tier,
        seller_phone, seller_phone_hash, field_provenance)
      VALUES ($1, 'S06', 'sale', 'medium', now(), now(), '{}', 'P1', $2, $3, $4)`,
      [id, so, so && id, JSON.stringify(rule ? { seller_phone: rule } : {})]);
  }
  const C = buildCloudSim("sg_cloud");
  const docNhan = async () => Object.fromEntries((await q1(C,
    `SELECT offer_id, seller_phone_inferred AS nhan FROM sale_offers WHERE offer_id LIKE 'sg-%'`)).map((r) => [r.offer_id, r.nhan]));

  // Mốc 2 → 3: bản sync mới, cloud chưa có cột.
  const w = [];
  await runSync(L, C, { log: (m) => w.push(m) });
  const coDong = (await q1(C, `SELECT count(*)::int AS n FROM sale_offers WHERE offer_id LIKE 'sg-%'`))[0].n;
  if (w.some((m) => m.includes("lệch schema") && m.includes("sale_offers.seller_phone_inferred")) && coDong === SG_DONG.length) {
    pass(`SG-thieu-cot cloud thiếu cột: lượt lành, ${coDong} dòng tới, WARN «lệch schema» gọi tên cột`);
  } else fail(`SG-thieu-cot: ${coDong} dòng, WARN ${w.join(" | ")}`);

  // Mốc 3: áp khối ÁP của tệp catch-up thật, hai lần.
  const ap = readFileSync(SG_CATCHUP, "utf8").split("-- ÁP")[1].split("\n").filter((l) => !l.startsWith(" —") && !l.startsWith("--")).join("\n");
  psql(C, ap);
  psql(C, ap);
  await runSync(L, C);
  const nhan = await docNhan();
  const sai = SG_DONG.filter(([id, , , ky]) => nhan[id] !== ky).map(([id]) => id);
  if (!sai.length) pass(`SG-nhan-dung ${SG_DONG.length}/${SG_DONG.length} dòng đúng nhãn trên cloud`);
  else fail(`SG-nhan-dung sai ở ${sai.join(", ")}: ${JSON.stringify(nhan)}`);

  // Đối chứng cùng fixture: bản sao bỏ cột khỏi CLOUD_ALLOW thì nhãn không tới, và chốt trước khi gửi dừng lượt (lý do mốc 2 trước mốc 3).
  const { mod, dir } = await loadSyncMutant("sg-bo-allow", (src) => src.replace(', "seller_phone_inferred",\n', ",\n"));
  try {
    const lc = await client(L, { types: sync.localTypes });
    let r;
    try {
      r = await expectFail(mod.syncOnce({ local: lc, exec: cloudExec(C), log: () => {} }), "gate");
    } finally {
      await lc.end();
    }
    if (r.ok && r.msg.includes("sale_offers.seller_phone_inferred")) pass("SG-doi-chung-bo-allow bản sync cũ gặp cloud đã có cột: dừng ở chốt, gọi tên cột");
    else fail(`SG-doi-chung-bo-allow: ${r.msg}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // field_provenance: có ở local, không ở payload, không ở cloud.
  const w2 = [];
  const tin = { phaiCo: '"sg-ghep"', cam: "s06-cung-tai-khoan" };
  const demTruoc = taoDoGoi(tin);
  await runSync(L, C, { exec: cloudExec(C, { hook: (sql) => demTruoc.xem(sql) }) });
  const soGoi = demTruoc.ket().goi;
  // Cùng một lượt gửi, bốn phép tìm: một trên gói thật, ba có cấy chữ cấm ở gói đầu, giữa, cuối (cùng dữ liệu nên cùng số gói với lượt trước).
  const viTri = { đầu: 1, giữa: Math.ceil(soGoi / 2), cuối: soGoi };
  const that = taoDoGoi(tin);
  const cay = Object.entries(viTri).map(([ten, vt]) => [ten, taoDoGoi({ ...tin, cay: vt })]);
  await runSync(L, C, { log: (m) => w2.push(m), exec: cloudExec(C, { hook: (sql) => [that, ...cay.map(([, d]) => d)].forEach((d) => d.xem(sql)) }) });
  const { goi, co: dongSg, lot: lotLuat } = that.ket();
  const mu = cay.filter(([, d]) => !d.ket().lot).map(([ten]) => ten);
  if (goi === soGoi && goi >= 3 && !mu.length) pass(`ĐỎ-ĐÚNG SG-tim-chu: chữ cấm cấy ở gói đầu, giữa, cuối của ${goi} gói đều thấy`);
  else fail(`SG-tim-chu mù ở gói ${mu.join(", ") || "(không)"}; số gói ${goi}, lượt trước ${soGoi}`);
  const cotCloud = (await q1(C, `SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers'`)).map((r) => r.c);
  const cotBaoLai = w2.some((m) => m.includes("sale_offers.field_provenance"));
  if (dongSg && !lotLuat && !cotCloud.includes("field_provenance") && cotBaoLai) {
    pass("SG-fp-khong-toi field_provenance ở lại máy: không trong payload, không trên cloud, log báo cột ở lại");
  } else fail(`SG-fp-khong-toi: có mẻ tin ${dongSg}, lọt luật ${lotLuat}, cột cloud ${cotCloud.includes("field_provenance")}, báo ${cotBaoLai}`);

  await q1(C, "ALTER TABLE sale_offers ADD COLUMN field_provenance jsonb");
  const leaks = await sync.piiColumnLeaks(cloudExec(C));
  if (leaks.includes("cột ngoài danh sách cho phép: sale_offers.field_provenance")) pass("SG-pii-chan cố thêm field_provenance lên cloud: piiColumnLeaks chặn");
  else fail(`SG-pii-chan: ${JSON.stringify(leaks)}`);
}

// tiến trình con cho ca fail (d): chạy một lượt có nạp chậm để bị kill -9 giữa chừng
if (process.argv[2] === "__child") {
  const [, , , L, C, runId, ct, port] = process.argv;
  CT = ct;
  PORT = port;
  const slow = cloudExec(C, { hook: (sql) => (sql.startsWith("INSERT INTO sync_stage.rows") ? sleep(400) : undefined) });
  await runSync(L, C, { exec: slow, sync: { runId } }).catch(() => {});
  process.exit(0);
}

const CASES = {
  stage: caseStage,
  atomic: caseAtomic,
  fail: caseFail,
  fidelity: caseFidelity,
  keep: caseKeep,
  pii: casePii,
  overlap: caseOverlap,
  allow: caseAllow,
  anon: caseAnon,
  "pii-cot": casePiiCot,
  "sellers-view": caseSellersView,
  "so-ghep": caseSoGhep,
};

const which = process.argv[2];
if (!CASES[which]) {
  console.log(`usage: node scripts/check-cloud-sync.mjs <${Object.keys(CASES).join("|")}>`);
  process.exit(2);
}
try {
  startTemp(which);
  await CASES[which]();
  if (soLuotXong) {
    console.log(`bảng Người đã đẩy: ${sync.BANG_NGUOI.map((t) => `${t}=${dongNguoi[t]}`).join(" ")}`);
    const rong = sync.BANG_NGUOI.filter((t) => !dongNguoi[t]);
    if (rong.length && !NGUON_GIEO) fail(`bảng Người đẩy 0 dòng: ${rong.join(", ")} — ca không đo gì ở các bảng ấy`);
  }
} catch (e) {
  fail(`ca ${which} ném lỗi: ${e.stack || e.message}`);
} finally {
  await cleanup();
}
console.log(`check-cloud-sync ${which}: ${FAILED ? "CÓ LỖI" : "OK"}`);
process.exit(FAILED ? 1 : 0);
