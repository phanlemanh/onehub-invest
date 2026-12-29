/**
 * PB29 (`_acceptance/tai-lieu-data-api-bon-trang-vao-viec`): ba trang viết tay của `/docs` — Tổng quan, Bắt đầu nhanh, Xác
 * thực — và lời đăng ký bốn đường lên app. Ngôn ngữ: tiếng Việt (Hỏi-2, Mạnh duyệt Cổng Phạm vi 12/12); tên trường, mã lỗi,
 * lệnh giữ nguyên tiếng Anh như `/openapi.json`.
 *
 * Bốn đường đăng ký TRƯỚC `auth`, `routeLayer`, `layerGrant`, `quota` (xem `src/app.ts`): handler trả HTML ngay, không gọi
 * `next()`, nên không tầng khoá, lớp, hạn mức nào chạy và không câu DB nào chạm. Lớp `none` khai ở `contract/route-layers.ts`.
 *
 * Luật chữ (AC-8): ví dụ khoá luôn là `YOUR_API_KEY`; không tên nguồn thật; không nói tới các trường không bao giờ ra API.
 */
import type { Hono } from "hono";

import { DATA_LAYERS, ROUTE_LAYERS } from "../contract/route-layers.js";
import { LAYER_NOT_GRANTED } from "../middleware/layer-grant.js";
import { DAILY_QUOTA_EXCEEDED } from "../middleware/quota.js";
import { khung, thoat, trangTraCuu } from "./khung.js";
import { TRANG_THAM_CHIEU } from "./tham-chieu.js";

/** Khoá đặt chỗ trong mọi ví dụ — không bao giờ một khoá đúng khuôn. */
export const KHOA_MAU = "YOUR_API_KEY";

/**
 * Bảng mã lỗi của tầng khoá, lớp, hạn mức. Hai mã đầu là chữ cố định trong `middleware/auth.ts` (tệp ấy không xuất hằng —
 * test đọc chúng từ thân trả thật của auth); hai mã sau là hằng xuất của `layer-grant.ts`, `quota.ts`.
 */
export const MA_LOI_TRANG = [
  { status: 401, code: "UNAUTHORIZED", nghia: "Thiếu khoá, khoá sai, khoá đã thu hồi hoặc hết hạn." },
  { status: 403, code: LAYER_NOT_GRANTED, nghia: "Đường này thuộc một lớp dữ liệu mà thoả thuận của khoá không gồm." },
  {
    status: 429,
    code: DAILY_QUOTA_EXCEEDED,
    nghia: "Đã hết lượt gọi trong ngày của tổ chức bạn; đầu <code>Retry-After</code> cho số giây tới 0 giờ (giờ Việt Nam).",
  },
  { status: 503, code: "AUTH_NOT_CONFIGURED", nghia: "Máy chủ chưa cấu hình xong phần khoá; lỗi phía máy chủ, không phải do khoá của bạn." },
] as const;

const NHAN_LOP: Record<keyof typeof DATA_LAYERS, string> = {
  L0: "Danh mục",
  L1: "Thị trường tổng hợp",
  L2: "Tin rao từng tin",
  L3: "Liên hệ người bán",
};

/** Các đường của một lớp, đọc từ bảng đường → lớp (không ghi tay). */
function duongCuaLop(lop: string): string[] {
  return Object.entries(ROUTE_LAYERS)
    .filter(([, l]) => l === lop)
    .map(([k]) => k.replace(/^GET /, ""));
}

function lenh(...dong: string[]): string {
  return dong.map(thoat).join(" \\\n  ");
}

