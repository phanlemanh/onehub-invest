#!/usr/bin/env node
/**
 * check-freshness.mjs — DQO freshness SLO (ADR-0007): exit 1 khi có nguồn quá hạn / chưa có dữ liệu /
 * chưa khai SLO; POST $WEBHOOK_URL khi đặt. Query thẳng DB (không phụ thuộc app server) — chạy được từ
 * cron/launchd độc lập.
 *
 * Định nghĩa độ tươi nằm ở `scripts/lib/freshness.mjs` — mỗi mã đọc bảng nạp thật của nó và tính tuổi theo
 * GIỜ THU (không theo `captured_at` của bảng stg — importer ghi giờ nạp vào cột đó):
 *   S01 ≤ 8 ngày   airbnb_snapshots.collected_at (mọi luồng thu của S01 gộp lần mới nhất)
 *   S02 hai ngưỡng (migration 140, HT48) airdna_markets.captured_at (giờ tải của lần thu):
 *        nhịp 24 giờ đo thị trường MỚI NHẤT, cộng 12 giờ ân hạn — quá 36 giờ là «lỡ nhịp» (một đêm thu hỏng → đỏ sáng hôm sau);
 *        SLO 8 ngày (192 giờ) đo thị trường CŨ NHẤT của vòng quay 43 thị trường — quá là «vòng quay cũ».
 *   S03 ≤ 3 ngày   airbnb_snapshots.collected_at của snapshot chứa bài S03 (stg_zalo_posts, tách khỏi S05 theo agent_id)
 *   S05 ≤ 96 giờ   airbnb_snapshots.collected_at của snapshot chứa bài S05 (stg_zalo_posts, agent_id của S05)
 *   S06 ≤ 36 giờ   airbnb_snapshots.collected_at của snapshot chứa tin stg_chotot_ads
 *   S08 ≤ 8 ngày   airbnb_snapshots.collected_at của snapshot chứa dòng stg_s08_inventory
 *   S10, S11 ≤ 8 ngày  airbnb_snapshots.collected_at của bản thu nguồn (chưa có bảng stg — đo mức bản thu)
 *   S04            không đo — địa giới đã thu xong (status completed)
 * Mỗi nguồn chỉ được đo ở thành phố nó thật sự có dữ liệu. Đầu ra chỉ mang mã S0x (SPL).
 * Số giờ không nằm trong mã: nhịp là `source_registry.cadence_hours`, SLO là `source_registry.slo_hours`. `slo_hours` để
 * trống (mọi mã trừ S02) nghĩa là SLO bằng nhịp — một ngưỡng, đo lần thu mới nhất.
 *
 * Dòng «Sao lưu ngoài máy» (hồ sơ sao-luu-ma-hoa-b2): đọc tệp trạng thái của scripts/sao-luu-ngoai-may.sh — quá 36 giờ, lượt
 * cuối lỗi, hay đã bật (có tệp xác nhận) mà chưa có lượt nào → thoát 1; chưa bật → chỉ in một dòng thông tin. Mảng --json giữ
 * nguyên khuôn (chỉ hàng nguồn); dòng sao lưu đi ra stderr khi xấu. Thư mục trạng thái: SAO_LUU_THU_MUC.
 *
 * Dòng «Nhịp sống S03» (hồ sơ nhip-song-tach-slo, VH2): kênh S03 còn gửi bản thu không, đọc thư mục bản thu (scripts/lib/nhip-song.mjs;
 * thư mục: NHIP_SONG_THU_MUC). Không đổi hàng SLO 72 giờ. Chế độ chữ: sống và không đo được ra stdout, đứt ra stderr. --json: cả ba ra
 * stderr, stdout giữ nguyên mảng. Đứt → thoát 1 và vào tin WEBHOOK; không đo được không đổi mã thoát.
 *
 * Cờ: --json (in mảng hàng {code, city, last, ageHours, sloHours, status} ra stdout)
 *     --now <ISO> (mốc tính tuổi; mặc định giờ hiện tại) · --schema <tên> (đặt search_path — để soi/đo)
 */
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, isBad, readFreshness } from "./lib/freshness.mjs";
import { doNhipS03 } from "./lib/nhip-song.mjs";
import { docCauHinh, docTrangThaiSaoLuu } from "./lib/sao-luu-ngoai-may.mjs";

