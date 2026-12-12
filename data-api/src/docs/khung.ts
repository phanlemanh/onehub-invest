/**
 * PB29 (`_acceptance/tai-lieu-data-api-bon-trang-vao-viec`): khung chung của bốn trang `/docs` và trang Tra cứu API.
 *
 * Trang là chuỗi HTML tĩnh dựng trong mã (không đọc tệp đĩa lúc phục vụ), nên bản Node cục bộ và bản Vercel trả cùng một trang.
 * Không phụ thuộc gói giao diện nào của `app/`; CSS nội tuyến nhỏ.
 */

/** Bốn trang theo thứ tự điều hướng (tên trang chốt ở ROADMAP §3 mục 76; slug tiếng Anh theo luật URL của kho). */
export const TRANG_DOCS = [
  { duong: "/docs", nhan: "Tổng quan" },
  { duong: "/docs/quickstart", nhan: "Bắt đầu nhanh" },
  { duong: "/docs/authentication", nhan: "Xác thực" },
  { duong: "/docs/reference", nhan: "Tra cứu API" },
] as const;

export type DuongDocs = (typeof TRANG_DOCS)[number]["duong"];

/** Thoát ký tự HTML — mọi giá trị không phải hằng (gốc lời gọi, chữ lấy từ bảng mã) đi qua đây trước khi vào trang. */
export function thoat(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const CSS = `
:root{color-scheme:light dark;--chu:#1f2328;--nhat:#59636e;--vien:#d1d9e0;--nen:#ffffff;--nen-ma:#f6f8fa;--nhan:#0969da}
@media (prefers-color-scheme:dark){:root{--chu:#e6edf3;--nhat:#9198a1;--vien:#3d444d;--nen:#0d1117;--nen-ma:#151b23;--nhan:#4493f8}}
*{box-sizing:border-box}
body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--chu);background:var(--nen)}
header{border-bottom:1px solid var(--vien);padding:12px 24px;display:flex;flex-wrap:wrap;gap:8px 24px;align-items:center}
header .ten{font-weight:600}
nav ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
nav a{color:var(--nhat);text-decoration:none;padding:2px 0;border-bottom:2px solid transparent}
nav a:hover{color:var(--chu)}
nav a[aria-current="page"]{color:var(--chu);border-bottom-color:var(--nhan);font-weight:600}
main{max-width:880px;margin:0 auto;padding:24px}
main.rong{max-width:none;padding:0}
h1{font-size:28px;line-height:1.3;margin:8px 0 16px}
h2{font-size:20px;margin:32px 0 8px}
p,li{color:var(--chu)}
a{color:var(--nhan)}
code{font:14px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--nen-ma);padding:1px 4px;border-radius:4px}
pre{background:var(--nen-ma);border:1px solid var(--vien);border-radius:6px;padding:12px 16px;overflow-x:auto}
pre code{background:none;padding:0}
table{border-collapse:collapse;width:100%;margin:8px 0}
th,td{border:1px solid var(--vien);padding:6px 10px;text-align:left;vertical-align:top;font-size:14px}
th{background:var(--nen-ma)}
footer{border-top:1px solid var(--vien);color:var(--nhat);font-size:14px;padding:12px 24px;margin-top:32px}
`;

/** Khung chung: tiêu đề, thanh điều hướng bốn mục (mục đang xem mang `aria-current="page"`), thân, chân trang có phiên bản. */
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
<header><span class="ten">OneHub Data API — Tài liệu</span><nav aria-label="Tài liệu"><ul>${muc}</ul></nav></header>
<main${opts.rong ? ' class="rong"' : ""}>
${than}
</main>
<footer>OneHub Data API · phiên bản ${thoat(version)}</footer>
</body>
</html>
`;
}

/** Bộ dựng trang Tra cứu (Hỏi-1 = Scalar, Mạnh duyệt 12/12): phiên bản ghim, tệp cụ thể, kèm băm toàn vẹn của đúng tệp ấy. */
export const SCALAR_URL = "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.88.0/dist/browser/standalone.js";
export const SCALAR_SRI = "sha384-EqxZbpc6fWzLoOtNJjm24j61zNQ6Rx5036TDFn84mI+ScgpUOYBghjuYMGddOviy";

/**
 * Cấu hình bộ dựng. Tắt nút thử gọi tới đợt 3 (PB34): `hideTestRequestButton` (nút gửi yêu cầu thử) và `hideClientButton`
 * (nút mở ứng dụng khách gọi API) — hai khoá có trong `@scalar/types` mà bản 1.88.0 dùng.
 */
export const CAU_HINH_TRA_CUU = { hideTestRequestButton: true, hideClientButton: true } as const;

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
