// collect-chotot.mjs — Adapter nguồn S06 "Chợ Tốt" (gateway API công khai).
//
// Vai trò trong kiến trúc (docs/research/investment-pipeline-4-stages.md):
//   VẢI CÔNG KHAI tầng P2 — thước median giá/m² + trend theo ngày + giá thuê LTR.
//   KHÔNG phải nguồn contact (phone=null ở list API — reveal per-ad là việc khác).
//
// Cách hoạt động: GET gateway.chotot.com/v1/public/ad-listing (không auth),
// ghi raw snapshot ĐÚNG DATA-CONTRACT (schemaVersion 1, gzip + sha256 manifest)
// vào collector/snapshots/<city>/ — cùng format SnapshotWriter để import-chotot
// tiêu thụ. KHÔNG qua /agent-report (đó là luồng tin text Zalo/FB).
//
// CCP: jitter 0,6–1,8s giữa page + xoay User-Agent + cap pages/feed.
// Chạy:  node collect-chotot.mjs [--pages N] [--dry]
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SNAP_ROOT = process.env.CHOTOT_SNAP_ROOT ?? join(ROOT, "collector", "snapshots");
const API = process.env.CHOTOT_API ?? "https://gateway.chotot.com/v1/public/ad-listing"; // 2610-13: env cho test nhà cung cấp giả
// ZC43: cả lượt được gọi thêm tối đa chừng này lần để chia nhỏ các trang hỏng. Một tin hỏng tốn 12 lần ở mỗi mục, tin căn hộ nằm ở hai mục:
// đủ cho năm tin căn hộ hỏng cùng lúc, thêm chưa tới 8% số lời gọi của một lượt đủ (khoảng 1.570). Không kể thử lại vì lỗi mạng.
const LOI_GOI_THEM_TOI_DA = 120;
// ZC43: có mục thu dở → vẫn ghi bản thu, thoát mã này. chotot-daily.sh nạp phần đã thu rồi kết thúc bằng chính mã ấy để cảnh báo kêu.
const MA_THU_DO = 4;

// 2610-13 (TV2b): vùng chỉ từ DB qua luật vong-doi (source_groups.status,
// nguồn sự thật từ 047) — KHÔNG còn FALLBACK_REGIONS. DB lỗi → NÉM (main
// bắt → exit 1, fail-closed); nguồn/vùng không active bị isRunnable chặn.
import { isRunnable, docTrangThai } from "./lib/vong-doi.mjs";
import { quetMuc } from "./lib/quet-muc-s06.mjs";
async function loadRegions() {
  const pg = (await import("pg")).default;
  const c = new pg.Client({
    connectionString:
      process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
  });
  try {
    await c.connect();
    const src = (await c.query(`SELECT code, status FROM source_registry WHERE code = 'S06'`)).rows[0] ?? null;
    const { rows } = await c.query(
      `SELECT group_key, params, status FROM source_groups WHERE source_code = 'S06' ORDER BY id`,
    );
    // 2610-13 vòng 3: vùng active thiếu cả hai mã → in một dòng mã + params-hong
    // (thay vì bỏ lặng lẽ — quản trị /ops/sources thấy ngay mà sửa)
    // 0111-2: params.region = mã TỈNH (tham số `region` của API — hệ mã riêng:
    // 12 HN · 13 HCM · 3 ĐN · 2 HP · 7 BD · 34 KH) được ƯU TIÊN; region_v2 (mã
    // phường, tham số `region_v2`) giữ nguyên cho các vùng đã chạy — HN/HCM/ĐN
    // không đổi hành vi.
    const kq = [];
    for (const r of rows) {
      const quyet = isRunnable(src, { status: r.status });
      if (!quyet.run) continue;
      const regionTinh = r.params?.region;
      const regionV2 = r.params?.region_v2;
      if (!regionTinh && !regionV2) {
        console.log(`S06 ${r.group_key} params-hong — thiếu region (tỉnh) hoặc region_v2 trong params`);
        continue;
      }
      kq.push({
        ...(regionTinh ? { region: regionTinh } : { region_v2: regionV2 }),
        city: r.group_key,
        cityCode: r.params.cityCode,
      });
    }
    return kq;
  } finally {
    await c.end().catch(() => {});
  }
}
// cg=1000 nhà đất | cg=1010 căn hộ; st=s bán | st=u thuê (type từng ad là
// chân lý — feed chỉ quyết định page nào duyệt).
const FEEDS = [
  { cg: 1000, st: "s", note: "nhà đất bán" },
  { cg: 1010, st: "s", note: "căn hộ bán" },
  { cg: 1000, st: "u", note: "nhà đất thuê" },
  { cg: 1010, st: "u", note: "căn hộ thuê" },
];

