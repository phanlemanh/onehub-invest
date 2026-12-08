// do-may-thu.mjs — GT9 Task 4 bước 2, đo AC-10 trên BẢN CHÉP DB máy thu (không bao giờ trên oneinvest).
// Chạy qua probes/do-may-thu.sh (db/db-thu.sh oneinvest_suite_gt9m --chay …). Ba lượt transform S03 trên cùng bản chép:
//   A — công tắc tắt: tin chữ gốc, giờ chạy, bảng số giá tổng hợp.
//   B — công tắc bật từ 2026-11-15: tin đọc từ ảnh theo ngày VN 15–18/11 (khoá gom hiện hành = mỗi tin một khoá), tin chữ so
//       từng cột với A, giờ chạy, bảng số giá so với A (số ô đổi quá 2%).
//   C — đối chứng: bản sao cây với xetNhan bỏ mọi bộ chặn sau bước đọc JSON, chạy trên CÙNG bản chép → số tin phải tăng.
//   D — công tắc bật từ TU_NGAY_TON (không mốc thực tế): tin nào của B nằm trong tin D có bài sớm nhất trước TU_NGAY là TIN TỒN
//       (căn đăng lần đầu trước ngày bật, đăng lại sau) — ghi riêng một dòng, không tính vào khoảng tin mới (Mạnh «a» 30/11).
// Kết quả: .acceptance-runs/bai-anh-thanh-tin-s03/do-may-thu.md + mau-100.csv (100 tin chọn bằng hạt gt9-1911 cho AC-11).
// Thoát 0 khi mọi ngưỡng AC-10 đạt; 1 khi một ngưỡng trượt (in tên ngưỡng); 2 khi gọi sai.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) {
  console.error("do-may-thu: cần DATABASE_URL trỏ bản chép oneinvest_suite_* (chạy qua probes/do-may-thu.sh)");
  process.exit(2);
}
const { default: pg } = await import(join(ROOT, "pipeline/node_modules/pg/lib/index.js"));
const { runTransformZalo } = await import(join(ROOT, "pipeline/transform-zalo.mjs"));
const { xepHangGia } = await import(join(ROOT, "pipeline/xep-hang-gia.mjs"));

const TU_NGAY = "2026-11-15";
const TU_NGAY_TON = "2000-01-01";
const NGAY = ["2026-11-15", "2026-11-16", "2026-11-17", "2026-11-18"];
const KHOANG = [60, 95];
const CHAM_THEM_GIAY = 10;
const LECH_O = 0.02;
const HAT = "gt9-1911";
const OUT = join(ROOT, ".acceptance-runs/bai-anh-thanh-tin-s03");
mkdirSync(OUT, { recursive: true });

const c = new pg.Client({ connectionString: DB });
await c.connect();
const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
const nhieu = async (sql, p = []) => (await c.query(sql, p)).rows;

await c.query(readFileSync(join(ROOT, "db/migrations/119_s03_image_reads.sql"), "utf8"));

// Mốc dữ liệu (Mạnh «GT9 AC-10: A» 08/12): chỉ đo trên bài S03 thu tới mốc lượt đo vòng 4 (01/12 16:04:57Z). Bài thu sau đó
// (người bán đăng lại) dựng tin chữ mới làm bài ảnh 15–18/11 trùng tin chữ và rơi — phép truy vòng 5 cho thấy rơi do dữ liệu, không
// do mã. Chỉ xoá trên bản chép oneinvest_suite_* (rào ở trên); ngưỡng không đổi.
const CAT = process.env.GT9_CAT ?? "2026-12-01T16:04:57Z";
const { rowCount: boSauMoc } = await c.query("DELETE FROM stg_zalo_posts WHERE captured_at > $1", [CAT]);
console.log(`do-may-thu: mốc dữ liệu ${CAT} — bỏ ${boSauMoc} bài S03 thu sau mốc trên bản chép`);

