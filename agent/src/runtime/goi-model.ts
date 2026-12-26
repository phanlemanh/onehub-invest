// goi-model.ts — HT87 trần chung tiền model: tệp DUY NHẤT dựng bộ gọi nhà cung cấp (Vercel AI Gateway, API Anthropic). Bộ gọi trả ra đã bọc
// lớp trần (tran-chung.ts): mỗi lần gửi giữ chỗ trước, chốt sau. SDK không tự gửi lại; số lần gửi lại do lớp trần giữ.
// Mã HTTP đọc từ trả lời thật ở `fetch`, không đọc trên đối tượng lỗi: Gateway tự dựng mã 408, 500 khi không có trả lời nào, mà lời ấy có thể đã
// tốn tiền. `fetch` này từ chối yêu cầu không nằm trong một lần giữ chỗ, nên dùng nhầm SDK trần cũng không gửi được.
// Phép soát: _acceptance/tran-chung-tien-model/rang/soat-ma.mjs.
import { AsyncLocalStorage } from "node:async_hooks";
import Anthropic from "@anthropic-ai/sdk";
import { createGateway, experimental_evaluate as evaluate, generateText, wrapLanguageModel, type LanguageModel } from "ai";
import { tienToken, type GiaModel } from "./gia-model.js";
import { goiCoTran, type LanGui, type ThamSoGoi } from "./tran-chung.js";

/** Việc (tên ghi ở ai_spend, quyết nhóm) và số lần gửi LẠI tối đa. */
export type CuaGoi = { viec: string; soLanGui: number; hetGioMs?: number };
/** Phần của SDK Anthropic mà mã dùng; client thật của SDK cũng khớp kiểu này. */
export type KhachAnthropic = { messages: { create(p: Anthropic.MessageCreateParamsNonStreaming): PromiseLike<Anthropic.Message> } };

// ==== mức cao nhất của một lời ====
/** Mức tối đa một ảnh của model Claude từ 4.7 (Haiku 5.5): 4.784 token. Tài liệu «Vision», mục Resolution and token cost, đọc 24/12. */
const TOKEN_MOI_ANH = 4784;
const TOKEN_KHUNG = 200;
/** Cận trên của token vào: một token không ngắn hơn một byte. */
export const uocTokenVao = (o: { chu: string; soAnh: number }): number => Buffer.byteLength(o.chu, "utf8") + o.soAnh * TOKEN_MOI_ANH + TOKEN_KHUNG;
/** Mức cao nhất của một lần gửi, USD: token vào ở cận trên, token ra kịch trần. */
export function uocCanTren(o: { gia: GiaModel; chu: string; soAnh: number; maxRa: number | undefined }): number {
  if (!o.maxRa || !(o.maxRa > 0)) throw new Error("goi-model: lời gọi phải khai trần token ra");
  return tienToken(o.gia, uocTokenVao(o), o.maxRa);
}
/** Chữ (cả khung JSON) và số ảnh của một thân yêu cầu, khuôn AI SDK hay Anthropic. */
export function demChuAnh(than: unknown): { chu: string; soAnh: number } {
  let soAnh = 0;
  const chu = JSON.stringify(than, (_k, v) => {
    if (!v || typeof v !== "object") return v;
    const loai = (v as { type?: unknown }).type;
    const kieu = (v as { mediaType?: unknown }).mediaType;
    if (loai === "document" || (loai === "file" && !/^image(\/|$)/.test(String(kieu)))) throw new Error(`goi-model: chưa ước được tiền của phần ${loai} ${kieu ?? ""}`);
    if (loai !== "image" && loai !== "file") return v;
    soAnh++;
    return null;
  });
  return { chu: chu ?? "", soAnh };
}

