# PL37 — Hiện toà, phân khu nguyên văn theo tin đăng (hien-toa-phan-khu-nguyen-van)

Hàng PL37, mốc MS5a (05/12). Ô cơ hội: `_acceptance/hien-toa-phan-khu-nguyen-van/opportunity.md`. Sổ quyết định:
`_acceptance/hien-toa-phan-khu-nguyen-van/decisions.jsonl`.

## 1. Vấn đề

Trang tin trên Invest hiện «Toà · theo tin đăng» từ `sale_offers.block_raw` (VT0, #646). Đọc gộp S03 (`silver_labels`,
`dg3-s03-v3`, ô `o.building`, `o.subzone` gồm `v`, `cc`, `trich`, `trich_ok`) đọc ra toà, phân khu cho nhiều tin mà `block_raw`
trống, nhưng kết quả ấy chỉ nằm ở máy thu và không lên trang. Hàng này đưa phần đọc gộp đáng tin — có câu trích thật và giá
trị nằm trong câu trích — lên Trang tin dưới cùng nhãn của VT0, không đổi bộ phân xử và không gắn nút.

## 2. Khác VT0 ở đâu (lời GS 02/12)

| | VT0 (đã gộp) | PL37 |
|---|---|---|
| Nguồn giá trị | `sale_offers.block_raw` (phát biểu luật) | Đọc gộp S03, ba điều kiện (căn cứ `chu_bai`, `trich_ok`, giá trị nằm trong câu trích) |
| Ô | dòng «Toà · theo tin đăng» | CÙNG dòng ấy khi `block_raw` trống; thêm dòng «Phân khu · theo tin đăng» |
| Nhãn | hằng `OFFER_BLOCK_LABEL` | cùng hằng; thêm hằng anh em cho phân khu |
| Tin đã gắn nút | hiện `block_raw` | hiện tên Danh bạ, nhãn trơn, không dòng «theo tin đăng» (Hỏi-2, khi bảng VT1 có trên cloud) |

Luật một dòng: mỗi tin tối đa MỘT dòng toà và MỘT dòng phân khu. Thứ tự lấy giá trị toà: tên Danh bạ (tin đã gắn nút, Hỏi-2)
→ `block_raw` → toà đọc từ bài. Dòng phân khu chỉ hiện khi tin chưa gắn nút.

## 3. Bảng phủ ca

Số đếm trên bản chép DB máy thu ở M5 (dữ liệu tới 28/11, giao dịch chỉ đọc; `discovery/phu-ca-m5.json`), tin căn hộ S03, tổng
9.006 (thuê 5.453).

| Ca | Số tin | Trang hiện gì sau hàng | Ai đọc đầu ra này phía sau |
|---|---|---|---|
| Đã gắn nút, có `block_raw` | 4.184 | tên Danh bạ nhãn trơn (Hỏi-2); bảng VT1 vắng thì `block_raw` như VT0 | nhà đầu tư; VT2 thêm «theo danh bạ» |
| Đã gắn nút, không `block_raw` | 722 | tên Danh bạ nhãn trơn (Hỏi-2); bảng vắng thì không dòng | như trên |
| Xung đột gắn | 44 | như tin chưa gắn | — |
| Chưa gắn, có `block_raw` | 880 | `block_raw` (VT0), không đổi; 559 tin trong đó có toà đọc gộp đạt — bỏ qua | nhà đầu tư |
| Chưa gắn, không `block_raw`, đúng một toà đọc đạt | 691 | toà đọc từ bài, «Toà · theo tin đăng» | nhà đầu tư |
| Chưa gắn, không `block_raw`, hai toà đọc đạt khác nhau | 20 | không dòng toà (bài mâu thuẫn) | — |
| Chưa gắn, không `block_raw`, chỉ phân khu đạt | 254 | «Phân khu · theo tin đăng» | nhà đầu tư |
| Chưa gắn, không `block_raw`, toà và phân khu cùng đạt | 31 | hai dòng: toà và phân khu | nhà đầu tư |
| Chưa gắn, toà đọc ra mà trượt điều kiện | 191 | không dòng | — |
| Chưa gắn, không gì | 2.211 | không dòng | — |
| So giá theo toà, liên kết nút | — | KHÔNG đọc cột mới | `deals.ts`, `offer_building`, `offer_registry_link` |
| Tên nguồn thật trong giá trị | — | về NULL trước khi rời máy (sync) và `cheDinhDanh` trên trang | — |

Ngoài phạm vi, vì: S05, S06 (không có đọc gộp); thẻ trang danh sách (câu giao nói «mở một tin»).

