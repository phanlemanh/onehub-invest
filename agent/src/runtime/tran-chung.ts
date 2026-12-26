// tran-chung.ts — HT87 trần chung tiền model (Mạnh duyệt 23/12: 20 USD một ngày, 500 USD một tháng cho mọi việc dùng model).
// Mỗi lần gửi: giữ chỗ TRƯỚC bằng mức cao nhất của lời (một dòng ai_spend, cộng và ghi trong một giao dịch có khoá), gọi, rồi thay bằng tiền
// thật. Không giữ được chỗ thì không gọi. Không chốt được thì mức giữ ở lại và vẫn tính, nên tổng không bao giờ thấp hơn tiền thật.
// SDK không tự gửi lại; lớp này gửi lại, mỗi lần gửi một dòng.
// Thứ tự dừng: đọc lần hai, rồi việc khác, rồi đọc lần một; mỗi nhóm chừa phần chưa dùng của nhóm trên nó (config/tran-chung.json).
// Chỉ máy thu (vai may-thu, DB oneinvest) gọi được nhà cung cấp thật; địa chỉ nội bộ (máy chủ giả của test) gọi được ở mọi DB trừ oneinvest.
// Thiết kế: docs/superpowers/specs/2026-12-23-tran-chung-tien-model-design.md.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import pg from "pg";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { AI_SPEND_SQL } from "../../../pipeline/lib/ai-calls.mjs";
import { cungGia, docGiaCauHinh, giaCaoHon, giaTuBang, maChuan, tienToken, THU_MUC_CAU_HINH, type GiaModel } from "./gia-model.js";

export type Nhom = "doc_lan_mot" | "viec_khac" | "doc_lan_hai";
export const NHOM: readonly Nhom[] = ["doc_lan_mot", "viec_khac", "doc_lan_hai"];
export type Ky = "ngay" | "thang";
export type Tong = Record<Ky, Record<Nhom, number>>;
export type CauHinhTran = {
  phien_ban: 1; ngay_usd: number; thang_usd: number; bao_o: number;
  chua_usd: { doc_lan_mot: number; viec_khac: number };
  viec: Record<string, Nhom>;
};

const laSo = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export function napCauHinhTran(thuMuc: string = THU_MUC_CAU_HINH): CauHinhTran {
  const x = JSON.parse(readFileSync(join(thuMuc, "tran-chung.json"), "utf8")) as CauHinhTran;
  const dung = x.phien_ban === 1 && laSo(x.ngay_usd) && laSo(x.thang_usd) && laSo(x.bao_o) && laSo(x.chua_usd?.doc_lan_mot) && laSo(x.chua_usd?.viec_khac)
    && Object.values(x.viec ?? {}).every((n) => NHOM.includes(n));
  if (!dung) throw new Error("tran-chung: agent/config/tran-chung.json sai khuôn");
  return x;
}
/** Việc chưa khai nhóm thuộc «việc khác». */
export const nhomCua = (c: CauHinhTran, viec: string): Nhom => (Object.hasOwn(c.viec, viec) ? c.viec[viec] : "viec_khac");

/** Hết trần: lời bị từ chối trước khi gửi. */
export class LoiHetTranChung extends Error {
  readonly lop = "het-tran-chung" as const;
  readonly ky: Ky; readonly nhom: Nhom; readonly daChiUsd: number; readonly tranUsd: number; readonly moLaiLuc: string;
  constructor(o: { ky: Ky; nhom: Nhom; daChiUsd: number; tranUsd: number; moLaiLuc: string }) {
    super(`hết trần chung ${o.ky === "ngay" ? "ngày" : "tháng"}: đã chi ${o.daChiUsd.toFixed(4)} / ${o.tranUsd} USD, nhóm ${o.nhom} dừng, mở lại ${o.moLaiLuc}`);
    this.name = "LoiHetTranChung";
    this.ky = o.ky; this.nhom = o.nhom; this.daChiUsd = o.daChiUsd; this.tranUsd = o.tranUsd; this.moLaiLuc = o.moLaiLuc;
  }
}
export type LyDoKhongDoc = "khong-noi-duoc-db" | "thieu-migration-183" | "khong-co-gia" | "ngoai-may-thu";
/** Không xét được trần: không gọi. */
export class LoiTranKhongDocDuoc extends Error {
  readonly lop = "tran-khong-doc-duoc" as const;
  constructor(readonly lyDo: LyDoKhongDoc, chiTiet: string) {
    super(`không xét được trần tiền model (${lyDo}): ${chiTiet} — không gọi model`);
    this.name = "LoiTranKhongDocDuoc";
  }
}
export type LoiTran = LoiHetTranChung | LoiTranKhongDocDuoc;

