// tai-anh-dau-s06.mjs — tải ẢNH ĐẦU (ảnh thứ nhất) của tin S06 về kho thô (AC1; claudedp-0212-9).
//
// Đầu vào: phép chọn CHỈ ĐỌC trên bản thu đã có (--chon) hoặc tệp JSONL dựng sẵn (--vao); mỗi dòng
// { list_id, snapshot_id, url } — url là ảnh đầu của tin trong bản thu ấy, tin mới nhất trước.
// Kho thô (S06_ANH_ROOT, mặc định state/s06-anh-dau):
//   <gốc>/<mã lượt>/anh/<tên tệp lấy từ URL>   ảnh ghi MỚI bằng cờ 'wx'
//   <gốc>/<mã lượt>/manifest.jsonl              ghi thêm sau mỗi dòng (mới / có sẵn / lỗi)
//   <gốc>/<mã lượt>/manifest.json               chốt MỘT lần lúc lượt kết thúc (cờ 'wx'): files[] kèm sha256
//   <gốc>/chi-muc.jsonl                         ghi thêm: tên tệp → lượt, để lượt sau bỏ qua tệp đã có
//
// Nhịp + trần lịch sự như bộ thu S06 hiện có (collect-*): MỘT luồng, nghỉ jitter giữa hai lời, xoay
// User-Agent. 403/429 = bị chặn → DỪNG CẢ LƯỢT thoát 3, KHÔNG thử lại, không tăng luồng; 404 ghi sổ,
// không thử lại; lỗi mạng/5xx thử lại tối đa 3 lần.
//
// Luật bất biến 1: raw CHỈ GHI MỚI — tệp có sẵn (có trong chi mục) thì bỏ qua, không sửa, không xoá.
// Dừng đúng nấc: đủ --toi-da ảnh mới thì dừng (không tự lên nấc); --toi-da-thu chặn tổng lời gọi.
//
// Dùng: node tai-anh-dau-s06.mjs --chon <ra.jsonl> [--so-tin 1100] [--goc <gốc>]
//       node tai-anh-dau-s06.mjs --vao <vào.jsonl> [--toi-da 1000] [--toi-da-thu 1100] [--goc <gốc>] [--ma-luot <mã>]
//       node tai-anh-dau-s06.mjs --kiem <thư mục lượt>      tính lại băm từng tệp, đối chiếu manifest.json (lệch → thoát 1)
//       node tai-anh-dau-s06.mjs --chot <thư mục lượt>      chốt manifest.json khi lượt bị ngắt
// Thoát: 0 xong (đủ nấc / hết đầu vào) · 3 bị chặn (403/429) · 1 lỗi hệ thống.
import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GOC_MAC_DINH = join(ROOT, "state", "s06-anh-dau");
const GIOI_HAN_MS = 20_000;
export const JITTER = [3000, 6000]; // ms nghỉ giữa hai lời — chậm hơn trần 0,6–1,8 s của bộ thu S06
export const UAS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
];
const FS = { mkdir, appendFile, readFile, writeFile };

