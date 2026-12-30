// VHZ3-AC-2 — phiên mất thật thì kênh đứng yên ở «mất phiên», không thử mãi; phiên lưu còn dùng được thì kênh tự lên.
// Lời đòi viết cho bản ĐÃ VÁ. Nhóm «chong» là chín tình huống hai việc xảy ra cùng lúc trong Review Focus của kế hoạch, đếm riêng; nhóm «bang» ở bang.ts.
import { appendFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getZaloUserInfo } from "../../../extensions/zalouser/src/zalo-js.js";
import { cacO, chayO, tenO } from "./bang.js";
import { GIAY, moSan, PHUT, type San } from "./khung.js";
import { KetNoiGia, type Dang } from "./mang-gia.js";

vi.mock("../../infra/approval-handler-bootstrap.js", () => ({
  startChannelApprovalHandlerBootstrap: vi.fn(async () => async () => {}),
}));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] });
});
let san: San | null = null;
afterEach(async () => {
  const lech = san?.lechDong() ?? null;
  await san?.dong();
  san = null;
  vi.useRealTimers();
  if (process.env.HP_TRUOC !== "1" && !process.env.HP_PHA) {
    expect(lech, "VHZ3-AC-3 số dòng nhật ký khác số lượt hỏi hỏng").toBeNull();
  }
});

const TU_MO = "VHZ3-AC-2 mất phiên mà kênh vẫn tự mở lại";
const KHONG_LEN = "VHZ3-AC-2 phiên còn dùng được mà kênh không chạy";
const cho = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const song = (s: San) => s.trangThai().running === true && KetNoiGia.dangMo.length === 1;
const ghiSo = (ten: string, s: San, dangNhap: number) => {
  expect(s.may.goiNgoai, "VHZ3 khung: có lời gọi ra ngoài máy chủ giả").toEqual([]);
  if (process.env.HP_RA) {
    appendFileSync(process.env.HP_RA, `${JSON.stringify({ ten, soDangNhap: dangNhap, nhatKy: s.nhatKy })}\n`);
  }
};
async function dangSong(): Promise<San> {
  san = await moSan();
  const mo = san.mo();
  await cho(12 * PHUT);
  await mo;
  expect(song(san), "VHZ3 khung hỏng: kênh không sống trước khi gây lỗi").toBe(true);
  return san;
}
/** Theo dõi 180 phút: không lần nào kênh lên hay được mở, dừng ở «mất phiên». */
async function dungYen(s: San) {
  const mo = KetNoiGia.tongMo;
  const lan = s.nhatKy.filter((d) => d.includes("kênh ")).length;
  await cho(180 * PHUT);
  expect(KetNoiGia.tongMo - mo, TU_MO).toBe(0);
  expect(s.nhatKy.filter((d) => d.includes("kênh ")).length - lan, TU_MO).toBe(0);
  expect(s.trangThai(), TU_MO).toMatchObject({ running: false, linked: false });
}

