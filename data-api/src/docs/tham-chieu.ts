/**
 * PB30 (`_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach`): năm trang tham chiếu và chính sách của `/docs` — Lớp dữ liệu và
 * hạn mức, Mã lỗi, Nhật ký thay đổi, Điều khoản và chính sách dữ liệu, Trạng thái.
 *
 * Cách phục vụ (Hỏi-1 lối 1, Mạnh duyệt Cổng Phạm vi 13/12): năm trang KHÔNG có dòng riêng trong bảng đường → lớp; chúng đi qua
 * đường hứng `GET /docs/*` sẵn có (lớp `none`), và handler chỉ trả trang có trong `TRANG_THAM_CHIEU` — danh sách cho phép cố
 * định; đường khác dưới `/docs/` vẫn 404. Trang không đọc DB, không đọc tham số truy vấn: nội dung chỉ phụ thuộc đường và gốc.
 *
 * Luật chữ: tiếng Việt như ba trang của PB29; không tên nguồn thật; không nói tới các trường không bao giờ ra API.
 */
import { DATA_LAYERS, ROUTE_LAYERS } from "../contract/route-layers.js";
import { khung, thoat } from "./khung.js";

const NHAN_LOP: Record<keyof typeof DATA_LAYERS, string> = {
  L0: "Danh mục",
  L1: "Thị trường tổng hợp",
  L2: "Tin rao từng tin",
  L3: "Liên hệ người bán",
};

/** Các đường dữ liệu của một lớp, đọc từ bảng đường → lớp (không ghi tay). */
function duongCuaLop(lop: string): string[] {
  return Object.entries(ROUTE_LAYERS)
    .filter(([, l]) => l === lop)
    .map(([k]) => k.replace(/^GET /, ""));
}

// ── Lớp dữ liệu và hạn mức ───────────────────────────────────────────────────────────────────────────────────────────

/** Năm đầu trả lời mang số hạn mức — tên khớp `middleware/quota.ts` và `lib/lien-he.ts` (test đọc hai tệp ấy để đối chiếu). */
export const DAU_HAN_MUC = ["X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After", "X-Contact-Limit", "X-Contact-Remaining"] as const;

