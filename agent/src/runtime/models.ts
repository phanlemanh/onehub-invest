// models.ts — mã model và tham số chung của runtime (ADR-0012 §5). MH1 model-may-sang-haiku (Mạnh 21/11): không còn model máy; model của
// từng agent chọn ở agent/config/model-agent.json (runtime/model-agent.ts). Bộ gọi dựng ở runtime/goi-model.ts, nơi duy nhất (HT87).
export const GATEWAY_MODEL = { haiku: "anthropic/claude-haiku-5.5", luna: "openai/gpt-6-luna-decisions" } as const; // Gateway liệt kê bản -decisions là evaluation; "openai/gpt-6-luna" là language model (400 khi gọi evaluate, đo 01/11)

/** Tham số chung của lời gọi runAgent; maxOutputTokens cũng là trần token ra khi ước chi lời kế (model-agent.ts TRAN_TOKEN_RA). */
export const modelParams = {
  maxOutputTokens: 4096,
} as const;