describe("ca7", () => {
  const BA: [string, Dang][] = [
    ["1 từ chối, không có dữ liệu", "tu-choi-khong-data"],
    ["2 từ chối, dữ liệu rỗng", "tu-choi-data-rong"],
    ["3 kho đọc được, không có phiên", "kho-trong"],
  ];
  for (const [ten, dang] of BA) {
    it(ten, async () => {
      const s = await dangSong();
      const truoc = s.may.soDangNhap;
      s.may.dang = dang;
      KetNoiGia.dangMo[0]!.dong(1000, "");
      await cho(PHUT);
      await dungYen(s);
      ghiSo(ten, s, s.may.soDangNhap - truoc);
      // Quét QR: phiên mới vào kho, rồi gateway mở kênh.
      s.may.dang = null;
      s.ghiPhienMoi();
      const mo = s.mo();
      await cho(10 * GIAY);
      await mo;
      expect(song(s), KHONG_LEN).toBe(true);
    });
  }

  // Phiên có sẵn trong bộ nhớ, chưa có kết nối, rồi máy chủ bỏ phiên ấy. Vòng sức khoẻ bắt đầu sau 30 giây để đếm riêng lượt hỏi của bước mở kênh.
  const phienCu = async () => {
    san = await moSan({ sucKhoeSauMs: 30 * GIAY });
    await getZaloUserInfo(san.hoSo);
    expect(san.may.soDangNhap, "VHZ3 khung: chưa có phiên trong bộ nhớ").toBe(1);
    san.may.phienBo.add(1);
    return san;
  };
  it("4 phiên trong bộ nhớ bị bỏ, phiên lưu còn dùng được", async () => {
    const s = await phienCu();
    const mo = s.mo();
    await cho(20 * GIAY);
    await mo;
    expect(song(s), KHONG_LEN).toBe(true);
    expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
    await cho(30 * PHUT);
    expect(song(s), KHONG_LEN).toBe(true);
    ghiSo("4", s, s.may.soDangNhap - 1);
  });
  for (const [ten, saiO] of [["5a phiên lưu bị từ chối ở bước đăng nhập", "dang-nhap"], ["5b đăng nhập được, hỏi vẫn bị từ chối", "hoi"]] as const) {
    it(ten, async () => {
      const s = await phienCu();
      if (saiO === "hoi") {
        s.may.phienBo.add(2).add(3);
      } else {
        s.may.dang = "tu-choi-khong-data";
      }
      const mo = s.mo();
      await cho(20 * GIAY);
      await mo;
      expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
      expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 chưa kết luận mất phiên ngay trong lượt hỏi").toEqual(["not-linked"]);
      expect(s.trangThai(), TU_MO).toMatchObject({ running: false, linked: false });
      ghiSo(ten, s, s.may.soDangNhap - 1);
    });
  }
  it("6 kết nối đang sống, máy chủ từ chối phiên", async () => {
    const s = await dangSong();
    const truoc = s.may.soDangNhap;
    s.may.dang = "tu-choi-khong-data";
    await cho(3 * PHUT);
    expect(KetNoiGia.dangMo.length, "VHZ3-AC-2 phiên bị từ chối mà kết nối vẫn mở").toBe(0);
    await dungYen(s);
    ghiSo("6", s, s.may.soDangNhap - truoc);
  });
  it("7 bước một bị từ chối, bước hai hỏng rồi lành", async () => {
    const s = await dangSong();
    s.may.dang = "tu-choi-buoc-hai-hong";
    KetNoiGia.dangMo[0]!.dong(1006, "");
    const tu = s.cacLuotHoi.length;
    await cho(10 * PHUT);
    const giua = s.cacLuotHoi.slice(tu).map((l) => l.ketQua);
    expect(giua.length, "VHZ3 khung: không có lượt hỏi nào").toBeGreaterThan(5);
    expect(new Set(giua), "VHZ3-AC-2 bước hai hỏng mà đã kết luận mất phiên").toEqual(new Set(["unknown"]));
    s.may.dang = "tu-choi-khong-data";
    await cho(6 * PHUT);
    expect(s.cacLuotHoi.at(-1)?.ketQua, "VHZ3-AC-2 bước hai lành mà chưa kết luận mất phiên").toBe("not-linked");
    await dungYen(s);
  });
});

/** «Chưa hỏi được» ở bước mở kênh: gateway tự thử lại. Kênh phải tự lên, không ai bấm gì. */
async function lenLai(s: San) {
  let giay = 0;
  for (; giay < 600 && !song(s); giay += 5) {
    await cho(5 * GIAY);
  }
  expect(song(s), KHONG_LEN).toBe(true);
}