/** Lỗi trần nằm trong lỗi này hay trong lớp bọc của nó (cause, lastError của SDK). */
export function timLoiTran(e: unknown): LoiTran | null {
  const da = new Set<unknown>();
  for (let hang: unknown[] = [e]; hang.length; ) {
    const x = hang.shift();
    if (!x || typeof x !== "object" || da.has(x)) continue;
    da.add(x);
    if (x instanceof LoiHetTranChung || x instanceof LoiTranKhongDocDuoc) return x;
    const o = x as { cause?: unknown; lastError?: unknown };
    hang.push(o.cause, o.lastError);
  }
  return null;
}
export const laLoiTran = (e: unknown): boolean => timLoiTran(e) !== null;
/** Hết trần chung: lượt ngừng gọi, giữ mọi kết quả đã trả tiền. Không xét được trần (trả null ở đây) thì lỗi phải ra tới lệnh. */
export const hetTranChung = (e: unknown): LoiHetTranChung | null => {
  const l = timLoiTran(e);
  return l instanceof LoiHetTranChung ? l : null;
};
/** Mã thoát của lệnh: hết trần dùng mã «chạm trần» của lệnh ấy, không xét được trần là 7. */
export const maThoatTran = (e: unknown, maChamTran: number): number => (timLoiTran(e) instanceof LoiTranKhongDocDuoc ? 7 : maChamTran);
/** Lệnh gặp lỗi trần: in đúng một dòng rồi trả mã thoát; lỗi khác trả null để lệnh xử như cũ. */
export function dungVoiTran(e: unknown, lenh: string, maChamTran: number): number | null {
  const l = timLoiTran(e);
  if (!l) return null;
  console.error(`JOB FAIL [${lenh}] ${l.lop}: ${l.message}`);
  return maThoatTran(l, maChamTran);
}

/** Sai số cộng dồn của số thực, nhỏ hơn mọi lời gọi thật. */
const SAI = 1e-9;
const cong = (t: Record<Nhom, number>): number => t.doc_lan_mot + t.viec_khac + t.doc_lan_hai;

/** Mức dừng của một nhóm trong ngày và trong tháng, đã trừ phần chừa cho nhóm đứng trên. */
function mucDung(t: Tong, c: CauHinhTran, nhom: Nhom, conNgay: number): Record<Ky, number> {
  const mot = nhom === "doc_lan_mot" ? 0 : c.chua_usd.doc_lan_mot;
  const khac = nhom === "doc_lan_hai" ? c.chua_usd.viec_khac : 0;
  const homNay = Math.max(0, mot - t.ngay.doc_lan_mot) + Math.max(0, khac - t.ngay.viec_khac);
  return { ngay: c.ngay_usd - homNay, thang: c.thang_usd - homNay - (conNgay - 1) * (mot + khac) };
}

/** Luật xét trần (thuần). `conNgay`: số ngày còn lại của tháng, gồm hôm nay. null là được gọi. */
export function xetTran(t: Tong, c: CauHinhTran, o: { nhom: Nhom; uocUsd: number; conNgay: number }): null | { ky: Ky; daChiUsd: number; tranUsd: number } {
  if (!laSo(o.uocUsd)) throw new Error(`tran-chung: mức ước phải là số không âm, nhận ${o.uocUsd}`);
  const muc = mucDung(t, c, o.nhom, o.conNgay);
  // Hết cả hai thì báo tháng: ngày mai chưa gọi lại được.
  for (const ky of ["thang", "ngay"] as const) {
    const daChiUsd = cong(t[ky]);
    if (daChiUsd + o.uocUsd > muc[ky] + SAI) return { ky, daChiUsd, tranUsd: ky === "ngay" ? c.ngay_usd : c.thang_usd };
  }
  return null;
}

