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
  | "buoc-hai" // bước một của đăng nhập được, bước hai hỏng
  | "kho-loi" // kho phiên đọc lỗi
  | "tu-choi-khong-data"
  | "tu-choi-data-rong"
  | "kho-trong";

// Khoá phiên giả, đúng khuôn base64 16 byte; không phải khoá của ai.
const KHOA_PHIEN = Buffer.from("vhz3-khoa-gia-16").toString("base64");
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
      throw new SyntaxError("Unexpected token '<', \"<html>\" is not valid JSON");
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
  /** Phiên trong bộ nhớ bị trả mã lỗi; phiên đăng nhập sau đó dùng được (E2 ca 4, 5, 6). */
  phienBiTuChoi = new Set<string>();
  soDangNhap = 0;
  goiNgoai: string[] = [];

  readonly fetch = async (dauVao: unknown, _init?: unknown): Promise<unknown> => {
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
    switch (this.dang) {
      case "mang":
        throw new TypeError("fetch failed", { cause: { code: "ENOTFOUND" } });
      case "treo":
        return await new Promise(() => {});
      case "503":
        return traLoi("", 503, "Service Unavailable");
      case "429":
        return traLoi("", 429, "Too Many Requests");
      case "html":
        return traLoi("<html>");
      case "buoc-hai":
        // Phiên trong bộ nhớ không còn (kết nối đóng là plugin bỏ phiên), nên lượt hỏi nào cũng đi qua bước hai.
        if (buoc === "hai") {
          throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
        }
        break;
      default:
        break;
    }
    if (buoc === "npm") {
      return traLoi({ "dist-tags": { latest: "2.2.0" } });
    }
    if (buoc === "mot") {
      const tu =
        this.dang === "tu-choi-khong-data"
          ? { error_code: 102, error_message: "phien gia bi tu choi" }
          : this.dang === "tu-choi-data-rong"
            ? { error_code: -216, error_message: "phien gia bi tu choi", data: null }
            : null;
      return traLoi({
        error_code: 0,
        data: maHoa(
          khoaDangNhap(url),
          tu ?? {
            error_code: 0,
            data: {
              zpw_enk: KHOA_PHIEN,
              uid: "vhz3-uid-gia",
              zpw_service_map_v3: Object.fromEntries(DICH_VU.map((t) => [t, ["https://dich-vu.gia.invalid"]])),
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
    if (this.dang === "tu-choi-khong-data" || this.dang === "tu-choi-data-rong") {
      return traLoi({ error_code: 102, error_message: "phien gia bi tu choi" });
    }
    return traLoi({
      error_code: 0,
      data: maHoa(Buffer.from(KHOA_PHIEN, "base64"), { error_code: 0, data: { profile: { userId: "vhz3-uid-gia", displayName: "Người Giả" } } }),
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
