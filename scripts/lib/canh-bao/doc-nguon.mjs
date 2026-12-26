// doc-nguon.mjs — đọc tín hiệu cho bộ đẩy VH1. CHỈ ĐỌC tệp của làn thu (log heartbeat, alerts log, log bộ canh, log job,
// tệp cờ) — không ghi, không xoá, không touch. Tệp vắng → tên nguồn vào `vang`, không ném (AC-10).
// Giờ: heartbeat, AUTH FAIL, `sync bắt đầu` là UTC; alerts log và log bộ canh là +07:00 (đều có múi giờ trong chuỗi).
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { docTienTran } from "../../../pipeline/lib/ai-calls.mjs";
import { KHUON_AUTH_FAIL } from "./dieu-kien.mjs";

export const DUOI_BYTE = 2 * 1024 * 1024;

const RE_HB = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z) heartbeat zalouser (up|DOWN)\b(.*)$/;
const RE_L6 = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}) WARN S03-SỐNG \[([abcd])\]/;
const RE_L5B = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}) WARN: Postgres :5433 KHÔNG NGHE/;
const RE_DB_OK = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}) ok — .*\bdb:ok\b/;
const RE_SYNC = /^sync bắt đầu (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)/;
const RE_CS_STEP = /^JOB STEP \[cloud-sync\] bước (\S+) mã (\d+) giây (\d+)/;
const RE_JOB_FAIL = /^JOB FAIL \[([^\]]+)\]/;
const RE_JOB_STEP_OK = /^JOB STEP \[([^\]]+)\] bước \S+ mã 0\b/;

/** Đuôi `duoiByte` của tệp (bỏ dòng đầu bị cắt). */
export function docDuoi(tep, duoiByte = DUOI_BYTE) {
  const size = statSync(tep).size;
  const n = Math.min(size, duoiByte);
  const fd = openSync(tep, "r");
  try {
    const b = Buffer.alloc(n);
    readSync(fd, b, 0, n, size - n);
    let s = b.toString("utf8");
    if (n < size) s = s.slice(s.indexOf("\n") + 1);
    return s;
  } finally {
    closeSync(fd);
  }
}

/** Phần tệp từ byte `tu` tới hết (tối đa `duoiByte` cuối). */
function docTu(tep, tu, duoiByte) {
  const size = statSync(tep).size;
  const bd = Math.max(tu, size - duoiByte);
  const n = size - bd;
  if (n <= 0) return "";
  const fd = openSync(tep, "r");
  try {
    const b = Buffer.alloc(n);
    readSync(fd, b, 0, n, bd);
    return b.toString("utf8");
  } finally {
    closeSync(fd);
  }
}

const dong = (s) => s.split("\n");

/** Đường log của mọi job launchd: StandardErrorPath trong plist (`__ROOT__` → gốc kho). Không viết tên tệp vào mã. */
export function timLogJob(goc, plistDirs) {
  const ra = new Set();
  for (const dir of plistDirs) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((n) => /^com\.oneinvest\..+\.plist$/.test(n))) {
      const x = readFileSync(path.join(dir, f), "utf8");
      const m = x.match(/<key>StandardErrorPath<\/key>\s*<string>([^<]+)<\/string>/);
      if (m) ra.add(m[1].replace("__ROOT__", goc));
    }
  }
  return [...ra];
}

/** Bộ tệp nguồn mặc định trên máy thu. */
export function NGUON_MAC_DINH(goc, home) {
  return {
    heartbeat: path.join(home, ".openclaw/logs/oneinvest-zalo-pipe.log"),
    heartbeatTrangThai: path.join(home, ".openclaw/logs/.zalo-heartbeat-down"),
    alerts: path.join(goc, "pipeline/logs/zalo-watchdog-alerts.log"),
    songState: path.join(goc, "pipeline/logs/zalo-watchdog-song-state"),
    watchdog: path.join(goc, "pipeline/logs/zalo-watchdog.log"),
    cloudSync: path.join(goc, "pipeline/logs/cloud-sync.log"),
    jobLogs: timLogJob(goc, [path.join(home, "Library/LaunchAgents"), path.join(goc, "pipeline/cron")]),
  };
}

/** Chạy `hoi(client)` trên một kết nối chỉ đọc, trần 5 s. `pg` mượn của app/ (bẫy kỹ thuật 6). */
async function chiDoc(databaseUrl, goc, hoi) {
  const pg = createRequire(path.join(goc, "app/package.json"))("pg");
  const c = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    return await hoi(c);
  } finally {
    await c.end().catch(() => {});
  }
}
/** Đếm lời gọi model 60′ gần nhất trên bảng ai_calls. */
export const docAiCallsPg = (databaseUrl, goc) => chiDoc(databaseUrl, goc, async (c) => {
  const { rows } = await c.query(
    "SELECT count(*)::int AS goi, (count(*) FILTER (WHERE NOT ok))::int AS loi FROM ai_calls WHERE at > now() - interval '60 minutes'",
  );
  return { goi: rows[0].goi, loi: rows[0].loi };
});
/** HT87: tiền model của ngày và tháng chứa `luc`, trần, và nhóm đã bị từ chối, trên bảng ai_spend. */
export const docAiSpendPg = (databaseUrl, goc, luc) => chiDoc(databaseUrl, goc, (c) => docTienTran(c, luc));

