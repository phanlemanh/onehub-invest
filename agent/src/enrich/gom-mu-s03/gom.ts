// gom.ts — GT4 kiem-dinh-gop-trung AC-3, AC-4: gom mù mẫu tuần, một lời gọi mỗi người gửi, model và đường lấy từ bảng chọn PL30
// (agent/config/doc-gop-s03.json, chỉ ba model đã duyệt). Trần tiền TUẦN: cộng tiền đã chi của tuần (kể cả lượt hỏng trước),
// ước trước khi gọi và trước mỗi lời. Mỗi lời một dòng ai_calls viec 'gom-mu-s03', trace 'gom-mu:<tuần>'.
import { soToken, type RecordCall } from "../../runtime/ai-call-log.js";
import {
  type CauHinh, DUONG_ANTHROPIC, type Duong, duongDung, dsDuong, MODEL_DUYET, modelSo, type NhomGoi, tuyChonGui,
} from "../doc-gop-s03/cau-hinh.js";
import { nhanTin, sinhChu, taoAnthropic, taoModelGateway } from "../../runtime/goi-model.js";
import { hetTranChung, laLoiTran } from "../../runtime/tran-chung.js";
import { tachJson, type TaoAnthropic, type TaoModel } from "../doc-gop-s03/doc.js";
import type { Q } from "../doc-gop-s03/the.js";
import type { BanChu, Mau } from "./mau.js";
import { HUONG_DAN, LOAI, type Loai, yeuCauNguoi } from "./prompt.js";

export const VIEC = "gom-mu-s03";
export const DONG_CHAM_TRAN = "CHAM TRAN GOM MU";
export const MAX_TOKEN_RA = 4000;
export const traceTuan = (tuan: string) => `gom-mu:${tuan}`;

export type Gia = { vao: number; ra: number };
export type KetQuaNguoi = { nguoi: string; ok: boolean; nhom: string[][]; loai: Record<string, Loai>; vao: number | null; ra: number | null; usd: number };
export type KetQuaGom = { ma: 0 | 1 | 3; kq: KetQuaNguoi[]; usd: number; dong: string[] };

/** Nhóm gọi của model đã chọn; model ngoài bảng duyệt thì ném lỗi TRƯỚC lời gọi đầu. */
export function nhomGoi(c: CauHinh, khoa?: string): NhomGoi {
  const k = khoa ?? c.mac_dinh;
  const m = c.model[k];
  if (!m) throw new Error(`gom-mu: không có model «${k}» trong bảng chọn`);
  if (!(MODEL_DUYET as readonly string[]).includes(m.gateway)) throw new Error(`gom-mu: model ${m.gateway} không nằm trong ba model đã duyệt`);
  return { khoa: k, gateway: m.gateway, duong: dsDuong(m.duong), gia: { vao: m.gia_vao, ra: m.gia_ra }, o: [] };
}

/** Ước một lời (USD): chữ ~3,2 ký tự/token, ra ~2.000 token. Chỉ để chặn trần trước. */
export const uocLoi = (ban: readonly BanChu[], g: Gia): number =>
  (((HUONG_DAN.length + yeuCauNguoi(ban).length) / 3.2) * g.vao + 2000 * g.ra) / 1e6;

export const tienLoi = (vao: number | null, ra: number | null, g: Gia): number => ((vao ?? 0) * g.vao + (ra ?? 0) * g.ra) / 1e6;

/** Đầu ra hợp lệ: JSON đúng khuôn, mỗi mã đầu vào đúng một lần trong nhom và có loại hợp lệ; không mã lạ. Sai → null. */
export function kiemDauRa(raw: string, ma: readonly string[]): { nhom: string[][]; loai: Record<string, Loai> } | null {
  const j = tachJson(raw);
  if (!j || !Array.isArray(j.nhom) || !j.loai || typeof j.loai !== "object") return null;
  const can = new Set(ma), gap = new Set<string>();
  const nhom: string[][] = [];
  for (const g of j.nhom as unknown[]) {
    const ds = (g as { ma?: unknown })?.ma;
    if (!Array.isArray(ds) || !ds.length) return null;
    for (const x of ds) {
      if (typeof x !== "string" || !can.has(x) || gap.has(x)) return null;
      gap.add(x);
    }
    nhom.push(ds as string[]);
  }
  if (gap.size !== can.size) return null;
  const loai: Record<string, Loai> = {};
  for (const x of ma) {
    const l = (j.loai as Record<string, unknown>)[x];
    if (typeof l !== "string" || !(LOAI as readonly string[]).includes(l)) return null;
    loai[x] = l as Loai;
  }
  return { nhom, loai };
}

