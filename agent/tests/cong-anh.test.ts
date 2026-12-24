// cong-anh.test.ts — hồ sơ anh-tin-cong-khai (AC1) E4 · AC-4, phía agent: thân hoiCong gửi model chỉ gồm câu hỏi cố định và ảnh
// thu nhỏ — không thêm chữ bài, khoá tin, URL; model ngoài ba model bị từ chối trước khi gọi. Model giả (MockLanguageModelV4), không
// DB: sổ ai_calls tiêm vào bằng recordCall giả.
// Hồ sơ cong-anh-khong-giu-du-lieu (AC4) E1–E3: cờ Gateway trên dây qua một Gateway giả 127.0.0.1 (như VLM-AC-3 của
// vlm-anh-s03.test.ts) — hoiCong gọi không tiêm model, đi trọn moHinh → createGateway; không gọi model thật, khoá là "khoa-gia".
// Chỉ import ký hiệu đã có trước AC4 (probe E4 chạy tệp này trên bản cũ).
import { test, after } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";
import { MockLanguageModelV4 } from "ai/test";
import { hoiCong, moHinh, MODEL_CONG, TEN_MODEL, GLM_MODEL, type ThanCong } from "../src/agents/cong-anh.js";
import { DEEPSEEK_MODEL } from "../src/agents/vlm-anh-s03.js";
import { tuyChonGui } from "../src/enrich/doc-gop-s03/cau-hinh.js";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();

const ANH = Buffer.from("anh-webp-gia-ACT").toString("base64");
const CAU = "CAU-HOI-CO-DINH-ACT: chỉ nhìn ảnh";

function modelGhi() {
  const prompt: unknown[] = [];
  const tuyChon: unknown[] = [];
  const model = new MockLanguageModelV4({
    modelId: "mock-cong",
    doGenerate: async (o: { prompt: unknown; providerOptions?: unknown }) => {
      prompt.push(o.prompt);
      tuyChon.push(o.providerOptions);
      return {
        content: [{ type: "text", text: '{"giay_to": false, "lo_nguon": false, "quote": "phòng"}' }], finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 5, text: 5, reasoning: undefined } },
        warnings: [],
      };
    },
  } as never) as never;
  return { model, prompt, tuyChon };
}

test("ACT-AC-4 agent: hoiCong gửi đúng một tin người dùng gồm câu hỏi cố định và ảnh, không chữ nào khác", async () => {
  const { model, prompt } = modelGhi();
  const than: ThanCong = { model: "haiku", cau_hoi: CAU, anh_webp_base64: ANH };
  const tra = await hoiCong(than, { languageModel: model, recordCall: async () => {} });
  assert.deepEqual(tra, { giay_to: false, lo_nguon: false, quote: "phòng" });
  assert.equal(prompt.length, 1, "ACT-AC-4: số lời gọi model");
  const msgs = prompt[0] as Array<{ role: string; content: Array<{ type: string; text?: string; data?: unknown; mediaType?: string }> }>;
  assert.deepEqual(msgs.map((m) => m.role), ["user"], "ACT-AC-4: thân có tin ngoài một tin người dùng (system, assistant…)");
  const phan = msgs[0].content;
  assert.deepEqual(phan.map((p) => p.type).sort(), ["file", "text"], "ACT-AC-4: thân có phần lạ");
  assert.equal(phan.find((p) => p.type === "text")?.text, CAU, "ACT-AC-4: chữ gửi đi khác câu hỏi cố định");
  const tep = phan.find((p) => p.type === "file");
  assert.equal(tep?.mediaType, "image/webp");
  // AI SDK V4: phần tệp mang `data` dạng { type: "data", data: Uint8Array } (bản cũ: Uint8Array trần hay chuỗi base64).
  const tho = (tep?.data as { type?: string; data?: unknown } | undefined)?.type === "data" ? (tep?.data as { data: unknown }).data : tep?.data;
  const data = tho instanceof Uint8Array ? Buffer.from(tho).toString("base64") : String(tho);
  assert.equal(data, ANH, "ACT-AC-4: ảnh gửi đi khác ảnh thu nhỏ nhận vào");
});

test("ACT-AC-4 agent: chiều đỏ — bộ kiểm thân bắt được chữ thêm vào (thân có thêm chữ bài thì đỏ)", async () => {
  const { model, prompt } = modelGhi();
  await hoiCong({ model: "glm", cau_hoi: `${CAU}\nCHU-BAI offer_123 https://anh-nguon.example/a.jpg`, anh_webp_base64: ANH }, { languageModel: model, recordCall: async () => {} });
  const chu = JSON.stringify(prompt[0]);
  assert.ok(chu.includes("CHU-BAI") && chu.includes("offer_123"), "đối chứng: chữ cấy phải đi qua nguyên văn — bộ kiểm không mù");
  const text = (prompt[0] as Array<{ content: Array<{ type: string; text?: string }> }>)[0].content.find((p) => p.type === "text")?.text;
  assert.notEqual(text, CAU, "đối chứng: phép so câu cố định phải phân biệt được thân có chữ thêm");
});

