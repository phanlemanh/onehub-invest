// goi-model.test.ts — HT87, phần thuần của cửa gọi nhà cung cấp: mức ước cao nhất của một lời, từ chối model dạng chuỗi, từ chối yêu cầu
// ngoài lớp trần. Tiền chốt theo từng ca ở goi-model-db.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { demChuAnh, laChuaNoi, modelDanhGia, nhanTin, sdkAnthropic, sinhChu, uocCanTren, uocTokenVao } from "../src/runtime/goi-model.js";

const HAIKU = { vao: 0.1, ra: 0.5, nguong: 100_000, vaoTren: 0.5, raTren: 2.5 };

test("ước token vào: một byte một token, 4.784 mỗi ảnh, cộng 200", () => {
  assert.equal(uocTokenVao({ chu: "abc", soAnh: 0 }), 203);
  assert.equal(uocTokenVao({ chu: "đỏ", soAnh: 0 }), 205); // đ 2 byte, ỏ 3 byte
  assert.equal(uocTokenVao({ chu: "", soAnh: 3 }), 14552);
});
test("ước tiền: token ra tính kịch trần; quá 100.000 token vào thì giá bậc trên", () => {
  assert.equal(uocCanTren({ gia: HAIKU, chu: "a".repeat(800), soAnh: 0, maxRa: 1000 }), 0.0006);
  assert.equal(uocCanTren({ gia: HAIKU, chu: "a".repeat(99_800), soAnh: 0, maxRa: 1000 }), 0.0105);
  assert.equal(uocCanTren({ gia: HAIKU, chu: "a".repeat(99_801), soAnh: 0, maxRa: 1000 }), 0.0525005);
});
test("lời không khai trần token ra thì không ước được", () => {
  for (const maxRa of [undefined, NaN, 0]) assert.throws(() => uocCanTren({ gia: HAIKU, chu: "a", soAnh: 0, maxRa }), /token ra/);
});

test("đếm chữ và ảnh: khuôn AI SDK và khuôn Anthropic, không tính byte ảnh thành chữ", () => {
  const byte = new Uint8Array(50_000);
  const sdk = demChuAnh({ prompt: [{ role: "user", content: [{ type: "text", text: "bài" }, { type: "file", mediaType: "image/webp", data: { type: "data", data: byte } }] }] });
  assert.equal(sdk.soAnh, 1);
  assert.ok(sdk.chu.includes("bài") && sdk.chu.length < 200, `${sdk.chu.length} ký tự`);
  const an = demChuAnh({ system: "s", messages: [{ role: "user", content: [
    { type: "image", source: { type: "base64", media_type: "image/webp", data: "A".repeat(50_000) } },
    { type: "tool_result", tool_use_id: "t", content: [{ type: "image", source: { type: "base64", media_type: "image/webp", data: "A".repeat(50_000) } }] }] }] });
  assert.equal(an.soAnh, 2);
  assert.ok(an.chu.length < 300, `${an.chu.length} ký tự`);
});
test("tệp không phải ảnh thì từ chối, không ước thấp", () => {
  assert.throws(() => demChuAnh([{ type: "file", mediaType: "application/pdf", data: new Uint8Array(9) }]), /application\/pdf/);
  assert.throws(() => demChuAnh([{ type: "document", source: { type: "base64", data: "AAAA" } }]), /document/);
});

test("model dạng chuỗi bị từ chối: AI SDK sẽ tự gọi Gateway mặc định", async () => {
  await assert.rejects(async () => sinhChu({ model: "anthropic/claude-haiku-5.5", prompt: "x" }), /dạng chuỗi/);
});
test("bộ gọi thật mà không qua lớp trần thì không gửi được yêu cầu nào", async () => {
  const cu = globalThis.fetch;
  const khoaCu = process.env.AI_GATEWAY_API_KEY;
  process.env.AI_GATEWAY_API_KEY = "khoa-gia"; // thiếu khoá thì lời gateway dừng trước khi tới lớp trần, ca này không đo được gì
  const ngoai = (e: unknown) => { for (let x = e as { message?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x) if (/ngoài lớp trần/.test(x.message ?? "")) return true; return false; };
  let gui = 0;
  globalThis.fetch = async () => { gui++; return new Response("{}"); };
  try {
    await assert.rejects(nhanTin(sdkAnthropic(), { model: "claude-haiku-5-5", max_tokens: 5, messages: [{ role: "user", content: "x" }] }), ngoai);
    await assert.rejects(async () => modelDanhGia("openai/gpt-6-luna-decisions").doEvaluate({ state: "x", questions: [] } as never), ngoai);
  } finally {
    globalThis.fetch = cu;
    if (khoaCu === undefined) delete process.env.AI_GATEWAY_API_KEY; else process.env.AI_GATEWAY_API_KEY = khoaCu;
  }
  assert.equal(gui, 0);
});
test("thân của lời mẫu E4 dài 42 byte ở anthropic, 100 byte ở gateway", () => {
  const an = demChuAnh(["s", [{ role: "user", content: "x" }], undefined]);
  const gw = demChuAnh([[{ role: "system", content: "s" }, { role: "user", content: [{ type: "text", text: "x" }] }], undefined, undefined]);
  assert.deepEqual([Buffer.byteLength(an.chu), Buffer.byteLength(gw.chu)], [42, 100]);
});

test("chưa nối được: nhận cổng đóng và tên miền không có; đứt sau khi gửi hay quá giờ thì không", async () => {
  const loi = (url: string, ms = 5000) => fetch(url, { method: "POST", signal: AbortSignal.timeout(ms) }).then(() => null, (e: unknown) => e);
  const sv = createServer((q, s) => { q.resume(); q.on("end", () => { if (q.url === "/dut") s.destroy(); }); });
  await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
  const may = `http://127.0.0.1:${(sv.address() as AddressInfo).port}`;
  const dong = createServer(); // cổng vừa đóng; cổng 1 thì fetch tự chặn, không phải lỗi nối
  await new Promise<void>((r) => dong.listen(0, "127.0.0.1", r));
  const cong = (dong.address() as AddressInfo).port;
  await new Promise((r) => dong.close(r));
  try {
    assert.equal(laChuaNoi(await loi(`http://127.0.0.1:${cong}/`)), true);
    assert.equal(laChuaNoi(await loi(`http://localhost:${cong}/`)), true); // hai địa chỉ: lỗi gộp
    // Nhãn 64 ký tự vượt giới hạn 63 của tên miền: getaddrinfo thật báo «không có» ngay trên máy, không hỏi máy chủ tên miền. Tên hợp lệ
    // không có thật (khong-co.invalid) phải chờ máy chủ trả lời; chờ quá hạn thì lỗi là TimeoutError, không còn là lỗi tên miền.
    const khongTen = await loi(`http://${"x".repeat(64)}.invalid/`);
    assert.equal((khongTen as { cause?: { syscall?: string } }).cause?.syscall, "getaddrinfo", String(khongTen));
    assert.equal(laChuaNoi(khongTen), true);
    assert.equal(laChuaNoi(await loi(`${may}/dut`)), false);
    assert.equal(laChuaNoi(await loi(`${may}/treo`, 200)), false);
    assert.equal(laChuaNoi(Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error("x"), { code: "UND_ERR_CONNECT_TIMEOUT" }) })), true);
    assert.equal(laChuaNoi(null), false);
  } finally {
    sv.closeAllConnections();
    sv.close();
  }
});