/** Tên tệp trong kho = đoạn cuối của đường dẫn ảnh; chỉ nhận https + đuôi ảnh + ký tự lành. */
export function tenTepTuUrl(url) {
  let u;
  try { u = new URL(String(url)); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const b = u.pathname.split("/").pop() ?? "";
  return /^[A-Za-z0-9_-]+\.(jpe?g|png|webp|gif|avif)$/.test(b) ? b : null;
}

/** Loại ảnh theo số ma thuật đầu tệp — null khi thân không phải ảnh (trang lỗi trả 200, JSON…). */
export function nhanDangAnh(buf) {
  if (!buf || buf.length < 12) return null;
  const s = (a, b) => buf.subarray(a, b).toString("latin1");
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (s(0, 8) === "\x89PNG\r\n\x1a\n") return "png";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return "webp";
  if (s(0, 6) === "GIF87a" || s(0, 6) === "GIF89a") return "gif";
  if (s(4, 8) === "ftyp" && /^avi[fs]/.test(s(8, 12))) return "avif";
  return null;
}

/** Lỗi mạng → nhãn gọn, KHÔNG mang thông điệp thô (đường dẫn/tên miền không được vào nhật ký). */
export const tenLoiMang = (e) => (/^(Abort|Timeout)Error$/.test(e?.name) ? "timeout" : "mang");

/** Tập tên tệp đã có trong kho (chi-mục ghi thêm). Chưa có chi-mục → tập rỗng. */
export async function docChiMuc(f, readFileFn = readFile) {
  let vanBan = "";
  try { vanBan = await readFileFn(f, "utf8"); } catch (e) { if (e.code !== "ENOENT") throw e; }
  return new Set(vanBan.split("\n").filter(Boolean).map((l) => JSON.parse(l).file));
}

/** Phép chọn chỉ-đọc: ảnh đầu của tin mới nhất, một ảnh một dòng, bỏ tệp đã có trong kho. */
export async function chonTin(db, { soTin, boQua = new Set() }) {
  const { rows } = await db.query(
    `WITH t AS (
       SELECT list_id, snapshot_id, images->'images'->>0 AS url, list_time
       FROM stg_chotot_ads
       WHERE jsonb_typeof(images) = 'object' AND jsonb_typeof(images->'images') = 'array'
         AND jsonb_array_length(images->'images') > 0
     ), d AS (SELECT DISTINCT ON (url) * FROM t ORDER BY url, list_time DESC, list_id DESC)
     SELECT list_id, snapshot_id, url FROM d ORDER BY list_time DESC, list_id DESC LIMIT $1`,
    [soTin + boQua.size],
  );
  const da = new Set();
  return rows
    .filter((r) => {
      const f = tenTepTuUrl(r.url);
      if (!f || boQua.has(f) || da.has(f)) return false;
      da.add(f);
      return true;
    })
    .slice(0, soTin);
}

/** Chốt manifest.json từ nhật ký của lượt — ghi MỘT lần (cờ 'wx'), đã có thì ném EEXIST. */
export async function chotManifest(dir, { fs = FS } = {}) {
  let vanBan = "";
  try { vanBan = await fs.readFile(join(dir, "manifest.jsonl"), "utf8"); } catch (e) { if (e.code !== "ENOENT") throw e; }
  const files = [];
  const loi = [];
  const dem = { anh_moi: 0, da_co: 0 };
  for (const l of vanBan.split("\n").filter(Boolean)) {
    const r = JSON.parse(l);
    if (r.trang_thai === "moi") { dem.anh_moi++; files.push({ name: r.file, sha256: r.sha256, bytes: r.bytes }); }
    else if (r.trang_thai === "da-co") dem.da_co++;
    else loi.push({ list_id: r.list_id, file: r.file ?? null, loi: r.loi });
  }
  const manifest = {
    schemaVersion: 1,
    snapshotId: basename(dir),
    source: "S06",
    kind: "anh-dau",
    finishedAt: new Date().toISOString(),
    counts: { ...dem, loi: loi.length },
    files,
    loi,
  };
  await fs.writeFile(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2), { flag: "wx" });
  return manifest;
}

/** Kiểm kho: tính lại sha256 từng tệp của manifest.json — trả { tong, khop, lech[] } (tệp thiếu cũng tính lệch). */
export async function kiemManifest(dir, { fs = FS } = {}) {
  const m = JSON.parse(await fs.readFile(join(dir, "manifest.json"), "utf8"));
  const khop = { tong: m.files.length, khop: 0, lech: [] };
  for (const f of m.files) {
    let h = null;
    try { h = createHash("sha256").update(await fs.readFile(join(dir, "anh", f.name))).digest("hex"); } catch { /* thiếu = lệch */ }
    if (h === f.sha256) khop.khop++;
    else khop.lech.push(f.name);
  }
  return khop;
}

/**
 * Chạy một lượt. `dong` đã theo thứ tự ưu tiên. Trả số đo; manifest.json luôn được chốt (cả khi bị chặn).
 * fs/fetchFn/nguFn/random tiêm được để test không gọi mạng, không chờ.
 */