test("ACT-AC-4 agent: model ngoài ba model bị từ chối trước khi gọi", async () => {
  const { model, prompt } = modelGhi();
  await assert.rejects(hoiCong({ model: "gpt-5", cau_hoi: CAU, anh_webp_base64: ANH }, { languageModel: model, recordCall: async () => {} }), /ngoài ba model/, "ACT-AC-4: model lạ không bị từ chối trước khi gọi");
  assert.equal(prompt.length, 0, "ACT-AC-4: model lạ vẫn được gọi");
});

test("ACT-AC-4 agent: đúng ba model được phép, mỗi tên trỏ đúng một mã model", () => {
  assert.deepEqual([...MODEL_CONG], ["haiku", "deepseek", "glm"], "ACT-AC-4: danh sách model của agent khác đúng ba model");
  assert.deepEqual(TEN_MODEL, {
    haiku: "gateway:anthropic/claude-haiku-5.5",
    deepseek: "gateway:deepseek/deepseek-v4.1-flash-1017",
    glm: "gateway:zai/glm-5.3-flash",
  }, "ACT-AC-4: mã model của ba tên khác Haiku 5.5, DeepSeek V4.1 Flash, GLM-5.3 Flash");
  assert.equal(DEEPSEEK_MODEL, "deepseek/deepseek-v4.1-flash-1017");
  assert.equal(GLM_MODEL, "zai/glm-5.3-flash");
});

test("ACT-AC-4 agent: mỗi tên trỏ đúng model thật nhận ảnh (moHinh → mã model gateway)", () => {
  const ma = Object.fromEntries(MODEL_CONG.map((m) => [m, (moHinh(m) as { modelId?: string }).modelId]));
  assert.deepEqual(ma, { haiku: "anthropic/claude-haiku-5.5", deepseek: "deepseek/deepseek-v4.1-flash-1017", glm: "zai/glm-5.3-flash" },
    `ACT-AC-4: model thật nhận ảnh khác ba model đã ghim — ${JSON.stringify(ma)}`);
});