export function trangTongQuan(goc: string, version: string): string {
  const hangLop = (Object.keys(DATA_LAYERS) as (keyof typeof DATA_LAYERS)[])
    .map((lop) => {
      const duong = duongCuaLop(lop);
      const o = duong.length ? duong.map((d) => `<code>${thoat(d)}</code>`).join("<br>") : "Khối trường <code>listAgent</code> trong mỗi tin rao — không có đường riêng";
      return `<tr><td><strong>${lop}</strong> · ${thoat(NHAN_LOP[lop])}</td><td>${thoat(DATA_LAYERS[lop])}</td><td>${o}</td></tr>`;
    })
    .join("\n");
  const than = `<h1>Tổng quan</h1>
<p>VNRE Data API trả dữ liệu bất động sản Việt Nam dưới dạng JSON qua HTTPS: danh sách thị trường và khu vực, tin rao bán và
cho thuê theo khung RESO Data Dictionary 2.1, thống kê giá theo khu vực, độ phủ dữ liệu, và danh bạ nhà (toà, căn).</p>

<h2>Địa chỉ gốc</h2>
<pre><code>${thoat(goc)}</code></pre>
<p>Mọi đường dữ liệu bắt đầu bằng <code>/v1</code>. Phiên bản API hiện tại: <code>${thoat(version)}</code>.</p>

<h2>Bốn lớp dữ liệu</h2>
<p>Mỗi khoá được cấp theo một thoả thuận nêu các lớp dữ liệu mà khoá được đọc. Gọi một đường thuộc lớp ngoài thoả thuận thì
nhận lỗi <code>403</code> (xem <a href="/docs/authentication">Xác thực</a>).</p>
<table>
<thead><tr><th>Lớp</th><th>Mô tả</th><th>Đường</th></tr></thead>
<tbody>
${hangLop}
</tbody>
</table>
<p>Đường <code>/health</code> và <code>/openapi.json</code> không thuộc lớp nào và không cần khoá.</p>

<h2>Đọc tiếp</h2>
<ul>
<li><a href="/docs/quickstart">Bắt đầu nhanh</a> — gọi lời gọi đầu tiên trong ba bước.</li>
<li><a href="/docs/authentication">Xác thực</a> — cách gửi khoá và các mã lỗi.</li>
<li><a href="/docs/reference">Tra cứu API</a> — mọi đường, tham số và dạng kết quả, dựng từ <code>/openapi.json</code>.</li>
</ul>`;
  return khung("/docs", "Tổng quan", than, version);
}

/** Kết quả mẫu của lời gọi đầu — chỉ gồm khoá có trong thân thật của `GET /v1/markets` (E7 so tập khoá). */
export const KET_QUA_MAU = {
  data: [
    { id: "vn-hanoi", name: "Hà Nội", countryCode: "vn", listingCount: 1250 },
    { id: "vn-hcmc", name: "TP. Hồ Chí Minh", countryCode: "vn", listingCount: 980 },
  ],
  meta: { total: 2, limit: 50 },
};

/** Kết quả mẫu của `GET /v1/projects` — đủ khoá, đúng thứ tự và kiểu của `PROJECT_KEYS` (test so với `/openapi.json`). */
export const KET_QUA_MAU_DU_AN = {
  data: [
    {
      projectId: 900001,
      subdivisionName: "Dự án mẫu",
      slug: "du-an-mau",
      alternateNames: ["Khu mẫu Hoàn Kiếm"],
      city: "Hoàn Kiếm",
      stateOrProvince: "VN-HN",
      buildingCount: 4,
      subzoneCount: 2,
      unitCount: 1200,
      builderName: "Chủ đầu tư mẫu",
      legalStatus: "Sở hữu lâu dài",
      projectScale: null,
      developmentStatus: null,
      salesStatus: "OnSale",
      catalogTier: "xac_minh",
      status: "active",
      mergedInto: null,
      modificationTimestamp: "2026-12-01T00:00:00.000Z",
      builderPriceMinVnd: null,
      builderPriceMaxVnd: null,
      builderPriceAsOf: null,
      inventoryTotal: null,
      inventoryAvailable: null,
      inventoryAsOf: null,
    },
  ],
  meta: { total: 1, limit: 50, offset: 0, asOf: "2026-12-01T00:00:00.000Z" },
};

