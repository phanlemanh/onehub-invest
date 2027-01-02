// mang-gia.ts (VHZ3) — máy chủ kênh GIẢ cho thư viện kênh THẬT: thay fetch và WebSocket, không lời gọi nào ra ngoài.
// Tệp này chỉ chạy trong bản dựng tạm (dung.sh chép vào src/gateway/hoi-phien/), không chạy trong kho này.
import { createCipheriv, createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export type Dang =
  | "mang" // rớt mạng: fetch ném lỗi
  | "treo" // không trả lời
  | "503"
  | "429"
  | "html" // trang HTML chen ngang
  | "buoc-hai" // bước một của đăng nhập được, bước hai rớt mạng
  | "buoc-hai-503" // như trên, bước hai trả 503: thư viện ném đúng lớp lỗi của «từ chối»
  | "buoc-hai-rong" // như trên, bước hai trả dữ liệu rỗng
  | "hoi-mang" // đăng nhập được, chỉ bước hỏi tài khoản rớt mạng
  | "hoi-treo"
  | "hoi-503"
  | "kho-loi" // kho phiên đọc lỗi
  | "kho-loi-lan-hai" // lần đọc đầu của lượt hỏi được, lần đọc trong bước đăng nhập lỗi
  | "tu-choi-khong-data"
  | "tu-choi-data-rong"
  | "tu-choi-buoc-hai-hong" // bước một bị từ chối mà bước hai hỏng: chưa kết luận được
  | "kho-trong";

/** Dữ liệu gài sẵn trong phiên giả và trong MỌI câu lỗi giả: không chữ nào được ra nhật ký (E3). */
export const GAI = {
  cookie: "gai-cookie-7f3a91",
  maMay: "gai-ma-may-c402d8",
  ten: "gai-ten-tai-khoan-55be",
  uid: "gai-uid-90317",
  hoSo: "gai-ho-so",
  khoa: "Z2FpLWtob2EtZ2lhLTE2IQ==",
};
export const CAU_LO = `cookie=${GAI.cookie} imei=${GAI.maMay} ten=${GAI.ten} uid=${GAI.uid} khoa=${GAI.khoa}`;

// Khoá phiên giả, đúng khuôn base64 16 byte; không phải khoá của ai.
const KHOA_PHIEN = GAI.khoa;
const IV = Buffer.alloc(16);
// Tên dịch vụ mà thư viện đọc lúc dựng phiên (zca-js 2.2.0).
const DICH_VU =
  "aext alias auto_reply catalog chat conversation file friend friend_board group group_board group_poll label profile quick_message reaction sticker zimsg".split(" ");
const traLoi = (body: unknown, status = 200, statusText = "OK") => ({
  ok: status >= 200 && status < 300,
  status,
  statusText,
  headers: new Headers(),
  json: async () => {
    if (typeof body === "string") {
      throw new SyntaxError(`Unexpected token '<', "<html>${CAU_LO}" is not valid JSON`);
    }
    return body;
  },
  text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
});
const maHoa = (khoa: Buffer, body: unknown) => {
  const c = createCipheriv(khoa.length === 32 ? "aes-256-cbc" : "aes-128-cbc", khoa, IV);
  return encodeURIComponent(Buffer.concat([c.update(JSON.stringify(body)), c.final()]).toString("base64"));
};
// Khoá của lượt đăng nhập, tính như máy chủ thật từ hai tham số trên đường dẫn.
const khoaDangNhap = (url: URL) => {
  const chan = (s: string) => [...s].filter((_, i) => i % 2 === 0);
  const le = (s: string) => [...s].filter((_, i) => i % 2 === 1);
  const zcid = url.searchParams.get("zcid") ?? "";
  const n = createHash("md5").update(url.searchParams.get("zcid_ext") ?? "").digest("hex").toUpperCase();
  return Buffer.from(
    chan(n).slice(0, 8).join("") + chan(zcid).slice(0, 12).join("") + le(zcid).reverse().slice(0, 12).join(""),
  );
};

export class MayChuGia {
  dang: Dang | null = null;
  /** Số thứ tự các lần đăng nhập mà máy chủ đã bỏ: hỏi tài khoản bằng phiên ấy thì nhận mã lỗi. */
  phienBo = new Set<number>();
  /** Phiên nào trả lời chậm, và chậm bao lâu (ca hai lượt hỏi chồng nhau). */
  cham = new Map<number, number>();
  /** Lần đăng nhập nào trả lời chậm, và chậm bao lâu (lượt khác còn đang đăng nhập lại). */
  chamDangNhap = new Map<number, number>();
  /** Lần đọc kho kế tiếp chậm bao lâu; giá trị là của lúc bắt đầu đọc. */
  chamKho = 0;
  soDangNhap = 0;
  /** Lần đăng nhập đang chờ trả lời, và lần hỏng ở bước hai vì mạng: dấu vết để bảng biết việc xen vào có xảy ra thật hay không. */
  dangChoDangNhap = 0;
  soHongBuocHai = 0;
  /** Lượt hỏi tài khoản bị trả mã lỗi. */
  soTuChoiHoi = 0;
  goiNgoai: string[] = [];
  /** Sau khi quét QR: máy chủ chỉ nhận phiên mang cookie này; phiên cũ bị từ chối ở mọi bước. */
  chiNhanCookie: string | null = null;
  private phienDung = new Set<number>();

  readonly fetch = async (dauVao: unknown, dau?: { headers?: Record<string, string> }): Promise<unknown> => {
    const url = new URL(dauVao instanceof Request ? dauVao.url : String(dauVao));
    const duong = url.pathname.split("/").pop() ?? "";
    const buoc =
      duong === "getLoginInfo" ? "mot" : duong === "getServerInfo" ? "hai" : duong === "me-v2" ? "hoi" : url.host === "registry.npmjs.org" ? "npm" : null;
    if (!buoc) {
      this.goiNgoai.push(url.host + url.pathname);
      throw new Error("VHZ3 mạng giả: lời gọi ngoài danh sách");
    }
    if (buoc === "mot") {
      this.soDangNhap += 1;
    }
    const lan = this.soDangNhap; // lần đăng nhập của CHÍNH lời gọi này, dù trả lời muộn hơn lần sau
    const chamVao = buoc === "mot" ? this.chamDangNhap.get(lan) : undefined;
    if (chamVao) {
      this.dangChoDangNhap += 1;
      await new Promise((r) => setTimeout(r, chamVao));
      this.dangChoDangNhap -= 1;
    }
    switch (this.dang) {
      case "mang":
        throw new TypeError(`fetch failed ${CAU_LO}`, { cause: { code: "ENOTFOUND" } });
      case "treo":
        // Kho gói ngoài vẫn trả lời, để lượt hỏi tới được bước đăng nhập và phép đếm đăng nhập có nghĩa.
        if (buoc !== "npm") {
          return await new Promise(() => {});
        }
        break;
      case "503":
        return traLoi("", 503, `Service Unavailable ${CAU_LO}`);
      case "429":
        return traLoi("", 429, `Too Many Requests ${CAU_LO}`);
      case "html":
        return traLoi("<html>");
      case "buoc-hai":
      case "tu-choi-buoc-hai-hong":
        // Phiên trong bộ nhớ không còn (kết nối đóng là plugin bỏ phiên), nên lượt hỏi nào cũng đi qua bước hai.
        if (buoc === "hai") {
          this.soHongBuocHai += 1;
          throw new TypeError(`fetch failed ${CAU_LO}`, { cause: { code: "ECONNRESET" } });
        }
        break;
      case "buoc-hai-503":
        if (buoc === "hai") {
          return traLoi("", 503, `Service Unavailable ${CAU_LO}`);
        }
        break;
      case "buoc-hai-rong":
        if (buoc === "hai") {
          return traLoi({ error_code: -1, error_message: `may chu ban ${CAU_LO}`, data: null });
        }
        break;
      case "hoi-mang":
        if (buoc === "hoi") {
          throw new TypeError(`fetch failed ${CAU_LO}`, { cause: { code: "ECONNRESET" } });
        }
        break;
      case "hoi-treo":
        if (buoc === "hoi") {
          return await new Promise(() => {});
        }
        break;
      case "hoi-503":
        if (buoc === "hoi") {
          return traLoi("", 503, `Service Unavailable ${CAU_LO}`);
        }
        break;
      default:
        break;
    }
    if (buoc === "npm") {
      return traLoi({ "dist-tags": { latest: "2.2.0" } });
    }
    if (buoc === "mot") {
      const dungCookie = this.chiNhanCookie === null || (dau?.headers?.Cookie ?? "").includes(this.chiNhanCookie);
      if (dungCookie) {
        this.phienDung.add(lan);
      }
      const tu =
        !dungCookie ||
        this.dang === "tu-choi-khong-data" || this.dang === "tu-choi-buoc-hai-hong"
          ? { error_code: 102, error_message: `phien gia bi tu choi ${CAU_LO}` }
          : this.dang === "tu-choi-data-rong"
            ? { error_code: -216, error_message: `phien gia bi tu choi ${CAU_LO}`, data: null }
            : null;
      return traLoi({
        error_code: 0,
        data: maHoa(
          khoaDangNhap(url),
          tu ?? {
            error_code: 0,
            data: {
              zpw_enk: KHOA_PHIEN,
              uid: GAI.uid,
              // Mỗi lần đăng nhập một tên miền dịch vụ, để biết lượt hỏi đang dùng phiên của lần nào.
              zpw_service_map_v3: Object.fromEntries(DICH_VU.map((t) => [t, [`https://dich-vu-${lan}.gia.invalid`]])),
              zpw_ws: ["wss://ket-noi.gia.invalid/"],
            },
          },
        ),
      });
    }
    if (buoc === "hai") {
      return traLoi({
        error_code: 0,
        data: { settings: { features: { socket: { ping_interval: 180_000, retries: {} } } }, extra_ver: {} },
      });
    }
    const phien = Number(/^dich-vu-(\d+)\./.exec(url.host)?.[1] ?? 0);
    const cham = this.cham.get(phien);
    if (cham) {
      await new Promise((r) => setTimeout(r, cham));
      if (this.dang === "mang") {
        throw new TypeError(`fetch failed ${CAU_LO}`, { cause: { code: "ECONNRESET" } });
      }
    }
    if (this.phienBo.has(phien) || (this.chiNhanCookie !== null && !this.phienDung.has(phien)) || this.dang?.startsWith("tu-choi")) {
      this.soTuChoiHoi += 1;
      return traLoi({ error_code: 102, error_message: `phien gia bi tu choi ${CAU_LO}` });
    }
    return traLoi({
      error_code: 0,
      data: maHoa(Buffer.from(KHOA_PHIEN, "base64"), { error_code: 0, data: { profile: { userId: GAI.uid, displayName: GAI.ten } } }),
    });
  };
}

/** Kết nối nghe giả: đủ phần thư viện dùng. `close()` trả mã người gọi đưa, lý do rỗng, như máy chủ thật đáp lại lệnh đóng. */
export class KetNoiGia {
  static CLOSED = 3;
  static dangMo: KetNoiGia[] = [];
  static tongMo = 0;
  /** `false`: bắt tay không xong khi mạng hỏng. */
  static mangLanh = () => true;
  onopen: (() => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onmessage: ((e: unknown) => void) | null = null;
  private xong = false;
  constructor() {
    KetNoiGia.dangMo.push(this);
    setTimeout(() => {
      if (!this.xong && KetNoiGia.mangLanh()) {
        KetNoiGia.tongMo += 1;
        this.onopen?.();
      }
    }, 50);
  }
  send() {}
  close(code = 1005) {
    this.dong(code, "");
  }
  dong(code: number, reason: string) {
    if (this.xong) {
      return;
    }
    this.xong = true;
    KetNoiGia.dangMo = KetNoiGia.dangMo.filter((k) => k !== this);
    setTimeout(() => this.onclose?.({ code, reason }), 5);
  }
}

/** Bước quét QR giả: báo có mã, chờ `cho`, rồi đăng nhập thật bằng phiên mới. Phần còn lại (ghi kho, thay phiên trong bộ nhớ) là mã thật của plugin. */
export function thayQuetQR(goc: string, quet: () => Promise<{ imei: string; cookie: unknown[]; userAgent: string }>): void {
  const sdk = createRequire(path.join(goc, "extensions/zalouser/package.json"))("zca-js");
  sdk.Zalo.prototype.loginQR = async function (_: unknown, bao: (e: unknown) => void) {
    bao({ type: sdk.LoginQRCallbackEventType.QRCodeGenerated, data: { image: "gia" }, actions: {} });
    const phien = await quet();
    bao({ type: sdk.LoginQRCallbackEventType.GotLoginInfo, data: phien });
    return await this.login(phien);
  };
}

/** Đặt kết nối giả vào chỗ gói `ws` TRƯỚC khi thư viện kênh được nạp. */
export function thayWs(goc: string): void {
  const tuPlugin = createRequire(path.join(goc, "extensions/zalouser/package.json"));
  const tep = realpathSync(tuPlugin.resolve("zca-js"));
  const tuThuVien = createRequire(tep);
  if (tuThuVien.cache[tep]) {
    throw new Error("VHZ3 khung: thư viện kênh đã nạp trước khi thay ws");
  }
  const ws = tuThuVien.resolve("ws");
  tuThuVien(ws);
  tuThuVien.cache[ws]!.exports = KetNoiGia;
}