export async function chay({
  dong, goc, maLuot, toiDa,
  toiDaThu = Number.POSITIVE_INFINITY,
  jitterMin = JITTER[0], jitterMax = JITTER[1],
  fetchFn = fetch, gioiHanMs = GIOI_HAN_MS,
  nguFn = (ms) => sleep(ms), random = Math.random,
  fs = FS, out = () => {},
  dung = { yeuCau: false }, // tín hiệu ngoài đặt yeuCau → dừng ở đầu dòng kế
}) {
  if (!/^[A-Za-z0-9_-]+$/.test(maLuot)) throw new Error(`mã lượt chỉ nhận [A-Za-z0-9_-]: '${maLuot}'`);
  const batDau = new Date();
  await fs.mkdir(goc, { recursive: true });
  await fs.mkdir(join(goc, maLuot)); // lượt = thư mục MỚI: trùng tên thì ném EEXIST, không chạy đè
  const dir = join(goc, maLuot);
  const dirAnh = join(dir, "anh");
  await fs.mkdir(dirAnh);
  const fChiMuc = join(goc, "chi-muc.jsonl");
  const fNhatKy = join(dir, "manifest.jsonl");
  const daCo = await docChiMuc(fChiMuc, fs.readFile);
  const st = { maLuot, dir, daTai: 0, daCo: 0, tongThu: 0, loi: {}, loiChiTiet: [], bytes: 0, biChan: null, lyDoDung: null, batDau, ketThuc: null, manifest: null };
  const ghi = (ban) => fs.appendFile(fNhatKy, `${JSON.stringify(ban)}\n`);
  const demLoi = (d, ten, file = undefined) => {
    st.loi[ten] = (st.loi[ten] ?? 0) + 1;
    st.loiChiTiet.push({ list_id: d.list_id, loi: ten });
    return ghi({ list_id: d.list_id, snapshot_id: d.snapshot_id, file, trang_thai: "loi", loi: ten, luc: new Date().toISOString() });
  };
  try {
    for (const d of dong) {
      if (dung.yeuCau) { st.lyDoDung = "tin-hieu"; break; }
      if (st.daTai >= toiDa) { st.lyDoDung = "du-nac"; break; } // đủ nấc → dừng, không tự lên nấc
      if (st.tongThu >= toiDaThu) { st.lyDoDung = "het-so-thu"; break; }
      const file = tenTepTuUrl(d.url);
      if (!file) { await demLoi(d, "url-hong"); continue; }
      if (daCo.has(file)) { st.daCo++; await ghi({ list_id: d.list_id, snapshot_id: d.snapshot_id, file, trang_thai: "da-co" }); continue; }
      let res = null;
      let loi = null;
      for (let thu = 1; thu <= 3; thu++) {
        st.tongThu++;
        try {
          // accept: image/* — không đưa webp/avif lên trước, để nhận đúng định dạng gốc của tệp
          res = await fetchFn(d.url, {
            headers: { "user-agent": UAS[Math.floor(random() * UAS.length)], accept: "image/*" },
            signal: AbortSignal.timeout(gioiHanMs),
          });
          loi = null;
        } catch (e) { res = null; loi = tenLoiMang(e); }
        if (res?.status === 403 || res?.status === 429) break; // bị chặn → dừng cả lượt, không thử lại
        if (res?.status === 404 || res?.ok) break; // 404 không thử lại
        if (loi && thu === 3) break;
        if (thu < 3) await nguFn(1500 * thu); // lỗi mạng/5xx: thử lại như bộ thu S06
      }
      if (res?.status === 403 || res?.status === 429) {
        st.biChan = res.status;
        await demLoi(d, `chan-${res.status}`, file);
        st.lyDoDung = "bi-chan";
        break;
      }
      if (loi) { await demLoi(d, loi, file); continue; }
      if (res.status === 404) { await demLoi(d, "404", file); continue; }
      if (!res.ok) { await demLoi(d, `http-${res.status}`, file); continue; }
      let buf;
      try { buf = Buffer.from(await res.arrayBuffer()); } catch (e) { await demLoi(d, tenLoiMang(e), file); continue; }
      const loai = nhanDangAnh(buf);
      if (!loai) { await demLoi(d, "khong-phai-anh", file); continue; }
      const sha256 = createHash("sha256").update(buf).digest("hex");
      try { await fs.writeFile(join(dirAnh, file), buf, { flag: "wx" }); } // chỉ ghi mới
      catch (e) { if (e.code === "EEXIST") { await demLoi(d, "tep-trung", file); continue; } throw e; }
      await ghi({ list_id: d.list_id, snapshot_id: d.snapshot_id, file, bytes: buf.length, sha256, loai, content_type: res.headers.get("content-type"), trang_thai: "moi", luc: new Date().toISOString() });
      await fs.appendFile(fChiMuc, `${JSON.stringify({ file, sha256, bytes: buf.length, ma_luot: maLuot })}\n`);
      daCo.add(file);
      st.daTai++;
      st.bytes += buf.length;
      if (st.daTai % 100 === 0) out(`  ${st.daTai}/${toiDa} ảnh · ${(st.bytes / 1048576).toFixed(1)} MB · ${Math.round((Date.now() - batDau) / 60_000)}′`);
      await nguFn(jitterMin + random() * (jitterMax - jitterMin));
    }
  } finally {
    st.ketThuc = new Date();
    st.manifest = await chotManifest(dir, { fs });
  }
  if (!st.lyDoDung) st.lyDoDung = "het-dau-vao";
  return st;
}

function args() {
  const a = process.argv.slice(2);
  const flag = (k, d) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : d; };
  return { a, flag };
}

