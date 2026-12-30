// VHZ3-AC-3 — lần nào hỏi phiên hỏng cũng để lại đúng một dòng có giờ và loại lỗi trong luồng mà launchd ghi thành gateway.log;
// dòng ấy không chở dữ liệu phiên và không chứa chữ nào bộ canh hay nhịp 15 phút đang dò.
import { stripVTControlCharacters } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { moSan, PHUT, type San } from "./khung.js";
import { GAI, KetNoiGia, type Dang } from "./mang-gia.js";

vi.mock("../../infra/approval-handler-bootstrap.js", () => ({
  startChannelApprovalHandlerBootstrap: vi.fn(async () => async () => {}),
}));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] });
});
let san: San | null = null;
afterEach(async () => {
  await san?.dong();
  san = null;
  vi.useRealTimers();
});

const IM = "VHZ3-AC-3 bỏ qua kênh mà im lặng";
const LO = "VHZ3-AC-3 lộ dữ liệu phiên";
// Loại lỗi đúng của từng dạng; hai dạng nhận nhiều loại vì thư viện gói lỗi ấy khác nhau theo bước hỏng.
const MUOI: [Dang, "unknown" | "not-linked", RegExp][] = [
  ["mang", "unknown", /^mang$/],
  ["treo", "unknown", /^qua-gio$/],
  ["503", "unknown", /^may-chu$/],
  ["429", "unknown", /^may-chu$/],
  ["html", "unknown", /^(may-chu|mang)$/],
  ["buoc-hai", "unknown", /^mang$/],
  ["kho-loi", "unknown", /^kho-loi$/],
  ["tu-choi-khong-data", "not-linked", /^tu-choi$/],
  ["tu-choi-data-rong", "not-linked", /^tu-choi$/],
  ["kho-trong", "not-linked", /^kho-trong$/],
];
const DONG = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}[+-]\d\d:\d\d) .*phiên S03: (mất phiên|chưa hỏi được phiên), loại ([a-z-]+)$/;
const chuDo = (JSON.parse(process.env.HP_CHU ?? "[]") as string[]).map((c) => new RegExp(c, "i"));
// Dòng hẹn nối lại của chính gateway có từ trước vòng, và là dòng bộ canh cần thấy: không tính.
const cuaGateway = /\[default\] auto-restart attempt \d+\/\d+ in \d+s/;
const trungChu = (ra: string[], c: RegExp) => ra.filter((d) => /zalouser|S03/i.test(d) && !cuaGateway.test(d) && c.test(d));
/** Một chữ khớp mẫu: nhánh đầu của mẫu, thay các ký hiệu bằng chữ thật. */
const mauChu = (c: string) => c.split("|")[0]!.replace(/^\^/, "").replace(/\[0-9\]\+/g, "5").replace(/\[a-z\]\+/g, "a").replace(/-\?/g, "-").replace(/\\(.)/g, "$1");
/** Đối chứng dương của phép lọc: cấy một dòng của plugin mang đúng chữ ấy thì phải thấy. Trả các chữ mà phép lọc không thấy. */
const locMu = () => chuDo.filter((c) => trungChu([`${mauChu(c.source)} · [zalouser] phiên S03`], c).length !== 1).map((c) => c.source);

describe("muoi-dang", () => {
  for (const [dang, ketQua, loai] of MUOI) {
    it(dang, async () => {
      expect(chuDo.length, "VHZ3 khung: chưa có danh sách chữ bộ canh dò").toBeGreaterThan(5);
      expect(locMu(), "VHZ3 khung: phép lọc không thấy dòng cấy mang chữ bộ canh dò").toEqual([]);
      san = await moSan();
      const mo = san.mo();
      await vi.advanceTimersByTimeAsync(12 * PHUT);
      await mo;
      expect(KetNoiGia.dangMo.length, "VHZ3 khung hỏng: kênh không sống trước khi gây lỗi").toBe(1);
      expect(san.cacLuotHoi.length).toBeGreaterThan(10);
      expect(san.luongRa().filter((d) => d.includes("phiên S03")), "VHZ3-AC-3 còn phiên mà vẫn ghi dòng").toEqual([]);
      const tu = san.cacLuotHoi.length;
      san.may.dang = dang;
      KetNoiGia.dangMo[0]!.dong(1006, "");
      await vi.advanceTimersByTimeAsync(30 * PHUT);

      const hoi = san.cacLuotHoi.slice(tu);
      const ra = san.luongRa().map((d) => stripVTControlCharacters(d));
      expect(hoi.length, "VHZ3 khung: quá ít lượt hỏi").toBeGreaterThan(20);
      // Dữ liệu phiên: soi TRỌN luồng ra, không chỉ dòng của mình.
      for (const [ten, gia] of Object.entries(GAI)) {
        expect(ra.some((d) => d.includes(gia)), `${LO}: ${ten}`).toBe(false);
      }
      const cua = ra.filter((d) => d.includes("phiên S03"));
      expect(cua.length, `${IM}: ${hoi.length} lượt hỏi hỏng, ${cua.length} dòng`).toBe(hoi.length);
      const doc = cua.map((d) => DONG.exec(d));
      expect(doc.every(Boolean), `VHZ3-AC-3 dòng sai khuôn: ${cua[doc.findIndex((m) => !m)]}`).toBe(true);
      const conLai = doc.map((m) => ({ giay: Math.floor(Date.parse(m![1]!) / 1000), cau: m![2], loai: m![3]! }));
      for (const h of hoi) {
        expect(h.ketQua, "VHZ3-AC-3 kết quả hỏi khác dạng lỗi").toBe(ketQua);
        const i = conLai.findIndex((c) => c.giay === Math.floor(h.luc / 1000));
        expect(i, `${IM}: lượt hỏi không có dòng cùng giây`).toBeGreaterThanOrEqual(0);
        const [c] = conLai.splice(i, 1);
        expect(c!.cau).toBe(ketQua === "unknown" ? "chưa hỏi được phiên" : "mất phiên");
        expect(c!.loai, "VHZ3-AC-3 loại lỗi không đúng").toMatch(loai);
      }
      // Mọi dòng của plugin, không chỉ dòng mang khuôn: dòng phụ trùng chữ thì bộ canh cũng hiểu nhầm.
      for (const c of chuDo) {
        expect(trungChu(ra, c).slice(0, 2), `VHZ3-AC-3 dòng mới trùng chữ bộ canh dò: ${c.source}`).toEqual([]);
      }
    });
  }
});