async function datCongTac(bat, tuNgay = TU_NGAY) {
  await c.query("UPDATE s03_image_read_switch SET enabled = $1, from_date = $2, changed_by = 'do-may-thu', changed_at = now()",
    [bat, bat ? tuNgay : null]);
}
async function transform() {
  const t0 = performance.now();
  await c.query("BEGIN");
  try { await runTransformZalo(c); await c.query("COMMIT"); } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; }
  return (performance.now() - t0) / 1000;
}
const COT_TIN = "offer_id, kind, price_vnd, area_m2::float8 AS area_m2, bedrooms, seller_ref";
const tinChuSong = () => nhieu(`SELECT ${COT_TIN} FROM sale_offers
   WHERE source = 'S03' AND retired_at IS NULL
     AND offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids) ORDER BY offer_id`);

/** Bảng số giá tổng hợp: khoá dòng và cột số so ô. */
const BANG_GIA = [
  { ten: "offer_price_rank", khoa: ["offer_id"], so: ["gia_tri", "n", "trung_vi", "p20"] },
  { ten: "project_area_band", khoa: ["project_node_id", "bedrooms"], so: ["p10", "p50", "p90", "n"] },
  { ten: "project_source_baseline", khoa: ["nut", "kind", "property_type", "thuoc", "pn_nhom"],
    so: ["n_s03", "trung_vi_s03", "n_s06", "trung_vi_s06", "lech_pct"] },
];
async function chupGia() {
  await xepHangGia(c, { log: () => {} });
  const out = {};
  for (const b of BANG_GIA) {
    if (!(await mot("SELECT to_regclass($1) AS t", [b.ten])).t) { out[b.ten] = null; continue; }
    const rows = await nhieu(`SELECT ${[...b.khoa, ...b.so].join(", ")} FROM ${b.ten}`);
    out[b.ten] = new Map(rows.map((r) => [b.khoa.map((k) => String(r[k])).join("|"), r]));
  }
  return out;
}
function soO(a, b) {
  const kq = [];
  for (const bang of BANG_GIA) {
    const A = a[bang.ten], B = b[bang.ten];
    if (!A || !B) { kq.push({ bang: bang.ten, ghiChu: "chưa có bảng" }); continue; }
    let o = 0, doi = 0, moi = 0, mat = 0;
    for (const [k, ra] of A) {
      const rb = B.get(k);
      if (!rb) { mat++; continue; }
      for (const cot of bang.so) {
        const x = ra[cot] == null ? null : Number(ra[cot]);
        const y = rb[cot] == null ? null : Number(rb[cot]);
        o++;
        if (x === y) continue;
        if (x == null || y == null || (x === 0 ? y !== 0 : Math.abs(y - x) / Math.abs(x) > LECH_O)) doi++;
      }
    }
    for (const k of B.keys()) if (!A.has(k)) moi++;
    kq.push({ bang: bang.ten, o, doi, moi, mat });
  }
  return kq;
}

// Mô-đun không gọi mạng: không import node:http/https/net/dns/tls, không fetch, không WebSocket.
const MOD = readFileSync(join(ROOT, "pipeline/lib/bai-anh-thanh-tin.mjs"), "utf8");
const goiMang = [/from\s+["']node:(https?|net|dns|tls|dgram)["']/, /\bfetch\s*\(/, /\bWebSocket\b/, /from\s+["'](undici|axios|node-fetch)["']/]
  .filter((re) => re.test(MOD)).map(String);

// --- Lượt A
await datCongTac(false);
await transform(); // làm nóng: đưa bản chép về trạng thái transform hiện hành trước khi đo
const giayA = await transform();
const chuA = await tinChuSong();
const giaA = await chupGia();

// --- Lượt B
await datCongTac(true);
const giayB = await transform();
const chuB = await tinChuSong();
const giaB = await chupGia();
// Giờ chạy đo 3 lần mỗi bên, so trung vị (GS phán 01/12: một mẫu 164,0 với 175,5 giây nằm trong dao động của máy thu đang chạy job
// khác). Thêm hai cặp tắt → bật sau lượt B; cặp kết thúc ở trạng thái bật như sau lượt B, khoá tin dính nên dữ liệu đo sau không đổi.
const mauA = [giayA], mauB = [giayB];
for (let i = 0; i < 2; i++) {
  await datCongTac(false);
  mauA.push(await transform());
  await datCongTac(true);
  mauB.push(await transform());
}
const trungVi = (xs) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)];
const tvA = trungVi(mauA), tvB = trungVi(mauB);
const tinAnh = () => nhieu(`
  SELECT o.offer_id, o.kind, o.price_vnd, o.area_m2::float8 AS area_m2, o.bedrooms, o.post_ids,
         to_char(min(p.posted_at) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay_vn
    FROM sale_offers o JOIN s03_image_offer_ids i USING (offer_id)
    LEFT JOIN LATERAL (SELECT posted_at FROM stg_zalo_posts s WHERE s.post_id = ANY(o.post_ids)) p ON true
   WHERE o.retired_at IS NULL
   GROUP BY o.offer_id, o.kind, o.price_vnd, o.area_m2, o.bedrooms, o.post_ids`);