export function trangLopVaHanMuc(goc: string, version: string): string {
  const hangLop = (Object.keys(DATA_LAYERS) as (keyof typeof DATA_LAYERS)[])
    .map((lop) => {
      const duong = duongCuaLop(lop);
      const o = duong.length ? duong.map((d) => `<code>${thoat(d)}</code>`).join("<br>") : "Khối trường <code>listAgent</code> trong mỗi tin rao — không có đường riêng";
      return `<tr><td><strong>${lop}</strong> · ${thoat(NHAN_LOP[lop])}</td><td>${thoat(DATA_LAYERS[lop])}</td><td>${o}</td></tr>`;
    })
    .join("\n");
  const than = `<h1>Lớp dữ liệu và hạn mức</h1>
<p>Mỗi khoá thuộc một tổ chức và được cấp theo một thoả thuận. Thoả thuận nêu các lớp dữ liệu mà khoá được đọc và trần lượt
dùng mỗi ngày. Lớp và trần thuộc tổ chức: mọi khoá của cùng tổ chức dùng chung.</p>

<h2>Bốn lớp dữ liệu</h2>
<table>
<thead><tr><th>Lớp</th><th>Mô tả</th><th>Đường</th></tr></thead>
<tbody>
${hangLop}
</tbody>
</table>
<p>Gọi một đường thuộc lớp ngoài thoả thuận thì nhận <code>403</code> <code>LAYER_NOT_GRANTED</code>. Lớp L3 không phải một đường:
khi khoá có L3, mỗi tin rao trả về kèm khối liên hệ người bán; khi không có, tin rao trả về không có khối ấy.</p>

<h2>Trần lượt gọi mỗi ngày</h2>
<p>Thoả thuận có thể đặt trần số lời gọi được phục vụ mỗi ngày, cộng mọi khoá của tổ chức. Khi có trần, mỗi lời gọi được đếm
(xem dưới) trả hai đầu:</p>
<ul>
<li><code>X-RateLimit-Limit</code> — trần trong ngày;</li>
<li><code>X-RateLimit-Remaining</code> — số lời gọi còn lại trong ngày.</li>
</ul>
<p>Hết trần thì máy chủ trả <code>429</code> <code>DAILY_QUOTA_EXCEEDED</code> kèm đầu <code>Retry-After</code> (số giây tới lúc
đếm lại) và <code>X-RateLimit-Remaining: 0</code>.</p>
<p><strong>Lời gọi nào được đếm.</strong> Được đếm: lời gọi đã qua mọi bước kiểm — khoá hợp lệ, thoả thuận còn hiệu lực, lớp của
đường nằm trong thoả thuận (với đường mang lớp), và lượt gọi còn dưới trần — bất kể kết quả sau đó, kể cả <code>404</code> và
<code>410</code>, kể cả đường không có hay đã gỡ. Lỗi máy chủ trả sau bước này (ví dụ <code>503</code>
<code>DIRECTORY_UNAVAILABLE</code>, <code>500</code> <code>INTERNAL_ERROR</code>) cũng đã tính lượt. Không được đếm: lời gọi bị
từ chối trước hoặc tại bước hạn mức (ví dụ mọi lời gọi khi không có thoả thuận còn hiệu lực, <code>429</code>
<code>DAILY_QUOTA_EXCEEDED</code> khi đã hết trần, hay <code>503</code> <code>USAGE_UNAVAILABLE</code> khi không đếm được lượt),
lời gọi <code>GET /v1/me</code>, và các đường không đọc khoá (<code>/health</code>, <code>/openapi.json</code>,
<code>/docs</code>).</p>

<h2>Trần tin có liên hệ mỗi ngày</h2>
<p>Với khoá có lớp L3, thoả thuận đặt thêm trần số tin rao kèm khối liên hệ người bán được trả mỗi ngày, cộng mọi khoá của tổ
chức. Tin thuê ngắn hạn không kèm khối liên hệ. Với khoá ấy, lời gọi tin rao (<code>/v1/listings</code> và
<code>/v1/listings/&lt;listingKey&gt;</code>) trả:</p>
<ul>
<li><code>X-Contact-Limit</code> — trần tin có liên hệ trong ngày, có ở lời gọi tin rao đi qua bước gắn liên hệ: thường là mọi
lời gọi trả <code>200</code>. Lời gọi lỗi, và vài lối lọc trả danh sách rỗng ngay (ví dụ lọc căn giá tốt chỉ với loại thuê ngắn
hạn), không mang đầu này;</li>
<li><code>X-Contact-Remaining</code> — số tin có liên hệ còn lại trong ngày, CHỈ có khi kết quả có ít nhất một tin (không phải
thuê ngắn hạn) mang tên hoặc số người bán, và bộ đếm đọc được. Kết quả không có tin nào như vậy, hoặc bộ đếm tạm lỗi, thì đầu này
vắng — đọc số còn lại ở <code>GET /v1/me</code>.</li>
</ul>
<p>Hết trần này, hoặc bộ đếm tạm lỗi, thì tin rao vẫn được trả, chỉ không kèm khối liên hệ.</p>

<h2>Xem lớp và lượt đã dùng của khoá</h2>
<p>Gọi <code>GET /v1/me</code> bằng chính khoá của bạn để xem lớp dữ liệu được mở, trần lượt gọi và trần tin có liên hệ mỗi ngày,
lượt đã dùng hôm nay, số còn lại, giờ đếm lại và hạn của khoá. Lời gọi này không bị tính vào trần. Chi tiết trường trả về ở
<a href="/docs/reference">Tra cứu API</a>.</p>
<pre><code>curl -H "Authorization: Bearer &lt;khoá của bạn&gt;" ${thoat(goc)}/v1/me</code></pre>

<h2>Giờ đếm lại</h2>
<p>Cả hai trần đếm lại từ 0 giờ mỗi ngày theo giờ Việt Nam (UTC+7). Con số trần nằm trong thoả thuận của tổ chức bạn và có thể
đổi theo thoả thuận; trang này không ghi con số — trần hiện tại của khoá bạn đọc ở <code>GET /v1/me</code>.</p>`;
  return khung("/docs/layers-and-quotas", "Lớp dữ liệu và hạn mức", than, version);
}