const KHUNG = { day: "ban ngày", night: "ban đêm" };
const phut = (giay) => `${Math.floor(giay / 60)} phút`;
/** Một dòng cho kết quả của doNhipS03. */
export function dongNhip(n) {
  if (n.status === "khong-do-duoc") return `Nhịp sống S03: không đo được — ${n.reason}`;
  const nguong = `ngưỡng ${phut(n.thresholdSeconds)}, ${KHUNG[n.frame]}${n.held ? ", đứt từ ban ngày nên giữ đỏ" : ""}`;
  return n.status === "dut"
    ? `⚠️ Nhịp sống S03: đứt — ${phut(n.ageSeconds)} không có bản thu mới (${nguong})`
    : `Nhịp sống S03: sống — bản thu mới nhất ${phut(n.ageSeconds)} trước (${nguong})`;
}

/** Chạy kiểm trên một client đã kết nối. Trả { exitCode, stdout, stderr, bad }. */
export async function runCheck(client, { now = new Date(), json = false, saoLuu = null, nhip = null } = {}) {
  const rows = await readFreshness(client, { now });
  const bad = rows.filter(isBad);
  const stdout = [];
  const stderr = [];
  if (json) stdout.push(JSON.stringify(rows, null, 2));
  if (bad.length > 0) {
    stderr.push(`⚠️ One Invest freshness SLO: ${bad.length} ô quá hạn/thiếu:`, ...bad.map(describe));
  } else if (!json) {
    stdout.push(`freshness OK — ${rows.length} ô (mã/thành phố) trong SLO`);
  }
  if (saoLuu?.xau) stderr.push(`⚠️ ${saoLuu.dong}`);
  else if (saoLuu && !json) stdout.push(saoLuu.dong);
  const dut = nhip?.status === "dut";
  if (nhip) (dut || json ? stderr : stdout).push(dongNhip(nhip));
  return { exitCode: bad.length > 0 || saoLuu?.xau || dut ? 1 : 0, stdout, stderr, bad, saoLuu };
}

function parseArgs(argv) {
  const opt = { json: false, now: new Date(), schema: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") opt.json = true;
    else if (argv[i] === "--now") opt.now = new Date(argv[++i]);
    else if (argv[i] === "--schema") opt.schema = argv[++i];
    else throw new Error(`cờ lạ: ${argv[i]}`);
  }
  if (Number.isNaN(opt.now.getTime())) throw new Error("--now không phải mốc thời gian ISO");
  if (opt.schema !== null && !/^[a-z_][a-z0-9_]*$/.test(opt.schema)) throw new Error("--schema sai khuôn tên");
  return opt;
}

/** Dòng lỗi khi lệnh không chạy được (HT48 AC-10, gom ý PR #528): lỗi kết nối gộp (AggregateError, vd `localhost` phân giải
 *  ::1 và 127.0.0.1) có `message` rỗng — in mã lỗi, rồi từng lỗi con một dòng, để lượt thoát 1 không in một dòng trống. */
export function moTaLoi(e) {
  const ma = e?.code || e?.errors?.[0]?.code || e?.message || String(e);
  const con = Array.isArray(e?.errors) ? e.errors.map((x) => `  ${x?.message || x?.code || String(x)}`) : [];
  return [`check-freshness: không chạy được — ${ma}`, ...con];
}

async function main() {
  const opt = parseArgs(process.argv.slice(2));
  // Root repo không có node_modules — resolve pg từ app/ (CJS interop)
  const require = createRequire(new URL("../app/package.json", import.meta.url));
  const pg = require("pg");
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const client = new pg.Client({ connectionString: url });
  let result;
  try {
    await client.connect();
    if (opt.schema) await client.query(`SET search_path TO "${opt.schema}"`);
    const cfg = docCauHinh();
    const saoLuu = docTrangThaiSaoLuu({ tepTrangThai: cfg.tepTrangThai, tepXacNhan: cfg.tepXacNhan, now: opt.now });
    result = await runCheck(client, { ...opt, saoLuu, nhip: doNhipS03({ now: opt.now }) });
  } finally {
    await client.end();
  }
  for (const l of result.stdout) console.log(l);
  for (const l of result.stderr) console.error(l);
  if (result.exitCode !== 0 && process.env.WEBHOOK_URL) {
    await fetch(process.env.WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: result.stderr.join("\n") }),
    }).catch(() => {}); // webhook fail không che mất exit code
  }
  process.exit(result.exitCode);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    for (const l of moTaLoi(e)) console.error(l);
    process.exit(1);
  });
}
