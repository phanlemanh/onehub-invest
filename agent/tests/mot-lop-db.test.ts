// mot-lop-db.test.ts — HT87 E1: trần ngày 0 thì cả mười đường gọi model không gửi yêu cầu nào và báo «het-tran-chung»; trần thật thì mỗi đường
// gửi được. Danh sách đường ở _acceptance/tran-chung-tien-model/rang/duong-goi.json; phần soát mã ở rang/soat-ma.test.mjs.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { voiDotBien } from "./helpers/dot-bien.js";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();
const AGENT = join(import.meta.dirname, "..");
const GHIM = (JSON.parse(readFileSync(join(AGENT, "../_acceptance/tran-chung-tien-model/rang/duong-goi.json"), "utf8")).duong as { ten: string }[]).map((d) => d.ten);
type Dong = { ten: string; yeuCau: number; lop: string | null; soGhi: number };
let db: pg.Client;
// Luna (lối evaluate của nhãn bạc) không thuộc ba model đã duyệt nên bảng giá không có dòng nào: thật ra lối ấy bị từ chối vì thiếu giá.
// Gieo giá giả để đo riêng lớp trần; ca cuối gỡ giá để đo đúng hiện trạng.
const LUNA = "gateway:openai/gpt-6-luna-decisions";
const gieoLuna = () => db.query("INSERT INTO ai_model_prices (model, gia_vao, gia_ra) VALUES ($1, 1, 1) ON CONFLICT DO NOTHING", [LUNA]);
const goLuna = () => db.query("DELETE FROM ai_model_prices WHERE model = $1", [LUNA]);
before(async () => { db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect(); await gieoLuna(); });
beforeEach(() => db.query("DELETE FROM ai_spend"));
after(async () => { await goLuna(); await db.query("DELETE FROM ai_spend"); await db.end(); });

const chay = (agentDir: string, chi = "") => new Promise<Dong[]>((xong, hong) => {
  const p = spawn(process.execPath, ["--import", "tsx", "tests/helpers/muoi-duong.ts", ...(chi ? [chi] : [])], { cwd: agentDir, stdio: ["ignore", "pipe", "pipe"] });
  let ra = "", loi = "";
  p.stdout.on("data", (d) => (ra += d));
  p.stderr.on("data", (d) => (loi += d));
  p.on("close", (ma) => (ma === 0 ? xong(JSON.parse(ra.trim().split("\n").at(-1)!)) : hong(new Error(`mã ${ma}\n${loi}`))));
});
const TRAN_0 = { tep: "agent/config/tran-chung.json", cu: '"ngay_usd": 20', moi: '"ngay_usd": 0' };
function kiemBiChan(kq: Dong[]) {
  for (const d of kq) {
    assert.equal(d.yeuCau, 0, `${d.ten}: ${d.yeuCau} yêu cầu, chờ 0`);
    assert.equal(d.lop, "het-tran-chung", `${d.ten}: ${d.lop}`);
    assert.equal(d.soGhi, 0, `${d.ten}: ghi ai_calls cho lời chưa gửi`);
  }
}
test("E1 trần ngày 0: mười đường, 0 yêu cầu, lỗi het-tran-chung", async () => {
  await voiDotBien([TRAN_0], async (d) => {
    const kq = await chay(d);
    assert.deepEqual([...new Set(kq.map((x) => x.ten))].sort(), [...GHIM].sort());
    assert.equal(GHIM.length, 10);
    kiemBiChan(kq);
  });
});
test("E1 đối chứng trần 20: đường nào cũng gửi được, tiền ghi ở mỗi lời", async () => {
  const kq = await chay(AGENT);
  assert.equal(kq.filter((d) => d.ten === "nhan-bac").length, 2, "nhãn bạc có hai lối: sinh chữ và evaluate");
  for (const d of kq) {
    assert.ok(d.yeuCau >= 1, `${d.ten}: 0 yêu cầu (${d.lop})`);
    if (d.ten !== "thu-ba-model") assert.ok(d.soGhi >= 1, `${d.ten}: gửi mà không ghi ai_calls`); // đường ấy ghi sổ ở tiến trình của nó
    assert.equal(d.lop, null, `${d.ten}: ${d.lop}`);
  }
  const { rows: [r] } = await db.query("SELECT count(*)::int AS n, count(*) FILTER (WHERE trang_thai = 'chot' AND cach_tinh = 'token')::int AS chot FROM ai_spend");
  const gui = kq.reduce((s, d) => s + d.yeuCau, 0);
  assert.deepEqual(r, { n: gui, chot: gui });
});
test("E1 lối evaluate gọi model không có giá: từ chối, không gửi; lối sinh chữ của cùng việc vẫn gửi", async () => {
  await goLuna();
  try {
    assert.deepEqual((await chay(AGENT, "nhan-bac")).map((d) => [d.yeuCau, d.lop]), [[1, null], [0, "tran-khong-doc-duoc"]]);
  } finally {
    await gieoLuna();
  }
});
test("E1 chiều đỏ: bỏ xin tiền ở lối evaluate của nhãn bạc thì phép đo đỏ", async () => {
  const cua = { tep: "agent/src/runtime/goi-model.ts" };
  await voiDotBien([TRAN_0,
    { ...cua, cu: "  const m = cuaMinh.get(o.model);\n  if (!m) return goi();", moi: "  return goi();\n  const m = cuaMinh.get(o.model)!;" },
    { ...cua, cu: 'if (!s) throw new Error("goi-model: yêu cầu ngoài lớp trần");', moi: "if (!s) return fetch(dich, o);" }], async (d) => {
    const kq = await chay(d, "nhan-bac");
    assert.equal(kq[0].yeuCau, 0);
    assert.throws(() => kiemBiChan(kq), /nhan-bac: 1 yêu cầu, chờ 0/);
  });
});
test("E1 chiều đỏ: bỏ xin tiền ở đọc gộp thì phép đo đỏ", async () => {
  const doc = { tep: "agent/src/enrich/doc-gop-s03/doc.ts" };
  await voiDotBien([TRAN_0,
    { ...doc, cu: 'import type Anthropic from "@anthropic-ai/sdk";', moi: 'import Anthropic from "@anthropic-ai/sdk";' },
    { ...doc, cu: "taoAnthropic({ viec: VIEC, soLanGui: 2 })", moi: "new Anthropic({ authToken: null })" }], async (d) => {
    const kq = await chay(d, "doc-gop");
    assert.throws(() => kiemBiChan(kq), /doc-gop: 1 yêu cầu, chờ 0/);
  });
});