async function main() {
  const { a, flag } = args();
  const goc = process.env.S06_ANH_ROOT ?? GOC_MAC_DINH;
  const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  if (a.includes("--kiem")) {
    const dir = flag("kiem");
    if (!dir) throw new Error("--kiem cần thư mục lượt");
    const k = await kiemManifest(dir);
    console.log(`${k.lech.length ? "❌" : "✅"} kiểm ${basename(dir)}: băm khớp ${k.khop}/${k.tong}${k.lech.length ? ` · lệch ${k.lech.length}` : ""}`);
    if (k.lech.length) process.exitCode = 1;
    return;
  }
  if (a.includes("--chot")) {
    const dir = flag("chot");
    if (!dir) throw new Error("--chot cần thư mục lượt");
    const m = await chotManifest(dir);
    console.log(`✅ chốt ${m.snapshotId}: ${m.counts.anh_moi} ảnh · ${m.counts.loi} dòng lỗi`);
    return;
  }
  if (a.includes("--chon")) {
    const ra = flag("chon");
    const soTin = Number(flag("so-tin", "1100"));
    if (!ra || !Number.isInteger(soTin) || soTin < 1) throw new Error("--chon cần <ra.jsonl> và --so-tin nguyên dương");
    const pg = (await import("pg")).default;
    const c = new pg.Client({ connectionString: DB_URL });
    await c.connect();
    try {
      await c.query("SET default_transaction_read_only = on"); // phép chọn chỉ đọc
      await mkdir(goc, { recursive: true });
      const boQua = await docChiMuc(join(goc, "chi-muc.jsonl"));
      const dong = await chonTin(c, { soTin, boQua });
      await writeFile(ra, dong.map((d) => `${JSON.stringify(d)}\n`).join(""), { flag: "wx" });
      console.log(`✅ chọn ${dong.length} tin (bỏ ${boQua.size} tệp đã có trong chi mục) → ${ra}`);
    } finally { await c.end(); }
    return;
  }
  const vao = flag("vao");
  const toiDa = Number(flag("toi-da", "1000"));
  if (!vao || !Number.isInteger(toiDa) || toiDa < 1) throw new Error("--vao cần <vào.jsonl>; --toi-da nguyên dương");
  const dong = (await readFile(vao, "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const hong = dong.filter((d) => !Number.isFinite(Number(d.list_id)) || typeof d.url !== "string").length;
  if (hong > 0) throw new Error(`${hong}/${dong.length} dòng đầu vào thiếu list_id hoặc url — dừng, không gọi nguồn`);
  const toiDaThu = Number(flag("toi-da-thu", String(Math.round(toiDa * 1.5))));
  const maLuot = flag("ma-luot") ?? `s06-anh-dau__${new Date().toISOString().replace(/[:.]/g, "").slice(0, 17)}`;
  const che = (s) => a.includes(s);
  const random = Math.random;
  if (che("--dry")) { console.log(`[dry] ${dong.length} dòng · tối đa ${toiDa} ảnh / ${toiDaThu} lời · kho ${join(goc, maLuot)} (không gọi nguồn)`); return; }
  const dung = { yeuCau: false };
  process.once("SIGINT", () => { dung.yeuCau = true; });
  process.once("SIGTERM", () => { dung.yeuCau = true; });
  const st = await chay({
    dong, goc, maLuot, toiDa, toiDaThu,
    jitterMin: Number(flag("jitter-min", JITTER[0])), jitterMax: Number(flag("jitter-max", JITTER[1])),
    out: console.log, random, dung,
  });
  const tongLoi = Object.values(st.loi).reduce((a, b) => a + b, 0);
  const chiTiet = tongLoi ? ` (${Object.entries(st.loi).map(([k, v]) => `${k}: ${v}`).join(", ")})` : "";
  const kb = st.daTai ? (st.bytes / 1024 / st.daTai).toFixed(1) : "0";
  console.log(
    `${st.biChan ? "⛔" : "✅"} S06 ảnh đầu · lượt ${maLuot}: mới ${st.daTai}/${toiDa} · có sẵn ${st.daCo} · lời ${st.tongThu} · lỗi ${tongLoi}${chiTiet} · ` +
      `${(st.bytes / 1048576).toFixed(1)} MB (${kb} KB/ảnh) · ${((st.ketThuc - st.batDau) / 60_000).toFixed(1)}′ · dừng: ${st.lyDoDung} · kho: ${st.dir}`,
  );
  if (st.biChan) process.exitCode = 3;
}

// AggregateError (vd ECONNREFUSED khi DB chết) có message rỗng — in đủ code + errors.
const errDetail = (e) => {
  const parts = [e?.code, e?.message].filter(Boolean);
  if (e instanceof AggregateError && e.errors?.length) parts.push(e.errors.map(String).join("; "));
  if (parts.length === 0) parts.push(e?.stack ?? String(e));
  return parts.join(" — ");
};

if (process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error("❌", errDetail(e)); process.exitCode = 1; });
}
