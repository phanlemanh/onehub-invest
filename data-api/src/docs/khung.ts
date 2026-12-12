/**
 * PB29 (`_acceptance/tai-lieu-data-api-bon-trang-vao-viec`): khung chung của bốn trang `/docs` và trang Tra cứu API.
 *
 * Trang là chuỗi HTML tĩnh dựng trong mã (không đọc tệp đĩa lúc phục vụ), nên bản Node cục bộ và bản Vercel trả cùng một trang.
 * Không phụ thuộc gói giao diện nào của `app/`; CSS nội tuyến nhỏ.
 */

/** Chín trang theo thứ tự điều hướng (tên trang chốt ở ROADMAP §3 mục 76; slug tiếng Anh theo luật URL của kho). */
export const TRANG_DOCS = [
  { duong: "/docs", nhan: "Tổng quan" },
  { duong: "/docs/quickstart", nhan: "Bắt đầu nhanh" },
  { duong: "/docs/authentication", nhan: "Xác thực" },
  { duong: "/docs/reference", nhan: "Tra cứu API" },
  // PB30: năm trang tham chiếu và chính sách — phục vụ qua `GET /docs/*` từ danh sách cho phép `TRANG_THAM_CHIEU` (tham-chieu.ts).
  { duong: "/docs/layers-and-quotas", nhan: "Lớp dữ liệu và hạn mức" },
  { duong: "/docs/errors", nhan: "Mã lỗi" },
  { duong: "/docs/changelog", nhan: "Nhật ký thay đổi" },
  { duong: "/docs/terms", nhan: "Điều khoản" },
  { duong: "/docs/status", nhan: "Trạng thái" },
] as const;

export type DuongDocs = (typeof TRANG_DOCS)[number]["duong"];

