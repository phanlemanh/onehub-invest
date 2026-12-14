// so-sanh.ts — GT4 kiem-dinh-gop-trung AC-5: so cách gom của luật (chung offer_id sống) với nhóm của model, trong cùng người.
// Bản model xếp «ro», «tim», «khac» không vào cặp một căn. Chỉ lời gọi ok.
//   Gộp nhầm (mức tin) = tin luật có ≥2 bản chữ (sau khi loại) mà model chia ra ≥2 nhóm / tin luật có ≥2 bản chữ.
//   Tách nhầm (mức tin) = tin luật bị model nối với một tin luật khác cùng người / số tin luật trong mẫu.
import type { KetQuaNguoi } from "./gom.js";
import type { BanChu, Mau } from "./mau.js";
import { khoang, type KhoangTiLe } from "./thuan.js";

export type Phia = "luat-gop-model-tach" | "model-gop-luat-tach";
export type CapLech = { a: BanChu; b: BanChu; phia: Phia; bai_tin: number };
export type SoSanh = { gopNham: KhoangTiLe; tachNham: KhoangTiLe; lech: CapLech[] };

export function soSanh(mau: Mau, kq: readonly KetQuaNguoi[]): SoSanh {
  const theoMa = new Map(mau.ban.map((b) => [b.ma, b]));
  let gopK = 0, gopN = 0, tachK = 0, tachN = 0;
  const lech: CapLech[] = [];
  for (const r of kq) {
    if (!r.ok) continue;
    const nhomCua = new Map<string, number>();
    r.nhom.forEach((g, i) => g.forEach((ma) => nhomCua.set(ma, i)));
    const ban = [...nhomCua.keys()].filter((ma) => r.loai[ma] === "mot_can").map((ma) => theoMa.get(ma)!).filter(Boolean)
      .sort((x, y) => (x.ma < y.ma ? -1 : 1));
    // Một bản chữ có thể nằm trong nhiều tin: kể vào mọi tin của nó; hai bản «luật gộp» khi chung ít nhất một tin.
    const theoTin = new Map<string, BanChu[]>();
    for (const b of ban) for (const t of b.offer_ids) theoTin.set(t, [...(theoTin.get(t) ?? []), b]);
    for (const ds of theoTin.values()) {
      if (ds.length < 2) continue;
      gopN++;
      if (new Set(ds.map((b) => nhomCua.get(b.ma))).size > 1) gopK++;
    }
    const tinNoi = new Set<string>();
    for (let i = 0; i < ban.length; i++) {
      for (let j = i + 1; j < ban.length; j++) {
        const a = ban[i], b = ban[j];
        const luat = a.offer_ids.some((t) => b.offer_ids.includes(t)), model = nhomCua.get(a.ma) === nhomCua.get(b.ma);
        if (luat === model) continue;
        if (model) for (const t of [...a.offer_ids, ...b.offer_ids]) tinNoi.add(t);
        lech.push({ a, b, phia: luat ? "luat-gop-model-tach" : "model-gop-luat-tach", bai_tin: Math.max(a.bai_tin_max, b.bai_tin_max) });
      }
    }
    tachN += theoTin.size;
    tachK += tinNoi.size;
  }
  return { gopNham: khoang(gopK, gopN), tachNham: khoang(tachK, tachN), lech };
}

/** Cặp lên thẻ: tối đa `tran`, tin nhiều bài trước, rồi theo mã. */
export const chonThe = (lech: readonly CapLech[], tran = 30): CapLech[] =>
  [...lech].sort((x, y) => y.bai_tin - x.bai_tin || (x.a.ma < y.a.ma ? -1 : x.a.ma > y.a.ma ? 1 : x.b.ma < y.b.ma ? -1 : 1)).slice(0, tran);
