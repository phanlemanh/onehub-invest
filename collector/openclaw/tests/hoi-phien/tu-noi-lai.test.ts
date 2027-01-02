// VHZ3-AC-1 — mạng, máy chủ hay kho phiên lỗi không được giữ kênh chết, cũng không được tắt kết nối đang sống.
// Lời đòi viết cho bản ĐÃ VÁ. Bản trước vòng phải đỏ ở mọi ca, đúng câu ghim; chay.sh đếm cả hai chiều.
import { appendFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chayCa, GIAY, PHUT, type Ca, type KetQua } from "./khung.js";
import type { Dang } from "./mang-gia.js";

vi.mock("../../infra/approval-handler-bootstrap.js", () => ({
  startChannelApprovalHandlerBootstrap: vi.fn(async () => async () => {}),
}));
beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
  });
});
afterEach(() => {
  vi.useRealTimers();
});

const CAU_CHET = "VHZ3-AC-1 kênh nằm chết sau khi hết lỗi";
const CAU_TAT = "VHZ3-AC-1 lỗi 20 giây làm tắt kết nối đang sống";
const CAU_OAN = "VHZ3-AC-1 lỗi tạm mà kết luận mất phiên";
const BAY: Dang[] = ["mang", "treo", "503", "429", "html", "buoc-hai", "kho-loi"];
const NAM = BAY.slice(0, 5);

async function do_(ten: string, ca: Ca): Promise<KetQua> {
  const kq = await chayCa(ca);
  if (process.env.HP_RA) {
    appendFileSync(process.env.HP_RA, `${JSON.stringify({ ten, ...kq })}\n`);
  }
  expect(kq.goiNgoai, "VHZ3 khung: có lời gọi ra ngoài máy chủ giả").toEqual([]);
  return kq;
}
const CAU_DONG = "VHZ3-AC-3 số dòng nhật ký khác số lượt hỏi hỏng";
const doiSong = (kq: KetQua) => {
  const lau = `${CAU_CHET} (${kq.lenLaiMs === null ? "60 phút vẫn chưa lên" : `${(kq.lenLaiMs / PHUT).toFixed(1)} phút`})`;
  expect(kq.lenLaiMs !== null && kq.lenLaiMs <= 15 * PHUT, lau).toBe(true);
  if (!process.env.HP_PHA) {
    expect(kq.lechDong, CAU_DONG).toBeNull();
  }
};

describe("doi-chung", () => {
  it("phiên còn, kết nối đóng", async () => {
    const kq = await do_("doi-chung", { dang: null, luc: "vua-dong", loiMs: 0, sauMs: 20 * PHUT });
    expect(kq.lenLaiMs, "VHZ3 khung: phiên còn mà không nối lại trong 10 giây").toBeLessThanOrEqual(10 * GIAY);
    expect(kq.soLanDong).toBe(1);
  });
  it("phiên còn, kênh khoẻ 60 phút", async () => {
    const kq = await do_("khoe", { dang: null, luc: "dang-song", loiMs: 60 * PHUT, sauMs: PHUT });
    doiSong(kq);
    expect(kq.soLanDong).toBe(0);
    expect(new Set(kq.hoiLucLoi)).toEqual(new Set(["linked"]));
  });
});

describe("ca33", () => {
  for (const dang of BAY) {
    for (const luc of ["vua-dong", "vua-khoi-dong"] as const) {
      for (const phut of [2, 180]) {
        const ten = `${dang} · ${luc} · ${phut} phút`;
        it(ten, async () => doiSong(await do_(ten, { dang, luc, loiMs: phut * PHUT, sauMs: 60 * PHUT })));
      }
    }
  }
  for (const dang of NAM) {
    const ten = `${dang} · đang sống · 20 giây`;
    it(ten, async () => {
      const kq = await do_(ten, { dang, luc: "dang-song", loiMs: 20 * GIAY, sauMs: 60 * PHUT });
      // Bản trước vòng vừa tắt kết nối vừa để kênh chết; đòi vế chết trước để cả 33 ca cùng một câu ghim.
      doiSong(kq);
      expect(kq.soLanDong, CAU_TAT).toBe(0);
      expect(new Set(kq.hoiLucLoi.filter((k) => k !== "linked")), CAU_OAN).toEqual(new Set(["unknown"]));
    });
  }
});

