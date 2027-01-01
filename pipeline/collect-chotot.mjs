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
const LIMIT = 50; // page nhỏ = request đều nhau theo nhịp người duyệt web


// BT12 nấc 1 (claudedp-2612-4): vùng S06 từ tệp quyền qua --don-vi-chay của
// NGƯỜI ĐỌC — không còn đọc source_groups/source_registry để quyết thu (AC-9).
// Đơn vị không được thu không có trong danh sách; thiếu tham số vùng → in một
// dòng mã + params-hong như trước (thay vì bỏ lặng lẽ).
import { hoiQuyen, hoiQuyenDonViChay, dongBoQua } from "./lib/hoi-quyen.mjs";
function loadRegions() {
  const q = hoiQuyenDonViChay("S06");
  if (q.code !== 0) {
    console.error(`S06 quyen-thu lỗi — dừng (fail-closed): ${q.ly_do || "không đọc được quyền"}`);
    process.exit(1);
  }
  const kq = [];
  for (const d of q.ds ?? []) {
    const regionTinh = d.tham_so?.region;
    const regionV2 = d.tham_so?.region_v2;
    if (!regionTinh && !regionV2) {
      console.log(`S06 ${d.khoa} params-hong — thiếu region (tỉnh) hoặc region_v2 trong tham số`);
      continue;
    }
    kq.push({
      ...(regionTinh ? { region: regionTinh } : { region_v2: regionV2 }),
      city: d.khoa,
      cityCode: d.tham_so?.cityCode,
    });
  }
  return kq;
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

async function fetchPage(vung, feed, page) {
  // 0111-2: vung mang `region` (mã tỉnh) hoặc `region_v2` (mã phường cũ) —
  // đúng một tham số khu vực lên API theo chế độ của vùng.
  const vungQs = vung.region !== undefined ? `region=${vung.region}` : `region_v2=${vung.region_v2}`;
  const url = `${API}?${vungQs}&cg=${feed.cg}&st=${feed.st}&o=${page * LIMIT}&page=${page}&limit=${LIMIT}&key_param_included=true`;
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
        throw new Error(`HTTP ${res.status}`);
      }
      const body = await res.json();
      return body.ads ?? [];
    } catch (e) {
      if (e.dungLuot) throw e;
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
  // BT12 nấc 1 (claudedp-2612-4): cổng NGUỒN qua NGƯỜI ĐỌC tệp quyền (một tiến
  // trình, không mở DB để hỏi quyền) — từ chối → 0 lời gọi, thoát 0, một dòng mã +
  // lý do; không đọc được quyền → thoát ≠0 (fail-closed).
  {
    const q = hoiQuyen("S06");
    if (q.code !== 0) {
      if (q.code === 3) {
        console.log(dongBoQua("S06", q.json));
        return;
      }
      console.error(`S06 quyen-thu lỗi — dừng (fail-closed): ${q.ly_do}`);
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
  console.log(`regions (quyen-thu): ${REGIONS.map((r) => r.city).join(", ")}`);
  const failed = [];
  const notes = [];
  for (const region of REGIONS) {
    const items = [];
    for (const feed of FEEDS) {
      let feedCount = 0;
      for (let page = 1; page <= MAX_PAGES; page++) {
        let ads;
        try {
          ads = await fetchPage(region, feed, page);
        } catch (e) {
          if (e.dungLuot) {
            // 1411-19: 403/429 — dừng CẢ LƯỢT, ghi phần đã có rồi thoát ngay.
            console.error(`⛔ ${region.city}/${feed.note}: ${e.message} — DỪNG CẢ LƯỢT`);
            const seenDung = new Set();
            const uniqueDung = items.filter((i) => !seenDung.has(i.sourceId) && seenDung.add(i.sourceId));
            if (uniqueDung.length > 0) await writeSnapshot(region.city, uniqueDung, { discovered: uniqueDung.length, failed: failed.length, notes, startedAt });
            process.exit(3);
          }
          failed.push(`${region.city}/${feed.note}: ${e.message}`);
          break; // fail-soft: lỗi khác — bỏ dư feed này, sang feed kế
        }
        if (ads.length === 0) break; // hết trang — dừng feed
        for (const ad of ads) {
          if (!ad.list_id) continue;
          items.push(dungItemQuet(ad, region, feed, page));
        }
        feedCount += ads.length;
        await jitter();
      }
      notes.push(`${region.city} ${feed.note}: ${feedCount}`);
      console.log(`  ${region.city} ${feed.note}: ${feedCount} ads`);
    }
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
  if (failed.length) {
    console.error(`⚠ ${failed.length} lỗi (đã bỏ qua):`);
    for (const f of failed) console.error(`  - ${f}`);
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