// ── Mã lỗi ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Mọi mã lỗi data-api trả. Test «PB30-AC-3 mã lỗi» rút tập mã và mã HTTP từ chỗ phát trong `src/**` rồi đối chiếu bảng này: thêm
 * một mã lỗi mới mà quên ghi ở đây thì test đỏ gọi tên mã.
 */
export const MA_LOI_DAY_DU: readonly { code: string; status: number; nghia: string; viec: string }[] = [
  { code: "BAD_REQUEST", status: 400, nghia: "Tham số truy vấn sai dạng hoặc thiếu.", viec: "Đọc <code>message</code>, sửa tham số rồi gọi lại." },
  { code: "SOURCE_CODE_NOT_ACCEPTED", status: 400, nghia: "Một tham số tìm nhà hay dự án (<code>project</code>, <code>building</code>, <code>unitNumber</code>, <code>q</code> hay <code>projectId</code>) là mã của nguồn dữ liệu; API không nhận mã nguồn.", viec: "Dùng id nút hoặc tên dự án, tên toà hoặc <code>buildingKey</code>, và số căn như ghi trên căn." },
  { code: "AMBIGUOUS_PROJECT", status: 400, nghia: "Tên dự án khớp nhiều dự án.", viec: "Tìm dự án ở <code>GET /v1/projects?q=…</code> rồi gọi lại với <code>projectId</code> thay cho tên." },
  { code: "AMBIGUOUS_BUILDING", status: 400, nghia: "Tên toà khớp nhiều toà trong dự án.", viec: "Lấy <code>buildingKey</code> của toà ở <code>GET /v1/properties?project=…</code> rồi gọi lại với <code>building=&lt;buildingKey&gt;</code>." },
  { code: "AMBIGUOUS_UNIT", status: 400, nghia: "Số căn khớp nhiều căn trong cùng toà ở danh bạ nên API không chọn thay.", viec: "API chưa có cách gỡ: báo VNRE kèm dự án, toà và số căn đã gửi để danh bạ được làm rõ." },
  { code: "UNAUTHORIZED", status: 401, nghia: "Thiếu khoá, khoá sai, khoá đã thu hồi hoặc hết hạn.", viec: "Kiểm đầu <code>Authorization: Bearer …</code> hoặc <code>X-API-Key</code>; khoá bị thu hồi thì xin khoá mới." },
  { code: "KEY_ENVIRONMENT_MISMATCH", status: 401, nghia: "Khoá thử gọi bản thật, hoặc khoá thật gọi bản mẫu.", viec: "Dùng khoá thử với bản mẫu và khoá thật với bản thật; <code>GET /v1/me</code> trả <code>environment</code> của bản đang gọi." },
  { code: "LAYER_NOT_GRANTED", status: 403, nghia: "Đường này thuộc một lớp dữ liệu mà thoả thuận của khoá không gồm.", viec: "Xem lớp của đường ở trang Lớp dữ liệu và hạn mức; cần thêm lớp thì liên hệ VNRE." },
  { code: "NOT_FOUND", status: 404, nghia: "Đường hoặc bản ghi không có.", viec: "Kiểm lại địa chỉ và mã bản ghi." },
  { code: "MERGED", status: 404, nghia: "Căn hay dự án đã gộp vào một bản ghi khác của danh bạ (toà đã gộp không còn trong danh bạ và trả <code>NOT_FOUND</code>); thân lỗi có trường <code>mergedInto</code> trỏ bản ghi còn dùng.", viec: "Gọi lại với mã trong <code>mergedInto</code> và thay mã cũ trong dữ liệu của bạn." },
  { code: "RETIRED", status: 404, nghia: "Dự án đã ngừng trong danh bạ và không có dự án nhận.", viec: "Đánh dấu ngừng ở bản sao của bạn, đừng xoá căn, tin đã gắn." },
  { code: "GONE", status: 410, nghia: "Đường đã gỡ khỏi API.", viec: "Đọc <code>message</code>: nó nêu đường thay thế khi có (ví dụ <code>/v1/deals</code> → <code>/v1/listings?minBelowMedianPct=</code>, <code>/v1/asset-stats</code> → <code>/v1/price-stats</code>); không có thì bỏ đường này. Lời gọi đã tính lượt." },
  { code: "DAILY_QUOTA_EXCEEDED", status: 429, nghia: "Đã hết trần lượt gọi trong ngày của tổ chức bạn.", viec: "Chờ số giây ở đầu <code>Retry-After</code> rồi gọi lại." },
  { code: "INTERNAL_ERROR", status: 500, nghia: "Lỗi không lường trước ở máy chủ.", viec: "Lời gọi đã tính lượt. Thử lại một lần; lặp lại thì báo VNRE kèm giờ gọi, đừng gọi lặp." },
  { code: "AUTH_NOT_CONFIGURED", status: 503, nghia: "Máy chủ chưa cấu hình xong phần khoá; lỗi phía máy chủ, không do khoá của bạn.", viec: "Báo VNRE." },
  { code: "DATASET_MISMATCH", status: 503, nghia: "Bản API đang trỏ nhầm kho dữ liệu (bản mẫu trỏ dữ liệu thật hoặc ngược lại) nên máy chủ đóng.", viec: "Lỗi cấu hình phía máy chủ, không do khoá của bạn: báo VNRE." },
  { code: "AUTH_UNAVAILABLE", status: 503, nghia: "Kho khoá tạm thời không tới được nên chưa kiểm được khoá.", viec: "Gọi lại sau ít phút." },
  { code: "USAGE_UNAVAILABLE", status: 503, nghia: "Bộ đếm lượt dùng tạm thời không tới được; máy chủ không phục vụ khi chưa đếm được.", viec: "Gọi lại sau ít phút." },
  { code: "ROUTE_LAYER_NOT_DECLARED", status: 503, nghia: "Đường chưa được gán lớp dữ liệu nên máy chủ đóng đường ấy.", viec: "Báo VNRE." },
  { code: "HIDDEN_SOURCES_NOT_CONFIGURED", status: 503, nghia: "Danh sách tin rao tạm đóng vì cấu hình lọc nguồn chưa đọc được.", viec: "Lỗi cấu hình phía máy chủ, lời gọi đã tính lượt: báo VNRE, đừng gọi lặp tới khi được báo đã sửa." },
  { code: "LISTING_KEY_NOT_CONFIGURED", status: 503, nghia: "Máy chủ chưa cấu hình xong phần mã tin (<code>listingKey</code>).", viec: "Lời gọi đã tính lượt; báo VNRE. Trong lúc chờ: danh sách tin vẫn gọi được nếu lọc bỏ loại thuê ngắn hạn; đường một tin <code>/v1/listings/&lt;listingKey&gt;</code> đóng tới khi sửa xong." },
  { code: "DIRECTORY_UNAVAILABLE", status: 503, nghia: "Danh bạ nhà (dự án, toà, căn) chưa có hoặc chưa đủ trên bản API này.", viec: "Lời gọi đã tính lượt: báo VNRE, đừng gọi lặp tới khi được báo danh bạ đã lên." },
];