export function trangBatDauNhanh(goc: string, version: string): string {
  const than = `<h1>Bắt đầu nhanh</h1>
<p>Ba bước để gọi lời gọi đầu tiên.</p>

<h2>1. Nhận khoá</h2>
<p>Khoá do VNRE cấp cho tổ chức của bạn theo thoả thuận dữ liệu. Liên hệ người phụ trách tài khoản của bạn ở VNRE để nhận
khoá. Khoá có tiền tố <code>vnre_live_</code> (khoá thật) hoặc <code>vnre_test_</code> (khoá thử) và chỉ hiện một lần lúc cấp — hãy lưu nó ở nơi an toàn. Trong các ví dụ dưới đây, thay
<code>${KHOA_MAU}</code> bằng khoá của bạn.</p>

<h2>2. Kiểm máy chủ</h2>
<p>Đường <code>/health</code> không cần khoá:</p>
<pre data-step="health"><code>${lenh(`curl "${goc}/health"`)}</code></pre>

<h2>3. Gọi lời gọi đầu tiên</h2>
<p>Lấy danh sách thị trường, gửi khoá ở đầu <code>Authorization</code>:</p>
<pre data-step="first-call"><code>${lenh(`curl "${goc}/v1/markets"`, `-H "Authorization: Bearer ${KHOA_MAU}"`)}</code></pre>
<p>Kết quả có dạng (số trong ví dụ là minh hoạ):</p>
<pre data-sample="first-call"><code>${thoat(JSON.stringify(KET_QUA_MAU, null, 2))}</code></pre>
<p>Mỗi thị trường có <code>id</code> dùng làm tham số <code>market</code> cho các đường khác, ví dụ
<code>/v1/listings?market=vn-hanoi</code>. Mọi đường, tham số và dạng kết quả nằm ở <a href="/docs/reference">Tra cứu API</a>.</p>

<h2>Ví dụ: danh sách dự án</h2>
<p>Lấy các dự án của một tỉnh (lớp L0), xếp theo tên:</p>
<pre data-step="projects"><code>${lenh(`curl "${goc}/v1/projects?stateOrProvince=VN-HN&limit=50"`, `-H "Authorization: Bearer ${KHOA_MAU}"`)}</code></pre>
<p>Kết quả có dạng (dữ liệu trong ví dụ là minh hoạ; trường chưa có dữ liệu trả <code>null</code>):</p>
<pre data-sample="projects"><code>${thoat(JSON.stringify(KET_QUA_MAU_DU_AN, null, 2))}</code></pre>
<ul>
<li>Tìm theo tên, tên khác hay tên cũ: thêm <code>q</code>, không cần gõ dấu.</li>
<li>Lấy trang sau: tăng <code>offset</code> thêm <code>limit</code> tới khi đủ <code>meta.total</code>; <code>limit</code> tối đa 100.</li>
<li>Lấy các toà của một dự án: <code>/v1/properties?project=&lt;projectId&gt;</code>.</li>
<li>Giữ một bản sao: đọc trọn danh sách một lần, không lọc, lưu <code>meta.asOf</code>; lần sau gọi với <code>updatedSince</code> bằng giá trị đã
lưu để chỉ nhận dự án có thay đổi.</li>
</ul>

<h2>Lỗi thường gặp</h2>
<ul>
<li><code>401</code> — thiếu khoá hoặc khoá sai: kiểm lại đầu <code>Authorization: Bearer …</code>.</li>
<li><code>403</code> — thoả thuận của khoá không gồm lớp dữ liệu của đường đang gọi.</li>
<li><code>429</code> — hết lượt gọi trong ngày; thử lại sau số giây ở đầu <code>Retry-After</code>.</li>
</ul>
<p>Chi tiết ở <a href="/docs/authentication">Xác thực</a>.</p>`;
  return khung("/docs/quickstart", "Bắt đầu nhanh", than, version);
}

