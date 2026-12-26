// tran-chung-tien-trinh.ts — HT87: một tiến trình gọi song song qua lớp trần thật, tới máy chủ giả. Dùng cho ca hai tiến trình và ca đồng hồ,
// kể cả trên bản mã bị sửa (dot-bien.ts). Đối số: một JSON. In một dòng JSON: mỗi lời một kết cục.
import { taoLopTran } from "../../src/runtime/tran-chung.js";

const o = JSON.parse(process.argv[2]) as { url: string; may: string; viec: string; model: string; soLoi: number; uocUsd: number; soLanGui: number; hetGioMs: number; luc: string };
const lop = taoLopTran({ url: o.url, bayGio: () => new Date(o.luc) });
const kq = await Promise.all(Array.from({ length: o.soLoi }, async () => {
  try {
    await lop.goiCoTran({ viec: o.viec, model: o.model, uocUsd: o.uocUsd, soLanGui: o.soLanGui, diaChi: o.may }, async (lan) => {
      const r = await fetch(o.may, { method: "POST", signal: AbortSignal.timeout(o.hetGioMs) });
      lan.baoHttp(r.status);
      await r.text();
      lan.baoTien({ usd: o.uocUsd });
    });
    return "duoc";
  } catch (e) {
    const x = e as Error & { ky?: string; lyDo?: string };
    return `${x.name}${x.ky ? `:${x.ky}` : ""}${x.lyDo ? `:${x.lyDo}:${x.message}` : ""}`;
  }
}));
console.log(JSON.stringify(kq));
await lop.dong();
