---
schema_version: 1
feature: Trang tin rao và tin so sánh đếm «người bán nhiều tên» chỉ cho người bán của các dòng trả về thay vì gom nhóm trọn sale_offers ở mỗi lượt xem — sự cố trang tin 43 s trên bản chạy thật (PB22)
slug: trang-tin-nhieu-ten-quet-toan-bang
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: draft
design_doc: docs/superpowers/specs/2026-11-28-trang-tin-nhieu-ten-quet-toan-bang-design.md
approved_by:
approved_at:
---

# Acceptance Contract: trang-tin-nhieu-ten-quet-toan-bang

## Context

**Sự cố đang chạy** (GS đo 18:44Z 28/11): `/listing/<offer_id>` trên bản chạy thật trả 200 sau 43,3 s; cloud có 5–10 câu `nhieu_ten`
chạy 197–260 s chồng nhau, kéo sync-cloud đứng từ 16:38Z. Gốc: `getPublicOffer` và `getOfferComps` của `app/src/lib/offers-public.ts`
gom nhóm trọn `sale_offers` mỗi lượt xem (danh sách đã thu hẹp từ `e4b-danh-sach-tin-nhanh`). Đo trước trên bản chép 28/11 của M5:
mỗi câu đưa 159.322 dòng vào bước gom nhóm, sắp xếp ~12,9 MB. Phương án và số đo: design §2–§3. Hàng trên đường găng: xong khi GS đo
lại `/listing/<id>` trên bản chạy thật sau gộp + triển khai (ghi cạnh 43,3 s).

## Criteria

- AC-1: Given bản chép DB máy thu trên M5 (`db/db-thu.sh`), một tin đang hiện công khai có tin so sánh, When bắt đúng câu SQL mà
  `getPublicOffer` và `getOfferComps` phát ra rồi `EXPLAIN (ANALYZE, FORMAT JSON)` từng câu, Then ở cả hai câu số dòng đi vào bước gom
  nhóm của `nhieu_ten` ≤ tổng số tin của các người bán trong kết quả (không phải ~159k), và thời gian thực thi mỗi câu < 1000 ms; đối
  chứng cùng lượt trên bản chép `app/` ở commit nền 8061db367 (trước hàng): cùng hai câu đưa ≥ 100.000 dòng vào bước gom nhóm — probe in
  hai số trước/sau.
- AC-2: Given ma trận ô viết trước: 4 loại người bán (một tên · nhiều tên · `seller_ref` rỗng/NULL · tên «unknown») × 2 hàm (trang tin
  · tin so sánh), tin thật của bản chép cho ba loại đầu có tin hiện và một tin cấy đủ điều kiện hiện cho loại `seller_ref` rỗng, When gọi
  hàm mới, Then `sellerManyNames` và `sellerName` của mọi phần tử trả về bằng kết quả của định nghĩa gốc tính độc lập trên TRỌN bảng
  (tài khoản nhiều tên ⇔ ≥ 2 tên khác nhau, bỏ tên rỗng/«unknown», trên mọi tin của tài khoản); số ô = 8, mỗi ô có ≥ 1 phần tử; ô
  «nhiều tên» có ≥ 1 phần tử `sellerManyNames = true`.
- AC-3: Given bản chép `app/` ở thư mục tạm (không ghi cây nguồn), When thu hẹp sai — `nhieu_ten` chỉ đếm tên trên chính tin
  (`AND offer_id = $1`) ở trang tin, và chỉ trên các tin của `khoa` ở tin so sánh — Then ca AC-2 đỏ ở ô «nhiều tên» của cả hai hàm với
  thông điệp ghim «PB22 nhiều tên đổi kết quả: <hàm>·<loại>»; bản không đổi xanh.
- AC-4: Given cây sau hàng, When soát, Then chỉ `app/src/lib/offers-public.ts` đổi trong mã app (cộng test mới ở `app/tests/`, hồ sơ
  `_acceptance/trang-tin-nhieu-ten-quet-toan-bang/**`, khoá `executors.*.pb22*`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc);
  `app/src/lib/db.ts` không đổi; hằng `NHIEU_TEN` không còn; mọi `nhieuTen(` trong tệp đều có đối số thu hẹp; `npx tsc --noEmit` và
  `npm run lint` của app thoát 0; bộ test app hiện có xanh.

## Coverage

- Trục A — loại người bán: một tên (36.846 tk) · nhiều tên (278 tk) · `seller_ref` rỗng/NULL (78 tin, 0 hiện → cấy) · tên «unknown»
  (6 tin) [thước CE: điều kiện `nhieu_ten`; AC-2]
- Trục B — hàm: trang tin · tin so sánh [AC-1, AC-2, AC-3]
- Trục C — số đo: dòng vào bước gom nhóm · thời gian thực thi · trước/sau [AC-1]
- Trục D — chiều đỏ: thu hẹp sai ở mỗi hàm [AC-3]
- Bỏ ngoài: `statement_timeout`, chỉ mục `seller_ref` (design §3.4–3.5) — Out of scope.

## Out of scope

- `statement_timeout` cho pool của app — pool dùng chung 26 tệp (9 ở Ops), thời lượng truy vấn Ops trên cloud chưa đo; hàng sau.
- Chỉ mục `seller_ref` — DDL cloud cần lời riêng của Mạnh, số migration do Mac mini giữ; hàng sau.
- robots.txt, chặn bot (Mạnh quyết riêng) · precompute `many_names` ở pipeline · mọi thay đổi cloud.

## Notes

- Nhánh `fix/trang-tin-nhieu-ten-quet-toan-bang` do GS đẩy trên origin ＠8061db367.
- Đường đo sau triển khai: GS đo `/listing/<id>` trên bản chạy thật, ghi cạnh 43,3 s.
