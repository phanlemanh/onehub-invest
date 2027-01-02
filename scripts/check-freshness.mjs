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
 *   S10 ≤ 8 ngày   airbnb_snapshots.collected_at của snapshot chứa dòng stg_s10_stock (bản thu 0 căn không tính)
 *   S11 ≤ 8 ngày   airbnb_snapshots.collected_at của bản thu nguồn (chưa có bảng stg — đo mức bản thu)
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
 * Dòng «Đồng bộ cloud» (hồ sơ cloud-sync-hong-phai-bao, HT27): các lượt bước sync-cloud gần nhất có hỏng liền nhau không, đọc đuôi nhật
 * ký job cloud-sync (pipeline/logs/cloud-sync.log ở checkout chính; CLOUD_SYNC_LOG đổi được). Lượt = dòng «sync bắt đầu <ISO>» rồi dòng
 * «JOB STEP [cloud-sync] bước sync-cloud mã <n> giây <s>»; giờ kết thúc = giờ bắt đầu + <s>.
 * CLOUD_SYNC_HONG_N (mặc định 2) lượt đã xong gần nhất đều hỏng → đỏ, giữ đỏ tới khi có một lượt tốt. Không xét theo cửa sổ thời gian:
 * lượt hỏng dài ~25 phút, cửa sổ 60 phút tắt đỏ giữa sự cố khi chưa có lượt tốt nào (đo nhật ký thật: 60 lần, do-nhip-doc.md).
 * Lượt thiếu dòng không bị bỏ qua:
 *   - thiếu dòng giờ (chết sớm), hay thiếu dòng kết mà job kế đã bắt đầu (bị giết, máy tắt; tính là hỏng): giờ kết không ghi lại được,
 *     nhận giờ «sync bắt đầu» kế tiếp, hết tệp thì giờ sửa tệp;
 *   - lượt cuối chưa có dòng kết (đang chạy, hay chết mà job kế chưa bắt đầu — nhật ký không phân biệt được): không đếm, không làm tắt
 *     đỏ, dòng in nói ra. Đã CLOUD_SYNC_HONG_PHUT (mặc định 60) phút mà chưa có dòng kết → đỏ ngay, vì launchd không mở lượt mới khi
 *     lượt cũ còn sống nên lượt hỏng thứ hai không bao giờ tới; lượt ấy khép bằng hỏng hay bị giết thì vẫn đỏ, tới lượt tốt;
 *   - thiếu cả hai dòng (job chết trước khi in giờ, không in cả dòng kết): hai dấu mở job liền nhau, tính là hỏng như lượt bị giết.
 * Dưới ngưỡng mà lượt cuối kết thúc đã quá CLOUD_SYNC_HONG_PHUT phút (hay chưa lượt nào xong) → không đo được, không nói «ổn» bằng số cũ.
 * Đỏ → thoát 1, dòng ra stderr và vào tin WEBHOOK. Ổn và không đo được ra stdout, không đổi mã thoát; --json: cả ba ra stderr. Giá trị
 * biến sai → lệnh không chạy được (thoát 1 nêu tên biến). Không sửa scripts/cloud-sync.sh (t3_paths): chỉ đọc dòng nó đã in.
 * HT85: từ CLOUD_SYNC_MAC_DINH.tangDanHong lượt TĂNG DẦN hỏng trong 24 giờ → cũng đỏ, dù xen kẽ lượt trọn xanh (lượt hỏng xong thì lượt kế
 * chép trọn, nên không bao giờ có hai lượt hỏng liền nhau). Lỗi lúc gửi (pha stage: mạng, cloud quá tải) không tính: cloud chưa bị đụng.
 * HT115: lượt tăng dần không tới được cloud TRƯỚC khi gửi (dòng hỏng kết bằng «chưa gửi gì») cũng không tính vào mức ấy, mà đếm theo ĐỢT: các
 * lượt như thế không có lượt đạt nào ở giữa là một đợt. Từ CLOUD_SYNC_MAC_DINH.dotDut đợt trong 24 giờ → đỏ. Hai lượt liền nhau vẫn đỏ như cũ.
 * Báo đẩy không cần ai chạy lệnh là hàng VH18 (bộ cảnh báo VH1 đọc tên thước «Đồng bộ cloud» và mã thoát của --chi-cloud-sync).
 *
 * Cờ: --json (in mảng hàng {code, city, last, ageHours, sloHours, status} ra stdout)
 *     --now <ISO> (mốc tính tuổi; mặc định giờ hiện tại) · --schema <tên> (đặt search_path — để soi/đo)
 *     --chi-cloud-sync (chỉ dòng «Đồng bộ cloud», không nối DB; thoát 1 khi hỏng — lệnh audit-all.sh gọi)
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { docDuoi } from "./lib/canh-bao/doc-nguon.mjs";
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

