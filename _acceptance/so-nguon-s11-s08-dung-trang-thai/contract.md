---
schema_version: 1
feature: "Người vận hành mở trang Thu thập và thấy thẻ S08 hiện lần thu gần nhất và số dòng nạp thật, thẻ S07 ghi «Tạm dừng»; lưới độ tươi thôi báo đỏ S07 đã ngừng thu theo lời Mạnh"
slug: so-nguon-s11-s08-dung-trang-thai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-21-so-nguon-s11-s08-dung-trang-thai-design.md
approved_by: Mạnh
approved_at: 2026-12-21
---

# Acceptance Contract: so-nguon-s11-s08-dung-trang-thai

## Context

HT11 thẻ S08 có số thật. Câu giao gốc (audit 24/11 H10) có ba vế; kiểm ngày 21/12 thấy hai vế S11 đã xong từ NK1 (migration 122): sổ ghi
`paused`, và bộ đo độ tươi chỉ lấy nguồn `active`. Vế còn lại là chữ «Chưa thu» của S08, dù S08 đã có 9 lần thu (lần cuối 20/12, 21.821 dòng).
Giám sát đợt đổi câu giao ngày 21/12: khai bảng nạp cho S08 để thẻ S08 của NK2 có số thật, kèm sửa chữ. Một migration dữ liệu 179, đúng hai
dòng `source_registry` (S08, S07), chỉ ở máy thu. Hạng T3 vì chạm `db/migrations/**`.

Vế S07 (giám sát thêm 21/12): Mạnh chốt «S07 ngừng» ngày 04/12 và «Giữ S07 ngừng» ngày 11/12 (kênh riêng, tin claudedp-0312-33 và
claudedp-1112-3), nhưng sổ còn ghi `active` nên `check-freshness` đỏ mỗi lượt: đo 21/12 12:02Z «S07/vn: quá hạn — 436 giờ (SLO 48 giờ)».

Ô nào đổi: thẻ S08 ở khối «Nguồn kho» trang Thu thập, từ vàng «chưa khai bảng nạp», 0 dòng, sang đạt, 9 lần thu, lần gần nhất 21.821 dòng,
tổng 188.830 dòng (đếm trên DB máy thu 21/12, sẽ tăng theo lần thu mới). Thẻ S07 từ đạt sang tạm dừng, số giữ nguyên (tổng 13.073 dòng).
Đầu ra `check-freshness` từ hai dòng đỏ (S07, S16) còn một (S16).

Source input: `docs/plan/lo-trinh.json` hàng HT11 · `_acceptance/so-nguon-s11-s08-dung-trang-thai/opportunity.md`

## Criteria