export function trangMaLoi(_goc: string, version: string): string {
  const hang = MA_LOI_DAY_DU.map(
    (m) => `<tr data-code="${thoat(m.code)}"><td><code>${m.status}</code></td><td><code>${thoat(m.code)}</code></td><td>${m.nghia}</td><td>${m.viec}</td></tr>`,
  ).join("\n");
  const than = `<h1>Mã lỗi</h1>
<p>Lỗi trả JSON dạng <code>{"error": {"code": "…", "message": "…"}}</code>. Dựa vào <code>code</code> để xử lý; <code>message</code>
là câu giải thích cho người đọc và có thể đổi chữ.</p>
<p>Mã <code>5xx</code> là lỗi phía máy chủ, không do lời gọi của bạn. Mã trả trước hoặc tại bước hạn mức
(<code>AUTH_NOT_CONFIGURED</code>, <code>AUTH_UNAVAILABLE</code>, <code>ROUTE_LAYER_NOT_DECLARED</code>,
<code>USAGE_UNAVAILABLE</code>) không tính lượt; mã trả sau bước ấy đã tính lượt — xem
<a href="/docs/layers-and-quotas">Lớp dữ liệu và hạn mức</a>.</p>
<table>
<thead><tr><th>HTTP</th><th>code</th><th>Ý nghĩa</th><th>Nên làm</th></tr></thead>
<tbody>
${hang}
</tbody>
</table>`;
  return khung("/docs/errors", "Mã lỗi", than, version);
}

