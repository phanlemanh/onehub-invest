// gui.mjs — bộ gửi DUY NHẤT của VH1 (AC-9): `gh` tới kho riêng tư đã khai. Đường gửi (GS phán 30/11): repository_dispatch;
// workflow ở kho riêng tư (hàng triển khai VH1b) mở/nhắc/đóng issue nhãn canh-bao bằng github-actions[bot] — dùng đúng
// `docGoiTin` dưới đây làm bộ đọc. Không Zalo, không OpenClaw, không kênh chat nào (luật 8).
// VH17: đích là kho riêng chỉ để nhận cảnh báo; kho điều phối bị cấm (token gửi dispatch đòi Contents ghi trên kho đích, nên token
// trỏ kho điều phối là token ghi được mã các phiên chạy). `kiemQuyen`/`kiemThuHoi` là phép thử quyền của token đang dùng.
import { spawnSync } from "node:child_process";

/** Kho riêng tư chỉ để nhận cảnh báo (Mạnh chốt ở Cổng Phạm vi VH17, Hỏi-1). */
export const KHO_MAC_DINH = "phanlemanh/onehub-canh-bao";
/** Kho điều phối — không bao giờ là đích gửi. Chỗ duy nhất trong mã được nhắc tên này. */
export const KHO_CAM = "phanlemanh/onehub-coord";
/** Tên kho GitHub không phân biệt hoa thường. */
export const laKhoCam = (kho) => String(kho ?? "").trim().toLowerCase() === KHO_CAM;
export const NHAN = "canh-bao";
export const GOI_TIN_PHIEN_BAN = 1;
const VIEC = new Set(["mo", "nhac", "dong"]);
const RE_KHOA = /^(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong|tran-tien-(?:80|dung)-(?:ngay|thang)|thu-dien-thoai)$/;

export class LoiGui extends Error {}

/** Một việc → gói tin repository_dispatch. Khoá idempotent (khoá + trạng thái + nguồn) đi trong gói tin. */
export function dongGoi(viec, noiDung) {
  return {
    event_type: NHAN,
    client_payload: {
      v: GOI_TIN_PHIEN_BAN,
      khoa: viec.khoa,
      trang_thai: viec.trang_thai,
      nguon: viec.nguon ?? null,
      viec: viec.viec,
      tieu_de: noiDung.tieu_de,
      than: noiDung.than,
      ...(viec.canNguoi ? { can_nguoi: true } : {}), // HT111: chỉ có khi cần gọi người; kho nhận bản cũ bỏ qua trường này
    },
  };
}

/** Bộ đọc mẫu của gói tin (workflow VH1b dùng đúng khuôn này). Lệch khuôn → ném. */
export function docGoiTin(json) {
  const g = typeof json === "string" ? JSON.parse(json) : json;
  const p = g?.client_payload;
  if (g?.event_type !== NHAN || !p || p.v !== GOI_TIN_PHIEN_BAN) throw new Error("goi-tin: sai event_type hay phiên bản");
  if (!RE_KHOA.test(p.khoa ?? "")) throw new Error("goi-tin: khoá lệch khuôn");
  if (!VIEC.has(p.viec)) throw new Error("goi-tin: việc lệch khuôn");
  if (!["do", "hoi"].includes(p.trang_thai)) throw new Error("goi-tin: trạng thái lệch khuôn");
  if (p.nguon !== null && !/^S\d{2}$/.test(p.nguon)) throw new Error("goi-tin: nguồn lệch khuôn");
  if (typeof p.tieu_de !== "string" || typeof p.than !== "string" || !p.than.startsWith(`canh-bao-khoa: ${p.khoa}\n`)) {
    throw new Error("goi-tin: nội dung lệch khuôn");
  }
  if (p.can_nguoi !== undefined && typeof p.can_nguoi !== "boolean") throw new Error("goi-tin: can_nguoi lệch khuôn");
  return { khoa: p.khoa, trang_thai: p.trang_thai, nguon: p.nguon, viec: p.viec, tieu_de: p.tieu_de, than: p.than, ...(p.can_nguoi ? { can_nguoi: true } : {}) };
}

/** Mã HTTP từ dòng trạng thái đầu stdout của `gh api --include` (`HTTP/2.0 204 No Content`); không có → null. */
export function docMaHttp(stdout) {
  const m = String(stdout ?? "").match(/^HTTP\/[\d.]+ (\d{3})\b/);
  return m ? Number(m[1]) : null;
}

const tuChoi = (ma) => ma === 403 || ma === 404;
const thanh = (ma) => ma !== null && ma >= 200 && ma < 300;

