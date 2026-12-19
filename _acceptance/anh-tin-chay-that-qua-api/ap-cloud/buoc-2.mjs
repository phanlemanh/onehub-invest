#!/usr/bin/env node
// PB40 anh-tin-chay-that-qua-api — bước 2: thùng ảnh công khai `anh-tin` trên Supabase Storage của project cloud.
//
// Thùng tạo và lùi qua API Storage, không qua SQL: cloud có trigger `protect_bucket_control_insert` và `protect_buckets_delete`
// trên storage.buckets (đo chỉ đọc 16/12), nên ghi thẳng bảng thùng bằng SQL không phải đường được hỗ trợ.
// Thùng công khai: đọc ẩn danh qua /storage/v1/object/public/anh-tin/<khoá>; chỉ nhận image/webp, trần 512 KiB mỗi tệp
// (ảnh thu nhỏ AC1 cạnh dài 480 px, WebP chất lượng 75). Ghi: storage.objects bật RLS và không có chính sách nào → anon,
// authenticated không ghi được; chỉ khoá service_role (vượt RLS) ghi được.
//
// Khoá ghi cho lượt dựng (bước 3) nằm ở ~/.oneinvest/anh-cong-khai.env (chmod 600) với ba biến BIEN_SUPABASE của
// pipeline/lib/day-anh.mjs. Lệnh `ap` lấy khoá service_role qua Management API và ghi thẳng vào tệp đó; khoá không in, không
// vào kho, không vào kênh. Tệp riêng, không sửa ~/.oneinvest/cloud.env mà sync cloud đang đọc.
//
//   node buoc-2.mjs do-truoc               chỉ đọc cloud (READ ONLY): thùng, chính sách, trigger Storage; ghi ảnh chụp
//   node buoc-2.mjs ap --da-co-loi-manh    ghi tệp khoá + tạo thùng (CHỈ sau lời Mạnh gõ ở phiên giữ việc PB40)
//   node buoc-2.mjs kiem-sau               thùng đúng khoá; đẩy tệp thử bằng chính bộ đẩy của bước 3; đọc ẩn danh 200 webp;
//                                          ghi ẩn danh bị từ chối; tệp png bị từ chối; xoá tệp thử, thùng về số tệp trước kiểm
//   node buoc-2.mjs lui --da-co-loi-manh   làm rỗng + xoá thùng qua API Storage, xoá tệp khoá
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const REF = "smqpqiigzulwpmrsrhci";
export const THUNG = "anh-tin";
export const URL_GOC = `https://${REF}.supabase.co`;
export const TRAN = 524288;
export const MIME = ["image/webp"];
export const TEP_ENV = join(homedir(), ".oneinvest/anh-cong-khai.env");
export const BIEN = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_BUCKET_ANH"];
const KHOA_THU = "pb40-kiem-thu.webp";

export const CAU_DOC = `SELECT json_build_object(
 'thung', (SELECT coalesce(json_agg(json_build_object('id', id, 'public', public, 'limit', file_size_limit, 'mime', allowed_mime_types)
   ORDER BY id), '[]') FROM storage.buckets),
 'so_object', (SELECT count(*) FROM storage.objects),
 'so_object_thung', (SELECT count(*) FROM storage.objects WHERE bucket_id = '${THUNG}'),
 'rls_objects', (SELECT relrowsecurity FROM pg_class WHERE oid = 'storage.objects'::regclass),
 'chinh_sach', (SELECT coalesce(json_agg(json_build_object('bang', tablename, 'ten', policyname, 'lenh', cmd, 'vai', roles)
   ORDER BY tablename, policyname), '[]') FROM pg_policies WHERE schemaname = 'storage'),
 'trigger', (SELECT coalesce(json_agg(t.tgname::text ORDER BY t.tgname), '[]') FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
   JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'storage' AND NOT t.tgisinternal)
) AS r`;

/** Trước khi áp: lý do dừng (rỗng = áp được). Có chính sách Storage nào là dừng — có thể đang cho anon ghi. */
export function truocAp(r) {
  const dung = [];
  if ((r.thung ?? []).some((t) => t.id === THUNG)) dung.push(`đã có thùng ${THUNG}`);
  if (r.rls_objects !== true) dung.push(`storage.objects không bật RLS (${r.rls_objects})`);
  if ((r.chinh_sach ?? []).length) dung.push(`có chính sách Storage: ${r.chinh_sach.map((c) => `${c.ten} (${c.lenh})`).join(", ")}`);
  return dung;
}

