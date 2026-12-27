// cua.ts — BT9 mot-cua-goi-model (ADR-0020 điều 1, «cửa agent»): cửa một lời gọi model cho mã ngoài agent/.
// Cửa không biết lĩnh vực: nhận tên việc, lời dặn, chữ vào; trả chữ ra. Mọi thứ còn lại do runtime giữ ở một chỗ:
//   - model và đường gọi đọc từ config/model-agent.json theo tên việc (modelCuaAgent) — đổi model là đổi một dòng tệp;
//   - trần tiền của lượt (tran_usd của việc, hay tranUsd người gọi truyền) — lời gọi kế có thể vượt trần thì bị từ chối
//     TRƯỚC khi gửi (LoiHetTran);
//   - mỗi lời gọi một dòng ai_calls (qua runAgent → recordCall), kể cả lời gọi lỗi;
//   - lỗi nhà cung cấp mang lớp `lop` (phanLoaiLoi) để người gọi dừng lượt khi hết tiền hay khoá sai.
// Không chép tên bảng, tên trường hay luật của bất động sản vào tệp này (trang tri thức quy-hoach-nen-du-lieu, «điều không làm»).
import type { LanguageModel } from "ai";
import type { KhachAnthropic } from "./goi-model.js";
import { runAgent } from "./loop.js";
import { chiPhiUsd, modelCuaAgent, taoTran, uocTokenVao, type ModelAgent } from "./model-agent.js";
import { phanLoaiLoi, type LopLoi } from "./loi-nha-cung-cap.js";
import { timLoiTran, type LoiTran } from "./tran-chung.js";
import type { RecordCall } from "./ai-call-log.js";

/** Trần token ra mặc định của một lời qua cửa (người gọi đổi theo việc). */
export const TRAN_RA_MAC_DINH = 4096;

/** Lớp của lỗi đi ra khỏi cửa: lớp nhà cung cấp, cộng `het-tran` (trần tiền của lượt) và `cau-hinh` (tệp cấu hình, thiếu khoá) và hai lớp
 * của trần chung (tran-chung.ts): `het-tran-chung`, `tran-khong-doc-duoc`. */
export type LopCua = LopLoi | "het-tran" | "cau-hinh" | LoiTran["lop"];

/** Lời gọi kế có thể vượt trần tiền của lượt: cửa không gửi. */
export class LoiHetTran extends Error {
  readonly lop = "het-tran" as const;
  constructor(readonly tranUsd: number, readonly daChi: number) {
    super(`cua: hết trần ${tranUsd} USD của lượt (đã chi ${daChi.toFixed(4)} USD) — không gửi lời gọi kế`);
    this.name = "LoiHetTran";
  }
}

/** Gắn lớp lên lỗi đi ra khỏi cửa (không đổi lỗi gốc ngoài thêm khoá `lop`). */
export function ganLop(err: unknown): Error & { lop: LopCua } {
  const tran = timLoiTran(err);
  if (tran) return tran;
  const e = (err instanceof Error ? err : new Error(String(err))) as Error & { lop?: LopCua };
  if (!e.lop) e.lop = e.name === "LoiCauHinhModel" || e.name === "LoiThieuKhoa" ? "cau-hinh" : phanLoaiLoi(err).lop;
  return e as Error & { lop: LopCua };
}

/** Kiểu đầu ra người gọi khai để cửa soát và ghi sổ đúng: `json-object` = một object JSON (rào ``` được bỏ). */
export type KieuRa = "chu" | "json-object";