// ---------- Đồng bộ cloud (HT27) ----------
const RE_BAT_DAU = /^sync bắt đầu (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)\s*$/;
const RE_BUOC_SYNC = /^JOB STEP \[cloud-sync\] bước sync-cloud mã (\d+)(?: giây (\d+))?\b/;
/** Dòng cloud-sync.sh in TRƯỚC bước sync-cloud, mỗi job đúng một trong hai: thấy nó khi lượt cũ chưa có dòng kết nghĩa là lượt cũ đã chết. */
const RE_DAU_JOB = /^(?:JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc )/;
export const CLOUD_SYNC_MAC_DINH = Object.freeze({ nguong: 2, choPhut: 60, tangDanHong: 2, dotDut: 3 });
/** Các dòng của sync-cloud (HT10, HT85) cho biết lượt chạy kiểu gì và hỏng ở pha nào; dòng sau đè dòng trước. «kiểu đặt» chỉ in khi tăng dần đang
 *  bật, trước mọi lời gọi cloud: lượt hỏng trước lúc chọn kiểu vẫn tính là lượt tăng dần. */
const RE_KIEU = /^ {2}(?:kiểu đặt|kiểu lượt|đổi kiểu): (tron|tang-dan)\b/;
const RE_PHA = /^SYNC FAIL \[([a-z-]+|\?)\] /;
/** HT115: lượt không tới được cloud trước khi gửi. `sync-cloud` kết dòng hỏng bằng «chưa gửi gì»; vế sau là chữ cũ, trọn dòng. Cloud trả lời mà
 *  báo lỗi thì không phải ca này. */
const RE_KHONG_TOI = /^SYNC FAIL \[(?:catalog|gate)\] \S+: .*chưa gửi gì$|^SYNC FAIL \[catalog\] \S+: fetch failed$/;

/** Dựng danh sách lượt {batDau, ket, ma, chetSom, matKet} từ chữ nhật ký. `ket` = giờ kết thúc; `ma` null = không có dòng kết.
 *  Lượt không tính được giờ kết nhận giờ «sync bắt đầu» kế tiếp, hết tệp thì `mtime`. Lượt cuối còn mở (đang chạy): `ket` null. */
export function dungLuot(text, mtime = null) {
  const luot = [];
  let cho = []; // lượt đã xong mà chưa biết giờ kết
  let mo = null; // lượt đã in giờ bắt đầu, chưa thấy dòng kết
  let dau = false; // đã thấy dấu mở job mà chưa thấy dòng nào của bước sync-cloud
  const boMo = () => {
    mo.matKet = true;
    cho.push(mo);
    mo = null;
  };
  for (const l of text.split("\n")) {
    if (RE_DAU_JOB.test(l)) {
      if (mo) boMo();
      else if (dau) {
        const mat = { batDau: null, ket: null, ma: null, chetSom: false, matKet: true };
        cho.push(mat);
        luot.push(mat);
      }
      dau = true;
      continue;
    }
    const m = l.match(RE_BAT_DAU);
    if (m) {
      const t = new Date(m[1]);
      dau = false;
      if (mo) boMo();
      for (const o of cho) o.ket = t;
      cho = [];
      mo = { batDau: t, ket: null, ma: null, chetSom: false, matKet: false };
      luot.push(mo);
      continue;
    }
    if (mo) {
      const k = l.match(RE_KIEU);
      if (k) mo.kieu = k[1];
      const p = l.match(RE_PHA);
      if (p) mo.pha = p[1];
      if (RE_KHONG_TOI.test(l)) mo.khongToi = true;
    }
    const b = l.match(RE_BUOC_SYNC);
    if (!b) continue;
    dau = false;
    if (mo) {
      mo.ma = Number(b[1]);
      if (b[2] === undefined) cho.push(mo);
      else mo.ket = new Date(mo.batDau.getTime() + Number(b[2]) * 1000);
      mo = null;
    } else {
      const som = { batDau: null, ket: null, ma: Number(b[1]), chetSom: true, matKet: false };
      cho.push(som);
      luot.push(som);
    }
  }
  for (const o of cho) o.ket = mtime;
  return luot;
}

/** HT85 AC-9: số lượt tăng dần đã kết thúc trong 24 giờ mà hỏng hay mất dòng kết, trừ lỗi lúc gửi và (HT115) lượt
 *  không tới được cloud trước khi gửi: những lượt ấy `demDotDut` đếm. */
