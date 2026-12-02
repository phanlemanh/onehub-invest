---
schema_version: 1
feature: Test data-api không đỏ ngẫu nhiên theo giờ chạy — tệp test PB20 đóng băng dải tin sát mốc 45 ngày trong DB thử trước khi so hai lượt quét trọn tập, có chiều đỏ tái hiện được (hàng nền GS giao 30/11, mã lộ trình chờ cấp)
slug: data-api-test-khong-troi-theo-gio
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-data-api-test-khong-troi-theo-gio-design.md
approved_by: Mạnh
approved_at: 2026-11-30
---

# Acceptance Contract: data-api-test-khong-troi-theo-gio

## Context

Hàng nền GS giao 30/11: PB4 vòng 1 bị REJECT chỉ vì ca PB20-AC-2 đỏ ngẫu nhiên (24627 ≠ 24624), ca này đỏ cả trên `main`. Đo
(design §1): route `/v1/listings` chế độ căn giá tốt lọc `last_seen >= now() - 45 ngày`; ô kẹp của PB20-AC-2 so trọn tập của hai
lượt quét; bản chép dữ liệu là ảnh tĩnh còn `now()` chạy, nên tin sát mốc (≈ 53 tin/giờ lúc S0) rơi khỏi cửa sổ giữa hai lượt. Chạy
riêng tệp mất 3 giây (xanh); trong cả bộ ca chậm tới 322–370 giây và đỏ hai lượt liền. Rà mọi ca cùng kiểu: chỉ ca này (PB2-AC-11
đỏ ở một lượt là do cách chạy, không phải chập chờn). Phương án: design §2. Hàng nền: không ô nào trên màn đổi.

## Criteria

- AC-1: Given DB thử dựng từ bản chép dữ liệu (`db/db-thu.sh --chay`), When chạy `data-api/test/listings-tham-so.test.ts`, Then
  ca đầu tiên `PB20-DB đóng băng dải sát mốc 45 ngày` dời mọi tin của `sale_offers` có `now() - 45 ngày ≤ last_seen < now() - 45
  ngày + 6 giờ` tới `last_seen = now() - 45 ngày + 12 giờ`, in số tin đã dời, rồi khẳng định (a) dải còn 0 tin («PB20 đóng băng
  mốc 45 ngày hỏng: <n> tin còn sát mốc»); (b) quan hệ trước/sau lượt dời: số tin có `last_seen` trước mốc bằng nhau, số tin trong
  cửa sổ 45 ngày bằng nhau, và băm tập (`offer_id`, `last_seen`) của mọi tin ngoài dải bằng nhau («PB20 đóng băng đổi tin ngoài
  dải: <số đo>»); ba ca PB20-AC-1, AC-2, AC-3 xanh với ma trận giữ nguyên (22, 18, 14 ô) và ô kẹp vẫn so trọn tập qua mọi trang;
  tệp từ chối chạy ngoài DB tên chứa `_suite_` trước khi định nghĩa ca nào (khoá đã có ở đầu tệp).
- AC-2: Given bản chép `data-api/` ở thư mục tạm (không ghi cây nguồn), When ở mỗi ô dựng một DB thử, cấy 1.200 tin có hạng giá
  (`offer_price_rank.nhan` khác null, `duoi_trung_vi_pct` 0–50, `kind = sale`) với `last_seen` trải 100 ms một tin kể từ mốc 45
  ngày (120 giây) rồi chạy tệp test ở năm ô — (cu) tệp ở merge-base; (moi) tệp sau hàng; (bo-dong-bang) tệp sau hàng bỏ bước dời;
  (bo-can-duoi) tệp sau hàng, bước dời bỏ cận dưới `last_seen ≥ now() - 45 ngày`; (khoa-db) tệp sau hàng chạy với DATABASE_URL trỏ
  một DB tạm tên không chứa `_suite_` — Then cu: PB20-AC-2 đỏ «trọn tập khác trọn tập của 0»; moi: ca PB20-DB và ba ca PB20
  xanh, số tin đã dời ≥ 1.100 (bước dời thật sự chạm tin cấy); bo-dong-bang: PB20-AC-2 đỏ «trọn tập khác trọn tập của 0»;
  bo-can-duoi: PB20-DB đỏ «PB20 đóng băng đổi tin ngoài dải»; khoa-db: tệp thoát khác 0 với «PB20 từ chối chạy» và không ca nào
  chạy; mỗi ô cấy (bốn ô đầu) probe đếm số tin cấy thật = 1.200 (thiếu tin để cấy → thoát 2 gọi tên ô); cuối lượt `git status
  --porcelain` của cây nguồn không đổi.