const UAS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = () => (process.env.CHOTOT_JITTER === "0" ? sleep(0) : sleep(600 + Math.random() * 1200)); // 2610-13: công tắc cho test
const ua = () => UAS[Math.floor(Math.random() * UAS.length)];

function argPages() {
  const i = process.argv.indexOf("--pages");
  // 1411-19: trần mặc định 210 trang/nguồn tin (was 25) — lượt thường đang bỏ sót ~3,5× tin
  // nhà đất (đo 14/11: 57.295 có thể lấy vs 16.189); dừng tự nhiên khi hết trang hoặc mốc 10.000 máy chủ.
  return i > 0 ? parseInt(process.argv[i + 1]) : parseInt(process.env.CHOTOT_MAX_PAGES ?? "210");
}
const MAX_PAGES = Number.isFinite(argPages()) ? argPages() : 25;
const DRY = process.argv.includes("--dry");

// BT4 lần 2 (claudedp-2512-9): hàm dựng bản ghi — tách nguyên khối item của vòng
// quét, main và test bên thu dùng chung (khối meta chỉ còn tại đây).
export function dungItemQuet(ad, region, feed, page) {
  return {
    source: "chotot-ads",
    sourceId: `ct-${ad.list_id}`,
    kind: "ad",
    fetchedAt: new Date().toISOString(),
    payload: ad,
    // 0111-2: meta mang đúng chế độ mã của vùng — `region` (tỉnh) hoặc `region_v2` (phường cũ);
    // importer lấy a.region_v2 từ payload trước.
    meta: { city: region.cityCode, ...("region" in region ? { region: region.region } : { region_v2: region.region_v2 }), cg: feed.cg, st: feed.st, page },
  };
}

/** `page`: trang của mục, chỉ để ghi vào lời lỗi. Tham số `page` gửi nguồn là vị trí chia cỡ, luôn nguyên vì CO_TRANG chia hết nhau. */
async function fetchPage(vung, feed, o, limit, page) {
  // 0111-2: vung mang `region` (mã tỉnh) hoặc `region_v2` (mã phường cũ) —
  // đúng một tham số khu vực lên API theo chế độ của vùng.
  const vungQs = vung.region !== undefined ? `region=${vung.region}` : `region_v2=${vung.region_v2}`;
  const url = `${API}?${vungQs}&cg=${feed.cg}&st=${feed.st}&o=${o}&page=${o / limit}&limit=${limit}&key_param_included=true`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": ua(), accept: "application/json" } });
      if (!res.ok) {
        // 1411-20 MỞ LẠI: 403/429 = bị chặn → ném NGAY lỗi đánh dấu dungLuot, KHÔNG thử lại
        // (đúng luật dừng khi bị chặn); lỗi mạng/5xx khác giữ cách thử lại cũ.
        if (res.status === 403 || res.status === 429) {
          const ch = new Error(`page ${page}: HTTP ${res.status}`);
          ch.dungLuot = true;
          throw ch;
        }
        // ZC43: 404 kèm lời «entity not found» = một tin trong trang làm nguồn từ chối cả trang. Thử lại vô ích, để quetMuc chia nhỏ.
        // 404 khác (đổi đường, dịch vụ gỡ) đi đường lỗi thường: mục dở, lượt báo hỏng.
        if (res.status === 404 && /entity not found/i.test(await res.text().catch(() => ""))) {
          throw Object.assign(new Error(`page ${page}: HTTP 404 vì một tin trong trang`), { trangHong: true });
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const body = await res.json();
      return body.ads ?? [];
    } catch (e) {
      if (e.dungLuot) throw e;
      if (e.trangHong) throw e;
      if (attempt === 3) throw new Error(`page ${page}: ${e.message} (đã thử ${attempt} lần)`);
      await sleep(1500 * attempt);
    }
  }
}