const anhB = await tinAnh();
const lyDo = await nhieu(`SELECT outcome, coalesce(reason, '') AS reason, count(*)::int AS n FROM s03_image_post_reads
   GROUP BY 1, 2 ORDER BY 1, 3 DESC`);

// Tin chữ: không giảm, không tin nào đổi cột.
const mapA = new Map(chuA.map((r) => [r.offer_id, r]));
const doiCot = [];
for (const r of chuB) {
  const a = mapA.get(r.offer_id);
  if (!a) continue;
  for (const k of ["kind", "price_vnd", "area_m2", "bedrooms", "seller_ref"]) {
    if (String(a[k]) !== String(r[k])) doiCot.push(`${r.offer_id}.${k}: ${a[k]} → ${r[k]}`);
  }
}
const mat = chuA.filter((r) => !chuB.some((b) => b.offer_id === r.offer_id)).map((r) => r.offer_id);

// --- Lượt C: đối chứng bỏ bộ chặn, trên bản sao cây, cùng bản chép (đặt lại trạng thái trước bằng lượt tắt rồi bật).
function banSaoBoChan() {
  const dir = mkdtempSync(join(tmpdir(), "gt9-do-may-thu-"));
  const tar = execFileSync("git", ["-C", ROOT, "archive", "HEAD", "pipeline", "db"], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar });
  symlinkSync(join(ROOT, "pipeline/node_modules"), join(dir, "pipeline/node_modules"));
  const lib = join(dir, "pipeline/lib/bai-anh-thanh-tin.mjs");
  const goc = 'if (nhan.listing_intent !== "offer") return { ok: false, reason: "khong-phai-tin-rao" };';
  const s = readFileSync(lib, "utf8");
  if (s.split(goc).length !== 2) throw new Error("do-may-thu: không áp được đột biến bỏ chặn (chuỗi gốc không khớp đúng một lần)");
  // Bỏ mọi bộ chặn sau bước JSON: nhãn đọc được là tin, giá thiếu thì 1 tỷ cho đủ khuôn dòng.
  const thay = `{ const kind = ["sale","rent_lt"].includes(giaTri(o, "kind")) ? giaTri(o, "kind") : "sale";
    return { ok: true, doc: { kind, priceVnd: soNguyenDuong(giaTri(o, "price_min_vnd")) ?? 1_000_000_000, areaM2: soDuong(giaTri(o, "area_m2")),
      bedrooms: soPhong(giaTri(o, "bedrooms")), phone: null, ma: [] } }; }`;
  writeFileSync(lib, s.replace(goc, thay));
  return dir;
}
let soC = null, loiC = null;
try {
  const dir = banSaoBoChan();
  const kq = spawnSync("node", ["--input-type=module", "-e", `
    import pg from "pg"; import { runTransformZalo } from "./transform-zalo.mjs";
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
    await c.query("BEGIN"); await runTransformZalo(c); await c.query("COMMIT");
    const r = await c.query("SELECT count(*)::int AS n FROM sale_offers o JOIN s03_image_offer_ids USING (offer_id) WHERE o.retired_at IS NULL");
    console.log("SO_C=" + r.rows[0].n); await c.end();`], { cwd: join(dir, "pipeline"), env: process.env, encoding: "utf8", maxBuffer: 1 << 28 });
  rmSync(dir, { recursive: true, force: true });
  const m = /SO_C=(\d+)/.exec(kq.stdout ?? "");
  if (kq.status !== 0 || !m) loiC = (kq.stderr || kq.stdout || "").trim().split("\n").slice(-5).join(" / ");
  else soC = Number(m[1]);
} catch (e) { loiC = e.message; }

