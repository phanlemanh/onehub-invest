#!/usr/bin/env node
// cai-xu-ly.mjs — VH1b: bộ xử lý gói tin `repository_dispatch` loại `canh-bao` trong workflow của kho riêng tư.
// `xuat-workflow` chép tệp này nguyên văn thành `.github/canh-bao/xu-ly.mjs` của kho đó, nên tệp TỰ CHỨA: không import gì của
// onehub-invest. Bộ đọc `docGoiTinWf` cùng khuôn `docGoiTin` của scripts/lib/canh-bao/gui.mjs (test VH1b-AC-4 đối chiếu từng ca).
// Mỗi khoá đúng một issue mở nhãn `canh-bao`, nhận ra bằng dòng đầu thân `canh-bao-khoa: <khoá>`.
//   có issue mở   → mo, nhac: bình luận · dong: bình luận + đóng
//   không có      → mo, nhac: tạo issue (tạo nhãn khi thiếu) · dong: không làm gì
// HT111: gói có `can_nguoi: true` thì gọi thêm người nhận (biến NGUOI_NHAN của workflow): issue vừa tạo → gán; issue mở sẵn → nhắc tên
// trong bình luận. Cảnh báo luôn vào trước; gọi hỏng thì cảnh báo giữ nguyên và lượt thoát 2 kèm kiểu hỏng.
// Gói lệch khuôn → thoát 1 TRƯỚC mọi lời gọi gh. Chỉ dùng GH_TOKEN do workflow cấp (secrets.GITHUB_TOKEN).
import { spawnSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NHAN = "canh-bao";
const PHIEN_BAN = 1;
const VIEC = new Set(["mo", "nhac", "dong"]);
const RE_KHOA = /^(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong|tran-tien-(?:80|dung)-(?:ngay|thang)|thu-dien-thoai)$/;

/** Bộ đọc gói tin của workflow — lệch khuôn thì ném (cùng mười luật với docGoiTin của VH1). */
export function docGoiTinWf(json) {
  const g = typeof json === "string" ? JSON.parse(json) : json;
  const p = g?.client_payload;
  if (g?.event_type !== NHAN || !p || p.v !== PHIEN_BAN) throw new Error("goi-tin: sai event_type hay phiên bản");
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

/** Số issue mở mang khoá này, hoặc null. */
function timIssue(gh, khoa) {
  const ra = gh(["issue", "list", "--label", NHAN, "--state", "open", "--limit", "200", "--json", "number,body"]);
  for (const it of JSON.parse(ra || "[]")) {
    const m = String(it.body ?? "").match(/^canh-bao-khoa: (\S+)$/m);
    if (m && m[1] === khoa) return it.number;
  }
  return null;
}

/** Tên đăng nhập GitHub (cả tài khoản do tổ chức quản lý, có gạch dưới). */
const RE_TEN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,38}$/;
const hong = (kieu) => new Error(`không gọi được người nhận: ${kieu}`);
/** Lời gọi `gh` lỗi → một dòng, gộp khoảng trắng. */
const loiGh = (e) => hong(`lời gọi gh lỗi — ${String(e.message).replace(/\s+/g, " ").trim()}`);

/** Tên người nhận đã kiểm khuôn. Tên sai khuôn không được đi vào lời gọi nào. */
function tenNguoiNhan(x) {
  const ten = String(x ?? "").trim();
  if (!ten) throw hong("tên trống");
  if (!RE_TEN.test(ten)) throw hong("tên sai khuôn");
  return ten;
}

/** Lời gọi để gọi người: lỗi tạm mà bỏ thì 6 giờ sau mới có lượt nhắc, nên thử tối đa ba lần. 404 là câu trả lời, không thử lại. */
function goiBen(gh, args) {
  for (const cho of [1000, 3000]) {
    try {
      return gh(args);
    } catch (e) {
      if (/HTTP 404/.test(e.message)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, cho);
    }
  }
  return gh(args);
}

/** Hỏi GitHub tên này có gán được trong kho không: 204 là được, 404 là không. */
function kiemGanDuoc(gh, kho, ten) {
  try {
    goiBen(gh, ["api", `repos/${kho}/assignees/${ten}`]);
  } catch (e) {
    throw /HTTP 404/.test(e.message) ? hong(`tên «${ten}» không gán được trong kho`) : loiGh(e);
  }
}

/** Gán rồi đọc lại danh sách GitHub trả về: GitHub bỏ qua im lặng người không gán được. */
function ganNguoi(gh, kho, so, ten) {
  let ds;
  try {
    ds = JSON.parse(goiBen(gh, ["api", `repos/${kho}/issues/${so}/assignees`, "--method", "POST", "-f", `assignees[]=${ten}`])).assignees ?? [];
  } catch (e) {
    throw loiGh(e);
  }
  if (!ds.some((n) => n.login.toLowerCase() === ten.toLowerCase())) throw hong("gán xong mà tên không có trong danh sách người được gán");
}

/** Áp một gói tin đã đọc. `gh(args, input?) → stdout`; trả việc đã làm (để log). `kho`, `nguoiNhan` chỉ dùng khi gói có can_nguoi. */
export function xuLy(goi, { gh, kho, nguoiNhan }) {
  const so = timIssue(gh, goi.khoa);
  if (so !== null) {
    let than = goi.than;
    let loiGoi = null;
    if (goi.can_nguoi && goi.viec !== "dong") {
      try {
        const ten = tenNguoiNhan(nguoiNhan);
        kiemGanDuoc(gh, kho, ten);
        than = `${goi.than}\n\nGọi @${ten}: việc này cần người xử. Đã thấy thì thả 👍 ở bình luận này.`;
      } catch (e) {
        loiGoi = e;
      }
    }
    gh(["issue", "comment", String(so), "--body", than]);
    if (loiGoi) throw loiGoi;
    if (goi.viec === "dong") {
      gh(["issue", "close", String(so)]);
      return `đóng #${so}`;
    }
    return `bình luận #${so}`;
  }
  if (goi.viec === "dong") return "không có issue mở — bỏ qua";
  gh(["label", "create", NHAN, "--force", "--color", "B60205", "--description", "Cảnh báo đẩy từ máy thu (VH1)"]);
  const url = gh(["issue", "create", "--title", goi.tieu_de, "--body", goi.than, "--label", NHAN]);
  const soMoi = url.trim().split("/").at(-1);
  if (goi.can_nguoi) {
    const ten = tenNguoiNhan(nguoiNhan);
    kiemGanDuoc(gh, kho, ten);
    ganNguoi(gh, kho, soMoi, ten);
  }
  return `tạo ${url.trim()}`;
}

function ghThat(kho) {
  return (args, input) => {
    const r = spawnSync("gh", args[0] === "api" ? args : [...args, "-R", kho], { input, encoding: "utf8", timeout: 60_000 });
    if (r.error || r.status !== 0) throw new Error(`gh ${args[0]} ${args[1]}: ${r.error?.code ?? `thoát ${r.status}`} — ${(r.stderr || "").trim().slice(0, 200)}`);
    return r.stdout;
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let goi;
  try {
    const su = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
    // Sự kiện repository_dispatch: loại nằm ở `action`, gói ở `client_payload`.
    goi = docGoiTinWf({ event_type: su.action ?? su.event_type, client_payload: su.client_payload });
  } catch (e) {
    console.error(`canh-bao-xu-ly: gói tin lệch khuôn — ${e.message}`);
    process.exit(1);
  }
  try {
    console.log(`canh-bao-xu-ly: ${goi.viec} ${goi.khoa} → ${xuLy(goi, { gh: ghThat(process.env.GITHUB_REPOSITORY), kho: process.env.GITHUB_REPOSITORY, nguoiNhan: process.env.NGUOI_NHAN })}`);
  } catch (e) {
    console.error(`canh-bao-xu-ly: ${e.message}`);
    process.exit(2);
  }
}