Tăng số tin hiện toà hoặc phân khu (mẫu 28/11): nền đang hiện (`block_raw` có) 5.064 (56,2%); đọc từ bài thêm 945 (691 + 254);
tên Danh bạ thêm 722 khi Hỏi-2 có và bảng VT1 có trên cloud. Ngưỡng sống của ô (+1.000) đạt khi có cả hai phần; chỉ phần đọc
từ bài thì rơi vào khoảng iterate (500–1.000).

## 4. Thiết kế

1. **Máy thu, migration `159_nguyen_van_theo_tin.sql`** (số giám sát cấp 02/12): hai cột `sale_offers.building_name_post` và `subdivision_name_post` (text, rỗng
   được; RESO `BuildingName`, `SubdivisionName` biến thể «theo tin đăng» — khai ở `pipeline/mappings.yaml`).
2. **Bước điền** trong transform S03 (sau bước gắn PL20): hàm thuần `nguyenVanTheoTin(baiDoc[], chuBai[])` trả
   `{toa, phanKhu}` theo luật: lấy ô của mọi bài của tin; ô đạt khi `cc = 'chu_bai'`, `trich_ok`, câu trích là chuỗi con của chữ
   bài (so sau chuẩn hoá khoảng trắng, NFC) và giá trị nằm trong câu trích (không phân biệt hoa thường); các bài đạt cùng một giá
   trị (so sau `chuanHoaTenToa`) thì lấy giá trị nguyên văn của bài mới nhất, khác nhau thì NULL. Tin đã gắn nút (`offer_building`
   status `gan`) thì cả hai cột NULL. Không ghi `field_assertions`, không đụng `block_raw`.
3. **Sync**: thêm hai cột vào `CLOUD_ALLOW.sale_offers`; giá trị chứa tên nguồn thật về NULL trước khi rời máy (cùng bộ che
   đang dùng cho `seller_name`). DDL cloud qua `ap.md` sau lời Mạnh (Hỏi-1).
4. **App**: `getPublicOffer` đọc thêm hai cột (an toàn khi cột vắng trên cloud: dò cột một lần như `hasDealRanks`);
   `offerFacts` dựng dòng toà theo thứ tự ở mục 2 và dòng phân khu; tên Danh bạ khi có `offer_registry_link` +
   `registry_buildings` (Hỏi-2).
5. **CONTEXT.md**: thêm «Phân khu · theo tin đăng» (code `subdivision_name_post`), sửa dòng «Toà · theo tin đăng» thêm code
   `building_name_post`.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng
- Suôn sẻ: thẻ tin trên trang Bán/Cho thuê → Trang tin → khối Thông số có dòng «Toà · theo tin đăng» hoặc «Phân khu · theo tin
  đăng» (điểm ra: quay lại danh sách)
- Biên: tin không có gì đạt chuẩn — không dòng nào, không chữ «chưa biết»; tin có cả toà và phân khu — hai dòng liền nhau
- Lỗi & quay lại: cột mới chưa có trên cloud — trang như hôm nay (dòng VT0), không lỗi

### 2. Kiểm kê màn
| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Trang tin `/vn/.../listing/[id]` | đọc thông số một tin | từ thẻ tin / về danh sách |

### 3. Bảng trạng thái
<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-listing-toa-theo-tin | Trang tin | dòng «Toà · theo tin đăng: S2.05» | đọc tiếp, liên hệ người bán |
| ST-listing-phan-khu-theo-tin | Trang tin | dòng «Phân khu · theo tin đăng: The Rainbow» | như trên |
| ST-listing-toa-danh-ba | Trang tin | dòng «Toà: S2.05» (tên Danh bạ, Hỏi-2) | như trên |
| ST-listing-khong-toa | Trang tin | không dòng toà, không dòng phân khu | như trên |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi
- Giá trị hiện nguyên văn (giữ hoa thường của bài), cắt khoảng trắng hai đầu; không link.

### 5. Xuất xứ component
| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `offerFacts` trong `offer-body.tsx` | mở rộng | thêm dòng vào danh sách thông số sẵn có |

### 6. Khuôn IA đã chọn + căn cứ
Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: luồng hiển nhiên — chỉ thêm dòng vào khối Thông số của trang chi tiết đã có, không tra.

### 7. Thẻ việc
| Trường | Giá trị |
|---|---|
| Ai dùng | nhà đầu tư |
| Việc chính | xem một tin nằm ở toà, phân khu nào |
| Tần suất | mỗi ngày |
| Số bản ghi | một |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## 5. Đo

- Máy thu (bản chép M5, chỉ đọc): số tin hiện toà hoặc phân khu trước và sau qua loader và `offerFacts` thật so câu đếm độc lập.
- Cloud: sau DDL và lượt sync (lời Mạnh), đếm cùng thước trên cloud; chưa có lời thì ô cloud ghi «chưa đo».