/** Sau áp: danh sách lệch so với kỳ vọng thùng (rỗng = đạt). `soTep` = số tệp mong đợi trong thùng (null = bỏ qua). */
export function soThung(r, { soTep = 0 } = {}) {
  const lech = [];
  const t = (r.thung ?? []).find((x) => x.id === THUNG);
  if (!t) return [`không có thùng ${THUNG}`];
  if (t.public !== true) lech.push(`public = ${t.public}`);
  if (t.limit === null || t.limit === undefined) lech.push("thiếu trần cỡ tệp (file_size_limit)");
  else if (Number(t.limit) !== TRAN) lech.push(`file_size_limit ${t.limit} ≠ ${TRAN}`);
  if (JSON.stringify(t.mime) !== JSON.stringify(MIME)) lech.push(`allowed_mime_types ${JSON.stringify(t.mime)} ≠ ${JSON.stringify(MIME)}`);
  if (r.rls_objects !== true) lech.push(`storage.objects RLS = ${r.rls_objects}`);
  if ((r.chinh_sach ?? []).length) lech.push(`có chính sách Storage: ${r.chinh_sach.map((c) => c.ten).join(", ")}`);
  if (soTep !== null && Number(r.so_object_thung) !== soTep) lech.push(`thùng có ${r.so_object_thung} tệp ≠ ${soTep}`);
  return lech;
}

/** Nội dung tệp khoá. Không bao giờ log chuỗi này. */
export function noiDungEnv({ khoa }) {
  if (!khoa || typeof khoa !== "string") throw new Error("thiếu khoá service_role");
  return `# PB40 bước 2 — khoá ghi thùng ảnh công khai cho lượt dựng anh-cong-khai.mjs --dich supabase. Không chép đi đâu.\n`
    + `SUPABASE_URL=${URL_GOC}\nSUPABASE_SERVICE_ROLE_KEY=${khoa}\nSUPABASE_BUCKET_ANH=${THUNG}\n`;
}
export function docEnvText(t) {
  const o = {};
  for (const d of t.split("\n")) { const m = d.match(/^([A-Z_]+)=(.*)$/); if (m) o[m[1]] = m[2].trim(); }
  return o;
}