// ==== một lần gửi ====
const LAN = new AsyncLocalStorage<{ lan: LanGui; daGui: boolean }>();
/** Thời gian nhà cung cấp bảo chờ, ms. */
function choTheoDau(h: Headers): number | undefined {
  const ms = h.get("retry-after-ms"), giay = h.get("retry-after");
  if (ms !== null && Number(ms) >= 0) return Number(ms);
  if (giay === null) return undefined;
  const v = Number.isFinite(Number(giay)) ? Number(giay) * 1000 : Date.parse(giay) - Date.now();
  return v >= 0 ? v : undefined;
}
/** Lỗi của `fetch` khi chưa nối được tới máy chủ (tên miền, cổng, mạng): yêu cầu chưa đi nên không tốn tiền. Đứt sau khi nối, quá giờ, hay lỗi
 * không nhận ra thì không tính là chưa nối. */
export const laChuaNoi = (e: unknown): boolean => {
  const c = (e as { cause?: unknown } | null)?.cause as { code?: string; syscall?: string; errors?: unknown[] } | undefined;
  const mot = (l: unknown) => /^(connect|getaddrinfo)$/.test((l as { syscall?: string } | null)?.syscall ?? "");
  return !!c && (c.code === "UND_ERR_CONNECT_TIMEOUT" || mot(c) || (!!c.errors?.length && c.errors.every(mot)));
};
const guiCoTran: typeof fetch = async (dich, o) => {
  const s = LAN.getStore();
  if (!s) throw new Error("goi-model: yêu cầu ngoài lớp trần");
  if (s.daGui) throw new Error("goi-model: SDK tự gửi lại trong cùng một lần giữ chỗ");
  s.daGui = true;
  const r = await globalThis.fetch(dich, o).catch((e: unknown) => {
    if (laChuaNoi(e)) s.lan.baoChuaNoi();
    throw e;
  });
  s.lan.baoHttp(r.status, choTheoDau(r.headers));
  return r;
};
type Tien = Parameters<LanGui["baoTien"]>[0];
function quaTran<T>(p: ThamSoGoi, goi: () => PromiseLike<T>, tien: (r: T) => Tien): Promise<T> {
  return goiCoTran(p, (lan) => {
    const s = { lan, daGui: false };
    return LAN.run(s, async () => {
      try {
        const r = await goi();
        lan.baoTien(tien(r));
        return r;
      } catch (e) {
        if (!s.daGui) lan.baoChuaGui();
        throw e;
      }
    });
  });
}
/** Tiền Gateway báo; 0 hay vắng thì để lớp trần tính theo token. */
const tienGateway = (meta: unknown): number | undefined => {
  const v = Number((meta as { gateway?: { cost?: unknown } } | undefined)?.gateway?.cost);
  return v > 0 ? v : undefined;
};

// ==== Vercel AI Gateway ====
const diaChiGateway = () => process.env.AI_GATEWAY_BASE_URL || undefined;
const gateway = (baseURL: string | undefined) => createGateway({ baseURL, apiKey: process.env.AI_GATEWAY_API_KEY, fetch: guiCoTran });

/** Model Gateway theo mã. Khoá và địa chỉ đọc lúc gọi hàm này. Lời nhiều bước: mỗi bước một lần giữ chỗ. */
export function taoModelGateway(ma: string, c: CuaGoi) {
  const diaChi = diaChiGateway();
  return wrapLanguageModel({
    model: gateway(diaChi)(ma),
    middleware: {
      wrapGenerate: ({ params, model }) => quaTran(
        {
          viec: c.viec, model: `gateway:${ma}`, soLanGui: c.soLanGui, diaChi, signal: params.abortSignal,
          uocUsd: (gia) => uocCanTren({ gia, ...demChuAnh([params.prompt, params.tools, params.responseFormat]), maxRa: params.maxOutputTokens }),
        },
        () => {
          const het = c.hetGioMs ? [AbortSignal.timeout(c.hetGioMs)] : [];
          const tinHieu = [...(params.abortSignal ? [params.abortSignal] : []), ...het];
          return model.doGenerate(tinHieu.length ? { ...params, abortSignal: AbortSignal.any(tinHieu) } : params);
        },
        (r) => ({ usd: tienGateway(r.providerMetadata), vao: r.usage?.inputTokens?.total, ra: r.usage?.outputTokens?.total }),
      ),
      wrapStream: async () => { throw new Error("goi-model: chưa có lớp trần cho lời gọi dạng dòng"); },
    },
  });
}