export function demTangDanHong(luot, now = new Date()) {
  const den = now.getTime();
  return luot.filter((l) => l.kieu === "tang-dan" && l.ma !== 0 && l.pha !== "stage" && !l.khongToi && l.ket && l.ket.getTime() <= den && l.ket.getTime() > den - 24 * 3600_000).length;
}

/** HT115: lượt tăng dần không tới được cloud trước khi gửi, kết thúc trong 24 giờ, và số ĐỢT của chúng. Mạng đứt một lần làm hỏng nhiều lượt liền
 *  nhau; chỉ một lượt đạt mới cắt đợt, lượt hỏng vì lý do khác thì không. */
export function demDotDut(luot, now = new Date()) {
  const den = now.getTime();
  let soLuot = 0;
  let soDot = 0;
  let dotMoi = true;
  for (const l of luot) {
    if (!l.ket || l.ket.getTime() > den) continue;
    if (l.ma === 0) {
      dotMoi = true;
      continue;
    }
    if (l.kieu !== "tang-dan" || !l.khongToi || l.ket.getTime() <= den - 24 * 3600_000) continue;
    soLuot++;
    if (dotMoi) soDot++;
    dotMoi = false;
  }
  return { soLuot, soDot };
}

/** Ngưỡng và mức chờ (phút) từ biến môi trường; vắng/rỗng → mặc định; sai khuôn → ném lỗi nêu tên biến (không rơi về mặc định). */
export function docCauHinhCloudSync(env = process.env) {
  const doc = (ten, macDinh) => {
    const v = env[ten];
    if (v === undefined || v === "") return macDinh;
    if (!/^\d+$/.test(v) || Number(v) < 1) throw new Error(`${ten} phải là số nguyên từ 1 trở lên (đang là «${v}»)`);
    return Number(v);
  };
  return { nguong: doc("CLOUD_SYNC_HONG_N", CLOUD_SYNC_MAC_DINH.nguong), choPhut: doc("CLOUD_SYNC_HONG_PHUT", CLOUD_SYNC_MAC_DINH.choPhut) };
}

/** `lien` = số lượt đã xong gần nhất hỏng liền nhau (không có dòng kết cũng là hỏng). Đủ ngưỡng → hỏng, tới khi có một lượt tốt.
 *  `treo` = lượt cuối đã đủ mức chờ mà chưa có dòng kết → hỏng ngay. `quaMuc` = lượt như thế đã khép mà không tốt → vẫn hỏng. */
export function xetCloudSync(luot, { now = new Date(), nguong = CLOUD_SYNC_MAC_DINH.nguong, choPhut = CLOUD_SYNC_MAC_DINH.choPhut } = {}) {
  const den = now.getTime();
  const tu = den - choPhut * 60_000;
  const phutToi = (t) => Math.floor((den - t.getTime()) / 60_000);
  const xong = luot.filter((l) => l.ket && l.ket.getTime() <= den);
  const cuoi = xong.at(-1);
  const chay = luot.findLast((l) => l.batDau && l.batDau.getTime() <= den && !(l.ket && l.ket.getTime() <= den));
  const treo = chay !== undefined && chay.batDau.getTime() <= tu;
  const chayPhut = chay ? phutToi(chay.batDau) : null;
  let lien = 0;
  while (lien < xong.length && xong.at(-1 - lien).ma !== 0) lien++;
  const chuoi = xong.slice(xong.length - lien);
  const quaMuc = chuoi.filter((l) => l.batDau && l.ket.getTime() - l.batDau.getTime() >= choPhut * 60_000).length;
  const tangDanHong = demTangDanHong(luot, now);
  const dotDut = demDotDut(luot, now);
  const hong = lien >= nguong || treo || quaMuc > 0 || tangDanHong >= CLOUD_SYNC_MAC_DINH.tangDanHong || dotDut.soDot >= CLOUD_SYNC_MAC_DINH.dotDut;
  if (!hong && (!cuoi || cuoi.ket.getTime() <= tu))
    return { status: "khong-do-duoc", reason: `không có lượt sync-cloud nào kết thúc trong ${choPhut} phút`, lien, chayPhut, nguong, choPhut };
  const matKet = chuoi.filter((l) => l.matKet).length;
  return { status: hong ? "hong" : "on", lien, cuoiPhut: cuoi ? phutToi(cuoi.ket) : null, matKet, quaMuc, treo, chayPhut, nguong, choPhut, ...(tangDanHong ? { tangDanHong } : {}), ...(dotDut.soLuot ? { dotDut } : {}) };
}

/** Đường nhật ký mặc định: <checkout chính>/pipeline/logs/cloud-sync.log (git-common-dir của `thuMuc`, như audit-all ON16);
 *  không suy được thì cây chứa `thuMuc` (thư mục scripts/). */