// ── Nhật ký thay đổi và phiên bản ────────────────────────────────────────────────────────────────────────────────────

/**
 * Nhật ký, mới nhất trước. Mục đầu phải mang đúng `API_VERSION` (test đỏ khi tăng phiên bản mà quên ghi). `commit` là commit đặt
 * phiên bản ấy trong kho; `ngay` là ngày của commit theo giờ Việt Nam (test kiểm cả hai).
 */
export const NHAT_KY: readonly { version: string; ngay: string; commit: string; thay_doi: string[] }[] = [
  {
    version: "0.3.2",
    ngay: "2026-12-24",
    commit: "0ca9fc69e44bc79c195c3ae6c3f9700c51b0e5a7",
    thay_doi: [
      "Tin đất: <code>propertySubType</code> đổi từ <code>Unimproved Land</code> sang <code>null</code>; đọc <code>propertyType</code> = <code>Land</code>. Tin cho thuê đất nay có <code>propertyType</code> = <code>Land</code>, trước đó <code>null</code>.",
      "<code>streetName</code> của tin rao không còn số nhà và số ngõ: «12 Phố Huế» nay trả «Phố Huế». Tin chỉ ghi số, không có tên đường thì trường này là <code>null</code>.",
      "<code>subzoneCount</code> của dự án chỉ đếm phân khu có tên riêng: không gồm cụm toà bên trong phân khu, khu theo loại hàng (thương mại dịch vụ, bãi xe) và phân khu đã ngừng. Số của vài dự án lớn giảm. Dự án có phân khu trong danh bạ mà trước đó trả <code>null</code> nay trả số đếm.",
      "<code>complexName</code> của toà nằm ở khu theo loại hàng hay ở cụm không thuộc phân khu nào là <code>null</code>. Trước đó trường này trả tên khu hay tên cụm.",
    ],
  },
  {
    version: "0.3.1",
    ngay: "2026-12-23",
    commit: "74173c53344db821ceebb24def62f6afe95e82f6",
    thay_doi: [
      "Toà nằm sâu trong dự án (trong một cụm của phân khu chẳng hạn) nay có <code>projectId</code> và <code>subdivisionName</code>: dự án gần toà nhất. Trước đó hai trường này là <code>null</code>.",
      "<code>complexName</code> của toà trong cụm đổi từ tên cụm sang tên phân khu chứa cụm.",
      "<code>buildingCount</code>, <code>unitCount</code> của dự án có các toà ấy tăng theo, và <code>/v1/properties?project=</code> trả đủ các toà ấy.",
    ],
  },
  {
    version: "0.3.0",
    ngay: "2026-12-21",
    commit: "82bc3fff98a8121b696cef6c045c81859901309d",
    thay_doi: [
      "Danh bạ dự án: <code>/v1/projects</code> tìm dự án theo tên, tên khác hay tên cũ (<code>q</code>), lọc theo tỉnh (<code>stateOrProvince</code>); <code>/v1/projects/&lt;projectId&gt;</code> trả một dự án.",
      "Giữ bản sao danh sách dự án: <code>updatedSince</code> chỉ trả dự án đổi sau mốc, <code>meta.asOf</code> là mốc cho lần gọi sau. Mỗi dự án có <code>modificationTimestamp</code> và <code>status</code>.",
      "<code>projectId</code> đã trả ra thì luôn tra được: dự án đã gộp trả <code>404 MERGED</code> kèm <code>mergedInto</code>, dự án đã ngừng trả <code>404 RETIRED</code>.",
      "Mã nhà <code>universalPropertyId</code> mang tiền tố <code>urn:vnre:upi:</code>. Mã lưu trước đó với tiền tố khác thì lấy lại từ <code>/v1/properties</code>.",
      "Điều khoản thêm đoạn «Danh bạ dự án.».",
    ],
  },
  {
    version: "0.2.0",
    ngay: "2026-11-28",
    commit: "a80d389d929291e5a81b8ee0cff8ee7421d0676e",
    thay_doi: [
      "Tin rao theo khung RESO Data Dictionary 2.1: mỗi tin có loại (bán, thuê dài hạn, thuê ngắn hạn) và tên trường RESO.",
      "Thêm đường <code>/v1/price-stats</code>; <code>/v1/deals</code> và <code>/v1/asset-stats</code> trả <code>410</code>.",
      "Bổ sung sau đó trong cùng phiên bản (không phá tương thích): khoá theo tổ chức, bốn lớp dữ liệu, trần lượt gọi mỗi ngày, khối liên hệ người bán cho khoá có L3 kèm trần tin có liên hệ, bản mô tả <code>/openapi.json</code> đủ tham số và mã lỗi.",
    ],
  },
  {
    version: "0.1.0",
    ngay: "2026-10-22",
    commit: "612257c871b90d7d28440229d4dd9da31e62dd4e",
    thay_doi: ["Bản đầu: thị trường, tin rao, độ phủ dữ liệu và bản mô tả <code>/openapi.json</code>."],
  },
];