- AC-1: Given sổ nguồn có dòng S08 `active`, `stg_tables` rỗng, `reason` và `note` mở đầu «Chưa thu — đổi active khi», When áp migration 179, Then `stg_tables` của S08 là đúng `{stg_s08_inventory,stg_s08_project}`, `reason` là NULL, `note` là «Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)»; mọi cột khác của S08 và mọi dòng của mã khác, trừ ba ô của S07 ở AC-9, giữ nguyên từng ô.
- AC-2: Given 179 đã áp, When áp lần hai, Then không ô nào của sổ đổi; và Given người vận hành đã khai bảng nạp khác hoặc đã sửa chữ của S08, When áp 179, Then giá trị của người giữ nguyên; S08 không `active` thì `reason` giữ nguyên; DB không có dòng S08 thì vế S08 không ghi gì, vế S07 vẫn theo AC-9; không có bảng `source_registry` thì 179 không ghi gì; cả hai đều không lỗi.
- AC-3: Given bản chép DB máy thu, When chạy bước nguồn kho trước rồi sau khi áp 179, Then trước áp dòng S08 là `warn` với cảnh báo `chua-khai-bang-nap`, sau áp dòng S08 không còn cảnh báo ấy, số lần thu, giờ và số dòng lần gần nhất, tổng dòng khớp câu đếm độc lập trên hai bảng nạp, và trạng thái bằng trạng thái tính riêng từ hai lần thu cuối theo ngưỡng co rút 5% (đo 21/12: `pass`); dòng S07 thành `skip` với `trang_thai_nguon` là `paused`, mọi số của nó giữ nguyên; dòng của mọi nguồn kho khác giống hệt trước áp. (cross-layer)
- AC-4: Given bản chép DB máy thu, When đo độ tươi trước và sau khi áp 179 bằng cả bản CLI và bản của `/ops`, Then hàng của S07 không còn, mọi hàng của mọi mã khác giống hệt nhau ở mỗi bản; trong báo cáo ngày, ô «độ tươi quá hạn» bớt đúng S07/vn, danh sách kiểm đỏ khác giữ nguyên.
- AC-5: Given bản chép DB máy thu, When chạy `node scripts/check-freshness.mjs`, trước rồi sau khi áp 179, Then trước áp có dòng đỏ của S07, sau áp không có dòng nào của S07 hay S11, dòng của mã khác giữ nguyên; sổ ghi S07 và S11 `paused` kèm lý do.
- AC-6: Given 179 đã áp, When chạy `db/migrations/lui/lui-179.sql`, Then ba ô của S08 và ba ô của S07 về đúng giá trị trước áp (nguyên văn ở `probes/s08-truoc.json`, `probes/s07-truoc.json`, chụp từ sổ thật) và không dòng nào khác đổi; ô của S08 người vận hành đã sửa sau khi áp thì giữ nguyên; ba ô của S07 lùi cùng nhau, chỉ khi cả ba còn đúng giá trị 179 đã ghi.
- AC-7: Given bản chép DB máy thu đã áp 179 và đã chạy bước nguồn kho, When người vận hành mở `/ops/collections`, Then thẻ S08 hiện lần thu gần nhất, số dòng nạp, biến động và tổng dòng khớp câu đếm độc lập, không còn câu «chưa khai bảng nạp», thẻ S07 ghi «Tạm dừng» và vẫn hiện số của lần thu cuối; hai thẻ chỉ gọi nguồn bằng mã. Ở máy thu, bảng nguồn cùng trang còn hàng S07 với nhãn «Tạm dừng».
- AC-8: Given bản chép DB máy thu, When chạy `scripts/so-nguon-kho.test.mjs` và khối NK5-AC-7 của `scripts/check-freshness.test.mjs` lúc chưa áp và lúc đã áp 179, Then các ca ấy xanh ở cả hai trạng thái; S08 chỉ khai một trong hai bảng, hay S07 tạm dừng mà mất nhịp 48 giờ, thì ca NK-AC-1 đỏ và gọi tên mã. (NK5-AC-7 là kiểm hồi quy: ca ấy tự dựng lại trạng thái S07.)
- AC-9: Given sổ có dòng S07 `active`, không bản thu S07 nào có `collected_at` từ 2026-12-05T00:00:00+07:00 (bản thu nhận theo nguồn khai ở `source_ids` hoặc có dòng ở bảng nạp của S07) và chưa có lệnh bật lại S07 nào đã áp trong `change_request_applies`, When áp 179, Then S07 là `paused`, `reason` là «ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026», `resume_when` là «chỉ khi Mạnh có lời riêng cho thu lại S07»; nhịp 48 giờ, bảng nạp, ghi chú và mọi cột khác của S07 giữ nguyên. Đã có bản thu S07 từ mốc ấy, đã có lệnh bật lại S07, hoặc S07 không còn `active`, thì 179 không đụng dòng S07.
- AC-10: Given bản chép DB máy thu, When áp 179, Then dữ liệu S07 đã thu còn nguyên từng dòng ở bảng nạp, sổ bản thu, liên kết dự án và tên gọi khác của danh bạ; bước nối dự án, cây danh bạ `/ops`, trang dự án của cổng Invest cho cùng đầu ra trước và sau. Phần đưa lên cloud chỉ khác đúng ba chỗ: trạng thái của S07 trong bản tin vận hành, hàng độ tươi của S07 rời bản tin, và dòng đo nguồn kho của S07, S08.

## Coverage

Bảng chiều × giá trị lập tay ở bước thiết kế (design doc §4, số trong ô đếm từ DB máy thu 21/12); không chạy quét hình thái, xem sổ quyết định.