const LECH_VN = 7 * 3600_000; // giờ Việt Nam không đổi giờ theo mùa
/** Ngày, tháng, số ngày còn lại và giờ mở lại của mốc, theo giờ Việt Nam. */
export function kyVN(luc: Date): { ngay: string; thang: string; conNgay: number; moLaiNgay: string; moLaiThang: string } {
  const vn = new Date(luc.getTime() + LECH_VN);
  const [n, t, d] = [vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()];
  const veUtc = (ms: number) => new Date(ms - LECH_VN).toISOString();
  return {
    ngay: vn.toISOString().slice(0, 10), thang: vn.toISOString().slice(0, 7),
    conNgay: new Date(Date.UTC(n, t + 1, 0)).getUTCDate() - d + 1,
    moLaiNgay: veUtc(Date.UTC(n, t, d + 1)), moLaiThang: veUtc(Date.UTC(n, t + 1, 1)),
  };
}

/** Điều đã biết về một lần gửi, để chốt tiền. */
export type BaoLanGui = { http?: number; choMs?: number; tien?: { usd?: number; vao?: number; ra?: number }; chuaGui?: boolean; chuaNoi?: boolean };
export type CachTinh = "nha-cung-cap" | "token" | "loi-http" | "chua-gui" | "muc-giu";
/** Tiền của một lần gửi. Chưa nối được hay lỗi HTTP là 0 (nhà cung cấp không tính); không có trả lời hay thiếu token thì mức giữ. */
export function tinhTien(b: BaoLanGui, giuUsd: number, gia: GiaModel): { usd: number; cach: CachTinh } {
  if (b.chuaGui || b.chuaNoi) return { usd: 0, cach: "chua-gui" };
  if (laSo(b.tien?.usd)) return { usd: b.tien.usd, cach: "nha-cung-cap" };
  if (laSo(b.tien?.vao) && laSo(b.tien?.ra)) return { usd: tienToken(gia, b.tien.vao, b.tien.ra), cach: "token" };
  if (b.http !== undefined && b.http >= 400) return { usd: 0, cach: "loi-http" };
  return { usd: giuUsd, cach: "muc-giu" };
}

/** Người gọi báo điều nhận được của lần gửi này; không báo gì thì chốt ở mức giữ. */
export type LanGui = {
  /** Mã HTTP của trả lời thật; `choMs` là thời gian nhà cung cấp bảo chờ. */
  baoHttp(ma: number, choMs?: number): void;
  baoTien(t: { usd?: number; vao?: number; ra?: number }): void;
  /** Yêu cầu chưa rời máy (lỗi tham số): 0 USD, không gửi lại. */
  baoChuaGui(): void;
  /** Chưa nối được tới máy chủ: 0 USD, vẫn gửi lại. Tính mức giữ thì mạng đứt mười phút đủ khoá trần của cả ngày. */
  baoChuaNoi(): void;
};
export type ThamSoGoi = {
  viec: string;
  /** Khoá như ai_calls.model (`<đường>:<mã gọi>`). */
  model: string;
  /** Mức cao nhất của lời, USD; hay hàm tính nó từ giá đang dùng. */
  uocUsd: number | ((gia: GiaModel) => number);
  /** Số lần gửi LẠI tối đa. */
  soLanGui: number;
  /** Địa chỉ sẽ gửi tới; vắng là nhà cung cấp thật. */
  diaChi?: string;
  /** Người gọi tự huỷ thì không gửi lại. */
  signal?: AbortSignal;
};

