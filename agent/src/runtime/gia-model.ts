// gia-model.ts — HT87 trần chung tiền model: giá USD một triệu token của model, từ các tệp agent/config/*.json, và phép tính tiền theo bậc.
// Ba tệp cùng khai giá một model thì lấy giá cao nhất. Bậc giá (lời nhắc quá nguong_token) khai ở gia_bac của tran-chung.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DUONG_ANTHROPIC } from "../enrich/doc-gop-s03/cau-hinh.js";

export type GiaModel = { vao: number; ra: number; nguong: number | null; vaoTren: number | null; raTren: number | null };
export const THU_MUC_CAU_HINH = join(import.meta.dirname, "../../config");
const TEP_GIA = ["doc-gop-s03.json", "model-agent.json", "cham-bong-bo-sung-tin.json"];

/** Mã Gateway của một khoá ai_calls.model: bỏ tiền tố đường, đổi mã API Anthropic về mã Gateway. */
export function maChuan(khoa: string): string {
  const ma = khoa.replace(/^(anthropic|gateway):/, "");
  return Object.entries(DUONG_ANTHROPIC).find(([, goi]) => goi === ma)?.[0] ?? ma;
}

type KhaiModel = { gateway: string; gia_vao: number; gia_ra: number };
type BacGia = { nguong_token: number; gia_vao: number; gia_ra: number };

/** Giá theo mã Gateway, đọc từ tệp cấu hình. */
export function docGiaCauHinh(thuMuc: string = THU_MUC_CAU_HINH): Map<string, GiaModel> {
  const doc = (t: string) => JSON.parse(readFileSync(join(thuMuc, t), "utf8"));
  const bac = (doc("tran-chung.json").gia_bac ?? {}) as Record<string, BacGia>;
  const ra = new Map<string, GiaModel>();
  for (const tep of TEP_GIA) {
    for (const m of Object.values(doc(tep).model) as KhaiModel[]) {
      const cu = ra.get(m.gateway), b = bac[m.gateway];
      ra.set(m.gateway, {
        vao: Math.max(m.gia_vao, cu?.vao ?? 0), ra: Math.max(m.gia_ra, cu?.ra ?? 0),
        nguong: b?.nguong_token ?? null, vaoTren: b?.gia_vao ?? null, raTren: b?.gia_ra ?? null,
      });
    }
  }
  return ra;
}

/** Hai nguồn giá lệch nhau thì từng ô lấy giá cao hơn; ngưỡng bậc lấy ngưỡng thấp hơn. */
export function giaCaoHon(a: GiaModel, b: GiaModel): GiaModel {
  const cao = (x: number | null, y: number | null) => (x === null ? y : y === null ? x : Math.max(x, y));
  const nguong = a.nguong === null ? b.nguong : b.nguong === null ? a.nguong : Math.min(a.nguong, b.nguong);
  return { vao: Math.max(a.vao, b.vao), ra: Math.max(a.ra, b.ra), nguong, vaoTren: cao(a.vaoTren, b.vaoTren), raTren: cao(a.raTren, b.raTren) };
}
export const cungGia = (a: GiaModel, b: GiaModel): boolean =>
  a.vao === b.vao && a.ra === b.ra && a.nguong === b.nguong && a.vaoTren === b.vaoTren && a.raTren === b.raTren;

/** Tiền của một lời theo token; token vào quá ngưỡng thì cả lời tính giá bậc trên. */
export function tienToken(g: GiaModel, vao: number, ra: number): number {
  const tren = g.nguong !== null && vao > g.nguong;
  return (vao * (tren ? g.vaoTren ?? g.vao : g.vao) + ra * (tren ? g.raTren ?? g.ra : g.ra)) / 1e6;
}
