// cua-agent.test.mjs — BT9 mot-cua-goi-model: bên gọi cửa agent của đường ống (lib/cua-agent.mjs). Không DB, không mạng, không
// tiến trình con: tiến trình cửa giả nói đúng giao thức dòng của agent/src/runtime/cua-dong.ts.
//   node --test pipeline/lib/cua-agent.test.mjs
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { test } from "node:test";

import { doiSoCua, LoiMoCua, moCuaAgent } from "./cua-agent.mjs";

/**
 * Tiến trình cửa giả. `tra(loi, i)` → dòng trả (không cần id) hay "chet" (tiến trình chết giữa lời). Dòng đầu là `san`.
 * Hết stdin → dòng kết {het, da_chi} rồi đóng.
 */
function cuaGia(tra, { san = { san: true, viec: "viec-thu", model: "anthropic/claude-haiku-5.5", tran_usd: 0.5 }, daChi = 0.0123 } = {}) {
  const gui = [], doiSo = [];
  const chay = (root, ds) => {
    doiSo.push({ root, ds });
    const tt = new EventEmitter();
    tt.stdin = new PassThrough();
    tt.stdout = new PassThrough();
    tt.stdout.on("end", () => setImmediate(() => tt.emit("close", 0, null)));
    tt.stdout.write(JSON.stringify(san) + "\n");
    if (!san.san) { tt.stdout.end(); return tt; }
    let buf = "";
    tt.stdin.on("data", (ch) => {
      buf += ch;
      for (let k = buf.indexOf("\n"); k >= 0; k = buf.indexOf("\n")) {
        const l = JSON.parse(buf.slice(0, k));
        buf = buf.slice(k + 1);
        gui.push(l);
        const r = tra(l, gui.length - 1);
        if (r === "chet") { tt.stdout.end(); return; }
        tt.stdout.write(JSON.stringify({ id: l.id, ...r }) + "\n");
      }
    });
    tt.stdin.on("finish", () => { tt.stdout.write(JSON.stringify({ het: true, da_chi: daChi }) + "\n"); tt.stdout.end(); });
    return tt;
  };
  return { chay, gui, doiSo };
}

const OK = (text = "chào") => ({ ok: true, text, finish: "stop", model: "anthropic:claude-haiku-5-5", duong: "anthropic", usage: { in: 10, out: 2 }, loi_ra: null });

test("CUA-AGENT đối số: tên việc bắt buộc, cờ trần token và trần tiền chỉ khi có", () => {
  assert.deepEqual(doiSoCua({ viec: "label-nhap-ghep" }), ["label-nhap-ghep"]);
  assert.deepEqual(doiSoCua({ viec: "v", maxTokens: 8000, tranUsd: 0.2 }), ["v", "--max-tokens", "8000", "--tran-usd", "0.2"]);
  assert.throws(() => doiSoCua({ viec: "" }), /thiếu tên việc/);
  assert.throws(() => doiSoCua({ viec: "--tran-usd" }), /thiếu tên việc/);
});

test("CUA-AGENT mở cửa: chờ dòng sẵn sàng, mỗi lời một id, trả dòng nguyên vẹn theo id; đóng trả số USD đã chi", async () => {
  const g = cuaGia((l) => (l.input === "loi" ? { ok: false, lop: "may-chu", loi: "APICallError: 500" } : OK(`đáp ${l.input}`)));
  const cua = await moCuaAgent({ viec: "viec-thu", root: "/goc-gia", tranUsd: 0.5, maxTokens: 100, chay: g.chay });
  assert.equal(cua.model, "anthropic/claude-haiku-5.5");
  assert.equal(cua.tranUsd, 0.5);
  assert.deepEqual(g.doiSo, [{ root: "/goc-gia", ds: ["viec-thu", "--max-tokens", "100", "--tran-usd", "0.5"] }]);
  const [a, b, c] = await Promise.all([
    cua.goi({ system: "s", input: "1", trace: "t/1" }),
    cua.goi({ system: "s", input: "loi" }),
    cua.goi({ system: "s", input: "3", kieu_ra: "json-object", max_tokens: 50 }),
  ]);
  assert.equal(a.text, "đáp 1");
  assert.deepEqual(b, { id: 2, ok: false, lop: "may-chu", loi: "APICallError: 500" });
  assert.equal(c.text, "đáp 3");
  assert.deepEqual(g.gui.map((l) => l.id), [1, 2, 3], "MOI LOI MOT ID");
  assert.deepEqual(g.gui[0], { id: 1, system: "s", input: "1", trace: "t/1" });
  assert.deepEqual(g.gui[2], { id: 3, system: "s", input: "3", kieu_ra: "json-object", max_tokens: 50 });
  assert.equal(await cua.dong(), 0.0123);
});

