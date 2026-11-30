## Trong hợp đồng

- **Ô kiểm «dải còn 0 tin» của PB20-DB tính lại now() nên chính nó có thể đỏ theo giờ**
  AC: AC-1
  file: `data-api/test/listings-tham-so.test.ts:82`
  severity: medium
  source: conventions
  detail: `moc` được chốt một lần ở đầu ca, và DONG_BANG chỉ dời các tin trong [moc, moc+6h). Câu kiểm cuối (`con`) lại tính dải bằng now() mới: `last_seen >= now() - 45 days AND last_seen < now() - 45 days + 6 hours`. Giữa lúc chốt `moc` và lúc chạy câu này đã trôi một khoảng Δ: hai lượt soDai string_agg/md5 trên toàn bảng sale_offers (khoảng 159 nghìn dòng trên DB máy thu) cộng câu UPDATE, cỡ vài giây. Vì vậy cận trên của dải kiểm thành moc+6h+Δ. Tin nào có last_seen trong [moc+6h, moc+6h+Δ) chưa từng thuộc dải phải dời, nhưng vẫn bị đếm vào `con`, và ca đỏ «PB20 đóng băng mốc 45 ngày hỏng: n tin còn sát mốc». Đo chỉ đọc trên DB chung: quanh mốc 45 ngày có khoảng 2.196 tin trong 2 ngày, tức chừng 0,013 tin mỗi giây, và last_seen theo lượt thu nên có thể dồn cụm. Vậy mỗi lượt có xác suất đỏ ngẫu nhiên khác 0, phụ thuộc giờ chạy, đúng loại lỗi mà hàng này muốn xoá. pha.mjs không bắt được vì 1.200 tin cấy chỉ nằm trong 120 giây đầu sau mốc, không có tin nào sát cận +6h. Cách sửa: giữ cận trên cố định theo `moc` đã chốt (vd `last_seen >= now() - interval '45 days' AND last_seen < $1::timestamptz + interval '6 hours'`), hoặc chỉ kiểm cửa sổ ngắn sau now()-45 ngày.
  rationale: AC-1 đòi ca PB20-DB khẳng định dải còn 0 tin và mục tiêu hợp đồng là test không đỏ ngẫu nhiên theo giờ; ô kiểm trượt cửa sổ theo now() làm chính ca này đỏ ngẫu nhiên.

- **PB20-DB check (a) uses a fresh now() instead of the frozen mark, so the new test case can itself fail at random**
  AC: AC-1
  file: `data-api/test/listings-tham-so.test.ts:83`
  severity: medium
  source: bugs
  detail: `moc` is read once at time T0, and the UPDATE moves rows in [moc, moc+6h) to moc+12h. The leftover check then runs `count(*) WHERE last_seen >= now() - interval '45 days' AND last_seen < now() - interval '45 days' + interval '6 hours'` at a later time T2. This is a sliding window [moc+δ, moc+6h+δ) with δ = T2-T0, so rows that sat in [moc+6h, moc+6h+δ) from the start fall into it. They were outside the band and never moved, so the test reports a false «PB20 đóng băng mốc 45 ngày hỏng: <n> tin còn sát mốc». δ covers the band query, two passes of soDai (count plus md5 string_agg over all of sale_offers, about 0.4 s per pass on the local copy of 159k rows) and the UPDATE, so roughly 1 to 2 s, more when the full suite is under load. Measured on the local DB, about 42 rows/hour sit near the 45-day mark, so each run has about a 1–2% chance of a false red (higher if last_seen clusters by collection batch). That is the same kind of time-of-run flakiness this item is meant to remove. Fix: bind the leftover check to `moc` (`last_seen >= $1::timestamptz AND last_seen < $1::timestamptz + interval '6 hours'`), or compute the leftover window from the same mark as the UPDATE.
  rationale: Cùng gốc với mục trên: ô kiểm (a) của ca PB20-DB dùng now() mới thay vì mốc đã chốt nên có thể đỏ giả, làm AC-1 và mục tiêu không đỏ theo giờ thất bại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chú thích ghi sai biên an toàn: «không tin nào rơi trong 12 giờ tới», thực tế chỉ 6 giờ**
  Người dùng thấy gì: Một dòng ghi chú trong bộ kiểm thử nói sai khoảng an toàn (12 giờ thay vì 6 giờ). Người dùng cuối không bị ảnh hưởng; chỉ có thể làm người bảo trì sau này hiểu nhầm.
  Căn cứ: Hậu quả rất nhẹ, không ảnh hưởng dữ liệu hay người dùng, chỉ là ghi chú sai và sửa lại sau rất rẻ.
  file: `data-api/test/listings-tham-so.test.ts`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
