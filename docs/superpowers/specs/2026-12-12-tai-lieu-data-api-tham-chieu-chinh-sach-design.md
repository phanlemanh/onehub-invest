# PB30 tài liệu tham chiếu chính sách — thiết kế

Hàng PB30 (đợt `cong-nha-phat-trien-1212`, ROADMAP §3 mục 76, luật 9 «Mặt thứ ba»). PB29 đã dựng khung `/docs` và bốn trang vào
việc. Hàng này thêm năm trang tham chiếu và chính sách: Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi và phiên bản, Điều khoản
và chính sách dữ liệu, Trạng thái. Hồ sơ: `_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/`.

## Mục tiêu

Lập trình viên của khách API tự tra được ở `/docs`, không phải hỏi người phụ trách:
- mọi mã lỗi data-api có thể trả, kèm mã HTTP và việc nên làm;
- khoá của mình đọc được lớp nào, trần lượt gọi và trần tin có liên hệ tính ra sao;
- API đang ở phiên bản nào và đã đổi gì;
- được và không được dùng dữ liệu thế nào, nhất là khối liên hệ người bán (L3);
- bản API mình đang gọi có đang trả lời không.

## Không làm (dời đi đâu)

- Triển khai lên Vercel, `PUBLIC_URL`, DNS `vnre.io`, `/sync-public`, khoá thật: lời riêng của Mạnh (mục 76).
- Trang Trạng thái có lịch sử, tỉ lệ sống, cảnh báo: không có nguồn số; trang chỉ đọc `/health` lúc mở.
- `/health` kiểm thêm DB: sửa `app.ts` là tệp của PB28 lúc này; ghi Notes.
- Thử gọi trên trang, SDK (PB34); bảng điều khiển khách (PB33); khoá thử trên dữ liệu mẫu (PB31).
- Bản tiếng Anh của năm trang: PB29 đã chốt tiếng Việt cho trang viết tay.

## Cách phục vụ — hai lối đăng ký đường (Hỏi-1 cho Mạnh)

PB29 đăng ký bốn đường riêng trong `data-api/src/docs/pages.ts` (`ganTrangDocs`), mỗi đường một dòng lớp `none` ở
`contract/route-layers.ts`, và một đường hứng `GET /docs/*` (lớp `none`) trả 404 cho địa chỉ tài liệu lạ.

**Lối 1 (khuyến nghị):** năm trang mới đi qua chính `GET /docs/*`. Handler tra đường trong MỘT danh sách cho phép cố định (`Map`
đường → hàm dựng trang); ngoài danh sách → 404 `NOT_FOUND` như cũ.
- Được: không sửa bảng đường → lớp và hai test đã ký của PB12, PB14 mỗi lần thêm trang (PB31 còn thêm trang tĩnh).
- Mất: bảng đường không có dòng riêng cho năm trang; khác kiểu với bốn trang PB29 (mỗi trang một dòng).
- Bốn điều kiện bắt buộc (vào hợp đồng, AC-1, AC-2):
  - (i) chỉ phục vụ từ danh sách cho phép cố định; ngoài danh sách → 404;
  - (ii) mỗi trang 200 không cần khoá, 0 truy vấn DB;
  - (iii) chiều đỏ: đường lạ dưới `/docs/` trả 404; thêm một mục vào danh sách mà thiếu trang thì test đỏ;
  - (iv) không gì dưới `/docs/*` đọc dữ liệu hay đổi nội dung theo tham số truy vấn.

