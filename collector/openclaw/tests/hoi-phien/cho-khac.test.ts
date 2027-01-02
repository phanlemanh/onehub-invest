// VHZ3-AC-4 — năm chỗ khác đang hỏi phiên (nhắn người đã ghép, công cụ của agent, mở quét QR, chờ quét QR, bước cài đặt) trả lời y như bản
// trước vòng ở cả bốn trạng thái. dem.mjs so từng giá trị giữa hai bản; tệp này đòi riêng luật an toàn: chưa chắc còn phiên thì không gửi.
// «Gửi» ở đây chỉ tới máy chủ giả: đường gửi nằm ngoài danh sách của nó nên bị chặn và được đếm.
import { appendFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { zalouserPairingTextAdapter } from "../../../extensions/zalouser/src/channel.adapters.js";
import { zalouserSetupWizard } from "../../../extensions/zalouser/src/setup-surface.js";
import { createZalouserTool } from "../../../extensions/zalouser/src/tool.js";
import { getZaloUserInfo, startZaloQrLogin, waitForZaloQrLogin } from "../../../extensions/zalouser/src/zalo-js.js";
import { GIAY, moSan, PHUT, type San } from "./khung.js";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] });
});
let san: San | null = null;
afterEach(async () => {
  await san?.dong();
  san = null;
  vi.useRealTimers();
});

const cfgCua = (s: San) => ({ channels: { zalouser: { enabled: true, profile: s.hoSo } } }) as never;
const CHO: Record<string, (s: San) => Promise<unknown>> = {
  "nhan-nguoi-da-ghep": (s) => zalouserPairingTextAdapter.notify({ cfg: cfgCua(s), id: "nguoi-gia", message: "thu", accountId: "default" } as never),
  "cong-cu-agent": (s) => createZalouserTool().execute("vhz3", { action: "status", profile: s.hoSo } as never),
  "mo-quet-qr": (s) => startZaloQrLogin({ profile: s.hoSo, timeoutMs: 5 * GIAY }),
  "cho-quet-qr": (s) => waitForZaloQrLogin({ profile: s.hoSo, timeoutMs: 5 * GIAY }),
  "buoc-cai-dat": (s) => Promise.resolve(zalouserSetupWizard.status!.resolveConfigured({ cfg: cfgCua(s), accountId: "default" } as never)),
};
const TRANG_THAI: Record<string, (s: San) => Promise<void>> = {
  "còn phiên": async () => {},
  "mất phiên": async (s) => void (s.may.dang = "tu-choi-khong-data"),
  // Phiên vẫn nằm trong bộ nhớ, máy chủ trả 503: nếu ai coi đây là còn phiên thì lời gửi đi thật (tới máy chủ giả).
  "chưa hỏi được": async (s) => {
    await getZaloUserInfo(s.hoSo);
    s.may.dang = "503";
  },
  "phiên trong bộ nhớ bị từ chối, phiên lưu còn dùng được": async (s) => {
    await getZaloUserInfo(s.hoSo);
    s.may.phienBo.add(1);
  },
};

describe("ca20", () => {
  for (const [cho, goi] of Object.entries(CHO)) {
    for (const [tt, dat] of Object.entries(TRANG_THAI)) {
      const ten = `${cho} · ${tt}`;
      it(ten, async () => {
        const s = (san = await moSan({ chiPlugin: true }));
        await dat(s);
        const xong = goi(s).then(
          (v) => ({ tra: v ?? null }),
          (e: unknown) => ({ nem: e instanceof Error ? e.message : String(e) }),
        );
        await vi.advanceTimersByTimeAsync(2 * PHUT);
        const kq = await xong;
        const guiDi = s.may.goiNgoai.filter((u) => /\/api\/(message|group)\//.test(u)).length;
        if (process.env.HP_RA) {
          appendFileSync(process.env.HP_RA, `${JSON.stringify({ ten, kq: JSON.parse(JSON.stringify(kq).replaceAll(s.hoSo, "<hồ sơ>")), guiDi, goiNgoai: s.may.goiNgoai, soDangNhap: s.may.soDangNhap })}\n`);
        }
        if (cho === "nhan-nguoi-da-ghep") {
          if (tt === "còn phiên") {
            expect(guiDi, "VHZ3 khung: còn phiên mà không thấy lời gửi nào, phép đếm mù").toBeGreaterThan(0);
          } else {
            const cau = tt === "chưa hỏi được" ? "VHZ3-AC-4 chưa hỏi được mà vẫn đi gửi" : `VHZ3-AC-4 ${tt} mà vẫn đi gửi`;
            expect(guiDi, cau).toBe(0);
            expect(kq, cau).toEqual({ nem: "Zalouser not authenticated" });
          }
        }
      });
    }
  }
});