| Trục | Giá trị | AC phủ |
|---|---|---|
| Dòng S08 | như máy thu · người đã khai bảng · người đã sửa chữ · không `active` · không có dòng | AC-1, AC-2 |
| Dòng S07 | `active` không bản thu mới · có bản thu từ 05/12 · đã có lệnh bật lại · đã `paused` · không có dòng | AC-9 |
| Bảng sổ nguồn | có · không có (cloud) | AC-1, AC-2 |
| Số lần áp | một · hai | AC-1, AC-2 |
| Mã khác | 15 dòng của sổ | AC-1, AC-3, AC-4 |
| Bên đọc `stg_tables` | bước nguồn kho · độ tươi CLI · độ tươi `/ops` · báo cáo ngày · test sổ nguồn | AC-3, AC-4, AC-8 |
| Bên đọc trạng thái nguồn | hai bản độ tươi · thẻ nguồn kho · bản tin vận hành lên cloud · bảng nguồn trên trang Thu thập | AC-3, AC-4, AC-5, AC-7, AC-10 |
| Bên đọc dữ liệu S07 cũ | nối dự án · cây danh bạ · cổng Invest · đồng bộ cloud | AC-10 |
| Lùi | giá trị 179 còn nguyên · đã bị sửa tiếp | AC-6 |
| Nơi thấy | thẻ trên trang · dòng số đo | AC-7, AC-3 |

Thước đủ: mỗi bên đọc `stg_tables` tìm được bằng `grep -rn stg_tables` trên `app pipeline scripts agent data-api collector` có một AC hoặc một dòng ở design doc §3.

## Đường đo

- Thước: check-freshness không còn dòng S11; sổ ghi S11 tạm dừng · số từ: đầu ra lệnh trên bản chép DB máy thu · bảo đảm bởi: AC-5
- Thước gốc «reason của S08 khớp lần thu gần nhất», thay bằng (chờ duyệt ở Hỏi-1): ô `reason` trống, ô `note` nói nhịp thu, lần thu gần nhất đọc ở thẻ · số từ: hai ô sau áp trên dòng thật, và thẻ so câu đếm độc lập · bảo đảm bởi: AC-1, AC-3, AC-7
- Thước: check-freshness không còn dòng S07 (đo 21/12: 436 giờ, SLO 48) · số từ: đầu ra lệnh trước và sau áp trên bản chép, rồi trên máy thu sau khi áp · bảo đảm bởi: AC-5, AC-9
- Thước: thẻ S08 có số thật · số từ: bước nguồn kho so câu đếm độc lập trên bản chép, và ảnh thẻ · bảo đảm bởi: AC-3, AC-7

## Out of scope

- Đổi mã đo, ngưỡng co rút hay giao diện khối «Nguồn kho» — thuộc NK2.
- Điền `universe` cho S08; khai bảng nạp hay sửa chữ của nguồn khác — hàng khác.
- Áp lên cloud: cloud không có bảng `source_registry`.
- Bật lại S11 hay viết bộ nạp S11.
- Giữ hàng của nguồn tạm dừng trong bảng nguồn trên cloud.
- Thu lại S07, xoá hay ẩn dữ liệu S07 đã thu; sửa ghi chú của S07.
- Dòng đỏ của S16 trong `check-freshness` (568 giờ, SLO 192, đo 21/12): S16 vẫn là nguồn đang thu.

## Notes

- Giới hạn trên cloud: bảng nguồn của trang Thu thập dựng từ hàng độ tươi, mà nguồn tạm dừng không có hàng, nên S07 rời bảng ấy (S11 đang như vậy). Thẻ S07 ở khối «Nguồn kho» vẫn hiện «Tạm dừng» trên cloud. Bật lại thì làm ở máy thu.
- Ngay trước khi áp: hỏi lại giám sát xem Mạnh có lời mới về S07 không; ghi bước này vào `ap-may-thu.md`.
- Nhánh lấy `main` sau khi NK2 (PR 816) gộp rồi mới viết mã; AC-3 và AC-7 gọi mã của NK2.
- Áp lên DB máy thu chỉ sau khi NK2 đã gộp và kiểm sau áp xong. Không áp thì gộp không đổi gì trên màn.
- `scripts/so-nguon-kho.test.mjs` đòi S08 có bảng nạp rỗng và chạy trên bản chép DB máy thu; không sửa cùng PR thì ca ấy đỏ ngay sau khi áp.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: Sau này nếu có người sửa phần báo cáo ngày hay bảng nguồn trên trang Thu thập, hệ thống không tự đòi kiểm lại hai việc đã nghiệm thu này.
  - Ngoài-2: Việc kiểm trang Thu thập trên màn hình điện thoại luôn báo đạt dù trang có bị tràn ngang.
  - Ngoài-3: Việc kiểm thẻ nguồn chỉ xem con số có xuất hiện đâu đó trên thẻ, nên thẻ hiện nhầm ô hoặc ngược chiều tăng giảm vẫn được báo đạt.
  - Ngoài-4: Ca thử nút «Bật lại» S07 dùng dữ liệu viết tay; cách ghi lệnh bật lại đổi về sau thì ca này không phát hiện.
