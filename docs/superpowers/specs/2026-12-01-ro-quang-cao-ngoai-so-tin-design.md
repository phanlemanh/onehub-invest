# Thiết kế — ro-quang-cao-ngoai-so-tin (GT8, mốc MS4)

Hồ sơ `_acceptance/ro-quang-cao-ngoai-so-tin/`. Hàng GT8 của `docs/plan/lo-trinh.json`, đợt `dinh-vi-gom-tin-s03-1011`.

## Vấn đề

Audit gom tin S03 ngày 10/11 (200 bản chữ, Opus · Sonnet · Haiku gắn nhãn mù; `research-local/s03-gom-tin-audit-20261109/`,
chỉ ở máy thu) cho thấy 13% bản chữ là **rổ hàng** (một bài liệt kê nhiều căn) và 5% là **bài tìm** (bên mua). Luật hiện tại coi
gần như mọi bài có loại là tin rao một căn:

- Rổ hàng: `laRoHang` (`pipeline/transform-zalo.mjs:351`) chỉ dùng để bỏ tầng; bài vẫn thành MỘT tin mang giá căn đầu.
- Bài tìm: luật Yêu cầu chỉ xét khi `parsePost` không ra loại (`suyLoai`, `:662`); bài tìm có chữ «bán/thuê» vẫn thành tin.
- Bảng giá quảng cáo theo khoảng (giá «chỉ từ», «từ X đến Y tỷ», quỹ căn chủ đầu tư): chưa có khái niệm; tin 514 bài là một
  bảng giá như vậy.

Mạnh chốt 10/11 (ROADMAP §3 mục 41): rổ hàng và bảng giá quảng cáo chưa tách được thì không tính vào số tin trên cổng, đếm
riêng ở Ops. Tách rổ thành từng căn là PL18 E2, ngoài vòng này.

## Đo trước (máy thu, chỉ đọc, 01/12)

Trên 198 bản chữ cả ba model đồng ý: 164 `mot_can`, 25 `ro`, 9 `tim`. Số cụm giá khác nhau trong chữ (khuôn số + tỷ/triệu):

| Nhãn | 0 | 1 | 2 | 3 | ≥4 |
|---|---|---|---|---|---|
| mot_can | 37 | 118 | 4 | 0 | 5 |
| ro | 0 | 3 | 3 | 2 | 17 |
| tim | 0 | 9 | 0 | 0 | 0 |

«Từ ba cụm giá» bắt 19/25 rổ và nhầm 5/164 một căn. Ghép thêm luật dòng liệt kê đã có (`laRoHang`) và luật tìm của
Yêu cầu, cộng tín hiệu ngược cho một căn nhiều giá (giá cũ → giá mới, giá/m² cạnh tổng giá), thì ≥ 95% là khả thi — S3 chỉnh luật
trên tập này, thước ở AC-2.

## Phương án

**Nhãn bài trước khi gom, hàm thuần một chỗ.** `nhanBaiS03(chu)` xuất ở `pipeline/transform-zalo.mjs`, trả một trong
`tim` · `ro` · `quang-cao` · `null` (bài rao một căn hay chưa biết). Thứ tự: quảng cáo theo khoảng → rổ → tìm. Luật xác định
(luật 7: model không trên đường ghi); ba model của audit chỉ là thước.

- `quang-cao`: giá dạng khoảng hay sàn («từ … tỷ», «chỉ từ», «… – … tỷ», «giá từ») cùng tín hiệu bảng giá (quỹ căn, chủ đầu tư,
  chiết khấu, chính sách, booking, nhiều loại căn).
- `ro`: từ ba cụm giá khác nhau, hoặc `laRoHang` (từ hai dòng liệt kê mỗi dòng một loại căn); trừ ca một căn nhiều giá.
- `tim`: `laYeuCau` theo luật hiện hành (`LUAT_PL44`), xét cả khi `parsePost` đã ra loại — câu tìm thắng chữ «bán/thuê».

