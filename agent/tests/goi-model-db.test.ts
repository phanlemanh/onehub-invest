// goi-model-db.test.ts — HT87, E4(a): tiền ghi ở ai_spend cho từng kết cục của một lời, trên cả hai đường, qua bộ gọi thật và máy chủ giả.
// Tiền chờ viết sẵn trong bảng ca. Giá Haiku 0,1 / 0,5 USD một triệu token. Không gọi nhà cung cấp thật.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import pg from "pg";
import { LoiHetTranChung } from "../src/runtime/tran-chung.js";
import { voiDotBien } from "./helpers/dot-bien.js";
import { goiMotLoi, type Duong } from "./helpers/goi-mot-loi.js";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();
const AGENT = join(import.meta.dirname, "..");
/** Mức giữ của lời mẫu: (byte của thân + 200) × 0,1 + 1.000 × 0,5, chia một triệu. Thân: 42 byte ở anthropic, 100 byte ở gateway. */
const GIU: Record<Duong, number> = { anthropic: 0.0005242, gateway: 0.00053 };
const DU = 0.0002; // 1.000 token vào × 0,1 + 200 token ra × 0,5
type Dap = "treo" | "dut" | "du" | "thieu-token" | "gateway-bao" | number;
type Ca = { ten: string; dap: Dap[]; tien: ("giu" | number)[]; duoc: boolean; chi?: Duong };
const CA: Ca[] = [
  { ten: "đủ token", dap: ["du"], tien: [DU], duoc: true },
  { ten: "Gateway báo tiền", dap: ["gateway-bao"], tien: [0.00123], duoc: true, chi: "gateway" },
  { ten: "thiếu token", dap: ["thieu-token"], tien: ["giu"], duoc: true },
  { ten: "402", dap: [402], tien: [0], duoc: false },
  { ten: "401", dap: [401], tien: [0], duoc: false },
  { ten: "429 ba lần", dap: [429, 429, 429], tien: [0, 0, 0], duoc: false },
  { ten: "500 ba lần", dap: [500, 500, 500], tien: [0, 0, 0], duoc: false },
  { ten: "quá giờ ba lần", dap: ["treo", "treo", "treo"], tien: ["giu", "giu", "giu"], duoc: false },
  { ten: "đứt mạng ba lần", dap: ["dut", "dut", "dut"], tien: ["giu", "giu", "giu"], duoc: false },
  { ten: "quá giờ rồi 500", dap: ["treo", 500, 500], tien: ["giu", 0, 0], duoc: false },
  { ten: "quá giờ rồi thành công", dap: ["treo", "du"], tien: ["giu", DU], duoc: true },
];