/** Soát đầu ra theo kiểu khai — trả chuỗi lỗi ghi vào ai_calls.loi, null là đạt. Không đọc nội dung ngoài việc parse. */
export function kiemKieuRa(kieu: KieuRa, text: string, finish: string | undefined): string | null {
  if (finish === "refusal" || finish === "content_filter" || finish === "content-filter") return "dau-ra:tu-choi";
  if (kieu === "chu") return null;
  const s = text.replace(/```(?:json)?/g, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  let o: unknown = null;
  try {
    o = a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null;
  } catch {
    o = null;
  }
  if (o && typeof o === "object" && !Array.isArray(o)) return null;
  if (finish === "max_tokens" || finish === "length") return "dau-ra:cat-max-tokens";
  return s.trim() ? "dau-ra:khong-json-object" : "dau-ra:rong";
}

export type LoiGoi = {
  system: string;
  input: string;
  /** Trần token ra của lời này (vắng: trần của cửa). */
  maxOutputTokens?: number;
  /** Mã việc của người gọi, ghi vào cột trace của ai_calls (vắng: đường tệp trace JSONL). */
  trace?: string;
  kieuRa?: KieuRa;
};
export type KetQuaCua = {
  text: string;
  finishReason: string | undefined;
  /** Mã model (mã Gateway) và đường đã trả lời. */
  model: string;
  duong: string | undefined;
  usage: { inputTokens: number | null; outputTokens: number | null };
  /** Chuỗi lỗi của kiemKieuRa (null = đạt) — cùng chuỗi đã ghi vào ai_calls. */
  loiRa: string | null;
};

export type MoCuaTuyChon = {
  /** Trần tiền của lượt (vắng: tran_usd của việc trong tệp cấu hình). */
  tranUsd?: number;
  /** Trần token ra mặc định của các lời (vắng: TRAN_RA_MAC_DINH). */
  maxOutputTokens?: number;
  /** Tiêm được (test): writer sổ, client Anthropic, model AI SDK, nơi in dòng chuyen-duong. */
  recordCall?: RecordCall;
  taoAnthropic?: () => KhachAnthropic;
  model?: LanguageModel;
  log?: (dong: string) => void;
};

export type Cua = {
  readonly viec: string;
  readonly model: string;
  readonly tranUsd: number;
  daChi(): number;
  goi(l: LoiGoi): Promise<KetQuaCua>;
};

/** Mở cửa cho một việc. Tệp cấu hình sai hay việc không có khoá → LoiCauHinhModel ngay (lớp `cau-hinh`), trước lời gọi đầu. */
export function moCua(viec: string, o: MoCuaTuyChon = {}): Cua {
  let m: ModelAgent;
  try {
    m = modelCuaAgent(viec);
  } catch (e) {
    throw ganLop(e);
  }
  const tranUsd = o.tranUsd ?? m.tranUsd;
  const raMacDinh = o.maxOutputTokens ?? TRAN_RA_MAC_DINH;
  let chi = 0;
  // Phần giữ chỗ của các lời đang bay: lời song song phải trừ cả ước tối đa của lời chưa trả, không thì N lời cùng qua phép
  // kiểm lúc chi còn 0 và tổng chi vượt trần (phản biện S1 của BT9).
  let giu = 0;
  return {
    viec,
    model: m.gateway,
    tranUsd,
    daChi: () => chi,
    async goi(l) {
      const ra = l.maxOutputTokens ?? raMacDinh;
      // Bộ đếm của lượt sống ở `chi`; taoTran chỉ dùng để ước tối đa lời kế theo đúng luật của trần mỗi lượt (AC-5 của MH1).
      const uoc = taoTran(tranUsd - chi - giu, m.gia, ra);
      if (!uoc.coTheGoi(l.system + l.input)) throw new LoiHetTran(tranUsd, chi);
      const phanGiu = chiPhiUsd(m.gia, uocTokenVao(l.system + l.input), ra);
      giu += phanGiu;
      const kieu = l.kieuRa ?? "chu";
      try {
        const r = await runAgent(
          { name: viec, systemPrompt: l.system, tools: {}, budget: 1, maxOutputTokens: ra },
          l.input,
          {},
          {
            model: o.model, recordCall: o.recordCall, taoAnthropic: o.taoAnthropic, log: o.log, traceSo: l.trace,
            kiemDauRa: (t, f) => kiemKieuRa(kieu, t, f),
          },
        );
        chi += ((r.usage.inputTokens ?? 0) * m.gia.vao + (r.usage.outputTokens ?? 0) * m.gia.ra) / 1_000_000;
        return {
          text: r.output, finishReason: r.finishReason, model: m.gateway, duong: r.duong, usage: r.usage,
          loiRa: kiemKieuRa(kieu, r.output, r.finishReason),
        };
      } catch (e) {
        throw ganLop(e);
      } finally {
        giu -= phanGiu;
      }
    },
  };
}