/** Thoát ký tự HTML — mọi giá trị không phải hằng (gốc lời gọi, chữ lấy từ bảng mã) đi qua đây trước khi vào trang. */
export function thoat(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Mọi luật gắn lớp riêng của khung (`.dau`, `.noi-dung`, `.chan`), KHÔNG chọn theo thẻ trần: trang Tra cứu nhúng bộ dựng
// Scalar, và luật thẻ trần (header, nav, h1, table…) rò vào khung của nó — vòng chấm 1 E4: tiêu đề bị ép rộng 21 px.
const CSS = `
:root{color-scheme:light dark;--chu:#1f2328;--nhat:#59636e;--vien:#d1d9e0;--nen:#ffffff;--nen-ma:#f6f8fa;--nhan:#0969da}
@media (prefers-color-scheme:dark){:root{--chu:#e6edf3;--nhat:#9198a1;--vien:#3d444d;--nen:#0d1117;--nen-ma:#151b23;--nhan:#4493f8}}
body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--chu);background:var(--nen)}
.dau,.dau *,.noi-dung,.noi-dung *,.chan{box-sizing:border-box}
.dau{border-bottom:1px solid var(--vien);padding:12px 24px;display:flex;flex-wrap:wrap;gap:8px 24px;align-items:center}
.dau .ten{font-weight:600}
.dau ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.dau a{color:var(--nhat);text-decoration:none;padding:2px 0;border-bottom:2px solid transparent}
.dau a:hover{color:var(--chu)}
.dau a[aria-current="page"]{color:var(--chu);border-bottom-color:var(--nhan);font-weight:600}
.noi-dung{max-width:880px;margin:0 auto;padding:24px}
.rong{max-width:none;margin:0;padding:0}
.noi-dung h1{font-size:28px;line-height:1.3;margin:8px 0 16px}
.noi-dung h2{font-size:20px;margin:32px 0 8px}
.noi-dung a{color:var(--nhan)}
.noi-dung code{font:14px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--nen-ma);padding:1px 4px;border-radius:4px}
.noi-dung pre{background:var(--nen-ma);border:1px solid var(--vien);border-radius:6px;padding:12px 16px;overflow-x:auto}
.noi-dung pre code{background:none;padding:0}
.noi-dung table{border-collapse:collapse;width:100%;margin:8px 0}
.noi-dung th,.noi-dung td{border:1px solid var(--vien);padding:6px 10px;text-align:left;vertical-align:top;font-size:14px}
.noi-dung th{background:var(--nen-ma)}
.chan{border-top:1px solid var(--vien);color:var(--nhat);font-size:14px;padding:12px 24px;margin-top:32px}
`;

/** Khung chung: tiêu đề, thanh điều hướng chín mục (mục đang xem mang `aria-current="page"`), thân, chân trang có phiên bản. */
export function khung(duong: DuongDocs, tieuDe: string, than: string, version: string, opts: { rong?: boolean; dau?: string } = {}): string {
  const muc = TRANG_DOCS.map(
    (t) => `<li><a href="${t.duong}"${t.duong === duong ? ' aria-current="page"' : ""}>${thoat(t.nhan)}</a></li>`,
  ).join("");
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${thoat(tieuDe)} — OneHub Data API</title>
<style>${CSS}</style>${opts.dau ?? ""}
</head>
<body>
<header class="dau"><span class="ten">OneHub Data API — Tài liệu</span><nav aria-label="Tài liệu"><ul>${muc}</ul></nav></header>
<main class="${opts.rong ? "rong" : "noi-dung"}">
${than}
</main>
<footer class="chan">OneHub Data API · phiên bản ${thoat(version)}</footer>
</body>
</html>
`;
}

/** Bộ dựng trang Tra cứu (Hỏi-1 = Scalar, Mạnh duyệt 12/12): phiên bản ghim, tệp cụ thể, kèm băm toàn vẹn của đúng tệp ấy. */
export const SCALAR_URL = "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.88.0/dist/browser/standalone.js";
export const SCALAR_SRI = "sha384-EqxZbpc6fWzLoOtNJjm24j61zNQ6Rx5036TDFn84mI+ScgpUOYBghjuYMGddOviy";

/**
 * Cấu hình bộ dựng. Tắt nút thử gọi tới đợt 3 (PB34): `hideTestRequestButton` (nút gửi yêu cầu thử) và `hideClientButton`
 * (nút mở ứng dụng khách gọi API) — hai khoá có trong `@scalar/types` mà bản 1.88.0 dùng. Tắt thêm thanh công cụ nhà phát triển
 * (`showDeveloperTools`, mặc định hiện trên localhost: lời mời «Deploy API» che nội dung lúc chấm) và nút «Ask AI» (`agent.disabled`
 * — gửi câu hỏi của khách sang dịch vụ AI bên thứ ba, ngoài phạm vi trang tĩnh đã duyệt). Không phải tính năng của tài liệu này.
 */
export const CAU_HINH_TRA_CUU = {
  hideTestRequestButton: true,
  hideClientButton: true,
  showDeveloperTools: "never",
  agent: { disabled: true },
} as const;

/** Tệp mô tả API mà trang Tra cứu nạp — đường tương đối, tức cùng gốc với trang. */
export const NGUON_TRA_CUU = "/openapi.json";

/** Trang Tra cứu API: khung chung + điểm gắn của bộ dựng; bộ dựng đọc `data-url` (cùng gốc) và khối cấu hình ngay dưới nó. */
export function trangTraCuu(version: string): string {
  const than = `<h1 style="position:absolute;left:-9999px">Tra cứu API</h1>
<div id="tra-cuu" data-url="${NGUON_TRA_CUU}"></div>
<script src="${SCALAR_URL}" integrity="${SCALAR_SRI}" crossorigin="anonymous"></script>
<script id="cau-hinh-tra-cuu">Scalar.createApiReference("#tra-cuu", Object.assign({ url: document.getElementById("tra-cuu").dataset.url }, ${JSON.stringify(CAU_HINH_TRA_CUU)}));</script>`;
  return khung("/docs/reference", "Tra cứu API", than, version, { rong: true });
}
