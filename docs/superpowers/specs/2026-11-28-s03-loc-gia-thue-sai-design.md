# PL44 — S03 lọc giá thuê sai (`s03-loc-gia-thue-sai`)

## Vấn đề

PL43 (`s03-thu-lai-tin-roi-oan`) thu phạm vi ở Cổng Bằng chứng 28/11: mẫu soi vòng 4 chỉ 17/20 tin mới là tin rao thật. Ba lỗi
GS giao sang hàng này: tin bán (chênh giá, cắt lỗ, voucher) bị đọc thành tin thuê 100 triệu–1 tỷ; giá «1ty490 này», «4tr5» đọc sai;
câu tìm viết tự do «KH 1 nữ … in Stu 7tr». Hàng xếp chồng trên nhánh PL43 (GS duyệt): **PL43 không gộp thì PL44 tách lại từ main.**

## Bảng phủ ca (DB máy thu 28/11, chỉ đọc; luật PL43 làm gốc; khoá gom ≈ số tin)

| Phần | Luật | Bài đổi | Khoá gom | Nhãn offer · inquiry · chưa | Giữ? | Ai đọc phía sau |
|---|---|---|---|---|---|---|
| P1 | `GIA_TR_LE` đuôi `(?![\d.,])` → `(?!\d\|[.,]\d)`: «6tr5,» «5tr3.» → 6,5 tr, 5,3 tr | 213 bài đổi giá | 10.461 → 10.463 | — | giữ | xếp hạng giá tốt thuê (420), cổng Invest listings/rent |
| P2 | `GIA_TY_LE` `n\b` → `n(?![\p{L}])`: «1tỷ480 Nội thất», «1ty980 Nội» thôi bị coi là «N n(gủ)» | 7 bài đổi giá (1 tỷ → 1,48 / 1,98 / 2,62 tỷ) | không đổi | — | giữ | xếp hạng giá tốt bán, listings/sale |
| P3 | tin thuê giá > 100 triệu và < 1 tỷ không có «N tr/tháng» → không thành tin (lý do giá phi lý mới `thue-tren-100-trieu`) | 285 bài rời tin | 10.463 → 10.419 (−44) | 82 · 0 · 203 — đều là tin BÁN đọc nhầm («cắt 700tr», «thu 150tr», «chủ làm nội thất 400 triệu») | giữ | như P1; `/ops/data-flow` |
| P4 | `(?<![\p{L}])(?<!(?:nhận\|ưu tiên\|cho\|đón\|chỉ)\s+)(?:kh\|khách) N (nữ\|nam)` → Yêu cầu | 18 bài rời tin | −4 | 0 · 6 · 12 | giữ | thước PL42, nhánh Yêu cầu |
| P4' | không hẹp (bản đầu) | 30 bài | −5 | bắt nhầm «Sẵn stu … nhận khách 1 nữ đi làm» (tin rao) | **bỏ** | |

Hiện DB đang sống 50 tin thuê S03 giá ≥ 100 triệu (19 ở 100–200tr). Tin thuê thật «Villa … 100tr/tháng» có đơn vị tháng nên giữ.

**Tin S03 giảm ~48 là giảm ĐÚNG**: đó là tin bán bị đọc nhầm thành thuê (P3) và câu tìm (P4), không phải tin rao thật mất đi.

Ô bỏ (ngoài phạm vi, vì): bài gộp nhiều căn một giá (rổ hàng) — cần tách căn, hàng riêng; «Nty490 này» ở rổ hàng còn lệch sau P2
(chủ yếu «1tỷ4xx» che số) — PL43 đã có giá che số; voucher 175 triệu nằm trong P3.

## Thiết kế

1. **P1, P2** sửa hai biểu thức giá trong `transform-zalo.mjs`; giữ nguyên văn các chuỗi mà test cũ đột biến.
2. **P3**: `chinhLoaiThueTy` có bậc mới — tin thuê giá trên 100 triệu, dưới 1 tỷ, không «N tr/tháng» → `lyDoGiaPhiLy` trả
   `thue-tren-100-trieu` (không thành tin, đếm ở dòng log giá phi lý). Thuê từ 1 tỷ giữ đường cũ (đổi sang bán).
3. **P4**: thêm vào phần F (`YEU_CAU_CAP`) mẫu «khách/kh N nữ|nam», loại khi đứng sau «nhận/ưu tiên/cho/đón/chỉ».
4. Đường áp như PL43: lượt transform kế tiếp sau gộp; không DDL, không lượt riêng.

## Ô trên màn đổi và lệnh đo

- Tin thuê S03 sống giá > 100 triệu không ghi tháng (ô một): **38 → 0**. Đo lại DB máy thu 28/11 ~14:00Z (chỉ đọc, `node
  pipeline/scripts/do-gia-thue-sai.mjs`): ô một 38, ô hai (có tháng, giữ nguyên) 6. Lệnh SQL thô `select count(*) from sale_offers
  where source='S03' and kind='rent_lt' and price_vnd > 1e8 and price_vnd < 1e9` gộp cả hai ô: 44 → 6. Số «50» lúc S1 là tin giá
  ≥ 100 triệu (nay 51, gồm 7 tin đúng 100 triệu không thuộc phần này). Bản chép M5 (08:58Z) có thể lệch vài tin; thước so hai lượt
  trên cùng bản chép nên ngưỡng không phụ thuộc mốc.
- Tin S03 sống: giảm khoảng 48 (đúng, xem trên). Tin thuê đổi giá: khoảng 213 bài.
- Thước hai lượt trên bản chép: `node pipeline/scripts/do-tin-roi-oan.mjs --kiem` (PL43) với luật PL44 bật/tắt.