// ---- lời gọi thật ----
function tokenMgmt() {
  const env = readFileSync(join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  return token;
}
async function sqlThat(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST", headers: { Authorization: `Bearer ${tokenMgmt()}`, "content-type": "application/json" }, body: JSON.stringify({ query: sql }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`mgmt ${res.status}: ${body.slice(0, 300)}`);
  return JSON.parse(body);
}
/** Khoá API theo tên ('anon' | 'service_role'). Giá trị không in. */
async function khoaApiThat(ten) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${tokenMgmt()}` } });
  if (!res.ok) throw new Error(`mgmt api-keys ${res.status}`);
  const k = (await res.json()).find((x) => x.name === ten && typeof x.api_key === "string" && x.api_key.length > 20);
  if (!k) throw new Error(`không có khoá «${ten}» dạng cũ trên project — dừng, báo`);
  return k.api_key;
}
const ts = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
function ghiAnhChup(ten, r) {
  const d = join(homedir(), "onehub-backups/cloud");
  mkdirSync(d, { recursive: true });
  const p = join(d, `${ten}-${ts()}.json`);
  writeFileSync(p, JSON.stringify({ at: new Date().toISOString(), project: REF, r }, null, 2) + "\n");
  return p;
}
const tepEnvThat = {
  co: () => existsSync(TEP_ENV),
  doc: () => {
    const m = statSync(TEP_ENV).mode & 0o777;
    if (m & 0o077) throw new Error(`${TEP_ENV} mở quyền ${m.toString(8)} — phải 600`);
    return docEnvText(readFileSync(TEP_ENV, "utf8"));
  },
  ghi: (t) => { mkdirSync(dirname(TEP_ENV), { recursive: true }); writeFileSync(TEP_ENV, t, { mode: 0o600, flag: "wx" }); },
  xoa: () => { if (existsSync(TEP_ENV)) unlinkSync(TEP_ENV); },
};
async function webpThu() {
  // Worktree không có node_modules riêng: mượn của checkout chính khi thiếu (cùng lệ với script ở scripts/).
  const goc = [join(ROOT, "pipeline/package.json"), join(homedir(), "dev/onehub-invest/pipeline/package.json")];
  let sharp;
  for (const g of goc) { try { sharp = createRequire(g)("sharp"); break; } catch { /* thử gốc kế */ } }
  if (!sharp) throw new Error("không nạp được sharp (pipeline/node_modules)");
  return sharp({ create: { width: 240, height: 180, channels: 3, background: { r: 40, g: 120, b: 200 } } }).webp({ quality: 75 }).toBuffer();
}
async function dayThat(env, khoa, buf) {
  const { taoDich } = await import(join(ROOT, "pipeline/lib/day-anh.mjs"));
  await taoDich({ loai: "supabase", env }).day(khoa, buf);
}

const hdr = (k) => ({ apikey: k, Authorization: `Bearer ${k}` });

/** Đường lệnh. `d` tiêm được cho test: sql, khoaApi, http, tepEnv, ghiAnh, webp, day, log, loi. */
export async function chay(argv, d = {}) {
  const { sql = sqlThat, khoaApi = khoaApiThat, http = fetch, tepEnv = tepEnvThat, ghiAnh = ghiAnhChup, webp = webpThu, day = dayThat,
    log = console.log, loi: inLoi = console.error } = d;
  const [lenh, ...co] = argv;
  const coLoi = co.includes("--da-co-loi-manh");
  const doc = async () => (await sql(`BEGIN READ ONLY;\n${CAU_DOC};\nROLLBACK;`))[0].r;

  if (lenh === "do-truoc") {
    const r = await doc();
    log(JSON.stringify(r, null, 2));
    log(`ảnh chụp: ${ghiAnh("truoc-pb40-buoc2", r)}`);
    const dung = truocAp(r);
    log(dung.length ? `CHẶN: ${dung.join("; ")}` : `áp được: chưa có thùng ${THUNG}, RLS bật, 0 chính sách Storage`);
    return dung.length ? 1 : 0;
  }

  if (lenh === "ap" || lenh === "lui") {
    if (!coLoi) { inLoi(`từ chối: ${lenh} cần --da-co-loi-manh (lời riêng của Mạnh gõ ở phiên giữ việc PB40)`); return 2; }
    const truoc = await doc();
    log(`ảnh chụp trước: ${ghiAnh(`truoc-pb40-buoc2-${lenh}`, truoc)}`);
    if (lenh === "ap") {
      const dung = truocAp(truoc);
      if (dung.length) { inLoi(`dừng: ${dung.join("; ")}`); return 1; }
      if (!tepEnv.co()) { tepEnv.ghi(noiDungEnv({ khoa: await khoaApi("service_role") })); log(`đã ghi tệp khoá (600): ${TEP_ENV}`); }
      else log(`tệp khoá đã có, dùng lại: ${TEP_ENV}`);
      const e = tepEnv.doc();
      const thieu = BIEN.filter((b) => !e[b]);
      if (thieu.length) { inLoi(`dừng: tệp khoá thiếu ${thieu.join(", ")}`); return 1; }
      const res = await http(`${URL_GOC}/storage/v1/bucket`, {
        method: "POST", headers: { ...hdr(e.SUPABASE_SERVICE_ROLE_KEY), "content-type": "application/json" },
        body: JSON.stringify({ id: THUNG, name: THUNG, public: true, file_size_limit: TRAN, allowed_mime_types: MIME }),
      });
      if (!res.ok) { inLoi(`tạo thùng: Storage trả ${res.status}`); return 1; }
      log(`ap: đã tạo thùng ${THUNG} — chạy kiem-sau`);
      return 0;
    }
    // lùi
    if (tepEnv.co()) {
      const e = tepEnv.doc();
      if ((truoc.thung ?? []).some((t) => t.id === THUNG)) {
        const h = hdr(e.SUPABASE_SERVICE_ROLE_KEY);
        const r1 = await http(`${URL_GOC}/storage/v1/bucket/${THUNG}/empty`, { method: "POST", headers: h });
        const r2 = await http(`${URL_GOC}/storage/v1/bucket/${THUNG}`, { method: "DELETE", headers: h });
        if (!r1.ok || !r2.ok) { inLoi(`lùi: Storage trả ${r1.status}/${r2.status}`); return 1; }
        log(`lùi: đã xoá thùng ${THUNG}`);
      }
      tepEnv.xoa();
      log(`lùi: đã xoá tệp khoá ${TEP_ENV}`);
    } else if ((truoc.thung ?? []).some((t) => t.id === THUNG)) {
      inLoi("lùi: có thùng mà không có tệp khoá — xoá thùng ở bảng Storage của Supabase"); return 1;
    }
    return 0;
  }

  if (lenh === "kiem-sau") {
    const ket = [];
    const ghi = (ca, ok, chi = "") => { ket.push(ok); log(`${ok ? "ĐẠT" : "ĐỎ "}  ${ca}${chi ? " — " + chi : ""}`); };
    const r = await doc();
    const lech = soThung(r, { soTep: co.includes("--bo-qua-so-tep") ? null : 0 });
    ghi("thùng: public, chỉ image/webp, trần 512 KiB, RLS bật, 0 chính sách, rỗng", lech.length === 0, lech.join("; "));
    if (lech.some((l) => l.startsWith("không có thùng"))) { log("\nkiểm sau: ĐỎ"); return 1; }
    let e = {};
    try { e = tepEnv.doc(); ghi("tệp khoá 600, đủ ba biến, thùng đúng tên", BIEN.every((b) => e[b]) && e.SUPABASE_BUCKET_ANH === THUNG); }
    catch (x) { ghi("tệp khoá 600, đủ ba biến", false, x.message); log("\nkiểm sau: ĐỎ"); return 1; }
    const buf = await webp();
    const pub = `${URL_GOC}/storage/v1/object/public/${THUNG}/`;
    try { await day(e, KHOA_THU, buf); ghi("đẩy tệp thử bằng bộ đẩy của bước 3 (day-anh, đích supabase)", true); }
    catch (x) { ghi("đẩy tệp thử bằng bộ đẩy của bước 3 (day-anh, đích supabase)", false, x.message); }
    const g = await http(pub + KHOA_THU);
    ghi("đọc ẩn danh tệp thử: 200 image/webp", g.status === 200 && /^image\/webp/.test(g.headers.get("content-type") ?? ""), `${g.status} ${g.headers.get("content-type")}`);
    const anon = await khoaApi("anon");
    const w = await http(`${URL_GOC}/storage/v1/object/${THUNG}/pb40-kiem-anon.webp`, { method: "POST", headers: { ...hdr(anon), "content-type": "image/webp" }, body: buf });
    const w2 = await http(pub + "pb40-kiem-anon.webp");
    ghi("ghi bằng khoá anon bị từ chối, không để lại tệp", !w.ok && !w2.ok, `ghi ${w.status}, đọc lại ${w2.status}`);
    const k = e.SUPABASE_SERVICE_ROLE_KEY;
    const p = await http(`${URL_GOC}/storage/v1/object/${THUNG}/pb40-kiem.png`, { method: "POST", headers: { ...hdr(k), "content-type": "image/png" }, body: buf });
    ghi("tệp image/png bị từ chối kể cả bằng khoá ghi", !p.ok, `${p.status}`);
    if (p.ok) await http(`${URL_GOC}/storage/v1/object/${THUNG}/pb40-kiem.png`, { method: "DELETE", headers: hdr(k) });
    const x = await http(`${URL_GOC}/storage/v1/object/${THUNG}/${KHOA_THU}`, { method: "DELETE", headers: hdr(k) });
    // CDN của Supabase giữ bản đệm tới khi nó tự xoá (đo 16/12 05:01Z: còn HIT ở giây 60, hết ở giây 90): đọc lại mỗi 10 giây,
    // tối đa 120 giây. Số giây ghi ra là thời gian một ảnh đã xoá còn đọc được qua đường công khai.
    const t0 = Date.now();
    let x2 = await http(pub + KHOA_THU);
    while (x2.ok && Date.now() - t0 < 120_000) { await new Promise((r) => setTimeout(r, 10_000)); x2 = await http(pub + KHOA_THU); }
    ghi("xoá tệp thử, đọc lại không còn (chờ CDN tối đa 120 giây)", x.ok && !x2.ok,
      `xoá ${x.status}, đọc lại ${x2.status} sau ${Math.round((Date.now() - t0) / 1000)} giây`);
    const sau = await doc();
    // Thùng về đúng số tệp trước lượt kiểm (0 ở lần áp; sau bước 3b là số ảnh đã đẩy — cờ --bo-qua-so-tep).
    const truoc = Number(r.so_object_thung);
    ghi(`thùng về lại số tệp trước kiểm (${truoc})`, Number(sau.so_object_thung) === truoc, `${sau.so_object_thung} tệp`);
    const doN = ket.filter((v) => !v).length;
    log(`\nkiểm sau: ${doN ? "ĐỎ" : "đạt"} (${ket.length - doN}/${ket.length})`);
    return doN ? 1 : 0;
  }

  inLoi("dùng: do-truoc | ap --da-co-loi-manh | kiem-sau | lui --da-co-loi-manh");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  chay(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => { console.error(e.message); process.exitCode = 1; });
}