export function taoBoGui({ kho = KHO_MAC_DINH, ghBin = "gh", tranGiay = 20, env = process.env } = {}) {
  if (laKhoCam(kho)) throw new LoiGui(`kho điều phối bị cấm: ${kho} — đích gửi là kho nhận ${KHO_MAC_DINH}`);
  /** `gh api --include` không ném khi gh thoát 1: trả mã HTTP (null khi không có dòng trạng thái — lỗi kết nối, hết giờ). */
  const goiMa = (args, input) => {
    const r = spawnSync(ghBin, ["api", "--include", ...args], { input, encoding: "utf8", timeout: tranGiay * 1000, killSignal: "SIGKILL", env });
    return r.error ? null : docMaHttp(r.stdout);
  };
  const dispatchKiem = JSON.stringify({ event_type: "kiem-quyen", client_payload: {} });
  const goi = (args, input) => {
    const r = spawnSync(ghBin, args, { input, encoding: "utf8", timeout: tranGiay * 1000, killSignal: "SIGKILL", env });
    if (r.error) throw new LoiGui(`gh ${args[0]} ${args[1] ?? ""}: ${r.error.code ?? r.error.message}`);
    if (r.status !== 0) throw new LoiGui(`gh ${args[0]} ${args[1] ?? ""}: thoát ${r.status} — ${(r.stderr || "").trim().slice(0, 200)}`);
    return r.stdout;
  };
  return {
    kho,
    kiemRiengTu() {
      return goi(["repo", "view", kho, "--json", "isPrivate", "--jq", ".isPrivate"]).trim() === "true";
    },
    issueMo() {
      const ra = goi(["issue", "list", "-R", kho, "--label", NHAN, "--state", "open", "--limit", "200", "--json", "body"]);
      const khoa = new Set();
      for (const it of JSON.parse(ra || "[]")) {
        const m = String(it.body ?? "").match(/^canh-bao-khoa: (\S+)$/m);
        if (m) khoa.add(m[1]);
      }
      return khoa;
    },
    gui(goiTin) {
      goi(["api", `repos/${kho}/dispatches`, "--method", "POST", "--input", "-"], JSON.stringify(goiTin));
    },
    /** Bốn phép thử của thiết kế §2.1. Không ném; `dat` chỉ đúng khi cả bốn có mã đọc được và đúng kỳ vọng. */
    kiemQuyen() {
      const phep = [
        { ten: "đọc kho điều phối", ma: goiMa([`repos/${KHO_CAM}`]), dat: (m) => m === 404, lech: "đọc được kho điều phối" },
        { ten: "gửi dispatch tới kho điều phối", ma: goiMa([`repos/${KHO_CAM}/dispatches`, "--method", "POST", "--input", "-"], dispatchKiem), dat: tuChoi, lech: "ghi được kho điều phối" },
        { ten: "tạo blob ở kho điều phối", ma: goiMa([`repos/${KHO_CAM}/git/blobs`, "--method", "POST", "-f", "content=kiem-quyen", "-f", "encoding=utf-8"]), dat: tuChoi, lech: "ghi được nội dung kho điều phối" },
        { ten: `gửi dispatch tới kho nhận ${kho}`, ma: goiMa([`repos/${kho}/dispatches`, "--method", "POST", "--input", "-"], dispatchKiem), dat: (m) => m === 204, lech: "không gửi được kho nhận" },
      ];
      const ket = phep.map((p) => {
        const dat = p.ma !== null && p.dat(p.ma);
        const ly = p.ma === null ? "không kiểm được (không đọc được mã HTTP — lỗi kết nối hay hết giờ)" : dat ? "đúng" : p.lech;
        return { ten: p.ten, ma: p.ma, dat, dong: `kiem-quyen: ${p.ten}: HTTP ${p.ma ?? "?"} — ${ly}` };
      });
      return { ket, dat: ket.every((k) => k.dat) };
    },
    /** Token (cũ) đã thu hồi: GitHub trả 401 cho mọi lời gọi. */
    kiemThuHoi() {
      const ma = goiMa(["user"]);
      const dat = ma === 401;
      const ly = ma === null ? "không kiểm được (không đọc được mã HTTP — lỗi kết nối hay hết giờ)" : dat ? "token đã thu hồi" : thanh(ma) ? "token cũ còn sống" : `mã lạ ${ma}`;
      return { ma, dat, dong: `kiem-thu-hoi: HTTP ${ma ?? "?"} — ${ly}` };
    },
  };
}