- AC-3: Given cây sau hàng, When chạy mọi test data-api (`test/*.test.ts`, `--test-concurrency=1`) hai lượt liền, mỗi lượt một DB
  thử, Then cả hai lượt mọi ca xanh (gồm ca PB20-DB và PB20-AC-2), không ca nào bị bỏ qua.
- AC-4: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `data-api/test/listings-tham-so.test.ts`,
  `_acceptance/data-api-test-khong-troi-theo-gio/**`, khoá `executors.*.dapi_ktg*` của `_acceptance/config.yaml`, `PRODUCT-MAP.md`,
  `LO-TRINH.html`, design doc; (b) `data-api/src/**` không đổi; (c) `npm run typecheck` của data-api thoát 0.

## Coverage

- Bỏ quét hình thái: không gian là dải thời gian quanh một mốc × năm bản tệp test, liệt trọn ở bảng phủ ca design §3 (sổ: `bỏ
  coverage-scan`).
- Trục A — dải sát mốc: trong 6 giờ đầu phía trong mốc (dải còn 0) · ngoài cửa sổ (số đếm và băm không đổi) · sâu trong cửa sổ
  (số đếm và băm không đổi) [AC-1, AC-2 ô bo-can-duoi]
- Trục B — ca PB20 giữ nguyên: 22 · 18 · 14 ô, so trọn tập [AC-1]
- Trục C — chiều đỏ tái hiện được: merge-base · sau hàng · sau hàng bỏ đóng băng · bỏ cận dưới · DB ngoài mẫu thử, cùng 1.200 tin
  cấy [AC-2]
- Trục D — không lan: cả bộ hai lượt · ranh giới · mã route không đổi · typecheck [AC-3, AC-4]

## Đường đo

- Hàng nền: không có ô cơ hội. Thước của việc: ô `cu` của AC-2 đỏ và ô `moi` xanh trên cùng 1.200 tin cấy; AC-3 hai lượt cả bộ
  xanh.

## Out of scope

- Vì sao ca PB20-AC-2 chậm từ 3 giây lên 322–370 giây khi chạy trong cả bộ — hàng riêng (GS phán 30/11).
- Đổi route `/v1/listings` (cửa sổ 45 ngày, cách lọc) — mã chạy thật không đổi.
- Test của module khác (app, pipeline, agent, scripts).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `fix/data-api-test-khong-troi-theo-gio` cắt trên M5 từ `origin/main` 14a852d3f (đã fetch), không gộp main. Mã lộ trình
  GS cấp sau (dự kiến PB23).
- Hai câu cách làm GS phán 30/11 (không đem tới Mạnh): chữa ở test bằng đóng băng dữ liệu trong DB thử, không thêm tham số giờ vào
  route; tìm vì sao ca chậm tách hàng riêng.
- Đính chính S0: ca PB2-AC-11 đỏ ở một lượt chạy cả bộ trên mã `main` là do bản chép `git archive` ngoài kho git (ca không đọc
  được mốc so), không phải ca chập chờn.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: chú thích trong tệp test ghi «không tin nào rơi trong 12 giờ tới», đúng ra là 6 giờ (tin ngay ngoài dải đóng băng không được dời); lượt test chạy khoảng 6 phút nên biên 6 giờ vẫn dư xa.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: tài liệu thiết kế còn tả lượt đếm «dải còn 0 tin» theo giờ hiện tại, trong khi test vòng 2 đếm theo mốc đã chốt; test chạy đúng, chỉ tài liệu lệch.