export function trangNhatKy(_goc: string, version: string): string {
  const muc = NHAT_KY.map(
    (m) => `<h2 id="v${thoat(m.version)}"><code>${thoat(m.version)}</code> · ${thoat(m.ngay)}</h2>
<ul>
${m.thay_doi.map((t) => `<li>${t}</li>`).join("\n")}
</ul>`,
  ).join("\n");
  const than = `<h1>Nhật ký thay đổi và phiên bản</h1>
<p>Phiên bản đang chạy: <code>${thoat(version)}</code> — cũng là trường <code>version</code> của <code>/health</code> và
<code>info.version</code> của <code>/openapi.json</code>.</p>
<p>Thay đổi không phá tương thích (thêm đường, thêm trường, thêm mã lỗi) có thể vào trong cùng phiên bản. Thay đổi phá tương thích
(đổi tên hay bỏ trường, đổi ý nghĩa) tăng phiên bản và được ghi trên trang này trước khi có hiệu lực.</p>
${muc}`;
  return khung("/docs/changelog", "Nhật ký thay đổi", than, version);
}

// ── Điều khoản và chính sách dữ liệu ─────────────────────────────────────────────────────────────────────────────────

/**
 * Năm đoạn Mạnh duyệt nguyên văn ở Cổng Phạm vi 13/12 (Hỏi-3), và đoạn «Danh bạ dự án.» duyệt 21/12 (PB41 Hỏi-2). Test so trang với
 * khối trích ở design doc của từng vòng, không với hằng này.
 */
const DIEU_KHOAN: readonly [string, string][] = [
  [
    "Phạm vi dùng.",
    "Dữ liệu chỉ dùng trong sản phẩm hay quy trình nội bộ của tổ chức bạn, theo thoả thuận đã ký với VNRE. Không bán lại, không cho thuê lại, không công bố lại dưới dạng bộ dữ liệu.",
  ],
  [
    "Danh bạ dự án.",
    "Bạn được lưu danh sách dự án (/v1/projects) trong sản phẩm của mình để người dùng của bạn chọn dự án, và được hiện tên dự án cho khách ở những căn, tin mà bạn đang phục vụ. Không phát lại trọn danh sách hay một phần lớn của nó cho bên ngoài, dưới dạng tệp, API hay trang tra cứu. Khi thoả thuận chấm dứt, bạn giữ tên dự án đã gắn vào căn, tin của mình và xoá phần danh sách còn lại trong 30 ngày.",
  ],
  [
    "Liên hệ người bán (lớp L3).",
    "Tên và số điện thoại người bán chỉ dùng để liên hệ về đúng tin rao đó. Không gom số thành danh sách, không gọi điện hay nhắn tin quảng cáo hàng loạt, không bán hay chia sẻ số cho bên thứ ba. Trần tin có liên hệ mỗi ngày là lớp chặn việc lấy số hàng loạt.",
  ],
  ["Hạn mức.", "Không vượt trần bằng cách chia lời gọi qua nhiều khoá hay nhiều tổ chức."],
  [
    "Khoá.",
    "Khoá thuộc tổ chức được cấp; không chia sẻ cho bên khác. VNRE có thể thu hồi khoá khi dữ liệu bị dùng sai điều khoản.",
  ],
  ["Nguồn dữ liệu.", "Dữ liệu được VNRE tổng hợp và chuẩn hoá; tài liệu không nêu tên nguồn gốc."],
];

