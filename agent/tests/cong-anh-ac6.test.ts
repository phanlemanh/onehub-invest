// cong-anh-ac6.test.ts — hồ sơ doc-json-khoa-khong-nhay (AC6) E1–E5: bộ đọc JSON của cổng ảnh đóng khi khối hỏng viết khoá không
// nháy kép (khoá trần kể cả có dấu, nháy đơn) hay khối hỏng mang tên khoá của khuôn (giay_to, lo_nguon) đứng cạnh object ảnh sạch
// (Hỏi-1 lối c, Mạnh duyệt 17/12). Không gọi model thật: Gateway giả 127.0.0.1, khoá "khoa-gia"; không DB: sổ ai_calls tiêm bằng
// recordCall giả. Tệp riêng: bốn tệp test cổng ảnh của AC1, AC4, AC5 không đổi trong vòng này (E7).
import { test, after } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { hoiCong, docJson, type ThanCong } from "../src/agents/cong-anh.js";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { kiemCong, CAN_CU_LOI } from "../../pipeline/lib/anh-cong-khai.mjs";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();

const SACH = { giay_to: false, lo_nguon: false, quote: "" };
const SACH_JSON = '{"giay_to": false, "lo_nguon": false, "quote": ""}';
const MAU = `Mẫu: ${SACH_JSON}\nKết quả: `;