**Lối 2:** mỗi trang một dòng `GET /docs/<slug>` trong `ROUTE_LAYERS`, như PB29.
- Được: bảng đường đầy đủ, một kiểu.
- Mất: sửa `bang-duong-lop.test.ts`, `khoa-khach.test.ts` (test đã ký PB12, PB14) thêm một lần (dòng Treo ở Cổng Bằng chứng), và
  phải chờ PB28 (#764) vào main vì PB28 đang sửa đúng các tệp ấy. AC-1 đổi thành «năm dòng `none` mới trong bảng», AC-10 bỏ vế
  «tệp của PB28 không đổi».

Nội dung năm trang là chuỗi HTML dựng trong mã (`data-api/src/docs/tham-chieu.ts`, tệp mới), dùng `khung()` của PB29; thanh điều
hướng `TRANG_DOCS` (khung.ts) thêm năm mục, thứ tự: Tổng quan · Bắt đầu nhanh · Xác thực · Tra cứu API · Lớp dữ liệu và hạn mức ·
Mã lỗi · Nhật ký thay đổi · Điều khoản · Trạng thái.

Slug (luật URL tiếng Anh, thêm vào `CONTEXT.md` cùng nhãn): `/docs/layers-and-quotas`, `/docs/errors`, `/docs/changelog`,
`/docs/terms`, `/docs/status`.

## Năm trang

### Lớp dữ liệu và hạn mức (`/docs/layers-and-quotas`)

- Bảng bốn lớp rút từ `DATA_LAYERS` và đường của mỗi lớp rút từ `ROUTE_LAYERS` (như Tổng quan — không ghi tay).
- Hai trần tính theo tổ chức (cộng mọi khoá của tổ chức), đếm lại từ 0 giờ giờ Việt Nam:
  - trần lượt gọi mỗi ngày: đầu `X-RateLimit-Limit`, `X-RateLimit-Remaining`; hết lượt → 429 `DAILY_QUOTA_EXCEEDED` kèm `Retry-After`;
  - trần tin có liên hệ người bán mỗi ngày (chỉ khoá có L3): đầu `X-Contact-Limit`, `X-Contact-Remaining`.
- Không in con số trần: trần nằm trong thoả thuận từng khách, đổi được mà không triển khai lại.
- Dòng trỏ `GET /v1/me` để khách tự xem lớp, trần, lượt đã dùng: CHỈ viết sau khi PB28 vào main (GS phán 12/12 — tài liệu không
  mô tả đường chưa tồn tại). Phép đo là quan hệ hai chiều: trang nhắc `/v1/me` khi và chỉ khi `/openapi.json` có đường ấy (AC-5).

### Mã lỗi (`/docs/errors`)

Một bảng: mã HTTP · `code` · ý nghĩa · việc nên làm. Danh sách rút từ mã nguồn, không viết tay (GS phán (c)).

Bảng phủ ca — đếm từ `data-api/src/**` (trừ `src/docs/`) tại 312947c1, khuôn chuỗi `"[A-Z]+(_[A-Z0-9]+)+"` hoặc `"[A-Z]{4,}"`:

| `code` | HTTP | Chỗ phát | Ai đọc đầu ra phía sau |
|---|---|---|---|
| UNAUTHORIZED | 401 | middleware/auth.ts | khách: khoá thiếu, sai, thu hồi, hết hạn |
| LAYER_NOT_GRANTED | 403 | middleware/layer-grant.ts | khách: thoả thuận thiếu lớp |
| DAILY_QUOTA_EXCEEDED | 429 | middleware/quota.ts | khách: chờ `Retry-After` |
| AUTH_NOT_CONFIGURED | 503 | middleware/auth.ts | khách báo OneHub; lỗi máy chủ |
| AUTH_UNAVAILABLE | 503 | middleware/auth.ts | khách: thử lại sau (PB29 Ngoài-1, Ngoài-2) |
| USAGE_UNAVAILABLE | 503 | middleware/quota.ts | khách: thử lại sau (PB29 Ngoài-2) |
| ROUTE_LAYER_NOT_DECLARED | 503 | contract/route-layers.ts | khách báo OneHub (PB29 Ngoài-2) |
| HIDDEN_SOURCES_NOT_CONFIGURED | 503 | lib/nguon-an.ts, routes/listings.ts | khách báo OneHub |
| LISTING_KEY_NOT_CONFIGURED | 503 | routes/listings.ts | khách báo OneHub |
| DIRECTORY_UNAVAILABLE | 503 | routes/properties.ts | khách: thử lại sau |
| BAD_REQUEST | 400 | nhiều route, error-handler | khách sửa tham số |
| SOURCE_CODE_NOT_ACCEPTED | 400 | routes/properties.ts | khách dùng id nút hoặc tên dự án |
| AMBIGUOUS_PROJECT / AMBIGUOUS_BUILDING / AMBIGUOUS_UNIT | 400 | routes/properties.ts | khách thu hẹp truy vấn |
| NOT_FOUND | 404 | app.ts, nhiều route | khách |
| GONE | 410 | deals, asset-stats, markets insights | khách bỏ đường đã gỡ |
| INTERNAL_ERROR | 500 | middleware/error-handler.ts | khách thử lại, báo OneHub nếu lặp |

Ba chuỗi cùng khuôn mà không phải mã lỗi, loại bằng danh sách đóng: `BEGIN`, `COMMIT`, `ROLLBACK` (câu SQL). (Bản duyệt ở Cổng
Phạm vi xếp cả `MERGED` vào đây — sai: `properties.ts` phát `MERGED` 404 kèm `mergedInto`; vòng 1 S4 bắt, vòng 2 đưa nó vào trang
Mã lỗi, dòng sổ revisit ghi việc đổi.) Test dựng tập mã từ mã nguồn trừ danh sách ấy rồi so BẰNG với tập mã trên trang: thêm một mã lỗi mới mà trang thiếu → đỏ,
có tên mã. Lời hàng lộ trình ghi `RATE_LIMITED`; mã thật là `DAILY_QUOTA_EXCEEDED` → Hỏi-2, đề xuất theo mã.

Trang Xác thực (PB29) thêm một dòng dẫn sang trang Mã lỗi; bảng bốn mã của nó giữ nguyên.

### Nhật ký thay đổi và phiên bản (`/docs/changelog`)

- Một danh sách mục `{ version, ngay, thay_doi[] }` khai trong mã, mới nhất trước.
- Mục đầu mang đúng `API_VERSION`: tăng phiên bản mà quên ghi nhật ký thì test đỏ.
- Hai mục đầu rút từ lịch sử commit data-api: 0.2.0 (12/12, PB27 — bản mô tả đủ cho tài liệu, `servers`), 0.1.0 (28/11 — hợp đồng
  RESO DD 2.1, khoá khách, lớp, hạn mức, khối liên hệ). Chữ cuối cùng chép ở S3 từ commit thật.
- Một đoạn nói luật phiên bản: đổi không phá tương thích tăng số giữa; đổi phá tương thích báo trước trên trang này.

### Điều khoản và chính sách dữ liệu (`/docs/terms`) — Hỏi-3

Chữ trang là cam kết pháp lý với đối tác: Mạnh duyệt NGUYÊN VĂN ở Cổng Phạm vi. Bản nháp (máy soạn theo khuyến nghị):

> **Phạm vi dùng.** Dữ liệu chỉ dùng trong sản phẩm hay quy trình nội bộ của tổ chức bạn, theo thoả thuận đã ký với OneHub.
> Không bán lại, không cho thuê lại, không công bố lại dưới dạng bộ dữ liệu.
>
> **Liên hệ người bán (lớp L3).** Tên và số điện thoại người bán chỉ dùng để liên hệ về đúng tin rao đó. Không gom số thành danh
> sách, không gọi điện hay nhắn tin quảng cáo hàng loạt, không bán hay chia sẻ số cho bên thứ ba. Trần tin có liên hệ mỗi ngày là
> lớp chặn việc lấy số hàng loạt.
>
> **Hạn mức.** Không vượt trần bằng cách chia lời gọi qua nhiều khoá hay nhiều tổ chức.
>
> **Khoá.** Khoá thuộc tổ chức được cấp; không chia sẻ cho bên khác. OneHub có thể thu hồi khoá khi dữ liệu bị dùng sai điều
> khoản.
>
> **Nguồn dữ liệu.** Dữ liệu được OneHub tổng hợp và chuẩn hoá; tài liệu không nêu tên nguồn gốc.

Trang không nêu tên nguồn thật (luật 6, E10), không hứa mức sẵn sàng hay bồi thường.

### Trạng thái (`/docs/status`)

- Trang tĩnh với một đoạn script nhỏ gọi `fetch("/health")` cùng gốc khi mở trang, hiện `status` và `version` trả về cùng giờ đọc.
- Gọi hỏng (mạng, máy chủ không trả lời, JSON sai) → hiện trạng thái lỗi kèm nút «Thử lại».
- Không gọi địa chỉ nào khác; không lịch sử.
- Ghi rõ trên trang: `/health` chỉ cho biết bản API đang trả lời và phiên bản của nó, không kiểm từng nguồn dữ liệu.

## Phép đo

- Test mới `data-api/test/docs-tham-chieu.test.ts` (không DB) đo AC-1 → AC-8. Không sửa ca đã ký trong `test/docs.test.ts`.
- `scripts/data-api-docs-ten-nguon.mjs` (E10 của PB29) đổi danh sách trang cứng thành đọc `TRANG_DOCS`, để phủ năm trang mới và
  mọi trang sau. Đây là đổi một phép đo đã ký theo hướng nới phủ, ghi ở sổ S1 để duyệt cùng Cổng Phạm vi.
- Bộ đếm truy vấn DB của AC-2 có đối chứng dương (gọi một đường dữ liệu bằng khoá hợp lệ ở chế độ mở → đếm ≥ 1) — vá đúng lớp
  lỗi PB29 Ngoài-4.
- Màn trình duyệt (ui-check): năm trang ở 1280 px; trang Trạng thái hiện `ok` và đúng phiên bản của bản chạy.

## Đường nền

Lấy từ CI của main tại gốc nhánh 312947c1 (như PB29: GS phán 12/12, không chạy lượt riêng trên Mac mini).

## Đặc tả UX

Bỏ — năm trang chữ dùng khung đơn của PB29 (không thuộc design system của app); màn được chụp ở lượt chấm (E-ui).
