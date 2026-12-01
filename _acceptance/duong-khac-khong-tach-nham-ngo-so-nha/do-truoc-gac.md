# HD18 — số đo trước, GÁC (GS phán 01/12)

Đo 01/12 trên DB máy thu, chỉ đọc. Hàng gác vì không đổi được số nào trên màn; mở lại thì dùng các số này, khỏi đo lại.

1. Hàng duyệt thật: 748 cặp `property_candidates` (pending 190, needs_llm 558). Tin A của MỌI cặp không có `street_raw`
   (tin B có ở 136 và 321 cặp) → `soDuong` trả «thiếu» cho cả 748 → luật «đường khác» loại 0 cặp. Trước 0, sau sẽ 0.
2. Mẫu câu giao trên `khoaDuong` hiện tại: «ngõ 12 Phố Huế», «số 12 Phố Huế», «Ngõ 12, Phố Huế», «12 Phố Huế», «458 Minh Khai»
   ↔ phố gốc: KHỚP (hồ sơ chuan-hoa-o-duong đã bóc ngõ/số). Còn lệch: tiền tố dự án («Dự án Vinhomes, Phố Huế» — đuôi sau phẩy bị
   cắt; «Royal City 72A Nguyễn Trãi»; «Vinhomes D'Capitale Trần Duy Hưng»; «Dự án The Matrix One Lê Văn Lương»).
3. 4000 `street_raw` ngẫu nhiên (`ORDER BY md5(offer_id)`): rỗng khoá 55; ngõ/số đầu chuỗi 129 (3,2%, đã khớp); tiền tố dự án 10
   (0,25%); đường nằm sau phẩy 1 (0,03%). Cộng 0,28% còn tách nhầm.

Mở lại khi: tin bên A của cặp ứng viên có `street_raw` (enrich), và tỉ lệ tiền tố dự án đáng kể. Sửa phải đụng cả hai bản chép:
`agent/src/agents/judge-entity.ts` và `app/src/lib/ops/review-can-cu.ts`.
