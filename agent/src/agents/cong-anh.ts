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

/** AC5 khuon-tra-loi-cong-anh: trần token ra của mọi lời gọi cổng ảnh (Mạnh chọn ở Cổng Phạm vi 16/12, Hỏi-2). Object đúng khuôn
 *  dài khoảng 40–60 token; 1024 là đệm khi Gateway không tắt hẳn suy nghĩ. Chặn giá nằm ở lô thử (giá dự tính lượt dựng ≤ 3 USD). */
export const MAX_TOKEN_RA = 1024;

/** Vị trí `}` khớp với `{` ở `i` theo độ sâu, bỏ qua ngoặc trong chuỗi JSON; không khớp → -1. */
function dongNgoac(raw: string, i: number): number {
  let sau = 0;
  let trongChuoi = false;
  for (let j = i; j < raw.length; j++) {
    const c = raw[j];
    if (trongChuoi) {
      if (c === "\\") j++;
      else if (c === '"') trongChuoi = false;
    } else if (c === '"') trongChuoi = true;
    else if (c === "{") sau++;
    else if (c === "}" && --sau === 0) return j;
  }
  return -1;
}

/** Object JSON duy nhất trong câu trả lời (AC5). Duyệt từng `{`, cắt tới `}` khớp, gom mọi object parse được (không phải mảng;
 *  object con nằm trong object đã nhận không đếm riêng). Đúng một → trả nó; không có hay từ hai trở lên → null — đóng khi lỗi: model
 *  nhắc lại mẫu ảnh sạch rồi mới trả object có cờ true thì không được lấy object đầu. Pipeline coi null là sai khuôn → loi_model.
 *  AC-7 (vòng 2): khối mở bằng `{` rồi nháy kép (dạng khoá JSON) mà không đóng hay không parse được → null, không lấy object đọc
 *  được bên cạnh (thừa phẩy, thiếu ngoặc đóng sau mẫu ảnh sạch). Ngoặc của chữ thường (`{ngoặc}`) vẫn bỏ qua.
 *  AC6 doc-json-khoa-khong-nhay (Hỏi-1 lối c, Mạnh duyệt 17/12): dạng khoá gồm cả nháy đơn và định danh chữ (kể cả có dấu) nối `:`;
 *  khối đã đóng ngoặc mà parse lỗi còn đóng khi chứa tên khoá của khuôn (`giay_to`, `lo_nguon`) — khoá backtick, khoá số. Khuôn
 *  lỏng (JSON5) không được nhận. `{lưu ý: …}` vẫn bỏ qua vì định danh gặp khoảng trắng trước `:`. */
const DANG_KHOA_JSON = /^\{\s*(?:"|'|[\p{L}_$][\p{L}\p{M}\p{N}_$]*\s*:)/u;
const TEN_KHOA_KHUON = /giay_to|lo_nguon/;
export function docJson(raw: string): unknown {
  const gom: unknown[] = [];
  for (let i = raw.indexOf("{"); i >= 0 && i < raw.length; i = raw.indexOf("{", i + 1)) {
    const dangJson = DANG_KHOA_JSON.test(raw.slice(i));
    const j = dongNgoac(raw, i);
    // Không đóng được: dạng khoá → null; mang tên khoá khuôn trong đoạn tới ngoặc mở kế → null (S4-r1: khối backtick có `"` lẻ
    // làm bộ đếm ngoặc trả -1 dù đã đóng). Chỉ xét tới ngoặc mở kế, để mẫu sạch đứng sau không kéo ngoặc chữ thường vào đóng.
    if (j < 0) {
      const ke = raw.indexOf("{", i + 1);
      if (dangJson || TEN_KHOA_KHUON.test(raw.slice(i, ke < 0 ? raw.length : ke))) return null;
      continue;
    }
    let v: unknown;
    try { v = JSON.parse(raw.slice(i, j + 1)); } catch { if (dangJson || TEN_KHOA_KHUON.test(raw.slice(i, j + 1))) return null; continue; }
    if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
    gom.push(v);
    i = j;
  }
  return gom.length === 1 ? gom[0] : null;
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
      // AC5: Haiku 5.5 không nhận giá trị lấy mẫu khác mặc định và bật suy nghĩ mặc định (ăn hết trần cũ 200) → bỏ temperature,
      // tắt suy nghĩ (Mạnh chọn ở Cổng Phạm vi 16/12, Hỏi-1). DeepSeek tắt lập luận như vlm-anh-s03.ts; GLM giữ nguyên.
      ...(m === "haiku" ? {} : { temperature: 0 }),
      maxOutputTokens: MAX_TOKEN_RA,
      maxRetries: 0,
      providerOptions: tuyChonGui(MA_GATEWAY[m]),
      ...(m === "glm" ? {} : { reasoning: "none" as const }),
      abortSignal: AbortSignal.timeout(120_000),
    });
    usage = r.usage;
    // AC5: chạm trần → lời trả có thể đã mất đuôi (kể cả object thứ hai) → đóng khi lỗi; sổ ghi lý do để lô thử đếm trực tiếp.
    if (r.finishReason === "length") { loi = "het_token_ra"; return null; }
    return docJson(r.text);
  } catch (e) {
    loi = tenLop(e);
    throw e;
  } finally {
    await record({ viec: VIEC, model: TEN_MODEL[m], inputTokens: soToken(usage?.inputTokens), outputTokens: soToken(usage?.outputTokens), latencyMs: Date.now() - t0, ok: loi === null, loi, trace: null, khach: "pipeline" }).catch(() => {});
  }
}