export function trangDieuKhoan(_goc: string, version: string): string {
  const doan = DIEU_KHOAN.map(([tieu, noi]) => `<p><strong>${thoat(tieu)}</strong> ${thoat(noi)}</p>`).join("\n");
  const than = `<h1>Điều khoản và chính sách dữ liệu</h1>
${doan}`;
  return khung("/docs/terms", "Điều khoản", than, version);
}

// ── Trạng thái ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Trang Trạng thái: khi mở, gọi `/health` cùng gốc (đường tương đối) một lần và hiện `status`, `version` cùng giờ đọc. Gọi hỏng
 * (mạng, mã khác 200, JSON thiếu trường) → trạng thái lỗi kèm nút «Thử lại». Không gọi địa chỉ nào khác, không lịch sử.
 */
export function trangTrangThai(_goc: string, version: string): string {
  const than = `<h1>Trạng thái</h1>
<p>Trang hỏi đường <code>/health</code> của chính bản API bạn đang mở. Kết quả chỉ cho biết bản API này đang trả lời và phiên bản
của nó; trang không kiểm từng nguồn dữ liệu và không lưu lịch sử.</p>
<div id="trang-thai" aria-live="polite">
<p id="tt-dong">Đang hỏi máy chủ…</p>
<button type="button" id="tt-thu-lai" hidden>Thử lại</button>
</div>
<script id="hoi-trang-thai">
(function () {
  var dong = document.getElementById("tt-dong");
  var nut = document.getElementById("tt-thu-lai");
  function loi(lyDo) {
    dong.textContent = "Không hỏi được máy chủ (" + lyDo + ").";
    nut.hidden = false;
  }
  function hoi() {
    nut.hidden = true;
    dong.textContent = "Đang hỏi máy chủ…";
    fetch("/health", { cache: "no-store" })
      .then(function (r) {
        if (r.status !== 200) throw new Error("mã " + r.status);
        return r.json();
      })
      .then(function (j) {
        if (!j || typeof j.status !== "string" || typeof j.version !== "string") throw new Error("thân trả về thiếu trường");
        dong.textContent = "Trạng thái: " + j.status + " · phiên bản " + j.version + " · lúc " + new Date().toLocaleString("vi-VN");
      })
      .catch(function (e) {
        loi(e && e.message ? e.message : "lỗi mạng");
      });
  }
  nut.addEventListener("click", hoi);
  hoi();
})();
</script>`;
  return khung("/docs/status", "Trạng thái", than, version);
}

// ── Danh sách cho phép ───────────────────────────────────────────────────────────────────────────────────────────────

/** Danh sách cho phép của đường hứng `GET /docs/*`: đường → hàm dựng trang. Ngoài danh sách → 404 (xem `ganTrangDocs`). */
export const TRANG_THAM_CHIEU: ReadonlyMap<string, (goc: string, version: string) => string> = new Map([
  ["/docs/layers-and-quotas", trangLopVaHanMuc],
  ["/docs/errors", trangMaLoi],
  ["/docs/changelog", trangNhatKy],
  ["/docs/terms", trangDieuKhoan],
  ["/docs/status", trangTrangThai],
]);