test("CUA-AGENT dòng san:false → LoiMoCua mang lớp cửa trả; không gửi lời nào", async () => {
  const g = cuaGia(() => OK(), { san: { san: false, lop: "cau-hinh", loi: "LoiThieuKhoa: thiếu ANTHROPIC_API_KEY" } });
  const e = await moCuaAgent({ viec: "viec-thu", chay: g.chay }).then(() => null, (x) => x);
  assert.ok(e instanceof LoiMoCua, String(e));
  assert.equal(e.lop, "cau-hinh");
  assert.match(e.message, /thiếu ANTHROPIC_API_KEY/);
  assert.equal(g.gui.length, 0);
});

test("CUA-AGENT tiến trình chết giữa lời → lời đang chờ và lời sau nhận lop chet, không treo; dong() trả null", async () => {
  const g = cuaGia((_l, i) => (i === 1 ? "chet" : OK()));
  const cua = await moCuaAgent({ viec: "viec-thu", chay: g.chay });
  assert.equal((await cua.goi({ system: "s", input: "1" })).ok, true);
  const d = await cua.goi({ system: "s", input: "2" });
  assert.equal(d.ok, false);
  assert.equal(d.lop, "chet");
  const sau = await cua.goi({ system: "s", input: "3" });
  assert.equal(sau.lop, "chet");
  assert.equal(g.gui.length, 2, "CHET VAN GUI LOI SAU");
  assert.equal(await cua.dong(), null);
});

test("CUA-AGENT ống stdin vỡ (EPIPE) trước sự kiện close → lời đó và lời sau nhận lop chet, không sập tiến trình gọi", async () => {
  const g = cuaGia(() => OK());
  const chay = (root, ds) => {
    const tt = g.chay(root, ds);
    const ghi = tt.stdin.write.bind(tt.stdin);
    let n = 0;
    // Lời thứ hai: tiến trình cửa đã chết sau lời một, ống ghi vỡ; close chưa tới.
    tt.stdin.write = (...a) => {
      if (++n === 1) return ghi(...a);
      process.nextTick(() => tt.stdin.emit("error", Object.assign(new Error("write EPIPE"), { code: "EPIPE" })));
      return false;
    };
    return tt;
  };
  const cua = await moCuaAgent({ viec: "viec-thu", chay });
  assert.equal((await cua.goi({ system: "s", input: "1" })).ok, true);
  const d = await cua.goi({ system: "s", input: "2" });
  assert.equal(d.lop, "chet", "EPIPE KHONG THANH LOP CHET");
  assert.match(d.loi, /EPIPE/);
  assert.equal((await cua.goi({ system: "s", input: "3" })).lop, "chet");
});

test("CUA-AGENT tiến trình chết trước dòng sẵn sàng → LoiMoCua chet", async () => {
  const chay = () => {
    const tt = new EventEmitter();
    tt.stdin = new PassThrough();
    tt.stdout = new PassThrough();
    setImmediate(() => { tt.stdout.end(); tt.emit("close", 1, null); });
    return tt;
  };
  const e = await moCuaAgent({ viec: "viec-thu", chay }).then(() => null, (x) => x);
  assert.ok(e instanceof LoiMoCua);
  assert.equal(e.lop, "chet");
  assert.match(e.message, /thoát 1/);
});
