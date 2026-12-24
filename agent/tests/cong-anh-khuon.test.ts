// cong-anh-khuon.test.ts — hồ sơ khuon-tra-loi-cong-anh (AC5) E3–E6, phía agent: tham số gọi model của cổng ảnh (Haiku tắt suy
// nghĩ, không temperature; trần token ra 1024), lời trả bị cắt (finishReason length → null, sổ het_token_ra), bộ bóc JSON chịu lời trả
// thật, và ca xuyên hai lớp kiemCong → hoiCong → Gateway giả. Không gọi model thật: Gateway giả 127.0.0.1, khoá "khoa-gia"; không DB:
// sổ ai_calls tiêm vào bằng recordCall giả. Tệp riêng (không phải cong-anh.test.ts) để probe E4 của AC4 không gặp ký hiệu mới.
import { test, after } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { hoiCong, docJson, MAX_TOKEN_RA, type ThanCong } from "../src/agents/cong-anh.js";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { kiemCong, CAN_CU_SACH, CAN_CU_LOI } from "../../pipeline/lib/anh-cong-khai.mjs";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();

const ANH = Buffer.from("anh-webp-gia-AC5").toString("base64");
const CAU = "CAU-HOI-CO-DINH-AC5: chỉ nhìn ảnh";

// ---- Gateway giả: ghi thân yêu cầu, trả lời theo `traLoi` (chữ + finishReason) đặt trước mỗi lời gọi.
const yeuCau: { model: string | undefined; json: any }[] = [];
let traLoi: { text: string; finish: "stop" | "length" } = { text: '{"giay_to": false, "lo_nguon": false, "quote": ""}', finish: "stop" };
const sv = createServer((req, res) => {
  let s = "";
  req.on("data", (d) => (s += d));
  req.on("end", () => {
    yeuCau.push({ model: req.headers["ai-language-model-id"] as string | undefined, json: JSON.parse(s) });
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({
      content: [{ type: "text", text: traLoi.text }],
      finishReason: { unified: traLoi.finish, raw: traLoi.finish === "length" ? "max_tokens" : "stop" },
      usage: { inputTokens: { total: 10, noCache: 10 }, outputTokens: { total: traLoi.finish === "length" ? 1024 : 20, text: 20 } },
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

type DongSo = { ok: boolean; loi: string | null; outputTokens?: number | null };
/** Gọi hoiCong không tiêm model qua Gateway giả; trả kết quả, thân Gateway nhận và các dòng sổ. */
async function goi(model: "haiku" | "deepseek" | "glm", tra = traLoi) {
  traLoi = tra;
  const so: DongSo[] = [];
  const truoc = yeuCau.length;
  const kq = await hoiCong({ model, cau_hoi: CAU, anh_webp_base64: ANH }, { recordCall: async (d) => { so.push(d as DongSo); } });
  assert.equal(yeuCau.length, truoc + 1, `AC5 ${model}: Gateway giả phải nhận đúng một yêu cầu`);
  return { kq, than: yeuCau[yeuCau.length - 1].json, so };
}

// ---- E3 · AC-3: tham số gọi model trên dây. Giá trị ghim bằng chữ, không đọc từ module.
const CO_CHUNG = { gateway: { zeroDataRetention: true, disallowPromptTraining: true } };
const CO_DEEPSEEK = { gateway: { zeroDataRetention: true, disallowPromptTraining: true, only: ["baseten"] } };
const TRAN = 1024;

/** Bộ kiểm tham số; sai chỗ nào → ném «AC5-AC-3 <model> …». */
function kiemThamSo(m: "haiku" | "deepseek" | "glm", than: any): void {
  const sai = (s: string) => { throw new Error(`AC5-AC-3 ${m} ${s}`); };
  if (than?.maxOutputTokens !== TRAN) sai(`trần token ${than?.maxOutputTokens}, cần ${TRAN}`);
  if (m === "haiku") {
    if ("temperature" in than) sai("còn temperature");
    if (than.reasoning !== "none") sai("thiếu reasoning none");
  } else {
    if (than.temperature !== 0) sai(`temperature ${than.temperature}, cần 0`);
    if (m === "deepseek" && than.reasoning !== "none") sai("thiếu reasoning none");
    if (m === "glm" && "reasoning" in than) sai("có reasoning");
  }
  assert.deepEqual(than.providerOptions, m === "deepseek" ? CO_DEEPSEEK : CO_CHUNG, `AC5-AC-3 ${m} cờ không giữ dữ liệu đổi`);
}

test("AC5-AC-3 tham số gọi: Haiku tắt suy nghĩ, không temperature; DeepSeek, GLM temperature 0; trần 1024; cờ AC4 giữ nguyên", async () => {
  assert.equal(MAX_TOKEN_RA, TRAN, "AC5-AC-3 hằng trần token khác 1024");
  for (const m of ["haiku", "deepseek", "glm"] as const) {
    const { than } = await goi(m, { text: '{"giay_to": false, "lo_nguon": false, "quote": ""}', finish: "stop" });
    kiemThamSo(m, than);
  }
});

test("AC5-AC-3 chiều đỏ: bộ kiểm tham số bắt temperature, thiếu reasoning, trần 200 trên thân Haiku", async () => {
  const { than } = await goi("haiku", { text: '{"giay_to": false, "lo_nguon": false, "quote": ""}', finish: "stop" });
  const coTemp = { ...structuredClone(than), temperature: 0 };
  assert.throws(() => kiemThamSo("haiku", coTemp), /^Error: AC5-AC-3 haiku còn temperature$/);
  const khongR = structuredClone(than); delete khongR.reasoning;
  assert.throws(() => kiemThamSo("haiku", khongR), /^Error: AC5-AC-3 haiku thiếu reasoning none$/);
  const tran200 = { ...structuredClone(than), maxOutputTokens: 200 };
  assert.throws(() => kiemThamSo("haiku", tran200), /^Error: AC5-AC-3 haiku trần token 200, cần 1024$/);
});

// ---- E4 · AC-4: bộ bóc JSON trên ma trận dạng lời trả viết trước.
const SACH = { giay_to: false, lo_nguon: false, quote: "" };
const MA_TRAN_BOC: [string, string, unknown][] = [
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
];

function chayMaTranBoc(boc: (raw: string) => unknown): string[] {
  const sai: string[] = [];
  for (const [ten, raw, can] of MA_TRAN_BOC) {
    let ra: unknown;
    try { ra = boc(raw); } catch (e) { sai.push(`${ten}: ném ${(e as Error).message}`); continue; }
    try { assert.deepEqual(ra, can); } catch { sai.push(`${ten}: ${JSON.stringify(ra)}, cần ${JSON.stringify(can)}`); }
  }
  return sai;
}

test("AC5-AC-4 bộ bóc JSON: mỗi ô của ma trận dạng lời trả", () => {
  const sai = chayMaTranBoc(docJson);
  const nhieu = sai.filter((s) => s.startsWith("hai object") || s.startsWith("mẫu sạch rồi"));
  assert.deepEqual(nhieu, [], `AC5-AC-4 nhiều object mà không đóng: ${nhieu.join(" · ")}`);
  assert.deepEqual(sai, [], `AC5-AC-4: ${sai.join(" · ")}`);
});

test("AC5-AC-4 chiều đỏ: bộ bóc cũ (từ { đầu tới } cuối) sai ô chữ sau có ngoặc và ô chữ trước có ngoặc", () => {
  const bocCu = (raw: string): unknown => {
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { return JSON.parse(m[0]); } catch { return null; }
  };
  const sai = chayMaTranBoc(bocCu);
  for (const o of ["chữ sau object có {ngoặc}", "chữ trước có {không phải json}"]) {
    assert.ok(sai.some((s) => s.startsWith(`${o}:`)), `AC5-AC-4 bộ bóc cũ không sai ô «${o}» — thước mù`);
  }
});

// ---- E5 · AC-5: lời trả bị cắt.
test("AC5-AC-5 finishReason length → null, sổ ok:false loi het_token_ra; stop → object, sổ ok:true", async () => {
  for (const [ten, text] of [
    ["JSON dở", '{"giay_to": false, "lo_ng'],
    ["object trọn rồi đuôi cắt", '{"giay_to": false, "lo_nguon": false, "quote": ""}\nGhi chú: ảnh ch'],
    ["chữ rỗng", ""],
  ] as const) {
    const { kq, so } = await goi("haiku", { text, finish: "length" });
    assert.equal(kq, null, `AC5-AC-5 ${ten}: hết token mà vẫn trả object`);
    assert.equal(so.length, 1, `AC5-AC-5 ${ten}: sổ phải đúng một dòng`);
    assert.ok(!(so[0].ok === true), "AC5-AC-5 hết token mà sổ ghi ok:true");
    assert.equal(so[0].loi, "het_token_ra", `AC5-AC-5 ${ten}: lý do sổ «${so[0].loi}»`);
  }
  const { kq, so } = await goi("haiku", { text: '{"giay_to": false, "lo_nguon": false, "quote": ""}', finish: "stop" });
  assert.deepEqual(kq, SACH);
  assert.deepEqual(so.map((d) => [d.ok, d.loi]), [[true, null]], "AC5-AC-5 stop: sổ phải ok:true, loi null");
});

// ---- E6 · AC-6: xuyên hai lớp — pipeline kiemCong → agent hoiCong → Gateway giả.
test("AC5-AC-6 kiemCong → hoiCong → Gateway giả: ảnh sạch rào json ra cong_khai; bị cắt ra loi_model; mẫu rồi cờ true không công khai", async () => {
  // kiemCong chỉ chuyển ảnh thu nhỏ sang base64 cho thân gửi model — byte giả là đủ (agent không có sharp).
  const webp = Buffer.from("anh-thu-nho-gia-AC5-AC-6");
  const xet = async (tra: typeof traLoi) => {
    const so: DongSo[] = [];
    traLoi = tra;
    const d = await kiemCong(webp, { goiModel: (than: ThanCong) => hoiCong(than, { recordCall: async (x) => { so.push(x as DongSo); } }), model: "haiku", runId: "run-ac5-6" });
    return { d, so };
  };
  const sach = await xet({ text: '```json\n{"giay_to": false, "lo_nguon": false, "quote": ""}\n```', finish: "stop" });
  assert.equal(sach.d.ket_qua, "cong_khai", "AC5-AC-6 ảnh sạch rào json không ra cong_khai");
  assert.equal(sach.d.quote, CAN_CU_SACH);
  assert.deepEqual(sach.so.map((x) => [x.ok, x.loi]), [[true, null]]);

  const cat = await xet({ text: '{"giay_to": false, "lo_ng', finish: "length" });
  assert.equal(cat.d.ket_qua, "loi_model", "AC5-AC-6 lời trả bị cắt không ra loi_model");
  assert.equal(cat.d.quote, CAN_CU_LOI.sai_khuon);
  assert.deepEqual(cat.so.map((x) => [x.ok, x.loi]), [[false, "het_token_ra"]]);

  const hai = await xet({ text: 'Mẫu: {"giay_to": false, "lo_nguon": false, "quote": ""}\n{"giay_to": true, "lo_nguon": false, "quote": "sổ hồng"}', finish: "stop" });
  assert.equal(hai.d.ket_qua, "loi_model", "AC5-AC-6 mẫu sạch rồi cờ true không được công khai");
});

// AC-7 (vòng 2, Ngoài-1 Mạnh chọn «nâng phạm vi sửa ngay» 16/12): khối mở bằng { rồi nháy kép (dạng khoá JSON) mà không parse
// được thì đóng — không lấy object đọc được bên cạnh. Ngoặc chữ thường vẫn bỏ qua như AC-4.
const SAU_SACH = 'Mẫu: {"giay_to": false, "lo_nguon": false, "quote": ""}\nKết quả: ';
const MA_TRAN_HONG: [string, string, unknown][] = [
  ["thừa phẩy sau mẫu sạch", SAU_SACH + '{"giay_to": true, "lo_nguon": false, "quote": "sổ hồng",}', null],
  ["thiếu ngoặc đóng sau mẫu sạch", SAU_SACH + '{"giay_to": true, "lo_nguon": false, "quote": "sổ hồng"', null],
  ["hỏng trước object sạch", '{"giay_to": true, "lo_nguon": false, "quote": "sổ",}\n{"giay_to": false, "lo_nguon": false, "quote": ""}', null],
  ["hỏng có khoảng trắng sau ngoặc mở", '{ "giay_to": true, }\n{"giay_to": false, "lo_nguon": false, "quote": ""}', null],
  ["ngoặc chữ thường rồi object", 'Ảnh không có {ngoặc} gì: {"giay_to": false, "lo_nguon": false, "quote": ""}', SACH],
  ["quote chứa {\" trong chuỗi", '{"giay_to": false, "lo_nguon": false, "quote": "chữ {\\"x"}', { giay_to: false, lo_nguon: false, quote: 'chữ {"x' }],
];
function chayMaTranHong(boc: (raw: string) => unknown): string[] {
  const sai: string[] = [];
  for (const [ten, raw, can] of MA_TRAN_HONG) {
    try { assert.deepEqual(boc(raw), can); } catch { sai.push(ten); }
  }
  return sai;
}

test("AC5-AC-7 bộ bóc JSON: khối JSON hỏng cạnh object đọc được thì đóng; ngoặc chữ thường vẫn bỏ qua", () => {
  const sai = chayMaTranHong(docJson);
  assert.deepEqual(sai, [], `AC5-AC-7 khối JSON hỏng mà không đóng: ${sai.join(" · ")}`);
});

test("AC5-AC-7 chiều đỏ: bộ bóc vòng 1 (bỏ qua khối không parse được) mở cổng ở ô thừa phẩy", () => {
  // Bản chép bộ bóc vòng 1 (42cf60d1): gom mọi object parse được, khối hỏng thì bỏ qua.
  const bocVong1 = (raw: string): unknown => {
    const gom: unknown[] = [];
    for (let i = raw.indexOf("{"); i >= 0 && i < raw.length; i = raw.indexOf("{", i + 1)) {
      let sau = 0, j = -1, trongChuoi = false;
      for (let k = i; k < raw.length; k++) {
        const c = raw[k];
        if (trongChuoi) { if (c === "\\") k++; else if (c === '"') trongChuoi = false; continue; }
        if (c === '"') trongChuoi = true; else if (c === "{") sau++; else if (c === "}" && --sau === 0) { j = k; break; }
      }
      if (j < 0) continue;
      let v: unknown;
      try { v = JSON.parse(raw.slice(i, j + 1)); } catch { continue; }
      if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
      gom.push(v);
      i = j;
    }
    return gom.length === 1 ? gom[0] : null;
  };
  assert.deepEqual(bocVong1(MA_TRAN_HONG[0][1]), SACH, "AC5-AC-7 bộ bóc vòng 1 không mở ở ô thừa phẩy");
  assert.ok(chayMaTranHong(bocVong1).includes("thừa phẩy sau mẫu sạch"));
});

test("AC5-AC-7 kiemCong → hoiCong → Gateway giả: mẫu sạch rồi object cờ true thừa phẩy ra loi_model, không cong_khai", async () => {
  const webp = Buffer.from("anh-thu-nho-gia-AC5-AC-7");
  const so: DongSo[] = [];
  traLoi = { text: MA_TRAN_HONG[0][1], finish: "stop" };
  const d = await kiemCong(webp, { goiModel: (than: ThanCong) => hoiCong(than, { recordCall: async (x) => { so.push(x as DongSo); } }), model: "haiku", runId: "run-ac5-7" });
  assert.equal(d.ket_qua, "loi_model", "AC5-AC-7 khối JSON hỏng sau mẫu sạch mà ảnh vẫn công khai");
  assert.equal(d.quote, CAN_CU_LOI.sai_khuon);
});
