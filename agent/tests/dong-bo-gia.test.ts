// dong-bo-gia.test.ts — HT87 E6: lệnh đồng bộ giá. Không --ghi thì chỉ in; có --ghi thì bảng bằng tệp cấu hình và lớp trần hết báo gia-lech.
// Chạy trên DB của riêng lượt (npm test của agent, hay rang/chay.sh gia).
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import pg from "pg";
import { docGiaCauHinh } from "../src/runtime/gia-model.js";
import { taoLopTran } from "../src/runtime/tran-chung.js";
import { voiDotBien } from "./helpers/dot-bien.js";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();
const AGENT = join(import.meta.dirname, "..");
const MODEL = "anthropic:claude-haiku-5-5";
let db: pg.Client;
let goc: string[];
const bang = async () => (await db.query("SELECT t::text AS d FROM ai_model_prices t ORDER BY model")).rows.map((r) => r.d as string);
before(async () => { db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect(); goc = await bang(); });
afterEach(async () => { await lenh("--ghi"); await db.query("DELETE FROM ai_spend"); });
after(() => db.end());

async function lenh(...co: string[]) {
  const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/dong-bo-gia.ts", ...co], { cwd: AGENT, encoding: "utf8", env: { ...process.env, AI_SPEND_DATABASE_URL: "" } });
  return { ma: r.status, ra: r.stdout.trim(), loi: r.stderr.trim() };
}
/** Một lời qua lớp trần; trả các dòng cảnh báo giá lệch. */
async function lech(): Promise<string[]> {
  const log: string[] = [];
  const l = taoLopTran({ url: process.env.DATABASE_URL!, log: (d) => log.push(d) });
  await l.goiCoTran({ viec: "doc-gop-s03", model: MODEL, uocUsd: 0.001, soLanGui: 0, diaChi: "http://127.0.0.1:1" }, async (g) => g.baoTien({ usd: 0 }));
  await l.dong();
  return log;
}

test("bảng của 183 khớp tệp cấu hình: không có gì để ghi", async () => {
  assert.deepEqual(await lenh(), { ma: 0, ra: "dong-bo-gia: bảng khớp tệp cấu hình", loi: "" });
});

test("giá lệch: không --ghi thì in, thoát 1, bảng nguyên; --ghi thì bảng về đúng và hết gia-lech", async () => {
  await db.query("UPDATE ai_model_prices SET gia_ra = 0.4 WHERE model = $1", [MODEL]);
  await db.query("DELETE FROM ai_model_prices WHERE model = 'gateway:zai/glm-5.3-flash'");
  const truoc = await bang();
  assert.match((await lech()).join("\n"), /^JOB WARN \[tran-chung\] gia-lech: anthropic:claude-haiku-5-5 tệp 0\.1\/0\.5, bảng 0\.1\/0\.4 USD/);
  const xem = await lenh();
  assert.equal(xem.ma, 1, xem.loi);
  assert.deepEqual(xem.ra.split("\n"), [
    `${MODEL}: bảng 0.1/0.4, trên 100000 token 0.5/2.5 → tệp 0.1/0.5, trên 100000 token 0.5/2.5`,
    "gateway:zai/glm-5.3-flash: bảng chưa có → tệp 0.15/0.5",
    "dong-bo-gia: 2 dòng lệch, chưa ghi (thêm --ghi để ghi)",
  ]);
  assert.deepEqual(await bang(), truoc);
  const ghi = await lenh("--ghi");
  assert.equal(ghi.ma, 0, ghi.loi);
  assert.match(ghi.ra, /dong-bo-gia: đã ghi 2 dòng$/);
  assert.deepEqual((await bang()).map((d) => d.replace(/"HT87[^"]*"|"đồng bộ[^"]*"/, "")), goc.map((d) => d.replace(/"HT87[^"]*"|"đồng bộ[^"]*"/, "")));
  assert.deepEqual(await lech(), []);
});

test("tệp cấu hình đổi giá mà bảng chưa đổi: lấy giá cao hơn, báo gia-lech; đồng bộ theo tệp mới thì hết", async () => {
  const sua = ["doc-gop-s03", "model-agent", "cham-bong-bo-sung-tin"].map((t) => ({ tep: `agent/config/${t}.json`, cu: '"gia_vao": 0.1,', moi: '"gia_vao": 0.2,' }));
  await voiDotBien(sua, async (d) => {
    const gia = docGiaCauHinh(join(d, "config"));
    assert.equal(gia.get("anthropic/claude-haiku-5.5")?.vao, 0.2);
    let dung = 0;
    const goi = async () => {
      const log: string[] = [];
      const l = taoLopTran({ url: process.env.DATABASE_URL!, giaCauHinh: gia, log: (x) => log.push(x) });
      await l.goiCoTran({ viec: "doc-gop-s03", model: MODEL, uocUsd: (g) => { dung = g.vao; return 0; }, soLanGui: 0, diaChi: "http://127.0.0.1:1" }, async (g) => g.baoTien({ usd: 0 }));
      await l.dong();
      return log.length;
    };
    assert.deepEqual([await goi(), dung], [1, 0.2]);
    const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/dong-bo-gia.ts", "--ghi"], { cwd: d, encoding: "utf8", env: { ...process.env, AI_SPEND_DATABASE_URL: "" } });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual([await goi(), dung], [0, 0.2]);
  });
});

test("model không có trong tệp cấu hình thì không đụng; cờ lạ thì từ chối", async () => {
  await db.query("INSERT INTO ai_model_prices (model, gia_vao, gia_ra) VALUES ('ht87-la', 9, 9)");
  try {
    assert.equal((await lenh("--ghi")).ma, 0);
    assert.equal((await db.query("SELECT gia_vao::float8 AS v FROM ai_model_prices WHERE model = 'ht87-la'")).rows[0].v, 9);
  } finally {
    await db.query("DELETE FROM ai_model_prices WHERE model = 'ht87-la'");
  }
  assert.equal((await lenh("--khac")).ma, 2);
});
