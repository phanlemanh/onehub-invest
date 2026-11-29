---
schema_version: 1
feature: Trang tin rao và tin so sánh đếm «người bán nhiều tên» chỉ cho người bán của các dòng trả về thay vì gom nhóm trọn sale_offers ở mỗi lượt xem — sự cố trang tin 43 s trên bản chạy thật (PB22)
slug: trang-tin-nhieu-ten-quet-toan-bang
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-28-trang-tin-nhieu-ten-quet-toan-bang-design.md
approved_by: Mạnh
approved_at: 2026-11-28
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
  `getPublicOffer` và `getOfferComps` phát ra — ở cây sau hàng và ở bản chép `app/` tại commit nền 8061db367 dựng ở thư mục tạm — rồi
  `EXPLAIN (ANALYZE, FORMAT JSON)` từng câu, hai lượt: `work_mem` mặc định của bản chép và `SET LOCAL work_mem = '4MB'` (mức mặc định
  Postgres, như cloud), Then ở cả hai câu: số dòng vào bước gom nhóm của `nhieu_ten` sau ≤ 0,3 × trước (trước ≥ 100.000), thời gian
  sau ≤ 0,5 × trước và < 1000 ms; ở lượt 4MB, bước sắp xếp của bản sau không phải `external` — probe in đủ số trước/sau từng lượt.
- AC-2: Given bản chép DB, ≥ 12 tin thật đang hiện (3 tin mỗi loại người bán của TIN ĐƯỢC XEM: một tên · nhiều tên · tên «unknown»; cộng
  một cặp tin cấy cùng phường, cùng loại, diện tích gần nhau — một tin `seller_ref` rỗng, để nó là tin so sánh của tin kia), When gọi
  `getPublicOffer` và `getOfferComps` của cây sau hàng và của cây nền 8061db367 trên cùng DB, Then đầu ra khớp sâu (danh sách `offer_id`
  theo thứ tự cùng mọi trường) — lệch thì «PB22 đổi kết quả: <hàm>·<offer_id>»; và ma trận ô viết trước theo loại người bán của PHẦN TỬ
  trả về: 4 loại (một tên · nhiều tên · `seller_ref` rỗng · tên «unknown») × 2 hàm = 8 ô, mỗi ô ≥ 1 phần tử, `sellerManyNames` và
  `sellerName` của mọi phần tử bằng định nghĩa gốc tính độc lập trên TRỌN bảng (≥ 2 tên khác nhau, bỏ tên rỗng/«unknown», trên mọi tin
  của tài khoản); ô «nhiều tên» có ≥ 1 phần tử có < 2 tên trong tập trả về nhưng ≥ 2 tên trên trọn bảng.
- AC-3: Given bản chép `app/` ở thư mục tạm (không ghi cây nguồn), When thu hẹp sai — trang tin chỉ đếm tên trên chính tin
  (`AND offer_id = $1`); tin so sánh chỉ đếm tên trên các tin của `khoa` — Then ca AC-2 đỏ ở ô «nhiều tên» của đúng hàm bị phá với
  «PB22 nhiều tên đổi kết quả: <hàm>·nhieu-ten» (đột biến tin so sánh đỏ vì ô ấy đòi phần tử có < 2 tên trong tập trả về); bản không đổi
  xanh.
- AC-4: Given cây sau hàng, When soát, Then (a) trong `app/src`, `data-api/src`, `agent/src` mọi chỗ sinh `nhieu_ten` hay
  `HAVING count(DISTINCT seller_name)` đều có điều kiện thu hẹp `seller_ref IN (…)` (hôm nay chỉ một nơi: `nhieuTen` của
  `app/src/lib/offers-public.ts`), hằng `NHIEU_TEN` không còn; (b) chỉ `app/src/lib/offers-public.ts` đổi trong mã app (cộng test mới ở
  `app/tests/`, hồ sơ `_acceptance/trang-tin-nhieu-ten-quet-toan-bang/**`, khoá `executors.*.pb22*`, `PRODUCT-MAP.md`, `LO-TRINH.html`,
  design doc), `app/src/lib/db.ts` không đổi; (c) `npx tsc --noEmit`, `npm run lint` và bộ test app hiện có xanh.

## Đường đo (sau gộp + triển khai — GS đo trên bản chạy thật, không thuộc lượt chấm S4 trên M5)

(a) bản Vercel đang chạy mang commit đã gộp; (b) `/listing/<id>` trên 3 tin thuộc 3 loại người bán, mỗi tin 3 lượt: trung vị < 3 s,
lượt chậm nhất < 5 s; (c) `pg_stat_activity` (chỉ đọc): 0 câu `nhieu_ten` chạy quá 10 s trong 30 phút; (d) lượt swap kế tiếp của
sync-cloud xong trong trần. Ghi bốn số cạnh 43,3 s.

## Coverage

- Trục A — loại người bán (của tin được xem và của phần tử trả về): một tên (36.846 tk) · nhiều tên (278 tk) · `seller_ref` rỗng/NULL
  (78 tin, 0 hiện → cặp tin cấy) · tên «unknown» (6 tin) [thước CE: điều kiện `nhieu_ten`; AC-2]
- Trục E — đầu ra khớp cây nền: tập tin so sánh, thứ tự, mọi trường [AC-2]
- Trục B — hàm: trang tin · tin so sánh [AC-1, AC-2, AC-3]
- Trục C — số đo: dòng vào bước gom nhóm · thời gian · trước/sau · work_mem mặc định và 4MB [AC-1]; sau triển khai [Đường đo]
- Trục D — chiều đỏ: thu hẹp sai ở mỗi hàm [AC-3]
- Bỏ ngoài: `statement_timeout`, chỉ mục `seller_ref` (design §3.4–3.5) — Out of scope.

## Out of scope

- `statement_timeout` cho pool của app — pool dùng chung 26 tệp (9 ở Ops), thời lượng truy vấn Ops trên cloud chưa đo; hàng sau.
- Chỉ mục `seller_ref` — DDL cloud cần lời riêng của Mạnh, số migration do Mac mini giữ; hàng sau.
- robots.txt, chặn bot (Mạnh quyết riêng) · precompute `many_names` ở pipeline · mọi thay đổi cloud.

## Notes

- Nhánh `fix/trang-tin-nhieu-ten-quet-toan-bang` do GS đẩy trên origin ＠8061db367.
- Đường đo sau triển khai: GS đo `/listing/<id>` trên bản chạy thật, ghi cạnh 43,3 s.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: Trang lộ trình nội bộ hiện thêm một mục «cần sửa» vì việc sửa sự cố PB22 chưa có hàng trong kế hoạch; người dùng cuối không bị ảnh hưởng.
