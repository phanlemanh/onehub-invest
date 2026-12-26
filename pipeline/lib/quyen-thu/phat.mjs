// phat.mjs — bước phát quyền thu (BT12 `quyen-thu-qua-hop-dong-doc`, ADR-0020 điểm hợp đồng thứ hai). Đọc sổ nguồn bằng một giao dịch
// chỉ đọc, áp luật isRunnable, ghi MỘT tệp JSON trên máy thu; khối thu chỉ đọc tệp ấy, không mở DB của đường ống.
// Tệp không mang tên thật, source_ids, lý do dừng, ghi chú. Khoá đơn vị S05 là địa chỉ nhóm: tệp 0600, ngoài kho git, không in ra.
// Hỏng (DB chết, sổ trống, không ghi được) thì giữ nguyên tệp cũ và trả ok=false: người đọc tự tính tuổi từ phat_luc.
//   node pipeline/lib/quyen-thu/phat.mjs      phát tay một lần; DATABASE_URL, QUYEN_THU_TEP; thoát 0 đã phát · 1 giữ tệp cũ
import { randomBytes } from "node:crypto";
import { closeSync, fsyncSync, mkdirSync, openSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { isRunnable } from "../vong-doi.mjs";

export const PHIEN_BAN = 1;
export const TEP_MAC_DINH = path.join(homedir(), ".oneinvest", "quyen-thu.json");
const DB_MAY_THU = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const TEN_DB_MAY_THU = "oneinvest";
/** Nguồn có người đọc hỏi tới từng đơn vị. S02, S03 không phát đơn vị vì không ai đọc (design doc). */
const CO_DON_VI = new Set(["S05", "S06"]);
const THAM_SO = ["cityCode", "region", "region_v2"];
const HAN_DB_MS = 5_000;
const HAN_CAU_MS = 4_000; // máy chủ tự huỷ câu trước khi phía này bỏ chờ: mỗi phút một lượt, câu bị khoá không được chồng lên nhau
const TAM_CU_MS = 10 * 60_000;
const TAM = /^\.quyen-thu\.\d+\.[0-9a-f]+\.tmp$/;

/** Nội dung tệp quyền từ hai bảng sổ; thuần, không đọc giờ hay DB. */
export function dungQuyen({ nguon, donVi, phatLuc }) {
  const ra = { schemaVersion: PHIEN_BAN, phat_luc: phatLuc, nguon: {} };
  for (const n of nguon) {
    const kq = isRunnable(n);
    const muc = { chay: kq.run, ly_do: kq.ly_do };
    if (CO_DON_VI.has(n.code)) {
      muc.don_vi = donVi.filter((d) => d.source_code === n.code).map((d) => {
        const q = isRunnable(n, { status: d.status });
        const p = d.params ?? {};
        return { khoa: d.group_key, chay: q.run, ly_do: q.ly_do, tham_so: Object.fromEntries(THAM_SO.filter((k) => p[k] != null).map((k) => [k, p[k]])) };
      });
    }
    ra.nguon[n.code] = muc;
  }
  return ra;
}

/** Ghi ra tệp tạm cùng thư mục rồi đổi tên: người đọc chỉ thấy bản cũ trọn hoặc bản mới trọn. */
export function ghiNguyenTu(duong, noiDung) {
  const thuMuc = path.dirname(duong);
  mkdirSync(thuMuc, { recursive: true });
  const tam = path.join(thuMuc, `.quyen-thu.${process.pid}.${randomBytes(6).toString("hex")}.tmp`);
  try {
    const fd = openSync(tam, "wx", 0o600);
    try {
      writeFileSync(fd, noiDung);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tam, duong);
  } catch (e) {
    rmSync(tam, { force: true });
    throw e;
  }
}

/** Dọn tệp tạm do một lượt phát bị giết để lại; tệp còn mới thì thôi, có thể lượt khác đang ghi. */
function donTam(thuMuc) {
  for (const ten of readdirSync(thuMuc).filter((t) => TAM.test(t))) {
    const tep = path.join(thuMuc, ten);
    try {
      if (Date.now() - statSync(tep).mtimeMs > TAM_CU_MS) rmSync(tep, { force: true });
    } catch { /* lượt khác vừa dọn hay vừa đổi tên */ }
  }
}

async function docSo(databaseUrl) {
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: HAN_DB_MS, statement_timeout: HAN_CAU_MS, query_timeout: HAN_DB_MS });
  client.on("error", () => {}); // DB đứt giữa chừng: câu đang chờ tự ném, không để sự kiện này giết tiến trình
  try {
    await client.connect();
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const nguon = (await client.query("SELECT code, status FROM source_registry ORDER BY code")).rows;
    const donVi = (await client.query(
      "SELECT source_code, group_key, status, params FROM source_groups WHERE source_code = ANY($1) ORDER BY id", [[...CO_DON_VI]],
    )).rows;
    await client.query("COMMIT");
    return { nguon, donVi };
  } finally {
    // DB treo thì end() cũng treo: chỉ chờ nó một nhịp ngắn.
    await Promise.race([client.end().catch(() => {}), new Promise((r) => setTimeout(r, 500).unref())]);
  }
}

const tenDb = (url) => {
  try { return decodeURIComponent(new URL(url).pathname.slice(1)); } catch { return null; }
};

/**
 * Phát một lần. Không bao giờ ném.
 * @returns {Promise<{ok: boolean, ly_do: string, soNguon?: number, soDonVi?: number}>}
 */
export async function phat({ databaseUrl = process.env.DATABASE_URL ?? DB_MAY_THU, duong = process.env.QUYEN_THU_TEP ?? TEP_MAC_DINH, now = () => new Date() } = {}) {
  // Tệp thật của máy thu chỉ nhận sổ thật: một lượt thử trỏ DB khác không được đổi quyền thu của máy.
  if (path.resolve(duong) === TEP_MAC_DINH && tenDb(databaseUrl) !== TEN_DB_MAY_THU) return { ok: false, ly_do: "dich-may-thu-db-la" };
  let so;
  try {
    so = await docSo(databaseUrl);
  } catch {
    return { ok: false, ly_do: "db-khong-toi-duoc" };
  }
  if (so.nguon.length === 0) return { ok: false, ly_do: "so-trong" };
  try {
    ghiNguyenTu(duong, `${JSON.stringify(dungQuyen({ ...so, phatLuc: now().toISOString() }))}\n`);
    donTam(path.dirname(duong));
  } catch {
    return { ok: false, ly_do: "khong-ghi-duoc" };
  }
  return { ok: true, ly_do: "da-phat", soNguon: so.nguon.length, soDonVi: so.donVi.length };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const kq = await phat();
  if (kq.ok) console.log(`quyen-thu: đã phát ${kq.soNguon} nguồn, ${kq.soDonVi} đơn vị`);
  else console.error(`quyen-thu: không phát được (${kq.ly_do}) — giữ tệp cũ`);
  process.exit(kq.ok ? 0 : 1);
}