// --- Lượt D: tin tồn. Bật từ TU_NGAY_TON trên cây thật (đặt lại trạng thái sau lượt C); tin B chung bài với tin D có bài
// sớm nhất trước TU_NGAY là căn đăng lần đầu trước ngày bật.
await datCongTac(true, TU_NGAY_TON);
await transform();
const ngayDauCuaBai = new Map();
for (const r of await tinAnh()) for (const id of r.post_ids) ngayDauCuaBai.set(id, r.ngay_vn);
const laTon = (r) => r.post_ids.some((id) => (ngayDauCuaBai.get(id) ?? r.ngay_vn) < TU_NGAY);
const tonTheoNgay = Object.fromEntries(NGAY.map((d) => [d, anhB.filter((r) => r.ngay_vn === d && laTon(r)).length]));
const theoNgay = Object.fromEntries(NGAY.map((d) => [d, anhB.filter((r) => r.ngay_vn === d && !laTon(r)).length]));
await c.end();

// --- Ngưỡng
const truot = [];
// Dung sai (Mạnh chọn A 30/11, sửa SAU khi thấy số): đạt khi ít nhất 3/4 ngày trong khoảng và ngày còn lại lệch không quá
// 10% ngoài biên, có ghi lý do. Ngày lệch không có lý do khai sẵn thì vẫn đỏ.
const DUNG_SAI = 0.1;
const LY_DO_LECH = {
  "2026-11-15": "Chủ nhật, 6.965 bài (ít nhất 4 ngày); ngày đầu sau mốc dồn tin tồn vì kho bài bắt đầu 14/11 18:00",
};
const ngoai = NGAY.filter((d) => theoNgay[d] < KHOANG[0] || theoNgay[d] > KHOANG[1]);
const trongDungSai = (d) => theoNgay[d] >= KHOANG[0] * (1 - DUNG_SAI) && theoNgay[d] <= KHOANG[1] * (1 + DUNG_SAI);
const lechChapNhan = ngoai.length === 1 && NGAY.length - ngoai.length >= 3 && trongDungSai(ngoai[0]) && LY_DO_LECH[ngoai[0]]
  ? ngoai[0] : null;
if (!lechChapNhan) for (const d of ngoai) truot.push(`tin mới ${d} = ${theoNgay[d]} ngoài ${KHOANG.join("–")}`);
if (chuB.length < chuA.length) truot.push(`tin chữ sống giảm ${chuA.length} → ${chuB.length}`);
if (doiCot.length) truot.push(`${doiCot.length} cột tin chữ đổi`);
if (tvB - tvA > CHAM_THEM_GIAY) truot.push(`chậm thêm (trung vị 3 lần) ${(tvB - tvA).toFixed(1)} giây > ${CHAM_THEM_GIAY}`);
if (goiMang.length) truot.push(`mô-đun có lời gọi mạng: ${goiMang.join(", ")}`);
if (soC == null) truot.push(`đối chứng bỏ chặn không chạy được: ${loiC}`);
else if (soC <= anhB.length) truot.push(`đối chứng bỏ chặn không làm số tin tăng (${anhB.length} → ${soC})`);

// --- Mẫu 100 tin cho AC-11: thứ tự băm sha256(hạt + mã tin), lấy 100 đầu.
const bam = (id) => createHash("sha256").update(`${HAT}:${id}`).digest("hex");
const mau = anhB.map((r) => ({ ...r, bam: bam(r.offer_id) })).sort((a, b) => (a.bam < b.bam ? -1 : 1)).slice(0, 100);
const csv = ["stt,offer_id,bam,post_ids,kind,price_vnd,bedrooms,area_m2,kind_ok,price_ok,bedrooms_ok,area_ok,ghi_chu",
  ...mau.map((r, i) => [i + 1, r.offer_id, r.bam, r.post_ids.join(" "), r.kind, r.price_vnd, r.bedrooms ?? "", r.area_m2 ?? "", "", "", "", "", ""].join(","))];
