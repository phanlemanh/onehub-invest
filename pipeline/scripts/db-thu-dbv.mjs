// db-thu-dbv.mjs — khung DB thử của hồ sơ danh-ba-toa-truc-can (DB1): tạo DB trống trên :5433, dựng lược đồ từ
// db/migrations bằng scripts/ci-db-init.mjs (cùng đường CI), xoá khi xong. Không bao giờ đụng DB `oneinvest`.
// DBV_MIG_THAY=<tệp> thay migration cùng tên bằng bản chép (chiều đỏ của phép đo); hetSo giới hạn migration ≤ số đó.
import { execFile, execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import pg from "pg";

export const GOC = join(import.meta.dirname, "../..");
const chayTep = promisify(execFile);
/** Trần giờ một lượt dựng lược đồ (hồ sơ db-thu-khong-treo): quá thì ném lỗi gọi tên DB, không chờ mãi. */
export const TRAN_MS = Number(process.env.DBV_TRAN_MS ?? 180_000);
const TRAN_NOI_MS = 30_000;
/** Trần một câu CREATE/DROP DATABASE — riêng với TRAN_MS, để hạ TRAN_MS không làm hỏng bước xoá. Máy chủ tự huỷ câu trước khi client bỏ. */
const TRAN_QT_MS = 180_000;

export const MAY_CHU = process.env.DBV_PG_SERVER ?? "postgres://oneinvest:oneinvest@localhost:5433";

/** Thư mục migration tạm: chép db/migrations (≤ hetSo nếu có), thay tệp theo DBV_MIG_THAY. */
export function thuMucMigration({ hetSo = null, thay = process.env.DBV_MIG_THAY ?? null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "dbv-mig-"));
  for (const f of readdirSync(join(GOC, "db/migrations"))) {
    if (!f.endsWith(".sql")) continue;
    if (hetSo !== null && Number(f.slice(0, 3)) > hetSo) continue;
    copyFileSync(join(GOC, "db/migrations", f), join(dir, f));
  }
  if (thay) copyFileSync(thay, join(dir, basename(thay)));
  return dir;
}

async function quanTri(sql) {
  const c = new pg.Client({ connectionString: `${MAY_CHU}/postgres`, connectionTimeoutMillis: TRAN_NOI_MS, statement_timeout: TRAN_QT_MS, query_timeout: TRAN_QT_MS + 5_000 });
  await c.connect();
  try {
    await c.query(sql);
  } finally {
    await c.end();
  }
}

/**
 * Tạo DB trống `ten`, dựng lược đồ; trả chuỗi kết nối. Bước dựng chạy ở tiến trình con mà KHÔNG chặn vòng sự kiện: chặn thì kết nối
 * đang mở dở tới «localhost» hết hạn thử từng địa chỉ (250 ms) và đỏ ETIMEDOUT (hồ sơ db-thu-khong-treo). `signal`: huỷ giữa chừng.
 */
export async function taoDbThu(ten, { signal, ...opts } = {}) {
  if (!/^oneinvest_dbv_[a-z0-9_]+$/.test(ten)) throw new Error(`tên DB thử phải mở đầu oneinvest_dbv_: ${ten}`);
  await quanTri(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
  signal?.throwIfAborted();
  await quanTri(`CREATE DATABASE ${ten}`);
  const url = `${MAY_CHU}/${ten}`;
  const dir = thuMucMigration(opts);
  try {
    signal?.throwIfAborted();
    const p = chayTep(process.execPath, [join(GOC, "scripts/ci-db-init.mjs"), "--migrations", dir], {
      env: { ...process.env, DATABASE_URL: url }, timeout: TRAN_MS, killSignal: "SIGKILL", maxBuffer: 64 * 1024 * 1024, signal,
    });
    p.child.stdin?.end();
    await p;
  } catch (e) {
    if (e.killed && !signal?.aborted) throw new Error(`taoDbThu ${ten}: dựng lược đồ quá ${TRAN_MS} ms`, { cause: e });
    throw e;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return url;
}

/**
 * Kho DB thử của một tệp test: mở lần lượt, nhớ tên DB và kết nối TRƯỚC khi mở, `dong()` huỷ việc đang dở rồi đóng và xoá hết — kể cả
 * DB mở muộn sau khi before() đã đỏ (hồ sơ db-thu-khong-treo).
 */
export function khoDbThu() {
  const huy = new AbortController();
  const noi = new Set();
  const ten = new Set();
  let hang = Promise.resolve();
  const lanLuot = (viec) => {
    const p = hang.then(() => { huy.signal.throwIfAborted(); return viec(); });
    hang = p.catch(() => {});
    return p;
  };
  return {
    /** Dựng DB, không mở kết nối. */
    tao: (t, opts = {}) => lanLuot(() => { ten.add(t); return taoDbThu(t, { ...opts, signal: huy.signal }); }),
    /** Mở kết nối có trần giờ, được nhớ để dong() đóng. */
    async noi(url) {
      huy.signal.throwIfAborted();
      const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: TRAN_NOI_MS });
      noi.add(c);
      await c.connect();
      if (huy.signal.aborted) { await c.end().catch(() => {}); huy.signal.throwIfAborted(); }
      return c;
    },
    async dong() {
      huy.abort(new Error("kho DB thử đã đóng"));
      await hang;
      for (const c of noi) { c.on("error", () => {}); await c.end().catch(() => {}); }
      const loi = [];
      for (const t of ten) await xoaDbThu(t).catch((e) => loi.push(e));
      if (loi.length > 0) {
        process.exitCode = 1; // after() ở gốc tệp ném lỗi thì node:test chỉ in, mã thoát vẫn 0
        throw new AggregateError(loi, `dong: ${loi.length} DB thử không xoá được`);
      }
    },
  };
}

/** Áp một tệp SQL lên DB thử bằng psql trong container (như áp migration ở máy: từng câu, dừng ở lỗi đầu). */
export function apTep(ten, tep) {
  const sql = readFileSync(tep);
  return execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", /:5433$/.test(MAY_CHU) ? "one-invest-db" : process.env.DB_THU_CONTAINER ?? "one-invest-db", "psql", "-U", "oneinvest",
    "-h", "localhost", "-d", ten, "-v", "ON_ERROR_STOP=1", "-q"], { input: sql, stdio: ["pipe", "pipe", "pipe"] }).toString();
}

/**
 * Xoá DB thử. Câu đầu KHÔNG kèm FORCE: Postgres đếm phiên ngay, còn phiên thì chờ tối đa 5 giây cho chúng đóng. pool.end() báo xong khi
 * mới gửi lời đóng, nên FORCE ngay sẽ cắt phiên đang đóng dở và 57P01 rơi ra sau khi ca test đã đạt (hồ sơ xoa-db-thu-cho-dong-ket-noi).
 * Hết 5 giây mà còn phiên (55006) thì in số phiên rồi cắt: không để DB sót.
 */
export async function xoaDbThu(ten) {
  if (!/^oneinvest_dbv_[a-z0-9_]+$/.test(ten)) return;
  try {
    await quanTri(`DROP DATABASE IF EXISTS ${ten}`);
  } catch (e) {
    if (e.code !== "55006") throw e;
    console.error(`xoaDbThu ${ten}: còn ${/\d+/.exec(e.detail ?? "")?.[0] ?? "?"} phiên sau 5 giây, xoá kèm cắt phiên — test quên đóng kết nối?`);
    await quanTri(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
  }
}
