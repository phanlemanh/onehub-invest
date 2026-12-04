// cong-anh.test.ts — hồ sơ anh-tin-cong-khai (AC1) E4 · AC-4, phía agent: thân hoiCong gửi model chỉ gồm câu hỏi cố định và ảnh
// thu nhỏ — không thêm chữ bài, khoá tin, URL; model ngoài ba model bị từ chối trước khi gọi. Model giả (MockLanguageModelV4), không
// DB: sổ ai_calls tiêm vào bằng recordCall giả.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MockLanguageModelV4 } from "ai/test";
import { hoiCong, moHinh, MODEL_CONG, TEN_MODEL, GLM_MODEL, type ThanCong } from "../src/agents/cong-anh.js";
import { DEEPSEEK_MODEL } from "../src/agents/vlm-anh-s03.js";

const ANH = Buffer.from("anh-webp-gia-ACT").toString("base64");
const CAU = "CAU-HOI-CO-DINH-ACT: chỉ nhìn ảnh";

function modelGhi() {
  const prompt: unknown[] = [];
  const model = new MockLanguageModelV4({
    modelId: "mock-cong",
    doGenerate: async (o: { prompt: unknown }) => {
      prompt.push(o.prompt);
      return {
        content: [{ type: "text", text: '{"giay_to": false, "lo_nguon": false, "quote": "phòng"}' }], finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 5, text: 5, reasoning: undefined } },
        warnings: [],
      };
    },
  } as never) as never;
  return { model, prompt };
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
