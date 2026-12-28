#!/usr/bin/env node
// cai-xu-ly.mjs — VH1b: bộ xử lý gói tin `repository_dispatch` loại `canh-bao` trong workflow của kho riêng tư.
// `xuat-workflow` chép tệp này nguyên văn thành `.github/canh-bao/xu-ly.mjs` của kho đó, nên tệp TỰ CHỨA: không import gì của
// onehub-invest. Bộ đọc `docGoiTinWf` cùng khuôn `docGoiTin` của scripts/lib/canh-bao/gui.mjs (test VH1b-AC-4 đối chiếu từng ca).
// Mỗi khoá đúng một issue mở nhãn `canh-bao`, nhận ra bằng dòng đầu thân `canh-bao-khoa: <khoá>`.
//   có issue mở   → mo, nhac: bình luận · dong: bình luận + đóng
//   không có      → mo, nhac: tạo issue (tạo nhãn khi thiếu) · dong: không làm gì
// Gói lệch khuôn → thoát 1 TRƯỚC mọi lời gọi gh. Chỉ dùng GH_TOKEN do workflow cấp (secrets.GITHUB_TOKEN).
import { spawnSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NHAN = "canh-bao";
const PHIEN_BAN = 1;
const VIEC = new Set(["mo", "nhac", "dong"]);
const RE_KHOA = /^(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong|tran-tien-(?:80|dung)-(?:ngay|thang))$/;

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
  return { khoa: p.khoa, trang_thai: p.trang_thai, nguon: p.nguon, viec: p.viec, tieu_de: p.tieu_de, than: p.than };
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

/** Áp một gói tin đã đọc. `gh(args, input?) → stdout`; trả việc đã làm (để log). */
export function xuLy(goi, { gh }) {
  const so = timIssue(gh, goi.khoa);
  if (so !== null) {
    gh(["issue", "comment", String(so), "--body", goi.than]);
    if (goi.viec === "dong") {
      gh(["issue", "close", String(so)]);
      return `đóng #${so}`;
    }
    return `bình luận #${so}`;
  }
  if (goi.viec === "dong") return "không có issue mở — bỏ qua";
  gh(["label", "create", NHAN, "--force", "--color", "B60205", "--description", "Cảnh báo đẩy từ máy thu (VH1)"]);
  const url = gh(["issue", "create", "--title", goi.tieu_de, "--body", goi.than, "--label", NHAN]);
  return `tạo ${url.trim()}`;
}

function ghThat(kho) {
  return (args, input) => {
    const r = spawnSync("gh", [...args, "-R", kho], { input, encoding: "utf8", timeout: 60_000 });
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
    console.log(`canh-bao-xu-ly: ${goi.viec} ${goi.khoa} → ${xuLy(goi, { gh: ghThat(process.env.GITHUB_REPOSITORY) })}`);
  } catch (e) {
    console.error(`canh-bao-xu-ly: ${e.message}`);
    process.exit(2);
  }
}