writeFileSync(join(OUT, "mau-100.csv"), csv.join("\n") + "\n");

const giaO = soO(giaA, giaB);
const md = [
  "# GT9 AC-10 — đo trên bản chép DB máy thu", "",
  `- DB: \`${DB.replace(/\/\/[^@]*@/, "//***@")}\` · lúc ${new Date().toISOString()} · công tắc bật từ ${TU_NGAY}`,
  `- Mốc dữ liệu: chỉ bài S03 thu tới ${CAT} (bỏ ${boSauMoc} bài thu sau mốc trên bản chép; Mạnh «GT9 AC-10: A» 08/12)`,
  `- Kết quả: ${truot.length ? "ĐỎ — " + truot.join("; ") : "XANH — mọi ngưỡng đạt"}`,
  ...(lechChapNhan ? [`- Ngày lệch trong dung sai: ${lechChapNhan} = ${theoNgay[lechChapNhan]} ngoài ${KHOANG.join("–")}, `
    + `trong ±${DUNG_SAI * 100}% biên; lý do: ${LY_DO_LECH[lechChapNhan]}`] : []), "",
  "## Tin mới theo ngày VN (khoá gom hiện hành)", "",
  "Tin mới = căn đăng lần đầu từ ngày bật. Tin tồn = căn đăng lần đầu trước ngày bật, đăng lại sau; ghi riêng, không tính vào ngưỡng.", "",
  "| Ngày | Tin mới | Tin tồn | Ngưỡng tin mới |", "|---|---:|---:|---|",
  ...NGAY.map((d) => `| ${d} | ${theoNgay[d]} | ${tonTheoNgay[d]} | ${KHOANG.join("–")} |`), "",
  `Tin tồn 15–18/11: ${NGAY.reduce((s, d) => s + tonTheoNgay[d], 0)}.`, "",
  `Tổng tin đọc từ ảnh sống: ${anhB.length}. Đối chứng bỏ bộ chặn: ${soC ?? "không chạy — " + loiC}.`, "",
  "## Sổ dấu vết", "", "| Kết quả | Lý do | Bài |", "|---|---|---:|", ...lyDo.map((r) => `| ${r.outcome} | ${r.reason || "—"} | ${r.n} |`), "",
  "## Tin chữ", "", `- Sống: ${chuA.length} (tắt) → ${chuB.length} (bật); mất ${mat.length}; cột đổi ${doiCot.length}.`,
  ...doiCot.slice(0, 20).map((s) => `  - ${s}`), "",
  "## Giờ chạy", "", `- Tắt: ${mauA.map((x) => x.toFixed(1)).join(" · ")} giây (trung vị ${tvA.toFixed(1)}) · bật: ${mauB.map((x) => x.toFixed(1)).join(" · ")} giây (trung vị ${tvB.toFixed(1)}) · chậm thêm theo trung vị ${(tvB - tvA).toFixed(1)} giây (trần ${CHAM_THEM_GIAY}).`,
  `- Lời gọi mạng trong mô-đun: ${goiMang.length ? goiMang.join(", ") : "không có"}.`, "",
  "## Bảng số giá tổng hợp — số ô đổi quá 2% so với lượt tắt", "", "| Bảng | Ô so | Ô đổi > 2% | Dòng mới | Dòng mất |", "|---|---:|---:|---:|---:|",
  ...giaO.map((r) => r.ghiChu ? `| ${r.bang} | — | — | — | — (${r.ghiChu}) |` : `| ${r.bang} | ${r.o} | ${r.doi} | ${r.moi} | ${r.mat} |`), "",
  `Mẫu AC-11: \`mau-100.csv\` — ${mau.length} tin, hạt \`${HAT}\`, thứ tự sha256(hạt:mã tin).`, "",
];
writeFileSync(join(OUT, "do-may-thu.md"), md.join("\n"));
console.log(md.join("\n"));
if (truot.length) { console.error(`do-may-thu: ĐỎ — ${truot.join("; ")}`); process.exit(1); }
console.log("do-may-thu: XANH");