export function trangXacThuc(goc: string, version: string): string {
  const hangMa = MA_LOI_TRANG.map(
    (m) => `<tr><td><code>${m.status}</code></td><td><code>${thoat(m.code)}</code></td><td>${m.nghia}</td></tr>`,
  ).join("\n");
  const than = `<h1>Xác thực</h1>
<p>Mọi đường dữ liệu (<code>/v1/…</code>) cần khoá. Khoá có tiền tố <code>vnre_live_</code> (khoá thật) hoặc <code>vnre_test_</code> (khoá thử), do VNRE cấp theo thoả thuận với tổ chức
của bạn.</p>

<h2>Gửi khoá</h2>
<p>Gửi khoá theo một trong hai cách. Có đầu <code>Authorization</code> dạng <code>Bearer</code> thì máy chủ dùng đầu ấy; không có
thì đọc đầu <code>X-API-Key</code>.</p>
<pre><code>${lenh(`curl "${goc}/v1/markets"`, `-H "Authorization: Bearer ${KHOA_MAU}"`)}</code></pre>
<pre><code>${lenh(`curl "${goc}/v1/markets"`, `-H "X-API-Key: ${KHOA_MAU}"`)}</code></pre>

<h2>Giữ khoá bí mật</h2>
<ul>
<li>Gọi API từ máy chủ của bạn; không đặt khoá trong mã chạy ở trình duyệt hay ứng dụng di động.</li>
<li>Không đưa khoá vào kho mã nguồn; đọc nó từ biến môi trường.</li>
<li>Nghi khoá bị lộ thì báo người phụ trách tài khoản ở VNRE để thu hồi và cấp khoá mới.</li>
</ul>

<h2>Lượt gọi mỗi ngày</h2>
<p>Thoả thuận có thể đặt trần lượt gọi mỗi ngày cho tổ chức của bạn (cộng mọi khoá của tổ chức). Khi có trần, mỗi lời gọi được
phục vụ trả đầu <code>X-RateLimit-Limit</code> và <code>X-RateLimit-Remaining</code>; hết lượt thì nhận <code>429</code> kèm
<code>Retry-After</code>. Lượt đếm lại từ 0 giờ, giờ Việt Nam.</p>

<h2>Mã lỗi</h2>
<p>Lỗi trả JSON dạng <code>{"error": {"code": "…", "message": "…"}}</code>.</p>
<table>
<thead><tr><th>HTTP</th><th>code</th><th>Ý nghĩa</th></tr></thead>
<tbody>
${hangMa}
</tbody>
</table>
<p>Bảng trên là các mã của tầng khoá, lớp và hạn mức. Danh sách đầy đủ mọi mã lỗi API trả ở <a href="/docs/errors">Mã lỗi</a>.</p>`;
  return khung("/docs/authentication", "Xác thực", than, version);
}

/** Gốc của chính lời gọi tới trang: cục bộ ra http://localhost:3001, trên tên miền thật ra tên miền ấy. Không dựng cứng. */
export function gocLoiGoi(url: string): string {
  return new URL(url).origin;
}

/**
 * Đăng ký bốn đường `/docs` lên app. PHẢI gọi trước `app.use("*", auth)` (và các tầng sau nó) — xem `src/app.ts`.
 * `version` = `API_VERSION` của app (truyền vào để tránh import vòng app.ts ↔ docs).
 */
export function ganTrangDocs(app: Hono, version: string): void {
  app.get("/docs", (c) => c.html(trangTongQuan(gocLoiGoi(c.req.url), version)));
  app.get("/docs/quickstart", (c) => c.html(trangBatDauNhanh(gocLoiGoi(c.req.url), version)));
  app.get("/docs/authentication", (c) => c.html(trangXacThuc(gocLoiGoi(c.req.url), version)));
  app.get("/docs/reference", (c) => c.html(trangTraCuu(version)));
  // PB30 (lối 1): năm trang tham chiếu đi qua đường hứng này, CHỈ từ danh sách cho phép `TRANG_THAM_CHIEU`; tra theo `c.req.path`
  // (không tham số truy vấn). Đường tài liệu khác → 404 như mọi đường lạ, không 401: người gõ nhầm địa chỉ không nhận lỗi «khoá sai».
  app.get("/docs/*", (c) => {
    const dung = TRANG_THAM_CHIEU.get(c.req.path);
    if (!dung) return c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404);
    return c.html(dung(gocLoiGoi(c.req.url), version));
  });
}
