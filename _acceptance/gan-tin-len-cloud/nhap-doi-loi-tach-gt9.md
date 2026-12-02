# Nháp đổi lời — VT1 gộp trước GT9 (ĐÃ ÁP 02/12)

Trạng thái: **ĐÃ ÁP** (Mạnh 01/12 17:3xZ «VT1: đồng ý tách khỏi GT9; cho cả (a) và (b).»). GS 01/12 chốt tách VT1 khỏi GT9 để giữ hạn MS5a 05/12; ba chỗ dưới đây đổi lời hợp đồng đã ký
(Cổng Phạm vi 01/12 08:01Z). Mạnh trả lời «đồng ý» thì áp đúng nguyên văn cột «Sau» vào `contract.md` và `evals.yaml`, ghi một dòng
sổ `supersedes` kèm lời Mạnh; không trả lời hay từ chối thì giữ nguyên hợp đồng và VT1 chờ GT9.

Câu hỏi GS đem lên: «VT1 gộp trước GT9: ca tin đọc từ ảnh của AC-4 thay bằng test chốt (GT9 vào thì phải thêm bảng gắn vào bộ lọc tin
ảnh, không thì đỏ), ca tin ảnh thật đo sau GT9 — đồng ý?»

## Vì sao

- Trên main hôm nay chưa có tin S03 đọc từ ảnh trong `sale_offers` (GT9 chưa gộp, chưa áp 119), nên `offer_registry_link` lọc theo
  tin sống là đủ.
- Khi GT9 gộp sau: GT9 lọc tin ảnh theo từng bảng (`IMAGE_ONLY_ROWS`), còn `offer_registry_link` lọc theo view `sale_offers` của máy
  thu (vẫn chứa tin ảnh). Thiếu một mục thì dòng gắn của tin ảnh lên cloud. Test chốt `VT1-AC-4/chot-tin-anh` (commit 37f6940c4) đỏ ngay
  trên PR gộp GT9 nếu thiếu mục đó; ca tin ảnh thật `VT1-AC-4/tin-anh` tự chạy khi export có mặt.

## Ba chỗ đổi

### 1. contract.md — AC-4

Trước:

> dòng `offer_registry_link` chỉ gồm tin còn sống ở `sale_offers` (bảng con của tin sống) và không gồm tin S03 đọc từ ảnh (GT9,
> `IMAGE_ONLY_ROWS`);

Sau:

> dòng `offer_registry_link` chỉ gồm tin còn sống ở `sale_offers` (bảng con của tin sống); khi sync-cloud có bộ lọc tin đọc từ ảnh
> (`IMAGE_ONLY_ROWS`, GT9) thì mọi bảng FILL là con của `sale_offers`, gồm `offer_registry_link`, phải có mục lọc (test chốt đỏ khi
> thiếu, nêu tên bảng);

### 2. evals.yaml — E4 `expected`

Trước:

> tin S03 đọc từ ảnh (cấy view s03_image_offer_ids) có dòng gắn mà không có trong payload. … bỏ mục IMAGE_ONLY_ROWS thì ca «tin ảnh»
> đỏ nêu offer_registry_link

Sau:

> chốt VT1-AC-4/chot-tin-anh: có IMAGE_ONLY_ROWS mà thiếu mục của một bảng con của sale_offers thì đỏ nêu tên bảng, đối chứng hai chiều
> trên module giả (thiếu → nêu tên, đủ → rỗng, chưa có → bỏ qua); ca tin ảnh thật (cấy view s03_image_offer_ids) chạy khi export có mặt,
> bỏ qua có lý do khi chưa. … gỡ mục offer_registry_link khỏi IMAGE_ONLY_ROWS (sau GT9) thì chốt đỏ nêu offer_registry_link

### 3. contract.md — Notes và Known limits

Bỏ ở Notes:

> Trùng tệp `pipeline/sync-cloud.mjs` với GT9 (U2): viết mã sau khi GT9 gộp; ca tin ảnh của E4 bắt buộc trước Cổng Bằng chứng.

Thêm ở Notes:

> VT1 gộp trước GT9 (GS 01/12, lời Mạnh …): bên gộp sau giải xung đột `pipeline/sync-cloud.mjs` và thêm `offer_registry_link` vào
> `IMAGE_ONLY_ROWS`; test chốt giữ việc này.

Thêm ở Known limits:

> Ca tin đọc từ ảnh thật của AC-4 chỉ chạy sau khi GT9 gộp; tới lúc đó chưa có tin ảnh nào trong `sale_offers`, và test chốt thay
> phần bảo đảm. Số chạy thử ở `ap.md` đo lại lúc áp, cùng giờ.