export function duongLogMacDinh(thuMuc = path.dirname(fileURLToPath(import.meta.url))) {
  let goc = path.resolve(thuMuc, "..");
  const r = spawnSync("git", ["-C", thuMuc, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" });
  const chung = r.status === 0 ? r.stdout.trim() : "";
  if (path.basename(chung) === ".git" && existsSync(path.dirname(chung))) goc = path.dirname(chung);
  return path.join(goc, "pipeline/logs/cloud-sync.log");
}

/** Đọc nhật ký rồi xét. Lý do không mang đường dẫn tuyệt đối. */
export function docCloudSync({ now = new Date(), env = process.env, tep } = {}) {
  const cfg = docCauHinhCloudSync(env);
  const f = tep ?? (env.CLOUD_SYNC_LOG || duongLogMacDinh());
  if (!existsSync(f)) return { status: "khong-do-duoc", reason: `không có tệp nhật ký ${path.basename(f)}`, ...cfg };
  let text;
  let mtime;
  try {
    mtime = statSync(f).mtime;
    text = docDuoi(f);
  } catch {
    return { status: "khong-do-duoc", reason: `không đọc được tệp nhật ký ${path.basename(f)}`, ...cfg };
  }
  return xetCloudSync(dungLuot(text, mtime), { now, ...cfg });
}

/** Một dòng cho kết quả thước đồng bộ cloud — tên thước «Đồng bộ cloud» là giao diện VH18 đọc. */
export function dongCloudSync(r) {
  const chay = r.chayPhut != null && !r.treo ? `, 1 lượt bắt đầu ${r.chayPhut} phút trước chưa có dòng kết` : "";
  if (r.status === "khong-do-duoc") return `Đồng bộ cloud: không đo được — ${r.reason}${chay}`;
  const phan = [];
  if (r.treo) phan.push(`1 lượt bắt đầu ${r.chayPhut} phút trước chưa có dòng kết (mức ${r.choPhut} phút)`);
  if (r.cuoiPhut != null) {
    const ganNhat = r.lien
      ? `${r.lien} lượt sync-cloud gần nhất ${r.lien > 1 ? "đều " : ""}hỏng (ngưỡng ${r.nguong} lượt liên tiếp)`
      : "lượt sync-cloud gần nhất tốt";
    phan.push(`${ganNhat}, lượt cuối kết thúc ${r.cuoiPhut} phút trước${r.matKet ? `, ${r.matKet} lượt mất dòng kết` : ""}${r.quaMuc ? `, ${r.quaMuc} lượt hỏng quá mức ${r.choPhut} phút` : ""}${chay}`);
  }
  if (r.tangDanHong) phan.push(`${r.tangDanHong} lượt tăng dần hỏng trong 24 giờ`);
  if (r.dotDut) phan.push(`${r.dotDut.soLuot} lượt không tới được cloud trước khi gửi trong 24 giờ, ${r.dotDut.soDot} đợt`);
  return `${r.status === "hong" ? "⚠️ Đồng bộ cloud: hỏng" : "Đồng bộ cloud: ổn"} — ${phan.join("; ")}`;
}

/** Chạy kiểm trên một client đã kết nối. Trả { exitCode, stdout, stderr, bad }. */
export async function runCheck(client, { now = new Date(), json = false, saoLuu = null, nhip = null, cloudSync = null } = {}) {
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
  const csHong = cloudSync?.status === "hong";
  if (cloudSync) (csHong || json ? stderr : stdout).push(dongCloudSync(cloudSync));
  return { exitCode: csHong || bad.length > 0 || saoLuu?.xau || dut ? 1 : 0, stdout, stderr, bad, saoLuu };
}

function parseArgs(argv) {
  const opt = { json: false, now: new Date(), schema: null, chiCloudSync: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") opt.json = true;
    else if (argv[i] === "--chi-cloud-sync") opt.chiCloudSync = true;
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
  // Đọc thước đồng bộ cloud TRƯỚC khi nối DB: cấu hình sai thì dừng ngay, chế độ --chi-cloud-sync không cần DB.
  const cloudSync = docCloudSync({ now: opt.now });
  if (opt.chiCloudSync) {
    const dong = dongCloudSync(cloudSync);
    const hong = cloudSync.status === "hong";
    return ketThuc({ exitCode: hong ? 1 : 0, stdout: hong ? [] : [dong], stderr: hong ? [dong] : [] });
  }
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
    result = await runCheck(client, { ...opt, saoLuu, nhip: doNhipS03({ now: opt.now }), cloudSync });
  } finally {
    await client.end();
  }
  return ketThuc(result);
}

/** In kết quả, POST WEBHOOK_URL khi thoát khác 0 (thân tin = các dòng stderr), rồi thoát. */
async function ketThuc(result) {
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