**Đường transform.** Trong vòng đọc bài của `runTransformZalo`: bài `ro`/`quang-cao` không vào gom (không thành tin), đếm vào
kết quả `bai_ro`, `bai_quang_cao` và in một dòng log; bài `tim` vào nhánh Yêu cầu như hôm nay (`baiYeuCau`). Tin cũ dựng từ
những bài này không còn được sinh ở lượt kế, nên nghỉ `het_trong_luot` theo PL14 — không xoá, đảo được bằng lùi mã rồi chạy lại
transform. Vì vậy `app/src/lib/offers-public.ts` không cần đổi: tin nghỉ đã rời view `sale_offers`, rời danh sách Bán, Cho thuê,
số tin công khai, Căn giá tốt. Thước AC-4 chứng điều đó trên bản chép DB.

**Ops.** Theo đúng khuôn nhánh Yêu cầu đã chốt 09/11 (DF6): `pipeline/lib/nhanh-bai-s03.mjs` thêm nhánh `ro` và `quang-cao`
tính bằng chính `nhanBaiS03`; `pipeline/sql/600_data_flow.sql` đếm hai nhánh theo ngày (`posts_daily`, `days_json`, mốc ngày);
`app/src/lib/data-flow-queries.ts` thêm khoá; `/ops/data-flow` có nút «Rổ hàng, quảng cáo» ngang nút «Đọc thành Yêu cầu» và
số theo ngày ở chỗ đang hiện số Yêu cầu theo ngày. Không đổi cách tính «Đọc được» (Mạnh chốt 09/11 chỉ cộng Yêu cầu).

## Bảng phủ ca (số đếm từ DB máy thu khi S3; ô nào bỏ ghi lý do)

| Chiều | Giá trị | Ai đọc đầu ra phía sau |
|---|---|---|
| Nhãn | tim · ro · quang-cao · một căn | transform (gom), nhánh data-flow, thước AC-2 |
| Bài có loại | parsePost ra loại · không ra loại | `suyLoai`; bài tìm có chữ «bán» là ca đổi |
| Tin cũ | dựng từ bài nay mang nhãn · dựng từ bài lẫn | PL14 nghỉ; tin gom nhiều bài còn bài một căn vẫn sống |
| Mặt hiện | danh sách Bán · Cho thuê · số tin · Căn giá tốt · API listings | đều đọc view sống — AC-4 đếm trên `VISIBLE` |
| Ops | nhánh theo ngày · nút Sankey · mốc ngày | `/ops/data-flow` |
| Ảnh ghép | bài chỉ-ảnh ghép vào tin rổ (PL28) | ngoài phạm vi: tin rổ không còn thì ảnh rơi về «chưa ghép», 600 đã đếm |

## Đặc tả UX

<!-- ux-spec: theo khuôn nhánh Yêu cầu DF6, không khuôn mới -->
- Màn: `/ops/data-flow` (Ops, đăng nhập). Không màn mới.
- Thêm: một nút Sankey «Rổ hàng, quảng cáo» rẽ từ «Bài cần đọc», cùng hàng với «Đọc thành Yêu cầu»; gợi ý «Bài liệt kê nhiều căn
  hay bảng giá theo khoảng — không thành tin rao một căn, chưa tách (PL18 E2)». Số theo ngày ở cùng chỗ số Yêu cầu theo ngày.
- Trạng thái: khối chưa tách nhánh (lượt làm tươi cũ) → giữ dòng «Chưa tách…» hiện có; số 0 vẫn hiện nút với 0.
- Khuôn IA: giữ khuôn Sankey + bảng ngày hiện có (DF6); không tra mẫu ngoài vì luồng hiển nhiên.

## Ngoài phạm vi

- Tách rổ thành từng căn (PL18 E2), bảng `inquiry_records` cho Yêu cầu (hồ sơ `bang-yeu-cau-noi-lai`).
- Đổi điều kiện `VISIBLE` của `offers-public.ts` — không cần vì tin không còn được sinh.
- Nhãn bằng model trên đường ống.