type ThamSoChu = Parameters<typeof generateText>[0];
/** generateText không tự gửi lại. Model dạng chuỗi bị từ chối: AI SDK sẽ tự gọi Gateway mặc định, vòng qua lớp trần. */
export function sinhChu(o: ThamSoChu & { model: LanguageModel }): ReturnType<typeof generateText> {
  if (typeof o.model === "string") throw new Error(`goi-model: model dạng chuỗi «${o.model}» đi vòng qua lớp trần`);
  return generateText({ ...o, maxRetries: 0 } as ThamSoChu);
}

// ==== câu hỏi có đáp án đóng (evaluate) ====
type ThamSoDanhGia = Parameters<typeof evaluate>[0];
const cuaMinh = new WeakMap<object, { ma: string; diaChi: string | undefined }>();
export function modelDanhGia(ma: string) {
  const diaChi = diaChiGateway();
  const m = gateway(diaChi).evaluationModel(ma);
  cuaMinh.set(m, { ma, diaChi });
  return m;
}
/** evaluate qua lớp trần, gửi lại tối đa 2 lần. Model không do modelDanhGia dựng là model giả của test. */
export function danhGia<const Q extends ThamSoDanhGia["questions"]>(viec: string, o: { model: ThamSoDanhGia["model"]; state: ThamSoDanhGia["state"]; questions: Q }) {
  if (typeof o.model === "string") throw new Error(`goi-model: model dạng chuỗi «${o.model}» đi vòng qua lớp trần`);
  const goi = () => evaluate({ ...o, maxRetries: 0 });
  const m = cuaMinh.get(o.model);
  if (!m) return goi();
  return quaTran(
    { viec, model: `gateway:${m.ma}`, soLanGui: 2, diaChi: m.diaChi, uocUsd: (gia) => uocCanTren({ gia, ...demChuAnh([o.state, o.questions]), maxRa: 4096 }) },
    goi, (r) => ({ usd: tienGateway(r.providerMetadata), vao: r.usage?.inputTokens, ra: r.usage?.outputTokens }),
  );
}

// ==== API Anthropic thẳng ====
/** SDK Anthropic: khoá ANTHROPIC_API_KEY truyền TƯỜNG MINH (không rơi về hồ sơ đăng nhập trên đĩa), địa chỉ theo ANTHROPIC_BASE_URL. Dùng
 * thẳng thì không gửi được gì; gọi qua taoAnthropic. */
export const sdkAnthropic = (hetGioMs = 240_000): Anthropic =>
  new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "", authToken: null, maxRetries: 0, timeout: hetGioMs, fetch: guiCoTran });

export function taoAnthropic(c: CuaGoi): KhachAnthropic {
  const sdk = sdkAnthropic(c.hetGioMs);
  return {
    messages: {
      create: (p) => quaTran(
        {
          viec: c.viec, model: `anthropic:${p.model}`, soLanGui: c.soLanGui, diaChi: sdk.baseURL,
          uocUsd: (gia) => uocCanTren({ gia, ...demChuAnh([p.system, p.messages, p.tools]), maxRa: p.max_tokens }),
        },
        () => sdk.messages.create(p),
        ({ usage: u }) => ({ vao: u && u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), ra: u?.output_tokens }),
      ),
    },
  };
}
/** Một lời Messages API qua client của taoAnthropic, hay client giả do test truyền. */
export const nhanTin = async (khach: KhachAnthropic, p: Anthropic.MessageCreateParamsNonStreaming): Promise<Anthropic.Message> => khach.messages.create(p);
