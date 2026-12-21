---
schema_version: 1
feature: "Người vận hành mở trang Thu thập và thấy thẻ S08 hiện lần thu gần nhất và số dòng nạp thật, chữ lý do của S08 trong sổ nguồn đúng hiện trạng"
slug: so-nguon-s11-s08-dung-trang-thai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui]
status: draft
design_doc: docs/superpowers/specs/2026-12-21-so-nguon-s11-s08-dung-trang-thai-design.md
approved_by:
approved_at:
---

# Acceptance Contract: so-nguon-s11-s08-dung-trang-thai

## Context

HT11 thẻ S08 có số thật. Câu giao gốc (audit 24/11 H10) có ba vế; kiểm ngày 21/12 thấy hai vế S11 đã xong từ NK1 (migration 122): sổ ghi
`paused`, và bộ đo độ tươi chỉ lấy nguồn `active`. Vế còn lại là chữ «Chưa thu» của S08, dù S08 đã có 9 lần thu (lần cuối 20/12, 21.821 dòng).
Giám sát đợt đổi câu giao ngày 21/12: khai bảng nạp cho S08 để thẻ S08 của NK2 có số thật, kèm sửa chữ. Một migration dữ liệu 179, đúng một
dòng `source_registry`, chỉ ở máy thu. Hạng T3 vì chạm `db/migrations/**`.

Ô nào đổi: thẻ S08 ở khối «Nguồn kho» trang Thu thập, từ vàng «chưa khai bảng nạp», 0 dòng, sang đạt, 9 lần thu, lần gần nhất 21.821 dòng,
tổng 188.830 dòng (đếm trên DB máy thu 21/12, sẽ tăng theo lần thu mới).

Source input: `docs/plan/lo-trinh.json` hàng HT11 · `_acceptance/so-nguon-s11-s08-dung-trang-thai/opportunity.md`

## Criteria

- AC-1: Given sổ nguồn có dòng S08 `active`, `stg_tables` rỗng, `reason` và `note` mở đầu «Chưa thu — đổi active khi», When áp migration 179, Then `stg_tables` của S08 là đúng `{stg_s08_inventory,stg_s08_project}`, `reason` là NULL, `note` là «Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)»; mọi cột khác của S08 và mọi dòng của mã khác giữ nguyên từng ô.
- AC-2: Given 179 đã áp, When áp lần hai, Then không ô nào của sổ đổi; và Given người vận hành đã khai bảng nạp khác hoặc đã sửa chữ của S08, When áp 179, Then giá trị của người giữ nguyên; S08 không `active` thì `reason` giữ nguyên; DB không có dòng S08 hoặc không có bảng `source_registry` thì 179 không ghi gì và không lỗi.
- AC-3: Given bản chép DB máy thu, When chạy bước nguồn kho trước rồi sau khi áp 179, Then trước áp dòng S08 là `warn` với cảnh báo `chua-khai-bang-nap`, sau áp dòng S08 không còn cảnh báo ấy, số lần thu, giờ và số dòng lần gần nhất, tổng dòng khớp câu đếm độc lập trên hai bảng nạp, và trạng thái bằng trạng thái tính riêng từ hai lần thu cuối theo ngưỡng co rút 5% (đo 21/12: `pass`); dòng của mọi nguồn kho khác giống hệt trước áp. (cross-layer)
- AC-4: Given bản chép DB máy thu, When đo độ tươi trước và sau khi áp 179 bằng cả bản CLI và bản của `/ops`, Then mọi hàng của mọi mã giống hệt nhau ở mỗi bản; và danh sách kiểm đỏ tính vào báo cáo ngày không thêm mục nào.
- AC-5: Given bản chép DB máy thu, When chạy `node scripts/check-freshness.mjs`, Then đầu ra không có dòng nào của S11, và sổ ghi S11 `paused` kèm lý do.
- AC-6: Given 179 đã áp, When chạy `db/migrations/lui/lui-179.sql`, Then ba ô của S08 về đúng giá trị trước áp (nguyên văn ở `probes/s08-truoc.json`, chụp từ sổ thật) và không dòng nào khác đổi; ô người vận hành đã sửa sau khi áp thì giữ nguyên.
- AC-7: Given bản chép DB máy thu đã áp 179 và đã chạy bước nguồn kho, When người vận hành mở `/ops/collections`, Then thẻ S08 hiện lần thu gần nhất, số dòng nạp, biến động và tổng dòng khớp câu đếm độc lập, không còn câu «chưa khai bảng nạp», và thẻ chỉ gọi nguồn bằng mã S08.
- AC-8: Given bản chép DB máy thu, When chạy `scripts/so-nguon-kho.test.mjs` lúc S08 chưa khai bảng nạp và lúc đã áp 179, Then ca NK-AC-1 xanh ở cả hai trạng thái; S08 chỉ khai một trong hai bảng thì ca ấy đỏ và gọi tên S08.