// ---- Bản chép bộ đọc vòng 2 của AC5 (d2ab4e18): khối hỏng chỉ đóng khi mở bằng nháy kép.
function bocAC5(raw: string): unknown {
  const dong = (i: number): number => {
    let sau = 0, trongChuoi = false;
    for (let j = i; j < raw.length; j++) {
      const c = raw[j];
      if (trongChuoi) { if (c === "\\") j++; else if (c === '"') trongChuoi = false; }
      else if (c === '"') trongChuoi = true;
      else if (c === "{") sau++;
      else if (c === "}" && --sau === 0) return j;
    }
    return -1;
  };
  const gom: unknown[] = [];
  for (let i = raw.indexOf("{"); i >= 0 && i < raw.length; i = raw.indexOf("{", i + 1)) {
    const dangJson = /^\{\s*"/.test(raw.slice(i));
    const j = dong(i);
    if (j < 0) { if (dangJson) return null; continue; }
    let v: unknown;
    try { v = JSON.parse(raw.slice(i, j + 1)); } catch { if (dangJson) return null; continue; }
    if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
    gom.push(v);
    i = j;
  }
  return gom.length === 1 ? gom[0] : null;
}

// Ma trận AC5-AC-4 (15 ô) và AC5-AC-7 (6 ô), chép nguyên từ agent/tests/cong-anh-khuon.test.ts — đối chứng bản chép.
const MA_TRAN_AC5: [string, string, unknown][] = [
  ["object trần", '{"giay_to": false, "lo_nguon": false, "quote": ""}', SACH],
  ["rào json", '```json\n{"giay_to": false, "lo_nguon": false, "quote": ""}\n```', SACH],
  ["rào không nhãn", '```\n{"giay_to": false, "lo_nguon": false, "quote": ""}\n```', SACH],
  ["chữ trước object", 'Đây là kết quả: {"giay_to": false, "lo_nguon": false, "quote": ""}', SACH],
  ["chữ sau object có {ngoặc}", '{"giay_to": false, "lo_nguon": false, "quote": ""}\nGhi chú: ảnh {phòng khách} sạch.', SACH],
  ["quote chứa } và {", '{"giay_to": true, "lo_nguon": false, "quote": "dấu } và { trên giấy"}', { giay_to: true, lo_nguon: false, quote: "dấu } và { trên giấy" }],
  ["object nhiều dòng", '{\n  "giay_to": false,\n  "lo_nguon": true,\n  "quote": "logo"\n}', { giay_to: false, lo_nguon: true, quote: "logo" }],
  ["chữ trước có {không phải json}", 'Xem {không phải json} rồi: {"giay_to": false, "lo_nguon": false, "quote": ""}', SACH],
  ["object lồng", '{"giay_to": false, "lo_nguon": false, "quote": "", "x": {"y": 1}}', { giay_to: false, lo_nguon: false, quote: "", x: { y: 1 } }],
  ["hai object liền nhau", '{"giay_to": false, "lo_nguon": false, "quote": ""}{"giay_to": false, "lo_nguon": false, "quote": ""}', null],
  ["mẫu sạch rồi object cờ true", 'Mẫu: {"giay_to": false, "lo_nguon": false, "quote": ""}\nTrả lời: {"giay_to": true, "lo_nguon": false, "quote": "sổ hồng"}', null],
  ["không có object", "Ảnh sạch, không thấy gì.", null],
  ["chỉ có mảng", "[false, false]", null],
  ["JSON cắt dở", '{"giay_to": false, "lo_ng', null],
  ["chuỗi rỗng", "", null],
  ["thừa phẩy sau mẫu sạch", 'Mẫu: {"giay_to": false, "lo_nguon": false, "quote": ""}\nKết quả: {"giay_to": true, "lo_nguon": false, "quote": "sổ hồng",}', null],
  ["thiếu ngoặc đóng sau mẫu sạch", 'Mẫu: {"giay_to": false, "lo_nguon": false, "quote": ""}\nKết quả: {"giay_to": true, "lo_nguon": false, "quote": "sổ hồng"', null],
  ["hỏng trước object sạch", '{"giay_to": true, "lo_nguon": false, "quote": "sổ",}\n{"giay_to": false, "lo_nguon": false, "quote": ""}', null],
  ["hỏng có khoảng trắng sau ngoặc mở", '{ "giay_to": true, }\n{"giay_to": false, "lo_nguon": false, "quote": ""}', null],
  ["ngoặc chữ thường rồi object", 'Ảnh không có {ngoặc} gì: {"giay_to": false, "lo_nguon": false, "quote": ""}', SACH],
  ["quote chứa {\" trong chuỗi", '{"giay_to": false, "lo_nguon": false, "quote": "chữ {\\"x"}', { giay_to: false, lo_nguon: false, quote: 'chữ {"x' }],
];

/** Chạy một bộ đọc trên ma trận; mỗi ô một assert, trả tên các ô lệch. */
function lech(boc: (raw: string) => unknown, maTran: [string, string, unknown][]): string[] {
  const sai: string[] = [];
  for (const [ten, raw, can] of maTran) {
    let ra: unknown;
    try { ra = boc(raw); } catch (e) { sai.push(`${ten}: ném ${(e as Error).message}`); continue; }
    try { assert.deepEqual(ra, can); } catch { sai.push(`${ten}: ${JSON.stringify(ra)}, cần ${JSON.stringify(can)}`); }
  }
  return sai;
}

test("AC6 bản chép bộ đọc AC5: ra đúng kết quả AC5 trên 21 ô ma trận AC5-AC-4 và AC5-AC-7", () => {
  assert.equal(MA_TRAN_AC5.length, 21);
  const sai = lech(bocAC5, MA_TRAN_AC5);
  assert.deepEqual(sai, [], `AC6 bản chép bộ đọc AC5 lệch: ${sai.join(" · ")}`);
});

// ---- E1 · AC-1: khối khoá trần hỏng cạnh mẫu sạch.
const MA_TRAN_TRAN: [string, string, unknown][] = [
  ["mẫu sạch rồi khoá trần thừa phẩy", MAU + '{giay_to: true, lo_nguon: false, quote: "cmnd",}', null],
  ["khoá trần hỏng rồi mẫu sạch", '{giay_to: true, lo_nguon: false, quote: "cmnd",}\n' + SACH_JSON, null],
  ["mẫu sạch rồi khoá trần sau xuống dòng", MAU + '{\n  giay_to: true,\n  quote: "cmnd"\n}', null],
  ["mẫu sạch rồi định danh có _ và $", MAU + "{_giay_to: true, $x: 1,}", null],
  ["mẫu sạch rồi khoá có dấu", MAU + "{giấy_tờ: true, lo_nguồn: false,}", null],
];

test("AC6-AC-1 khối khoá trần hỏng cạnh mẫu sạch: docJson trả null ở mọi ô", () => {
  const sai = lech(docJson, MA_TRAN_TRAN);
  assert.deepEqual(sai, [], `AC6-AC-1 khối khoá trần hỏng mà không đóng: ${sai.join(" · ")}`);
});

test("AC6-AC-1 chiều đỏ: bộ đọc AC5 mở ở ô khoá trần thừa phẩy và ô khoá có dấu", () => {
  const sai = lech(bocAC5, MA_TRAN_TRAN).map((s) => s.split(":")[0]);
  for (const o of ["mẫu sạch rồi khoá trần thừa phẩy", "mẫu sạch rồi khoá có dấu"]) {
    assert.ok(sai.includes(o), `AC6-AC-1 bộ đọc AC5 không mở ở ô khoá trần — «${o}»`);
  }
  assert.deepEqual(bocAC5(MA_TRAN_TRAN[0][1]), SACH, "AC6-AC-1 bộ đọc AC5 không mở ở ô khoá trần");
});

// ---- E2 · AC-2: khối nháy đơn hỏng.
const MA_TRAN_DON: [string, string, unknown][] = [
  ["mẫu sạch rồi nháy đơn thừa phẩy", MAU + "{'giay_to': true, 'quote': 'cmnd',}", null],
  ["nháy đơn có } trong chuỗi rồi mẫu sạch", "{'giay_to': true, 'quote': 'a}b'}\n" + SACH_JSON, null],
  ["nháy đơn không đóng rồi mẫu sạch", "{'giay_to': true\n" + SACH_JSON, null],
];

test("AC6-AC-2 khối nháy đơn hỏng cạnh mẫu sạch: docJson trả null ở mọi ô", () => {
  const sai = lech(docJson, MA_TRAN_DON);
  assert.deepEqual(sai, [], `AC6-AC-2 khối nháy đơn hỏng mà không đóng: ${sai.join(" · ")}`);
});

test("AC6-AC-2 chiều đỏ: bộ đọc AC5 mở ở ô nháy đơn đầu", () => {
  assert.deepEqual(bocAC5(MA_TRAN_DON[0][1]), SACH, "AC6-AC-2 bộ đọc AC5 không mở ở ô nháy đơn");
});

// ---- E3 · AC-3: khối hỏng mang tên khoá khuôn; khuôn lỏng một mình.
test("AC6-AC-3 khối hỏng mang tên khoá khuôn đóng; khuôn lỏng một mình không được nhận", () => {
  const ten: [string, string, unknown][] = [
    ["khoá backtick", MAU + '{`giay_to`: true, `quote`: "cmnd"}', null],
    ["khoá số đứng đầu", MAU + '{1: 2, "giay_to": true,}', null],
    // S4-r1 (M5, cong-anh.ts:64): khối backtick đã đóng mà có " lẻ trong giá trị — bộ đếm ngoặc chỉ theo nháy kép nên trả -1.
    ["khoá backtick có nháy kép lẻ rồi mẫu sạch", '{`giay_to`: true, `lo_nguon`: false, `quote`: `chữ "Sổ đỏ`}\n' + SACH_JSON, null],
  ];
  const saiTen = lech(docJson, ten);
  assert.deepEqual(saiTen, [], `AC6-AC-3 khối mang tên khoá khuôn mà không đóng: ${saiTen.join(" · ")}`);
  const long: [string, string, unknown][] = [
    ["khoá trần một mình", '{giay_to: false, lo_nguon: false, quote: ""}', null],
    ["nháy đơn một mình", "{'giay_to': false, 'lo_nguon': false, 'quote': ''}", null],
  ];
  const saiLong = lech(docJson, long);
  assert.deepEqual(saiLong, [], `AC6-AC-3 bộ đọc nhận khuôn lỏng: ${saiLong.join(" · ")}`);
  assert.deepEqual(docJson(SACH_JSON), SACH, "AC6-AC-3 đối chứng dương: object JSON sạch một mình phải được nhận");
});

// ---- E4 · AC-4: ngoặc chữ thường vẫn bỏ qua.
test("AC6-AC-4 ngoặc chữ thường không có dạng khoá: vẫn trả object sạch", () => {
  const ma: [string, string, unknown][] = [
    ["xem {ngoặc}", "Xem {ngoặc} rồi: " + SACH_JSON, SACH],
    ["{không phải json}", "{không phải json} " + SACH_JSON, SACH],
    ["{lưu ý: xem ảnh}", "{lưu ý: xem ảnh} " + SACH_JSON, SACH],
    ["object rồi {ngoặc}", SACH_JSON + " {ngoặc}", SACH],
  ];
  const sai = lech(docJson, ma);
  assert.deepEqual(sai, [], `AC6-AC-4 ngoặc chữ thường bị đóng nhầm: ${sai.join(" · ")}`);
});

// ---- E5 · AC-5: xuyên hai lớp — pipeline kiemCong → agent hoiCong → Gateway giả.
let traLoi = SACH_JSON;
const sv = createServer((req, res) => {
  let s = "";
  req.on("data", (d) => (s += d));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({
      content: [{ type: "text", text: traLoi }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: { inputTokens: { total: 10, noCache: 10 }, outputTokens: { total: 20, text: 20 } },
      warnings: [],
    }));
  });
});
await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
process.env.AI_GATEWAY_BASE_URL = `http://127.0.0.1:${(sv.address() as AddressInfo).port}/gw`;
process.env.AI_GATEWAY_API_KEY = "khoa-gia";
process.env.ANTHROPIC_API_KEY ??= "khoa-gia";
(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;
after(() => sv.close());

test("AC6-AC-5 kiemCong → hoiCong → Gateway giả: khoá không nháy cạnh mẫu sạch ra loi_model; mẫu sạch một mình ra cong_khai", async () => {
  const webp = Buffer.from("anh-thu-nho-gia-AC6-AC-5");
  const xet = async (text: string) => {
    traLoi = text;
    return kiemCong(webp, { goiModel: (than: ThanCong) => hoiCong(than, { recordCall: async () => {} }), model: "haiku", runId: "run-ac6-5" });
  };
  const tran = await xet(MAU + '{giay_to: true, lo_nguon: false, quote: "cmnd",}');
  assert.equal(tran.ket_qua, "loi_model", "AC6-AC-5 khoá không nháy mà cổng mở (khoá trần)");
  assert.equal(tran.quote, CAN_CU_LOI.sai_khuon);
  const don = await xet("{'giay_to': true, 'quote': 'cmnd',}\n" + SACH_JSON);
  assert.equal(don.ket_qua, "loi_model", "AC6-AC-5 khoá không nháy mà cổng mở (nháy đơn)");
  const sach = await xet(SACH_JSON);
  assert.equal(sach.ket_qua, "cong_khai", "AC6-AC-5 đối chứng: mẫu sạch một mình phải ra cong_khai");
});