async function writeSnapshot(city, items, coverage, goc = SNAP_ROOT) {
  const ts = new Date().toISOString().replace(/[:.]/g, "").slice(0, 17);
  const snapshotId = `${city}__chotot-ads__${ts}`;
  const dir = join(goc, city, snapshotId);
  await mkdir(dir, { recursive: true });
  const files = [];
  for (let i = 0; i < items.length; i += 1000) {
    const name = `items-${String(files.length + 1).padStart(4, "0")}.json.gz`;
    const gz = gzipSync(JSON.stringify(items.slice(i, i + 1000)));
    await writeFile(join(dir, name), gz);
    files.push({ name, sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length });
  }
  const manifest = {
    schemaVersion: 1,
    snapshotId,
    city,
    source: "chotot-ads",
    startedAt: coverage.startedAt,
    finishedAt: new Date().toISOString(),
    counts: { items: items.length, failed: coverage.failed },
    coverage: { discovered: coverage.discovered, captured: items.length, failed: coverage.failed, methods: { gatewayApi: items.length }, notes: coverage.notes },
    files,
  };
  await writeFile(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}
// BT4 lần 2 (claudedp-2512-9): xuất hàm ghi — test bên thu trỏ thư mục tạm, main giữ nguyên gốc.
export { writeSnapshot };

async function main() {
  const startedAt = new Date().toISOString();
  // 2610-13: cổng NGUỒN trước mọi lời gọi — từ chối → 0 lời gọi, thoát 0,
  // một dòng mã + lý do; DB lỗi → thoát ≠0 (fail-closed).
  {
    const pg = (await import("pg")).default;
    const c = new pg.Client({
      connectionString:
        process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
    });
    try {
      await c.connect();
      const kq = await docTrangThai(c, "S06");
      await c.end();
      if (!kq.run) {
        console.log(`S06 ${kq.ly_do} — bỏ qua thu`);
        return;
      }
    } catch (e) {
      console.error(`S06 vong-doi lỗi — dừng (fail-closed): ${e.message}`);
      process.exit(1);
    }
  }
  let REGIONS = await loadRegions();
  if (REGIONS.length === 0) {
    console.log("S06 khong-con-vung-active — bỏ qua thu (0 vùng active)");
    return;
  }
  if (process.env.CHOTOT_REGIONS) {
    REGIONS = REGIONS.filter((r) => process.env.CHOTOT_REGIONS.split(",").includes(r.city));
  }
  console.log(`regions (source_groups): ${REGIONS.map((r) => r.city).join(", ")}`);
  const failedCaLuot = [];
  const notes = []; // cộng dồn qua các vùng: chạy bóng (pipeline/hang-viec/dot.mjs) đọc dãy vùng đã thu từ đây, đừng tách theo vùng
  const nganSach = { con: LOI_GOI_THEM_TOI_DA };
  for (const region of REGIONS) {
    const items = [];
    const failed = []; // mục dở của RIÊNG vùng này: vào counts.failed của vùng
    for (const feed of FEEDS) {
      let kq;
      try {
        kq = await quetMuc({
          goi: (o, limit, page) => fetchPage(region, feed, o, limit, page),
          nghi: jitter,
          nhan: (ads, page) => {
            for (const ad of ads) if (ad.list_id) items.push(dungItemQuet(ad, region, feed, page));
          },
          toiDaTrang: MAX_PAGES,
          nganSach,
        });
      } catch (e) {
        if (e.dungLuot) {
          // 1411-19: 403/429 — dừng CẢ LƯỢT, ghi phần đã có rồi thoát ngay.
          const seenDung = new Set();
          const uniqueDung = items.filter((i) => !seenDung.has(i.sourceId) && seenDung.add(i.sourceId));
          // Số tin của bản thu dở: trang 1 chia nhỏ có thể đã có tin trước khi bị chặn, mà chạy bóng chỉ đọc nhật ký để biết có bản dở hay không.
          if (uniqueDung.length > 0) e.message += ` · đã nhận ${uniqueDung.length} tin`;
          console.error(`⛔ ${region.city}/${feed.note}: ${e.message} — DỪNG CẢ LƯỢT`);
          failed.push(`${region.city}/${feed.note}: ${e.message}`); // mục đang chạy là dở; không thêm notes: chạy bóng đếm notes là mục đã xong
          if (uniqueDung.length > 0) await writeSnapshot(region.city, uniqueDung, { discovered: uniqueDung.length, failed: failed.length, notes, startedAt });
          process.exit(3);
        }
        throw e;
      }
      const feedCount = kq.so;
      const boTin = kq.boTin.length > 0 ? `bỏ ${kq.boTin.length} tin hỏng ở nguồn (vị trí ${kq.boTin.join(", ")})` : null;
      const do_ = kq.lyDo !== null ? `DỞ: ${kq.lyDo}` : null;
      if (kq.lyDo !== null) failed.push(`${region.city}/${feed.note}: ${kq.lyDo}`);
      notes.push([`${region.city} ${feed.note}: ${feedCount}`, boTin, do_].filter(Boolean).join(" · "));
      console.log(`  ${region.city} ${feed.note}: ${feedCount} ads`); // chạy bóng và phép đo đọc đúng dòng này: đừng nối thêm chữ
      if (boTin) console.log(`    ${region.city}/${feed.note} ${boTin}`);
    }
    failedCaLuot.push(...failed);
    // dedup list_id trong snapshot (cùng ad có thể xuất hiện ở 2 feed page cuối)
    const seen = new Set();
    const unique = items.filter((i) => !seen.has(i.sourceId) && seen.add(i.sourceId));
    if (DRY) {
      console.log(`[dry] ${region.city}: ${unique.length} ads (không ghi snapshot)`);
      continue;
    }
    if (unique.length > 0) {
      const m = await writeSnapshot(region.city, unique, { discovered: unique.length, failed: failed.length, notes, startedAt });
      console.log(`✅ ${region.city}: ${unique.length} ads → ${m.snapshotId}`);
    }
  }
  if (failedCaLuot.length) {
    console.error(`⚠ S06 thu dở ${failedCaLuot.length} mục (phần đã thu vẫn ghi, lượt thoát mã ${MA_THU_DO}):`);
    for (const f of failedCaLuot) console.error(`  - ${f}`);
    process.exitCode = MA_THU_DO;
  }
}

// AggregateError (vd ECONNREFUSED khi DB chết) có message rỗng — in đủ
// code + errors để log đêm tự chẩn đoán được (bài học 22/10: 2 dòng "❌"
// trống làm mù nguyên nhân suốt một đêm).
const errDetail = (e) => {
  const parts = [e?.code, e?.message].filter(Boolean);
  if (e instanceof AggregateError && e.errors?.length) {
    parts.push(e.errors.map(String).join("; "));
  }
  if (parts.length === 0) parts.push(e?.stack ?? String(e));
  return parts.join(" — ");
};

// BT4 lần 2 (claudedp-2512-9): main chỉ chạy khi CHẠY TRỰC TIẾP tệp — test bên thu
// import hàm dựng/ghi, không được mở DB của lượt quét.
// BT4 lần 2 (MỞ LẠI 2512-9): so ĐƯỜNG THẬT (realpathSync) — gọi qua đường nối tắt
// (thư mục cũ nhiều lịch còn dùng) thì pathToFileURL so bằng chuỗi là SAI vế, lệnh
// thoát 0 mà không thu gì.
const laChayTiep = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laChayTiep) main().catch((e) => { console.error("❌", errDetail(e)); process.exit(1); });