// Hỏng ở chỗ khác bước đăng nhập đầu: đăng nhập được mà hỏi tài khoản hỏng; bước hai hỏng bằng đúng lớp lỗi của «từ chối»; kho lỗi ở lần đọc sau.
describe("hong-giua", () => {
  for (const dang of ["hoi-mang", "hoi-treo", "hoi-503", "buoc-hai-503", "buoc-hai-rong", "kho-loi-lan-hai"] as const) {
    for (const luc of ["vua-dong", "vua-khoi-dong"] as const) {
      const ten = `${dang} · ${luc} · 2 phút`;
      it(ten, async () => {
        const kq = await do_(ten, { dang, luc, loiMs: 2 * PHUT, sauMs: 60 * PHUT });
        doiSong(kq);
        expect(kq.hoiLucLoi, CAU_OAN).not.toContain("not-linked");
      });
    }
  }
});

// Lỗi rơi vào lượt hỏi trong lúc kết nối đang sống, ngoài năm dạng của ca33: kho phiên bận một nhịp, bước hỏi tài khoản hỏng.
// «buoc-hai» không có ô này: phiên đang nằm trong bộ nhớ nên lượt hỏi không đi qua bước đăng nhập.
describe("song-them", () => {
  for (const dang of ["kho-loi", "hoi-mang", "hoi-treo", "hoi-503"] as const) {
    const ten = `${dang} · đang sống · 20 giây`;
    it(ten, async () => {
      const kq = await do_(ten, { dang, luc: "dang-song", loiMs: 20 * GIAY, sauMs: 60 * PHUT });
      doiSong(kq);
      expect(kq.soLanDong, CAU_TAT).toBe(0);
      expect(new Set(kq.hoiLucLoi.filter((k) => k !== "linked")), CAU_OAN).toEqual(new Set(["unknown"]));
    });
  }
});

// Hai lần đứt thật ngày 29/12/2026 (evidence/ca-may-that-2912.md, ca-may-that-2912-toi.md).
describe("ca-that", () => {
  const dauMayThat = (kq: KetQua) => {
    // Chỉ đòi khi đo bản trước vòng: khung phải chết đúng như máy thật thì phép đo mới nói về cùng một lỗi.
    if (process.env.HP_TRUOC === "1") {
      expect(kq.cuoi, "VHZ3 khung: dấu lúc chết khác máy thật").toEqual({
        running: false,
        linked: false,
        restartPending: false,
        reconnectAttempts: 1,
      });
    }
  };
  it("07:03 · mã 1006, mạng hỏng 266 phút", async () => {
    const kq = await do_("07:03", { dang: "mang", luc: "vua-dong", maDong: 1006, loiMs: 266 * PHUT, sauMs: 60 * PHUT });
    dauMayThat(kq);
    doiSong(kq);
  });
  for (const dang of NAM) {
    it(`18:13 · máy chủ đóng mã 1000, ${dang} 20 giây`, async () => {
      const kq = await do_(`18:13 máy chủ đóng · ${dang}`, { dang, luc: "vua-dong", maDong: 1000, loiMs: 20 * GIAY, sauMs: 60 * PHUT });
      dauMayThat(kq);
      doiSong(kq);
    });
  }
  it("18:13 · máy chủ chậm 30 giây, không ai đóng", async () => {
    const kq = await do_("18:13 plugin tự tắt", { dang: "treo", luc: "dang-song", loiMs: 30 * GIAY, sauMs: 60 * PHUT });
    dauMayThat(kq);
    if (process.env.HP_TRUOC === "1") {
      expect(kq.nhatKy.join("\n"), "VHZ3 khung: dòng đóng khác máy thật").toContain("Zalo listener closed (1000): no reason");
    }
    doiSong(kq);
    expect(kq.soLanDong, CAU_TAT).toBe(0);
  });
});