export type TranChung = {
  ngay: string; ngayUsd: number; ngayTran: number; thang: string; thangUsd: number; thangTran: number;
  /** Mỗi nhóm còn gọi được bao nhiêu USD lúc này (mức chặt hơn giữa ngày và tháng). */
  conLai: Record<Nhom, number>;
};
type Truyvan = { query(sql: string, tham?: unknown[]): Promise<{ rows: any[] }> };

async function docTong(c: Truyvan, luc: Date): Promise<Tong> {
  const { rows } = await c.query(AI_SPEND_SQL, [luc]);
  const theo = (cot: string) => Object.fromEntries(rows.map((r) => [r.nhom, Number(r[cot])])) as Record<Nhom, number>;
  return { ngay: theo("ngay_usd"), thang: theo("thang_usd") };
}
/** Trần và số đã chi lúc này, chỉ đọc. */
export async function docTranChung(client: Truyvan, luc: Date = new Date(), c: CauHinhTran = napCauHinhTran()): Promise<TranChung> {
  const t = await docTong(client, luc);
  const ky = kyVN(luc);
  const conLai = Object.fromEntries(NHOM.map((n) => {
    const m = mucDung(t, c, n, ky.conNgay);
    return [n, Math.max(0, Math.min(m.ngay - cong(t.ngay), m.thang - cong(t.thang)))];
  })) as Record<Nhom, number>;
  return { ngay: ky.ngay, ngayUsd: cong(t.ngay), ngayTran: c.ngay_usd, thang: ky.thang, thangUsd: cong(t.thang), thangTran: c.thang_usd, conLai };
}

const DB_THAT = "oneinvest";
/** Tên DB trong URL; URL không đọc được thì null, tên thật còn được hỏi lại sau khi nối. */
const dbCuaUrl = (url: string): string | null => { try { return decodeURIComponent(new URL(url).pathname.slice(1)); } catch { return null; } };
const TEP_VAI = () => join(homedir(), ".config/onehub/hai-may.env");
const laMayThu = (tep: string): boolean => {
  try {
    return /^(?:export[ \t]+)?VAI=["']?may-thu["']?[ \t\r]*$/m.test(readFileSync(tep, "utf8"));
  } catch {
    return false;
  }
};
const laNoiBo = (diaChi: string | undefined): boolean => {
  try {
    return !!diaChi && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(diaChi).hostname);
  } catch {
    return false;
  }
};
const guiLaiDuoc = (b: BaoLanGui): boolean => !b.chuaGui && (b.http === undefined || b.http === 408 || b.http === 409 || b.http === 429 || b.http >= 500);
const CHO_TOI_DA_MS = 60_000;
const cho = (ms: number, signal?: AbortSignal) => new Promise<void>((xong) => {
  if (signal?.aborted) return xong();
  const ket = () => { clearTimeout(hen); signal?.removeEventListener("abort", ket); xong(); };
  const hen = setTimeout(ket, ms);
  signal?.addEventListener("abort", ket);
});

export type LopTran = { goiCoTran<T>(o: ThamSoGoi, goi: (lan: LanGui) => Promise<T>): Promise<T>; dong(): Promise<void> };

