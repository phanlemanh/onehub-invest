// cong-anh.ts — AC1 anh-tin-cong-khai: lời gọi model của cổng ảnh công khai. CHỈ hỏi hai cờ (giấy tờ, lộ dấu nguồn) trên ảnh thu nhỏ;
// câu hỏi do pipeline/lib/anh-cong-khai.mjs gửi kèm (một nguồn), agent không thêm chữ bài, khoá tin hay URL. Model chỉ gate (luật 7):
// kết luận và sổ kiểm do pipeline ghi. Ba model được phép (ADR-0007 sửa đổi 06/11): Haiku, DeepSeek V4.1 Flash, GLM-5.3 Flash.
// AC4 cong-anh-khong-giu-du-lieu: mọi lời gọi mang cờ không giữ dữ liệu, không huấn luyện của bộ đọc gộp (tuyChonGui theo mã Gateway,
// DeepSeek chỉ qua Baseten) và DeepSeek tắt lập luận như vlm-anh-s03.ts — cờ đặt ở generateText nên cả model tiêm vào cũng nhận.
import { createGateway, generateText, type LanguageModel } from "ai";
import { getModel } from "../runtime/models.js";
import { recordCallDb, soToken, tenLop, type RecordCall } from "../runtime/ai-call-log.js";
import { DEEPSEEK_MODEL } from "./vlm-anh-s03.js";
import { tuyChonGui } from "../enrich/doc-gop-s03/cau-hinh.js";

export const VIEC = "cong-anh-cong-khai";
export const MODEL_CONG = ["haiku", "deepseek", "glm"] as const;
export type ModelCong = (typeof MODEL_CONG)[number];
export const GLM_MODEL = "zai/glm-5.3-flash";
/** Tên → mã model trên Vercel AI Gateway; nguồn của cờ gửi (tuyChonGui) và nhãn sổ ai_calls. */
export const MA_GATEWAY: Record<ModelCong, string> = { haiku: "anthropic/claude-haiku-5.5", deepseek: DEEPSEEK_MODEL, glm: GLM_MODEL };
export const TEN_MODEL: Record<ModelCong, string> = { haiku: `gateway:${MA_GATEWAY.haiku}`, deepseek: `gateway:${MA_GATEWAY.deepseek}`, glm: `gateway:${MA_GATEWAY.glm}` };

/** Tên → model thật nhận ảnh (xuất để ca AC-4 đo mã model gateway, không chỉ nhãn sổ). */
export function moHinh(m: ModelCong): LanguageModel {
  if (m === "haiku") return getModel("haiku");
  const gw = createGateway({ baseURL: process.env.AI_GATEWAY_BASE_URL || undefined, apiKey: process.env.AI_GATEWAY_API_KEY });
  return gw(m === "deepseek" ? DEEPSEEK_MODEL : GLM_MODEL);
}

/** Thân pipeline gửi: đúng ba khoá. */
export type ThanCong = { model: string; cau_hoi: string; anh_webp_base64: string };

/** Object JSON đầu tiên trong câu trả lời; không có → null (pipeline coi là sai khuôn → loi_model). */
export function docJson(raw: string): unknown {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

/** Hỏi cổng ảnh. Model ngoài ba model được phép → ném trước khi gọi. Lỗi gọi → ném (pipeline ghi loi_model). */
export async function hoiCong(than: ThanCong, o: { recordCall?: RecordCall; languageModel?: LanguageModel } = {}): Promise<unknown> {
  if (!(MODEL_CONG as readonly string[]).includes(than.model)) throw new Error(`cổng ảnh: model «${than.model}» ngoài ba model được phép`);
  const m = than.model as ModelCong;
  const record = o.recordCall ?? recordCallDb;
  const t0 = Date.now();
  let usage: { inputTokens?: number; outputTokens?: number } | undefined;
  let loi: string | null = null;
  try {
    const r = await generateText({
      model: o.languageModel ?? moHinh(m),
      messages: [{ role: "user", content: [{ type: "text", text: than.cau_hoi }, { type: "file", data: Buffer.from(than.anh_webp_base64, "base64"), mediaType: "image/webp" }] }],
      temperature: 0,
      maxOutputTokens: 200,
      maxRetries: 0,
      providerOptions: tuyChonGui(MA_GATEWAY[m]),
      ...(m === "deepseek" ? { reasoning: "none" as const } : {}),
      abortSignal: AbortSignal.timeout(120_000),
    });
    usage = r.usage;
    return docJson(r.text);
  } catch (e) {
    loi = tenLop(e);
    throw e;
  } finally {
    await record({ viec: VIEC, model: TEN_MODEL[m], inputTokens: soToken(usage?.inputTokens), outputTokens: soToken(usage?.outputTokens), latencyMs: Date.now() - t0, ok: loi === null, loi, trace: null, khach: "pipeline" }).catch(() => {});
  }
}