describe("chong", () => {
  it("quét QR trong lúc chưa hỏi được: phiên mới thắng", async () => {
    const s = await dangSong();
    s.may.dang = "503";
    KetNoiGia.dangMo[0]!.dong(1006, "");
    await cho(10 * PHUT);
    s.may.dang = null;
    s.ghiPhienMoi();
    const mo = s.mo();
    await cho(10 * GIAY);
    await mo;
    expect(song(s), KHONG_LEN).toBe(true);
  });
  it("hai lượt hỏi cùng lúc trên phiên đã bị bỏ: đăng nhập lại một lần", async () => {
    san = await moSan({ sucKhoeSauMs: 5 * PHUT });
    const s = san;
    await getZaloUserInfo(s.hoSo);
    s.may.phienBo.add(1);
    const hai = Promise.all([s.hoiPhien(), s.hoiPhien()]);
    await cho(30 * GIAY);
    expect(await hai, KHONG_LEN).toEqual(["linked", "linked"]);
    expect(s.may.soDangNhap - 1, "VHZ3-AC-2 hai lượt hỏi chồng nhau đăng nhập hai lần").toBe(1);
  });
  it("lượt hỏi vừa tự đăng nhập, xong muộn, không kết luận mất phiên khi kênh đã lên", async () => {
    san = await moSan({ sucKhoeSauMs: 5 * PHUT });
    const s = san;
    s.may.cham.set(1, 9 * GIAY);
    const cu = s.hoiPhien(); // bộ nhớ trống: lượt này đăng nhập phiên 1 rồi hỏi, câu trả lời về sau 9 giây
    await cho(500);
    expect(s.may.soDangNhap, "VHZ3 khung: lượt hỏi cũ chưa đăng nhập").toBe(1);
    s.may.cham.delete(1);
    s.may.phienBo.add(1);
    const mo = s.mo();
    await cho(5 * GIAY);
    await mo;
    expect(song(s), "VHZ3 khung: kênh chưa lên trước khi lượt hỏi cũ xong").toBe(true);
    await cho(10 * GIAY);
    expect(await cu, "VHZ3-AC-2 lượt hỏi cũ kết luận mất phiên khi kênh đã lên").not.toBe("not-linked");
    expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
    expect(song(s), KHONG_LEN).toBe(true);
  });
  // Lượt A tự đăng nhập phiên 1, câu trả lời về ở giây thứ 9 là «từ chối»; lúc ấy lượt B đã bỏ phiên 1 và còn đăng nhập phiên 2 tới giây thứ 10,5.
  for (const ai of ["lượt hỏi", "bước mở kênh"] as const) {
    it(`${ai} bị từ chối đúng lúc lượt khác còn đang đăng nhập lại`, async () => {
      san = await moSan({ sucKhoeSauMs: 5 * PHUT });
      const s = san;
      s.may.cham.set(1, 9 * GIAY);
      s.may.chamDangNhap.set(2, 10 * GIAY);
      const a = ai === "bước mở kênh" ? s.mo() : s.hoiPhien();
      await cho(500);
      expect(s.may.soDangNhap, "VHZ3 khung: lượt A chưa đăng nhập").toBe(1);
      s.may.cham.delete(1);
      s.may.phienBo.add(1);
      const b = s.hoiPhien();
      await cho(8 * GIAY);
      expect([s.may.soDangNhap, s.may.soTuChoiHoi, s.cacLuotHoi.length], "VHZ3 khung: lượt B chưa đang đăng nhập lại khi lượt A còn chờ").toEqual([2, 1, 0]);
      await cho(30 * GIAY);
      await a;
      expect(await b, KHONG_LEN).toBe("linked");
      expect(s.may.soTuChoiHoi, "VHZ3 khung: lượt A chưa bị từ chối").toBe(2);
      expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 kết luận mất phiên khi lượt khác còn đang đăng nhập lại").toEqual(["linked", "linked"]);
      expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
      if (ai === "bước mở kênh") {
        expect(song(s), KHONG_LEN).toBe(true);
      }
    });
  }
  // Phiên 1 trong bộ nhớ đã bị bỏ. Lượt A bỏ nó, đăng nhập phiên 2 rồi hỏi lần hai, câu trả lời về ở giây thứ 9 là «từ chối»; lúc ấy lượt B đã bỏ phiên 2
  // và đã lên phiên 3, hay còn đăng nhập phiên 3 tới giây thứ 10,5. A hết vòng, nhưng phiên bị từ chối không còn là phiên hiện tại.
  for (const ai of ["lượt hỏi", "bước mở kênh"] as const) {
    for (const luotB of ["đã lên phiên mới", "còn đang đăng nhập"] as const) {
      it(`${ai} ở lần hỏi thứ hai bị từ chối lúc lượt khác ${luotB}`, async () => {
        san = await moSan({ sucKhoeSauMs: 5 * PHUT });
        const s = san;
        await getZaloUserInfo(s.hoSo);
        s.may.phienBo.add(1);
        s.may.cham.set(2, 9 * GIAY);
        if (luotB === "còn đang đăng nhập") {
          s.may.chamDangNhap.set(3, 10 * GIAY);
        }
        const a = ai === "bước mở kênh" ? s.mo() : s.hoiPhien();
        await cho(500);
        expect([s.may.soDangNhap, s.may.soTuChoiHoi], "VHZ3 khung: lượt A chưa ở lần hỏi thứ hai").toEqual([2, 1]);
        s.may.cham.delete(2);
        s.may.phienBo.add(2);
        const b = s.hoiPhien();
        await cho(8 * GIAY);
        expect([s.may.soDangNhap, s.may.soTuChoiHoi, s.cacLuotHoi.length], "VHZ3 khung: lượt B chưa thay phiên khi lượt A còn chờ").toEqual([3, 2, luotB === "đã lên phiên mới" ? 1 : 0]);
        await cho(30 * GIAY);
        await a;
        expect(await b, KHONG_LEN).toBe("linked");
        expect(s.may.soTuChoiHoi, "VHZ3 khung: lượt A chưa bị từ chối ở lần hỏi thứ hai").toBe(3);
        expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 kết luận mất phiên khi phiên đã được lượt khác thay").not.toContain("not-linked");
        expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(2);
        if (ai === "bước mở kênh") {
          await lenLai(s);
        }
      });
    }
  }
  // Hai cách khác để hết vòng mà phiên bị từ chối không nói lên gì về phiên lưu.
  for (const ai of ["lượt hỏi", "bước mở kênh"] as const) {
    it(`${ai} bị từ chối sau khi lượt khác bỏ phiên rồi đăng nhập lại hỏng vì mạng`, async () => {
      san = await moSan({ sucKhoeSauMs: 5 * PHUT });
      const s = san;
      s.may.cham.set(1, 9 * GIAY);
      const a = ai === "bước mở kênh" ? s.mo() : s.hoiPhien();
      await cho(500);
      s.may.cham.delete(1);
      s.may.phienBo.add(1);
      s.may.dang = "buoc-hai";
      const b = s.hoiPhien();
      await cho(2 * GIAY);
      expect([await b, s.may.soDangNhap, s.may.soTuChoiHoi], "VHZ3 khung: lượt B chưa bỏ phiên rồi hỏng ở bước đăng nhập").toEqual(["unknown", 2, 1]);
      s.may.dang = null;
      await cho(30 * GIAY);
      await a;
      expect(s.may.soTuChoiHoi, "VHZ3 khung: lượt A chưa bị từ chối").toBe(2);
      expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 kết luận mất phiên khi phiên đã được lượt khác thay").not.toContain("not-linked");
      if (ai === "bước mở kênh") {
        await lenLai(s);
      }
    });
    it(`${ai} chưa tự đăng nhập mà gặp hai phiên bị từ chối liền nhau`, async () => {
      san = await moSan({ sucKhoeSauMs: 5 * PHUT });
      const s = san;
      await getZaloUserInfo(s.hoSo);
      s.may.cham.set(1, 9 * GIAY);
      const a = ai === "bước mở kênh" ? s.mo() : s.hoiPhien();
      await cho(500);
      s.may.cham.delete(1);
      s.may.phienBo.add(1);
      const b = s.hoiPhien();
      await cho(2 * GIAY);
      expect([await b, s.may.soDangNhap, s.may.soTuChoiHoi], "VHZ3 khung: lượt B chưa lên phiên 2").toEqual(["linked", 2, 1]);
      s.may.phienBo.add(2);
      await cho(30 * GIAY);
      await a;
      expect(s.may.soTuChoiHoi, "VHZ3 khung: lượt A chưa bị từ chối hai lần").toBe(3);
      expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 kết luận mất phiên khi chưa thử phiên lưu").not.toContain("not-linked");
      if (ai === "bước mở kênh") {
        await lenLai(s);
      }
    });
  }
  // Nút quét QR ở Ops chạy lệnh đăng nhập ở TIẾN TRÌNH KHÁC: phiên mới chỉ vào kho, rồi lệnh ấy gọi mở kênh. Bộ nhớ gateway không biết gì, nên bước mở
  // kênh nhập chung vào lần đăng nhập bằng phiên cũ mà lượt A đang chờ và bị từ chối theo. Lời từ chối ấy nói về phiên cũ, không phải phiên đang ở kho.
  // Khi A cũng là bước mở kênh thì gateway cho lần mở thứ hai chờ A xong rồi mới hỏi.
  for (const ai of ["lượt hỏi", "bước mở kênh"] as const) {
    it(`quét QR ở tiến trình khác rồi mở kênh, lúc ${ai} còn đăng nhập bằng phiên cũ`, async () => {
      san = await moSan({ sucKhoeSauMs: 5 * PHUT });
      const s = san;
      s.may.chiNhanCookie = "phien-cu-da-chet";
      s.may.chamDangNhap.set(1, 9 * GIAY);
      const a = ai === "bước mở kênh" ? s.mo() : s.hoiPhien();
      await cho(500);
      expect([s.may.soDangNhap, s.cacLuotHoi.length], "VHZ3 khung: lượt A chưa đang đăng nhập").toEqual([1, 0]);
      s.ghiPhienMoi();
      const mo = s.mo();
      await cho(5 * GIAY);
      expect([s.may.soDangNhap, s.cacLuotHoi.length], "VHZ3 khung: bước mở kênh không nhập chung lần đăng nhập của lượt A").toEqual([1, 0]);
      await cho(10 * GIAY);
      await a;
      await mo;
      expect(s.cacLuotHoi.map((l) => l.ketQua), "VHZ3-AC-2 kết luận mất phiên khi kho đã có phiên mới").not.toContain("not-linked");
      expect(song(s), KHONG_LEN).toBe(true);
      expect(s.may.soDangNhap - 1, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
    });
  }
  it("phiên lưu chết thật, hai lượt hỏi chung một lần đăng nhập: cả hai mất phiên, không đăng nhập thêm", async () => {
    san = await moSan({ sucKhoeSauMs: 5 * PHUT });
    const s = san;
    s.may.dang = "tu-choi-khong-data";
    s.may.chamDangNhap.set(1, 5 * GIAY);
    const a = s.hoiPhien();
    await cho(500);
    const b = s.hoiPhien();
    await cho(10 * GIAY);
    expect(await Promise.all([a, b]), "VHZ3-AC-2 phiên chết thật mà chưa kết luận mất phiên").toEqual(["not-linked", "not-linked"]);
    expect(s.may.soDangNhap, "VHZ3-AC-2 hai lượt hỏi chồng nhau đăng nhập hai lần").toBe(1);
  });
  for (const ket of ["bi-tu-choi", "qua-gio"] as const) {
    it(`lượt hỏi cũ xong muộn (${ket}) không tắt kết nối vừa lên`, async () => {
      const s = await dangSong();
      const phienCuoi = s.may.soDangNhap;
      s.may.cham.set(phienCuoi, ket === "qua-gio" ? 60 * GIAY : 9 * GIAY);
      if (ket === "bi-tu-choi") {
        s.may.phienBo.add(phienCuoi);
      }
      const cu = s.hoiPhien();
      await cho(100);
      KetNoiGia.dangMo[0]!.dong(1006, "");
      await cho(7 * GIAY);
      expect(song(s), "VHZ3 khung: kênh chưa lên lại trước khi lượt hỏi cũ xong").toBe(true);
      const dong = s.soLanDong;
      await cho(20 * PHUT);
      expect(await cu, "VHZ3-AC-2 lượt hỏi cũ kết luận mất phiên khi kênh đã lên").not.toBe("not-linked");
      expect(s.may.soDangNhap - phienCuoi, "VHZ3-AC-2 số lần đăng nhập lại").toBe(1);
      expect(s.soLanDong - dong, "VHZ3-AC-2 lượt hỏi cũ tắt kết nối vừa lên").toBe(0);
      expect(song(s), KHONG_LEN).toBe(true);
    });
  }
});

describe("bang", () => {
  for (const o of cacO) {
    it(tenO(o), async () => await chayO(o, (s) => void (san = s)));
  }
});