/** Lời lỗi không báo token vẫn có thể bị tính tiền: tính mức cao nhất của một lời (30 bản chữ × 3.000 ký tự, đầu ra kịch trần).
 * Đường anthropic tự gửi lại tối đa hai lần trong một lời, nên nhân ba: trần tuần đọc ai_calls (mỗi lời một dòng), không đọc ai_spend. */
export const tienMatToken = (model: string, g: Gia): number =>
  (model.startsWith("anthropic:") ? 3 : 1) * tienLoi((HUONG_DAN.length + 30 * 3000) / 3.2, MAX_TOKEN_RA, g);

/** Giá của từng model trong bảng chọn, tra theo tên model ghi ở ai_calls; model lạ → giá cao nhất bảng (không tính thiếu). */
export function bangGia(c: CauHinh): (model: string) => Gia {
  const m = new Map<string, Gia>();
  let cao: Gia = { vao: 0, ra: 0 };
  for (const x of Object.values(c.model)) {
    const g = { vao: x.gia_vao, ra: x.gia_ra };
    cao = { vao: Math.max(cao.vao, g.vao), ra: Math.max(cao.ra, g.ra) };
    if (!(MODEL_DUYET as readonly string[]).includes(x.gateway)) continue;
    for (const d of dsDuong(x.duong)) m.set(modelSo(x.gateway, d), g);
  }
  return (model) => m.get(model) ?? cao;
}

/** Tiền đã chi của tuần: token từng model × giá model đó, cộng lời không có token ở mức cao nhất của một lời. */
export async function tienTuanDaChi(q: Q, tuan: string, giaCua: (model: string) => Gia): Promise<number> {
  const { rows } = await q.query(
    `SELECT model, coalesce(sum(input_tokens), 0)::float8 AS vao, coalesce(sum(output_tokens), 0)::float8 AS ra,
            (count(*) FILTER (WHERE input_tokens IS NULL OR output_tokens IS NULL))::int AS mat
       FROM ai_calls WHERE viec = $1 AND trace = $2 GROUP BY model`, [VIEC, traceTuan(tuan)]);
  return rows.reduce((s: number, r) => {
    const g = giaCua(String(r.model));
    return s + tienLoi(Number(r.vao), Number(r.ra), g) + Number(r.mat) * tienMatToken(String(r.model), g);
  }, 0);
}

async function goiMot(o: { n: NhomGoi; duong: Duong; ban: BanChu[]; taoModel?: TaoModel; taoAnthropic?: TaoAnthropic }): Promise<{ text: string; vao: number | null; ra: number | null }> {
  const user = yeuCauNguoi(o.ban);
  if (o.duong === "anthropic") {
    const ma = DUONG_ANTHROPIC[o.n.gateway];
    if (!ma) throw new Error(`không có đường anthropic cho ${o.n.gateway}`);
    const r = await nhanTin(o.taoAnthropic?.() ?? taoAnthropic({ viec: VIEC, soLanGui: 2 }), {
      model: ma, max_tokens: MAX_TOKEN_RA, system: HUONG_DAN, messages: [{ role: "user", content: user }],
    });
    return { text: r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(""), vao: soToken(r.usage?.input_tokens), ra: soToken(r.usage?.output_tokens) };
  }
  const r = await sinhChu({
    model: o.taoModel?.(o.n.gateway) ?? taoModelGateway(o.n.gateway, { viec: VIEC, soLanGui: 0 }), system: HUONG_DAN, messages: [{ role: "user", content: user }],
    temperature: 0, maxOutputTokens: MAX_TOKEN_RA, abortSignal: AbortSignal.timeout(240_000),
    providerOptions: tuyChonGui(o.n.gateway),
  });
  return { text: r.text, vao: soToken(r.usage?.inputTokens), ra: soToken(r.usage?.outputTokens) };
}