// ---- AC4 cổng ảnh không giữ dữ liệu: Gateway giả ghi thân yêu cầu thật ----
const yeuCau: { model: string | undefined; json: any }[] = [];
let traLoi500 = false;
const sv = createServer((req, res) => {
  let s = "";
  req.on("data", (d) => (s += d));
  req.on("end", () => {
    yeuCau.push({ model: req.headers["ai-language-model-id"] as string | undefined, json: JSON.parse(s) });
    res.setHeader("content-type", "application/json");
    if (traLoi500) { res.writeHead(500); res.end(JSON.stringify({ error: { message: "gateway-gia-loi", type: "internal_server_error" } })); return; }
    res.end(JSON.stringify({ content: [{ type: "text", text: '{"giay_to": false, "lo_nguon": false, "quote": "phòng"}' }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 10, noCache: 10 }, outputTokens: { total: 5, text: 5 } }, warnings: [] }));
  });
});
await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
process.env.AI_GATEWAY_BASE_URL = `http://127.0.0.1:${(sv.address() as AddressInfo).port}/gw`;
process.env.AI_GATEWAY_API_KEY = "khoa-gia";
(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;
after(() => sv.close());

/** Mã Gateway và cờ ghim bằng chữ — không đọc từ module, để đổi lặng lẽ ở nguồn cờ làm test đỏ. */
const MA = { haiku: "anthropic/claude-haiku-5.5", deepseek: "deepseek/deepseek-v4.1-flash-1017", glm: "zai/glm-5.3-flash" } as const;
const CO_CHUNG = { gateway: { zeroDataRetention: true, disallowPromptTraining: true } };
const CO_DEEPSEEK = { gateway: { zeroDataRetention: true, disallowPromptTraining: true, only: ["baseten"] } };
type TenModel = keyof typeof MA;

/** Bộ kiểm cờ trên thân yêu cầu Gateway nhận; thiếu hay sai → «AC4 <model> thiếu cờ <tên cờ>». */
function kiemCo(model: TenModel, than: any): void {
  const go = than?.providerOptions?.gateway;
  const thieu = (ten: string) => { throw new Error(`AC4 ${model} thiếu cờ ${ten}`); };
  if (go?.zeroDataRetention !== true) thieu("zeroDataRetention");
  if (go?.disallowPromptTraining !== true) thieu("disallowPromptTraining");
  if (model === "deepseek") {
    if (!Array.isArray(go?.only) || go.only.length !== 1 || go.only[0] !== "baseten") thieu("only");
    if (than?.reasoning !== "none") thieu("reasoning");
  }
}

let baModel: Promise<Record<TenModel, { model: string | undefined; json: any }>> | null = null;
/** Gọi lần lượt haiku → deepseek → glm qua Gateway giả (có ANTHROPIC_API_KEY trong env), kiểm cờ ngay sau mỗi yêu cầu. */
function goiBaModel() {
  baModel ??= (async () => {
    const cu = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = "khoa-gia";
    try {
      const kq = {} as Record<TenModel, { model: string | undefined; json: any }>;
      for (const m of ["haiku", "deepseek", "glm"] as const) {
        const truoc = yeuCau.length;
        await hoiCong({ model: m, cau_hoi: CAU, anh_webp_base64: ANH }, { recordCall: async () => {} });
        assert.equal(yeuCau.length, truoc + 1, `AC4 ${m}: Gateway giả phải nhận đúng một yêu cầu`);
        kq[m] = yeuCau[yeuCau.length - 1];
        kiemCo(m, kq[m].json);
      }
      return kq;
    } finally {
      if (cu === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = cu;
    }
  })();
  return baModel;
}

test("AC4-AC-1 cờ Gateway trên dây theo từng model", async () => {
  const kq = await goiBaModel();
  for (const m of ["haiku", "deepseek", "glm"] as const) {
    assert.equal(kq[m].model, MA[m], `AC4-AC-1 ${m}: mã model Gateway nhận sai`);
    assert.deepEqual(kq[m].json.providerOptions, tuyChonGui(MA[m]), `AC4-AC-1 ${m}: cờ khác tuyChonGui của bộ đọc gộp`);
    assert.deepEqual(kq[m].json.providerOptions, m === "deepseek" ? CO_DEEPSEEK : CO_CHUNG, `AC4-AC-1 ${m}: cờ khác giá trị ghim`);
  }
});

test("AC4-AC-2 DeepSeek khoá Baseten và tắt lập luận", async () => {
  const kq = await goiBaModel();
  assert.deepEqual(kq.deepseek.json.providerOptions.gateway.only, ["baseten"], "AC4-AC-2 deepseek: only khác [baseten]");
  assert.equal(kq.deepseek.json.reasoning, "none", "AC4-AC-2 deepseek: reasoning khác none");
  for (const m of ["haiku", "glm"] as const) {
    assert.ok(!("only" in kq[m].json.providerOptions.gateway), `AC4-AC-2 ${m}: không được khoá nhà cung cấp`);
  }
  // AC5 khuon-tra-loi-cong-anh (Mạnh chọn ở Cổng Phạm vi 16/12, Hỏi-1): Haiku tắt suy nghĩ; GLM vẫn không có reasoning.
  assert.equal(kq.haiku.json.reasoning, "none", "AC4-AC-2 haiku: reasoning khác none");
  assert.ok(!("reasoning" in kq.glm.json), "AC4-AC-2 glm: không được có reasoning");
});

test("AC4-AC-3 bộ kiểm cờ đỏ khi gỡ cờ", async () => {
  const kq = await goiBaModel();
  for (const m of ["haiku", "deepseek", "glm"] as const) {
    assert.doesNotThrow(() => kiemCo(m, kq[m].json), `AC4-AC-3 ${m}: đối chứng dương — thân nguyên phải qua`);
    for (const co of ["zeroDataRetention", "disallowPromptTraining"]) {
      const go = structuredClone(kq[m].json); delete go.providerOptions.gateway[co];
      assert.throws(() => kiemCo(m, go), new RegExp(`^Error: AC4 ${m} thiếu cờ ${co}$`));
      const sai = structuredClone(kq[m].json); sai.providerOptions.gateway[co] = false;
      assert.throws(() => kiemCo(m, sai), new RegExp(`^Error: AC4 ${m} thiếu cờ ${co}$`));
    }
  }
  const khongOnly = structuredClone(kq.deepseek.json); delete khongOnly.providerOptions.gateway.only;
  assert.throws(() => kiemCo("deepseek", khongOnly), /^Error: AC4 deepseek thiếu cờ only$/);
  const khongReasoning = structuredClone(kq.deepseek.json); delete khongReasoning.reasoning;
  assert.throws(() => kiemCo("deepseek", khongReasoning), /^Error: AC4 deepseek thiếu cờ reasoning$/);
});

test("AC4 model tiêm vào hoiCong vẫn nhận cờ", async () => {
  const { model, tuyChon } = modelGhi();
  await hoiCong({ model: "deepseek", cau_hoi: CAU, anh_webp_base64: ANH }, { languageModel: model, recordCall: async () => {} });
  assert.deepEqual(tuyChon[0], CO_DEEPSEEK, "AC4 tiêm: model tiêm không nhận cờ");
});

test("AC4 Gateway trả lỗi: yêu cầu đã đi vẫn mang cờ, hoiCong ném, sổ ghi ok:false", async () => {
  const so: { ok: boolean }[] = [];
  traLoi500 = true;
  try {
    const truoc = yeuCau.length;
    await assert.rejects(hoiCong({ model: "glm", cau_hoi: CAU, anh_webp_base64: ANH }, { recordCall: async (d) => { so.push(d as { ok: boolean }); } }));
    assert.equal(yeuCau.length, truoc + 1, "AC4 lỗi: Gateway giả phải nhận yêu cầu");
    kiemCo("glm", yeuCau[yeuCau.length - 1].json);
  } finally { traLoi500 = false; }
  assert.equal(so.length, 1);
  assert.equal(so[0].ok, false, "AC4 lỗi: sổ phải ghi ok:false");
});