/** Lớp trần trên một DB. Test truyền đồng hồ, cấu hình, tệp vai; không biến môi trường nào đổi được giờ hay trần. */
export function taoLopTran(o: {
  url: string; cauHinh?: CauHinhTran; bayGio?: () => Date; tepVai?: string; giaCauHinh?: Map<string, GiaModel>; log?: (d: string) => void;
  /** Quãng chờ trước mỗi lần thử lại khi DB chớp; hết danh sách thì từ chối. */
  choNoiLaiMs?: number[];
}): LopTran {
  const cauHinh = o.cauHinh ?? napCauHinhTran();
  const giaTep = o.giaCauHinh ?? docGiaCauHinh();
  const bayGio = o.bayGio ?? (() => new Date());
  const log = o.log ?? ((d: string) => console.error(d));
  const choNoiLaiMs = o.choNoiLaiMs ?? [1_000, 5_000];
  const daBaoLech = new Set<string>();
  const be = new pg.Pool({
    connectionString: o.url, max: 4, allowExitOnIdle: true, connectionTimeoutMillis: 10_000, query_timeout: 10_000, statement_timeout: 10_000,
    application_name: "tran-chung",
  });
  be.on("error", () => {}); // kết nối rỗi đứt: lời kế tự nối lại, hỏng thì báo ở đó

  /** Giá dùng cho model: bảng và tệp lệch thì lấy giá cao hơn, báo một lần mỗi tiến trình. */
  async function layGia(c: Truyvan, model: string): Promise<GiaModel> {
    const { rows: [r] } = await c.query("SELECT gia_vao, gia_ra, nguong_token, gia_vao_tren, gia_ra_tren FROM ai_model_prices WHERE model = $1", [model]);
    if (!r) throw new LoiTranKhongDocDuoc("khong-co-gia", `model ${model} không có dòng trong ai_model_prices`);
    const bang = giaTuBang(r);
    const tep = giaTep.get(maChuan(model));
    if (!tep || cungGia(tep, bang)) return bang;
    if (!daBaoLech.has(model)) {
      daBaoLech.add(model);
      log(`JOB WARN [tran-chung] gia-lech: ${model} tệp ${tep.vao}/${tep.ra}, bảng ${bang.vao}/${bang.ra} USD — dùng giá cao hơn; sửa bằng agent/scripts/dong-bo-gia.ts --ghi`);
    }
    return giaCaoHon(tep, bang);
  }

  /**
   * Giữ chỗ cho một lần gửi; ném LoiHetTranChung hay LoiTranKhongDocDuoc thì không được gửi.
   * DB chớp thì thử lại, để một lần đứt không dừng cả lượt đọc đêm. Đứt đúng lúc COMMIT thì có thể dư một mức giữ: tính thừa, không thiếu.
   */
  async function giuCho(p: ThamSoGoi): Promise<{ id: string; giuUsd: number; gia: GiaModel }> {
    for (let lan = 0; ; lan++) {
      try {
        return await giuChoMotLan(p);
      } catch (e) {
        const choMs = choNoiLaiMs[lan];
        if (!(e instanceof LoiTranKhongDocDuoc) || e.lyDo !== "khong-noi-duoc-db" || choMs === undefined || p.signal?.aborted) throw e;
        await cho(choMs, p.signal);
        if (p.signal?.aborted) throw e;
      }
    }
  }

  async function giuChoMotLan(p: ThamSoGoi): Promise<{ id: string; giuUsd: number; gia: GiaModel }> {
    const that = !laNoiBo(p.diaChi);
    if (that && !laMayThu(o.tepVai ?? TEP_VAI())) throw new LoiTranKhongDocDuoc("ngoai-may-thu", "máy này không có vai may-thu");
    if (!that && dbCuaUrl(o.url) === DB_THAT) throw new LoiTranKhongDocDuoc("ngoai-may-thu", `địa chỉ nội bộ không được ghi tiền giả vào DB ${DB_THAT}`);
    const nhom = nhomCua(cauHinh, p.viec);
    let c: pg.PoolClient | null = null;
    let hong = false;
    let loiThamSo: unknown = null; // lỗi của người gọi (không ước được tiền): ném nguyên, không báo nhầm là hỏng DB
    try {
      c = await be.connect();
      const db = (await c.query("SELECT current_database() AS d")).rows[0].d as string;
      if (that !== (db === DB_THAT)) {
        throw new LoiTranKhongDocDuoc("ngoai-may-thu", that ? `DB ${db} không phải DB máy thu` : `địa chỉ nội bộ không được ghi tiền giả vào DB ${db}`);
      }
      const gia = await layGia(c, p.model);
      let giuUsd = 0;
      try {
        giuUsd = typeof p.uocUsd === "function" ? p.uocUsd(gia) : p.uocUsd;
        if (!laSo(giuUsd)) throw new Error(`tran-chung: mức ước phải là số không âm, nhận ${giuUsd}`);
      } catch (e) {
        throw (loiThamSo = e);
      }
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(7303, 87)");
      const luc = bayGio();
      const ky = kyVN(luc);
      const chan = xetTran(await docTong(c, luc), cauHinh, { nhom, uocUsd: giuUsd, conNgay: ky.conNgay });
      const { rows: [r] } = await c.query(
        `INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, ky, giu_usd, chi_usd) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        chan ? [luc, p.viec, nhom, p.model, "tu-choi", chan.ky, 0, 0] : [luc, p.viec, nhom, p.model, "giu", null, giuUsd, null]);
      await c.query("COMMIT");
      if (chan) throw new LoiHetTranChung({ ...chan, nhom, moLaiLuc: chan.ky === "ngay" ? ky.moLaiNgay : ky.moLaiThang });
      return { id: String(r.id), giuUsd, gia };
    } catch (e) {
      if (laLoiTran(e) || (loiThamSo && e === loiThamSo)) throw e;
      hong = true;
      const ma = (e as { code?: string }).code;
      // 42P01 thiếu bảng, 42703 thiếu cột: lược đồ trước 183.
      if (ma === "42P01" || ma === "42703") throw new LoiTranKhongDocDuoc("thieu-migration-183", "DB chưa áp migration 183");
      throw new LoiTranKhongDocDuoc("khong-noi-duoc-db", ma ?? (e as Error).name);
    } finally {
      c?.release(hong); // lỗi giữa chừng: bỏ hẳn kết nối, giao dịch dở lùi theo
    }
  }

  /** Thay mức giữ bằng tiền thật. Không ghi được thì mức giữ ở lại, kết quả của lời gọi vẫn trả. */
  async function chot(p: ThamSoGoi, g: { id: string; giuUsd: number; gia: GiaModel }, b: BaoLanGui): Promise<void> {
    const { usd, cach } = tinhTien(b, g.giuUsd, g.gia);
    try {
      await be.query("UPDATE ai_spend SET trang_thai = 'chot', chi_usd = $2, cach_tinh = $3, chot_luc = $4 WHERE id = $1 AND trang_thai = 'giu'", [g.id, usd, cach, bayGio()]);
    } catch (e) {
      log(`JOB WARN [tran-chung] chot-hong: ${p.viec} ${(e as { code?: string }).code ?? (e as Error).name} — giữ mức ${g.giuUsd.toFixed(6)} USD`);
    }
  }

  return {
    async goiCoTran(p, goi) {
      for (let lan = 0; ; lan++) {
        const g = await giuCho(p);
        const b: BaoLanGui = {};
        try {
          const kq = await goi({
            baoHttp: (ma, choMs) => { b.http = ma; b.choMs = choMs; },
            baoTien: (t) => { b.tien = t; },
            baoChuaGui: () => { b.chuaGui = true; },
            baoChuaNoi: () => { b.chuaNoi = true; },
          });
          await chot(p, g, b);
          return kq;
        } catch (e) {
          await chot(p, g, b);
          if (lan >= p.soLanGui || p.signal?.aborted || !guiLaiDuoc(b)) throw e;
          await cho(Math.min(CHO_TOI_DA_MS, b.choMs ?? 500 * 2 ** lan), p.signal);
          if (p.signal?.aborted) throw e;
        }
      }
    },
    dong: () => be.end(),
  };
}

const lopTheoUrl = new Map<string, LopTran>();
/** Sổ tiền ở AI_SPEND_DATABASE_URL, rồi DATABASE_URL, rồi DB máy thu mặc định; đọc lúc gọi. */
export const urlSoTien = (): string => process.env.AI_SPEND_DATABASE_URL || process.env.DATABASE_URL || "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
/** Xin tiền, gọi, chốt tiền. */
export function goiCoTran<T>(p: ThamSoGoi, goi: (lan: LanGui) => Promise<T>): Promise<T> {
  const url = urlSoTien();
  let lop = lopTheoUrl.get(url);
  if (!lop) lopTheoUrl.set(url, (lop = taoLopTran({ url })));
  return lop.goiCoTran(p, goi);
}
