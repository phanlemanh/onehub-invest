/**
 * DN4 (danh-ba-len-cloud, S4 vòng 2) — bản mẫu tra được căn mẫu: lược đồ `db/schema.sql` + `seed.sql` người dùng repo công khai
 * chạy, DB KHÔNG đặt GUC `vnre.danh_ba_khoa` (như bản mẫu trên Vercel), `DANH_BA_HMAC_KEY` = khoá mẫu công khai mà README ghi
 * → `/v1/properties/lookup` trả đúng 1 căn của seed. Đối chứng: cùng DB, khoá khác → 0 căn (lookup gắn với khoá, không trùng hợp).
 *
 * Chạy: bash db/db-thu.sh oneinvest_suite_dn4m --chay sh -c 'cd data-api && node --import tsx --test test/ban-mau-tra-can.test.ts'
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import pg from "pg";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`DN4 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
const GOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const doc = (p: string) => readFileSync(join(GOC, p), "utf8");

const TEN_MAU = `${tenDb}_dn4mau`;
if (!/^[a-z0-9_]+$/.test(TEN_MAU)) throw new Error("DN4 tên DB lượt lạ");
// Bỏ tham số options (có thể mang GUC khoá thử): DB mẫu phải chạy đúng như bản mẫu trên Vercel — không GUC.
const u0 = new URL(url);
u0.searchParams.delete("options");
u0.pathname = `/${TEN_MAU}`;
const URL_MAU = u0.toString();

/** Khoá mẫu công khai: đọc từ README (lời hứa với người dùng repo công khai) — schema.sql phải dùng đúng chuỗi ấy. */
const KHOA_MAU = /set it to `([^`]+)`/.exec(doc("data-api/README.md"))?.[1] ?? "";

function traTrongCon(khoa: string, tra: [string, string, string][]) {
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "test", DATABASE_URL: URL_MAU, DANH_BA_HMAC_KEY: khoa, DN4_TRA: JSON.stringify(tra) };
  delete env.DATA_API_KEYS;
  const r = spawnSync(process.execPath, ["--import", "tsx", "test/ban-mau-tra-can-con.ts"], {
    cwd: join(GOC, "data-api"), encoding: "utf8", timeout: 90_000, env,
  });
  const dong = (r.stdout ?? "").split("\n").find((l) => l.startsWith("KQ "));
  if (!dong) throw new Error(`DN4 tiến trình con không trả kết quả (mã ${r.status}): ${(r.stderr ?? "").slice(-600)}`);
  return JSON.parse(dong.slice(3)) as { status: number; total: number | null; code: string | null }[];
}

test("DN4-AC-5/ban-mau-tra-can: DB mẫu không GUC + khoá mẫu README → lookup ra căn của seed; khoá khác → 0", async () => {
  assert.ok(KHOA_MAU, "DN4 README không ghi khoá mẫu («set it to `…`»)");
  assert.ok(doc("data-api/db/schema.sql").includes(`'${KHOA_MAU}'`), `DN4 schema.sql không dùng khoá mẫu ${KHOA_MAU} của README`);
  const quanTri = new pg.Client({ connectionString: url });
  await quanTri.connect();
  await quanTri.query(`DROP DATABASE IF EXISTS ${TEN_MAU} WITH (FORCE)`);
  await quanTri.query(`CREATE DATABASE ${TEN_MAU}`);
  const mau = new pg.Client({ connectionString: URL_MAU });
  try {
    await mau.connect();
    await mau.query(doc("data-api/db/schema.sql"));
    await mau.query(doc("data-api/seed.sql"));
    const { rows: [g] } = await mau.query(`SELECT current_setting('vnre.danh_ba_khoa', true) AS v`);
    assert.ok(!g.v, "DN4 tiền đề: DB mẫu không được có GUC khoá");
    // Đáp án đọc từ DB mẫu, không viết tay: mọi căn active có mã nguồn dạng <toà>/<căn>, kèm tên dự án và tên toà.
    const { rows } = await mau.query(`
      SELECT n.name AS du_an, t.name AS toa, split_part(a.value, '/', 2) AS can
        FROM registry_aliases a
        JOIN units u ON u.unit_key = a.object_key AND u.status = 'active'
        JOIN buildings b ON b.building_key = u.building_key AND b.status = 'active'
        JOIN asset_nodes n ON n.id = b.region_node_id AND n.node_type = 'project'
        JOIN LATERAL (SELECT value AS name FROM registry_aliases WHERE object_key = b.building_key AND kind = 'ten' LIMIT 1) t ON true
       WHERE a.kind = 'ma_nguon' AND split_part(a.value, '/', 2) <> ''`);
    assert.ok(rows.length > 0, "DN4 tiền đề: seed.sql không có căn nào mang mã nguồn");
    const tra = rows.map((r) => [String(r.du_an), String(r.toa), String(r.can)] as [string, string, string]);
    const { rows: [h] } = await mau.query(`SELECT count(*)::int AS n FROM registry_code_hashes WHERE unit_code_hmac IS NULL AND object_key LIKE 'unt_%'`);
    assert.equal(h.n, 0, "DN4 DB mẫu: căn có unit_code_hmac NULL — view không băm khi vắng GUC");

    const dung = traTrongCon(KHOA_MAU, tra);
    assert.deepEqual(dung, tra.map(() => ({ status: 200, total: 1, code: null })), `DN4 bản mẫu khoá mẫu: ${JSON.stringify(dung)}`);
    const sai = traTrongCon(`${KHOA_MAU}-khac`, tra);
    assert.deepEqual(sai, tra.map(() => ({ status: 200, total: 0, code: null })), `DN4 đối chứng khoá khác phải 0 căn: ${JSON.stringify(sai)}`);
  } finally {
    await mau.end().catch(() => {});
    await quanTri.query(`DROP DATABASE IF EXISTS ${TEN_MAU} WITH (FORCE)`).catch(() => {});
    await quanTri.end();
  }
});