let db: pg.Client;
let sv: Server;
let hang: Dap[] = [];
let nhan = 0;
let khiNhan: () => void = () => {};
const thanDung = (d: Dap, anthropic: boolean) => {
  const vao = d === "thieu-token" ? undefined : 1000, ra = d === "thieu-token" ? undefined : 200;
  return anthropic
    ? { id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: "ok" }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: vao, output_tokens: ra } }
    : { content: [{ type: "text", text: "ok" }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: vao }, outputTokens: { total: ra } }, warnings: [], ...(d === "gateway-bao" ? { providerMetadata: { gateway: { cost: "0.00123" } } } : {}) };
};
before(async () => {
  (globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;
  db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  sv = createServer((q, s) => {
    q.resume();
    q.on("end", () => {
      nhan++;
      khiNhan();
      const d = hang.shift() ?? "du";
      const anthropic = (q.url ?? "").includes("/v1/messages");
      if (d === "treo") return;
      if (d === "dut") return void s.destroy();
      s.setHeader("content-type", "application/json");
      s.setHeader("retry-after-ms", "1");
      if (typeof d === "number") return void s.writeHead(d).end(JSON.stringify({ type: "error", error: { type: "api_error", message: "gia" } }));
      s.end(JSON.stringify(thanDung(d, anthropic)));
    });
  });
  await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(sv.address() as AddressInfo).port}`;
  Object.assign(process.env, { ANTHROPIC_BASE_URL: url, ANTHROPIC_API_KEY: "khoa-gia", AI_GATEWAY_BASE_URL: `${url}/gw`, AI_GATEWAY_API_KEY: "khoa-gia" });
});
beforeEach(async () => { await db.query("DELETE FROM ai_spend"); hang = []; nhan = 0; khiNhan = () => {}; });
after(async () => {
  await db.query("DELETE FROM ai_spend");
  await db.end();
  sv.closeAllConnections();
  await new Promise((r) => sv.close(r));
});

const dong = async () => (await db.query("SELECT model, trang_thai, giu_usd::float8 AS giu, chi_usd::float8 AS chi FROM ai_spend ORDER BY id")).rows;
const gan = (a: number, b: number) => Math.abs(a - b) < 1e-9;
async function kiemCa(ca: Ca, duong: Duong, goi: () => Promise<boolean>) {
  hang = [...ca.dap];
  const duoc = await goi();
  const ds = await dong();
  ds.forEach((d, i) => {
    const cho = ca.tien[i];
    assert.ok(gan(d.giu, GIU[duong]), `${ca.ten}: giữ ${d.giu}, chờ ${GIU[duong]}`);
    assert.ok(cho !== undefined && gan(d.chi, cho === "giu" ? GIU[duong] : cho), `${ca.ten}, lần ${i + 1}: ${d.chi}, chờ ${cho === "giu" ? "mức giữ" : cho}`);
    assert.equal(d.model, duong === "anthropic" ? "anthropic:claude-haiku-5-5" : "gateway:anthropic/claude-haiku-5.5");
  });
  assert.equal(ds.length, ca.tien.length, `${ca.ten}: số lần giữ chỗ`);
  assert.equal(nhan, ca.dap.length, `${ca.ten}: số yêu cầu`);
  assert.equal(duoc, ca.duoc, `${ca.ten}: kết cục`);
}
for (const duong of ["anthropic", "gateway"] as const) {
  for (const ca of CA.filter((c) => !c.chi || c.chi === duong)) {
    test(`E4 ${duong}: ${ca.ten}`, () => kiemCa(ca, duong, () => goiMotLoi(duong).then(() => true, () => false)));
  }
  test(`E4 ${duong}: chưa nối được tới máy chủ thì 0 USD, vẫn gửi lại đủ lần`, async () => {
    const cu = { ...process.env };
    const dongCong = createServer();
    await new Promise<void>((r) => dongCong.listen(0, "127.0.0.1", r));
    const url = `http://127.0.0.1:${(dongCong.address() as AddressInfo).port}`;
    await new Promise((r) => dongCong.close(r));
    Object.assign(process.env, { ANTHROPIC_BASE_URL: url, AI_GATEWAY_BASE_URL: `${url}/gw` });
    try {
      await assert.rejects(goiMotLoi(duong));
    } finally {
      Object.assign(process.env, { ANTHROPIC_BASE_URL: cu.ANTHROPIC_BASE_URL, AI_GATEWAY_BASE_URL: cu.AI_GATEWAY_BASE_URL });
    }
    const ds = await dong();
    assert.deepEqual(ds.map((d) => [d.trang_thai, d.chi, gan(d.giu, GIU[duong])]), [["chot", 0, true], ["chot", 0, true], ["chot", 0, true]]);
    assert.equal(nhan, 0);
  });
  test(`E4 ${duong}: tiến trình bị giết giữa lời thì mức giữ ở lại`, async () => {
    hang = ["treo"];
    const p = spawn(process.execPath, ["--import", "tsx", "tests/helpers/goi-mot-loi.ts", duong, "60000"], { cwd: AGENT, stdio: "ignore" });
    const het = new Promise((r) => p.on("exit", r));
    khiNhan = () => p.kill("SIGKILL");
    await het;
    const ds = await dong();
    assert.equal(ds.length, 1);
    assert.deepEqual([ds[0].trang_thai, ds[0].chi, gan(ds[0].giu, GIU[duong])], ["giu", null, true]);
  });
  test(`E4 ${duong}: hết trần thì không gửi, lỗi trần đi ra nguyên vẹn`, async () => {
    await db.query("INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh) VALUES (now(), 'x', 'viec_khac', 'x', 'nap-lai', 0, 20, 'nap-lai')");
    await assert.rejects(goiMotLoi(duong), (e) => e instanceof LoiHetTranChung);
    assert.equal(nhan, 0);
  });
}
test("E4 chiều đỏ: tính 0 cho lần quá giờ", async () => {
  await voiDotBien([{ tep: "agent/src/runtime/tran-chung.ts", cu: 'return { usd: giuUsd, cach: "muc-giu" };', moi: 'return { usd: 0, cach: "muc-giu" };' }], async (d) => {
    const goi = () => new Promise<boolean>((r) => spawn(process.execPath, ["--import", "tsx", "tests/helpers/goi-mot-loi.ts", "anthropic"], { cwd: d, stdio: "ignore" }).on("exit", (ma) => r(ma === 0)));
    await assert.rejects(kiemCa(CA.find((c) => c.ten === "quá giờ ba lần")!, "anthropic", goi), /: 0, chờ mức giữ/);
  });
});
