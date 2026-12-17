// luot.ts — GT4 kiem-dinh-gop-trung: một lượt thước gom tuần — khoá lượt, bỏ qua tuần đã có, đọc bài, lấy mẫu, gom mù trong trần
// tuần, so với luật, ghi dq_check_results + review_queue. Chỉ ghi ai_calls, dq_check_results, review_queue (AC-6, luật 7).
// Mã: 0 xong (hoặc tuần đã có) · 1 quá nửa lời hỏng / thiếu khoá · 3 chạm trần tuần · 6 đang có lượt khác.
import type { RecordCall } from "../../runtime/ai-call-log.js";
import { type CauHinh, modelSo, napCauHinh } from "../doc-gop-s03/cau-hinh.js";
import { ghiAiCallQua } from "../doc-gop-s03/chay.js";
import type { TaoAnthropic, TaoModel } from "../doc-gop-s03/doc.js";
import type { Q } from "../doc-gop-s03/the.js";
import { ghiTuan, tuanDaCo } from "./ghi.js";
import { bangGia, gomMu, nhomGoi, tienTuanDaChi, uocLoi } from "./gom.js";
import { docBaiTuan, layMau } from "./mau.js";
import { chonThe, soSanh } from "./so-sanh.js";
import { tuanTruoc } from "./thuan.js";

export const KHOA_LUOT: [number, number] = [7303, 4];
export const TRAN_TUAN_MAC_DINH = 1;
export const TRAN_THE = 30;

export type CoTuan = {
  q: Q; tuan?: string; bayGio?: Date; tranTuanUsd?: number; lapTuan?: boolean; thu?: boolean;
  cauHinh?: CauHinh; model?: string; taoModel?: TaoModel; taoAnthropic?: TaoAnthropic; recordCall?: RecordCall; env?: NodeJS.ProcessEnv;
};

export async function chayTuan(o: CoTuan): Promise<{ ma: 0 | 1 | 3 | 6; dong: string[] }> {
  const tuan = o.tuan ?? tuanTruoc(o.bayGio ?? new Date());
  const cau = o.cauHinh ?? napCauHinh().cauHinh;
  const n = nhomGoi(cau, o.model);
  const { rows: [k] } = await o.q.query(`SELECT pg_try_advisory_lock($1, $2) AS ok`, KHOA_LUOT);
  if (!k.ok) return { ma: 6, dong: ["JOB FAIL [gom-mu-s03] dang-co-luot-khac"] };
  try {
    if (!o.lapTuan && !o.thu && (await tuanDaCo(o.q, tuan))) return { ma: 0, dong: [`DA CO TUAN ${tuan} — không gọi model`] };
    const mau = layMau(await docBaiTuan(o.q, tuan), tuan);
    const tomMau = { tang: mau.tang, loai: mau.loai, ban: mau.ban.length };
    if (o.thu) {
      const uoc = [...new Set(mau.ban.map((b) => b.nguoi))].reduce((s, ng) => s + uocLoi(mau.ban.filter((b) => b.nguoi === ng), n.gia), 0);
      return { ma: 0, dong: [`thu ${tuan}: ${mau.ban.length} bản chữ · ${JSON.stringify(mau.tang)} · loại ${JSON.stringify(mau.loai)} · ước ${uoc.toFixed(4)} USD`] };
    }
    const tran = o.tranTuanUsd ?? TRAN_TUAN_MAC_DINH;
    const daChi = await tienTuanDaChi(o.q, tuan, bangGia(cau));
    const g = await gomMu({
      mau, n, tuLui: cau.tu_lui === true, tranTuanUsd: tran, daChi, recordCall: o.recordCall ?? ghiAiCallQua(o.q),
      taoModel: o.taoModel, taoAnthropic: o.taoAnthropic, env: o.env,
    });
    if (g.ma !== 0) return { ma: g.ma, dong: g.dong };
    const so = soSanh(mau, g.kq);
    const the = chonThe(so.lech, TRAN_THE);
    const w = await ghiTuan(o.q, {
      tuan, so, the, model: modelSo(n.gateway, n.duong[0]), soLoi: g.kq.length, usd: g.usd, lapTuan: !!o.lapTuan, tranThe: TRAN_THE, mau: tomMau,
    });
    const pct = (x: { k: number; n: number }) => (x.n ? `${Math.round((100 * x.k) / x.n)}%` : "—");
    return {
      ma: 0,
      dong: [...g.dong, `${tuan}: gộp nhầm ${so.gopNham.k}/${so.gopNham.n} ${pct(so.gopNham)} · tách nhầm ${so.tachNham.k}/${so.tachNham.n} ${pct(so.tachNham)} · ${so.lech.length} cặp lệch, ${w.the} thẻ mới`],
    };
  } finally {
    await o.q.query(`SELECT pg_advisory_unlock($1, $2)`, KHOA_LUOT).catch(() => {});
  }
}