## Coverage

Bảng chiều × giá trị lập tay ở bước thiết kế (design doc §4, số trong ô đếm từ DB máy thu 21/12); không chạy quét hình thái, xem sổ quyết định.

| Trục | Giá trị | AC phủ |
|---|---|---|
| Dòng S08 | như máy thu · người đã khai bảng · người đã sửa chữ · không `active` · không có dòng | AC-1, AC-2 |
| Bảng sổ nguồn | có · không có (cloud) | AC-1, AC-2 |
| Số lần áp | một · hai | AC-1, AC-2 |
| Mã khác | 16 dòng của sổ | AC-1, AC-3, AC-4 |
| Bên đọc `stg_tables` | bước nguồn kho · độ tươi CLI · độ tươi `/ops` · báo cáo ngày · test sổ nguồn | AC-3, AC-4, AC-8 |
| Lùi | giá trị 179 còn nguyên · đã bị sửa tiếp | AC-6 |
| Nơi thấy | thẻ trên trang · dòng số đo | AC-7, AC-3 |

Thước đủ: mỗi bên đọc `stg_tables` tìm được bằng `grep -rn stg_tables` trên `app pipeline scripts agent data-api collector` có một AC hoặc một dòng ở design doc §3.

## Đường đo

- Thước: check-freshness không còn dòng S11; sổ ghi S11 tạm dừng · số từ: đầu ra lệnh trên bản chép DB máy thu · bảo đảm bởi: AC-5
- Thước gốc «reason của S08 khớp lần thu gần nhất», thay bằng (chờ duyệt ở Hỏi-1): ô `reason` trống, ô `note` nói nhịp thu, lần thu gần nhất đọc ở thẻ · số từ: hai ô sau áp trên dòng thật, và thẻ so câu đếm độc lập · bảo đảm bởi: AC-1, AC-3, AC-7
- Thước: thẻ S08 có số thật · số từ: bước nguồn kho so câu đếm độc lập trên bản chép, và ảnh thẻ · bảo đảm bởi: AC-3, AC-7

## Out of scope

- Đổi mã đo, ngưỡng co rút hay giao diện khối «Nguồn kho» — thuộc NK2.
- Điền `universe` cho S08; khai bảng nạp hay sửa chữ của nguồn khác — hàng khác.
- Áp lên cloud: cloud không có bảng `source_registry`.
- Bật lại S11 hay viết bộ nạp S11.

## Notes

- Nhánh lấy `main` sau khi NK2 (PR 816) gộp rồi mới viết mã; AC-3 và AC-7 gọi mã của NK2.
- Áp lên DB máy thu chỉ sau khi NK2 đã gộp và kiểm sau áp xong. Không áp thì gộp không đổi gì trên màn.
- `scripts/so-nguon-kho.test.mjs` đòi S08 có bảng nạp rỗng và chạy trên bản chép DB máy thu; không sửa cùng PR thì ca ấy đỏ ngay sau khi áp.