/**
 * Đọc mọi nguồn → tín hiệu. Dòng có giờ sau `bayGio` bị bỏ (phát lại theo đồng hồ giả).
 * `vachNuoc`: byte đã đọc của từng log job (dòng JOB FAIL không có giờ — «mới» = sau vạch). Lần đầu gặp tệp: đặt vạch ở
 * cuối, không coi quá khứ là mới. Tệp ngắn hơn vạch (xoay/cắt) → vạch về 0.
 */
export async function docTinHieu(nguon, { bayGio, vachNuoc = {}, docAiCalls, docAiSpend, duoiByte = DUOI_BYTE } = {}) {
  const vang = [];
  const doc = (ten, tep) => {
    if (!tep || !existsSync(tep)) {
      vang.push(ten);
      return null;
    }
    try {
      return docDuoi(tep, duoiByte);
    } catch {
      vang.push(ten);
      return null;
    }
  };
  const truoc = (d) => d <= bayGio;

  const heartbeat = { chuoiDownTu: null, upCuoi: null, reason: null };
  const hb = doc("heartbeat", nguon.heartbeat);
  if (hb != null) {
    let downTu = null;
    for (const l of dong(hb)) {
      const m = l.match(RE_HB);
      if (!m) continue;
      const luc = new Date(m[1]);
      if (!truoc(luc)) break;
      if (m[2] === "up") {
        heartbeat.upCuoi = luc;
        downTu = null;
        heartbeat.reason = null;
      } else {
        if (!downTu) downTu = luc;
        const r = m[3].match(/\breason=(session|stopped|unknown)\b/);
        heartbeat.reason = r ? r[1] : heartbeat.reason;
      }
    }
    heartbeat.chuoiDownTu = downTu;
  }

  const l6 = { a: null, b: null, d: null };
  const l5b = { canhBaoCuoi: null, dbOkCuoi: null };
  const al = doc("alerts", nguon.alerts);
  if (al != null) {
    for (const l of dong(al)) {
      let m = l.match(RE_L6);
      if (m) {
        const luc = new Date(m[1]);
        if (truoc(luc) && m[2] !== "c") l6[m[2]] = luc;
        continue;
      }
      m = l.match(RE_L5B);
      if (m && truoc(new Date(m[1]))) l5b.canhBaoCuoi = new Date(m[1]);
    }
  }
  const wd = doc("watchdog", nguon.watchdog);
  if (wd != null) {
    for (const l of dong(wd)) {
      const m = l.match(RE_DB_OK);
      if (m && truoc(new Date(m[1]))) l5b.dbOkCuoi = new Date(m[1]);
    }
  }

  let coSong = null;
  if (nguon.songState && existsSync(nguon.songState)) {
    coSong = new Set(readFileSync(nguon.songState, "utf8").split("\n").map((s) => s.trim()).filter((s) => /^[abc]$/.test(s)));
  }

  let factsCuoi = null;
  const cs = doc("cloud-sync", nguon.cloudSync);
  if (cs != null) {
    // Giờ đẩy = giờ bắt đầu lượt + tổng giây các bước tới hết bước push-ops-facts (dòng bước không có giờ riêng).
    let batDau = null;
    let giay = 0;
    for (const l of dong(cs)) {
      const m = l.match(RE_SYNC);
      if (m) {
        const luc = new Date(m[1]);
        batDau = truoc(luc) ? luc : null;
        giay = 0;
        continue;
      }
      const b = l.match(RE_CS_STEP);
      if (!batDau || !b) continue;
      giay += Number(b[3]);
      if (b[1] === "push-ops-facts" && b[2] === "0") {
        const day = new Date(batDau.getTime() + giay * 1000);
        if (truoc(day)) factsCuoi = day;
      }
    }
  }

  const authFail = new Map();
  const jobFail = new Map();
  const vachNuocMoi = { ...vachNuoc };
  for (const tep of nguon.jobLogs ?? []) {
    if (!existsSync(tep)) continue;
    let duoi;
    try {
      duoi = docDuoi(tep, duoiByte);
    } catch {
      vang.push(`log-job:${path.basename(tep)}`);
      continue;
    }
    for (const l of dong(duoi)) {
      const m = l.match(KHUON_AUTH_FAIL);
      if (!m) continue;
      const luc = new Date(m[2]);
      if (!truoc(luc)) continue;
      const cu = authFail.get(m[1]);
      if (!cu || luc > cu) authFail.set(m[1], luc);
    }
    const size = statSync(tep).size;
    const vach = vachNuoc[tep];
    if (vach === undefined) {
      vachNuocMoi[tep] = size;
      continue;
    }
    const tu = size < vach ? 0 : vach;
    vachNuocMoi[tep] = size;
    const moi = docTu(tep, tu, duoiByte);
    for (const l of dong(moi)) {
      let m = l.match(RE_JOB_FAIL);
      if (m) {
        jobFail.set(m[1], { moi: true, okSau: false });
        continue;
      }
      m = l.match(RE_JOB_STEP_OK);
      if (m && jobFail.has(m[1])) jobFail.get(m[1]).okSau = true;
    }
  }

  let aiCalls = null;
  if (docAiCalls) {
    try {
      aiCalls = await docAiCalls();
    } catch {
      vang.push("ai_calls");
    }
  }

  let aiSpend = null;
  if (docAiSpend) {
    try {
      aiSpend = await docAiSpend();
    } catch {
      vang.push("ai_spend");
    }
  }

  return { tinHieu: { heartbeat, l6, coSong, l5b, factsCuoi, authFail, jobFail, aiCalls, aiSpend, vang }, vachNuocMoi };
}