export async function gomMu(o: {
  mau: Mau; n: NhomGoi; tuLui: boolean; tranTuanUsd: number; daChi: number; recordCall: RecordCall;
  taoModel?: TaoModel; taoAnthropic?: TaoAnthropic; env?: NodeJS.ProcessEnv;
}): Promise<KetQuaGom> {
  const theoNguoi = new Map<string, BanChu[]>();
  for (const b of o.mau.ban) theoNguoi.set(b.nguoi, [...(theoNguoi.get(b.nguoi) ?? []), b]);
  const nhomNguoi = [...theoNguoi.entries()].filter(([, ds]) => ds.length >= 2); // một bản chữ thì không có cặp nào để gom
  const uoc = nhomNguoi.reduce((s, [, ds]) => s + uocLoi(ds, o.n.gia), 0);
  if (o.daChi + uoc > o.tranTuanUsd) {
    return { ma: 3, kq: [], usd: 0, dong: [`${DONG_CHAM_TRAN}: đã chi ${o.daChi.toFixed(4)} + ước ${uoc.toFixed(4)} > trần tuần ${o.tranTuanUsd} USD`] };
  }
  const duong = o.taoModel || o.taoAnthropic ? o.n.duong : duongDung(o.n, o.tuLui, o.env);
  if (!duong.length) return { ma: 1, kq: [], usd: 0, dong: ["gom-mu: thiếu khoá cho mọi đường của model"] };
  const kq: KetQuaNguoi[] = [];
  let usd = 0;
  for (const [nguoi, ds] of nhomNguoi) {
    // Ước lời kế: lấy mức cao hơn giữa ước theo chữ và tiền thật trung bình của các lời đã gọi — ước theo chữ có thể thấp hơn
    // tiền thật nhiều lần (token ra dài), chỉ dùng nó thì lời cuối vượt trần.
    const truoc = Math.max(uocLoi(ds, o.n.gia), kq.length ? usd / kq.length : 0);
    if (o.daChi + usd + truoc > o.tranTuanUsd) {
      return { ma: 3, kq, usd, dong: [`${DONG_CHAM_TRAN}: dừng trước lời ${nguoi} — đã chi ${(o.daChi + usd).toFixed(4)} + ước ${truoc.toFixed(4)} > trần tuần ${o.tranTuanUsd} USD`] };
    }
    const t0 = Date.now();
    let r: { text: string; vao: number | null; ra: number | null } | null = null;
    let loi: string | null = null;
    try {
      r = await goiMot({ n: o.n, duong: duong[0], ban: ds, taoModel: o.taoModel, taoAnthropic: o.taoAnthropic });
    } catch (e) {
      const het = hetTranChung(e);
      if (het) return { ma: 3, kq, usd, dong: [`${DONG_CHAM_TRAN}: ${het.message}`] };
      if (laLoiTran(e)) throw e;
      loi = (e as Error)?.constructor?.name?.slice(0, 80) ?? "Error";
    }
    const ra = r ? kiemDauRa(r.text, ds.map((b) => b.ma)) : null;
    if (r && !ra) loi = "json-hong";
    const ten = modelSo(o.n.gateway, duong[0]);
    const matToken = r?.vao == null || r?.ra == null;
    const tien = tienLoi(r?.vao ?? null, r?.ra ?? null, o.n.gia) + (matToken ? tienMatToken(ten, o.n.gia) : 0);
    usd += tien;
    await o.recordCall({
      viec: VIEC, model: ten, inputTokens: r?.vao ?? null, outputTokens: r?.ra ?? null,
      latencyMs: Date.now() - t0, ok: loi === null, loi, trace: traceTuan(o.mau.tuan), khach: "pipeline",
    });
    kq.push({ nguoi, ok: !!ra, nhom: ra?.nhom ?? [], loai: ra?.loai ?? {}, vao: r?.vao ?? null, ra: r?.ra ?? null, usd: tien });
  }
  const hong = kq.filter((x) => !x.ok).length;
  if (kq.length && hong * 2 > kq.length) return { ma: 1, kq, usd, dong: [`gom-mu: ${hong}/${kq.length} lời hỏng — không ghi kết quả tuần`] };
  return { ma: 0, kq, usd, dong: [`gom-mu: ${kq.length} lời, ${hong} hỏng, ${usd.toFixed(4)} USD`] };
}
