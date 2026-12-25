---
schema_version: 1
feature: "Người vận hành mở trang Thu thập và thấy mỗi nguồn kho một thẻ: lần thu gần nhất, số dòng nạp, biến động so với lần trước và cảnh báo khi kho co rút"
slug: thuoc-van-hanh-nguon-kho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, api]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-20T15:57:29Z
design_doc: docs/superpowers/specs/2026-12-20-thuoc-van-hanh-nguon-kho-design.md
approved_by:
approved_at:
---

# Acceptance Contract: thuoc-van-hanh-nguon-kho

## Context

NK2, lát B của ROADMAP §3 mục 58: nạp S07 và S10 đã ký nhưng bảng nạp 0 dòng mà không màn nào báo. Hàng thêm thước vận hành
cho mọi nguồn họ kho (`source_registry.family = 'stock'`, NK1): một dòng `dq_check_results` tên kiểm `kho-luot-thu` mỗi nguồn
mỗi ngày VN, do bước SQL 605 đếm và `pipeline/lib/nguon-kho.mjs` gom, gọi ở cuối `pipeline/do-lam-giau.mjs`; trang Thu thập
đọc dòng ấy ở máy thu lẫn cloud. Không migration, không sửa `push-ops-facts.mjs` (giám sát chốt lối A, mã tin P2-2012-1).

Source input: `docs/plan/lo-trinh.json` hàng NK2 · `_acceptance/thuoc-van-hanh-nguon-kho/opportunity.md`

## Criteria

- AC-1: Given DB có các nguồn họ kho trong `source_registry` với bảng nạp đã khai, When chạy `node pipeline/do-lam-giau.mjs --write`, Then `dq_check_results` có đúng một dòng `kho-luot-thu` cho mỗi nguồn họ kho ở ngày VN của lượt, và chạy lại cùng ngày thay dòng của ngày đó chứ không thêm dòng; ngày tính theo giờ VN kể cả lượt chạy 00:00–07:00 VN; dòng của ngày khác và dòng `do3-*` giữ nguyên. (cross-layer)
- AC-2: Given một nguồn có nhiều lần thu ở hai bảng nạp, When bước chạy, Then `detail` ghi lần thu gần nhất (giờ thu), số dòng nạp của lần đó theo từng bảng và tổng, lần trước, biến động (chênh dòng, tỉ lệ) và tổng dòng của mọi bảng nạp — mỗi số bằng câu đếm SQL độc lập trên cùng DB.
- AC-3: Given nguồn `active` đã khai bảng nạp mà mọi bảng 0 dòng, When bước chạy, Then dòng của nguồn ấy `status = fail` với cảnh báo `nap-0-dong` mang lý do nêu số bảng đã khai; nguồn `active` khai một bảng không có trong DB thì cảnh báo `bang-thieu` nêu tên bảng; nguồn `active` không khai bảng nào thì `warn` với `chua-khai-bang-nap`; nguồn nháp, tạm dừng, đã xong thì `skip` với lý do là trạng thái.
- AC-4: Given một nguồn có lần thu trước N dòng, When cấy lần thu mới ít hơn N quá 5%, Then cảnh báo `co-rut` bật, `status = fail`, lý do nêu số dòng và phần trăm co; cấy lần thu mới co đúng 5% hoặc tăng thì không có `co-rut`.
- AC-5: Given `snapshot_id` của nguồn mang tên nguồn thật, When bước chạy, Then `detail` không chứa `snapshot_id` nào; khi một chuỗi của `detail` trúng tên nguồn thật trong `source_registry` thì bước không ghi dòng nào và in `JOB WARN [nguon-kho] LO …`; sổ nguồn rỗng thì bước dừng không ghi.
- AC-6: Given `do-lam-giau.mjs` chạy, When bước nguồn kho lỗi (DB thiếu bảng, chặn tầng A), Then lỗi chỉ thành một dòng `JOB WARN [nguon-kho] …`, mã thoát của do-lam-giau và các dòng `do3-*` giống hệt khi không có bước nguồn kho; bước nguồn kho vẫn chạy khi DO3 trả `CHUA-AP-086`; không `--write` thì không ghi dòng nào.
- AC-7: Given có dòng `kho-luot-thu`, When người vận hành mở `/ops/collections` ở máy thu, Then khối «Nguồn kho» hiện mỗi nguồn họ kho một thẻ với lần thu gần nhất, số dòng nạp lần đó, biến động so lần trước, tổng dòng và Badge trạng thái; cảnh báo đỏ hiện câu lý do; chưa có dòng nào thì trạng thái trống kèm lệnh chạy; đọc lỗi thì Alert có Thử lại. (cross-layer)
- AC-8: Given dòng `kho-luot-thu` đã đồng bộ lên cloud, When mở `/ops/collections` trên cloud hoặc gọi `GET /api/v1/ops/collections`, Then khối «Nguồn kho» và khoá `nguonKho` của payload hiện cùng số với máy thu kèm giờ đo, và không chứa `snapshot_id` hay tên nguồn thật.
- AC-9: Given bản chép DB máy thu, When chạy bước nguồn kho trên bản chép, Then mỗi nguồn họ kho có một thẻ; số trên thẻ (lần thu gần nhất, dòng nạp, tổng dòng) khớp câu đếm độc lập trên bản chép; tập nguồn đỏ `nap-0-dong` và `bang-thieu` bằng đúng tập tính độc lập từ sổ nguồn và câu đếm; nguồn đỏ được liệt kê cùng lý do để đặt cạnh trạng thái 20/12.

## Coverage

Quét không gian ca bằng hình thái (morphological-scan, preset entity-feature), làm ngay trong bước thiết kế:

| Trục | Giá trị | AC phủ |
|---|---|---|
| Trạng thái nguồn | active · draft · paused · completed | AC-3 |
| Khai bảng nạp | khai, có thật · khai, không có thật · không khai | AC-3 |
| Số dòng | 0 · > 0 | AC-2, AC-3 |
| Số lần thu | 0 · 1 · ≥ 2 | AC-2, AC-4 |
| Biến động | tăng · bằng · co ≤ 5% · co > 5% | AC-4 |
| Nơi đọc | máy thu · cloud · API | AC-7, AC-8 |
| Tầng A | snapshot_id mang tên thật · chuỗi detail trúng tên thật · sổ rỗng | AC-5 |
| Đường gọi | --write · không --write · DO3 CHUA-AP-086 · bước lỗi | AC-1, AC-6 |
| Dữ liệu | fixture viết trước · bản chép DB máy thu | AC-1…AC-8, AC-9 |

Thước CE: mỗi giá trị của trục có ít nhất một ca mang tên `NK2-AC-n` trong test. Later/Never ở Out of scope và sổ quyết định.

## Đường đo

- Thước: mỗi nguồn khai họ «kho» có một thẻ · số từ: đếm thẻ trên bản chép DB máy thu so `count(*) FROM source_registry WHERE family='stock'` · bảo đảm bởi: AC-9, AC-7
- Thước: số trên thẻ khớp lệnh đếm trên DB máy thu · số từ: câu đếm độc lập trong probe máy thu · bảo đảm bởi: AC-9, AC-2
- Thước: nguồn đã ký nạp mà bảng nạp 0 dòng hiện đỏ có lý do · số từ: ca cấy + tập nguồn đỏ tính độc lập trên bản chép · bảo đảm bởi: AC-3, AC-9
- Thước: cấy lần thu ít dòng hơn thì cảnh báo co rút bật · số từ: ca cấy · bảo đảm bởi: AC-4
- Thước: cloud chỉ nhận số gộp và mã nguồn · số từ: ca tầng A + payload cloud · bảo đảm bởi: AC-5, AC-8

## Out of scope

- −mất / +mới theo khoá nguồn và đổi trường (T3 đầy đủ của bản đề xuất 20/11) — NK3/NK4.
- Tồn đọng nạp (snapshot trên đĩa chưa vào DB) — cần đọc đĩa, thuộc làn thu.
- Quá nhịp trên thẻ — độ tươi đã có ở lưới «Nguồn và lệnh» và `check-freshness`.
- Bảng riêng `catalog_flow_snapshot`, migration, khối `catalogFlow` của push-ops-facts (khuôn gốc mục 58) — thay bằng `dq_check_results`.
- Sửa sổ nguồn (khai bảng nạp cho S08, điền `universe`) — migration của hàng khác.

## Notes

- Cloud thấy số sau lượt sync-cloud kế bước đo giờ (`cloud-sync-do.sh` mỗi giờ, sync-cloud 15 phút): trễ tới khoảng 75 phút;
  thẻ trên cloud ghi giờ đo.
- Thay dòng trong ngày lên cloud đúng nhờ đường sync có sẵn: lượt tăng dần so từng dòng theo khoá chính và băm, gửi cả dòng
  xoá lẫn dòng sửa (`pipeline/sync-cloud.mjs` `soSanh`, `bangSo.xoa`, `buildDeltaSwapSql`); lượt trọn thay cả bảng. Vòng này
  không sửa đường sync (E8 giữ), nên không có eval chạy sync thật; AC-8 đo payload đọc từ cùng bảng trên DB của riêng lượt.
- Gộp là chạy: sau khi PR vào `main`, job đo giờ của máy thu chạy bước từ checkout chính. Không bước áp tay. Lùi: revert PR;
  dòng `kho-luot-thu` đã ghi là số đo, để nguyên (không xoá dữ liệu).
- Ngoài-1 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Thẻ người ký mở ra đọc còn nói lần thu 0 dòng không báo đỏ, trong khi hệ thống đã báo đỏ. Người ký có thể quyết định dựa trên thông tin cũ. — `_acceptance/thuoc-van-hanh-nguon-kho/card.html`
- Ngoài-2 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bộ kiểm thử để lại vài nguồn giả trong DB thử, có thể làm một số bài kiểm thử khác của Ops lúc xanh lúc đỏ. Người dùng thật không bị ảnh hưởng. — `app/tests/nguon-kho.test.tsx`
- Ngoài-5 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép thử trên bản chép dữ liệu thật báo cảnh báo lần thu 0 dòng bật ở cả bốn nguồn, nhưng với S09 và S16 thật có thể không bật. Kết quả nghiệm thu tỏ ra chắc hơn thực tế. — `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
- Ngoài-6 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép thử không kiểm thẻ có nêu đúng tên bảng thiếu hay không. Hiện không nguồn nào thiếu bảng nên chưa gây hại. — `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
- Ngoài-7 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Kiểm thử đảm bảo báo cáo ngày không đếm kiểm nguồn kho vào số đỏ chỉ đọc chữ trong mã, nên sau này có thể lệch mà không bị bắt. — `scripts/bao-cao-ngay.test.mjs`
- Ngoài-9 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Lần thu thiếu giờ ghi chưa được kiểm đúng như tên ca tuyên, nên thứ tự có thể sai ở ca hiếm mà không bị bắt. — `pipeline/tests/nguon-kho.itest.mjs`
- Ngoài-11 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Thẻ đưa cho người ký còn nói một điểm hở đã được sửa, và không nhắc hai giới hạn đang có. Người ký có thể quyết định dựa trên mô tả sai về sản phẩm. — `_acceptance/thuoc-van-hanh-nguon-kho/card-plain.json`
- Ngoài-13 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Câu mở đầu thẻ ký vẫn nói lần thu 0 dòng không báo đỏ trong khi sản phẩm đã báo đỏ. Thẻ cũng không nói hai nguồn vẫn không nhận ra lần thu rỗng. — `_acceptance/thuoc-van-hanh-nguon-kho/card-plain.json`
- Ngoài-14 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bản đo nói cả bốn nguồn kho đều báo đỏ khi một lần thu nạp 0 dòng, nhưng với hai nguồn thật thì cảnh báo này sẽ không bật. Người vận hành có thể tin là đã được cảnh báo trong khi thật ra không. — `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
- Ngoài-15 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm việc báo cáo ngày không đếm nguồn kho đỏ chỉ đọc chữ trong mã chứ không đo số báo cáo thật. Sửa sai cách đếm có thể vẫn qua phép kiểm. — `scripts/bao-cao-ngay.test.mjs`
- Ngoài-17 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu bước đo nguồn kho hỏng nhiều ngày mà công việc vẫn chạy xanh, trang Thu thập vẫn hiện thẻ «Đạt» xanh của những ngày trước; người xem chỉ thấy dòng giờ đo nhỏ để nhận ra. — `app/src/components/ops/collections/collections-view.tsx`
- Ngoài-18 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Báo cáo ngày sẽ đếm thêm cảnh báo kho co rút vào chỉ số kiểm dữ liệu đỏ, nên chỉ số này khó về 0 dù không có lỗi chất lượng mới. — `scripts/bao-cao-ngay.mjs`
- Ngoài-19 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Mỗi ngày báo cáo sẽ lại tính nguồn kho đang co rút là một dòng kiểm đỏ, làm điều phối nhận việc lặp dù không có sự cố mới. — `scripts/bao-cao-ngay.mjs`
- Ngoài-20 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm xác nhận không ai sửa đường đồng bộ lên cloud có thể báo sạch sai khi nhánh đã trùng nhánh gốc; người dùng không thấy ảnh hưởng trực tiếp. — `_acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh`
- Ngoài-21 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Ca lần thu thiếu giờ chưa được kiểm chặt, nên nếu sai thì thẻ có thể hiện giờ thu trống hoặc xếp lần thu lệch mà không ai biết sớm. — `pipeline/tests/nguon-kho.itest.mjs`
- Ngoài-22 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu thẻ nêu thiếu hoặc sai tên bảng nhưng đúng nguồn, người vận hành có thể nhận lý do chưa đủ chính xác. — `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
- Năm mục máy định tuyến ở trên đã hết ở bản trình ký: Ngoài-1, Ngoài-11, Ngoài-13 (chữ thẻ cũ — `card-plain.json` và `card.html` đã dựng lại sau lượt chấm 5) và
  Ngoài-18, Ngoài-19 (báo cáo ngày đếm `kho-luot-thu` vào Q1 — commit e3a94ad4b đã bỏ dòng ấy khỏi Q1).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: Thẻ người ký mở ra đọc còn nói lần thu 0 dòng không báo đỏ, trong khi hệ thống đã báo đỏ. Người ký có thể quyết định dựa trên thông tin cũ.
  - Ngoài-2: Bộ kiểm thử để lại vài nguồn giả trong DB thử, có thể làm một số bài kiểm thử khác của Ops lúc xanh lúc đỏ. Người dùng thật không bị ảnh hưởng.
  - Ngoài-5: Phép thử trên bản chép dữ liệu thật báo cảnh báo lần thu 0 dòng bật ở cả bốn nguồn, nhưng với S09 và S16 thật có thể không bật. Kết quả nghiệm thu tỏ ra chắc hơn thực tế.
  - Ngoài-6: Phép thử không kiểm thẻ có nêu đúng tên bảng thiếu hay không. Hiện không nguồn nào thiếu bảng nên chưa gây hại.
  - Ngoài-7: Kiểm thử đảm bảo báo cáo ngày không đếm kiểm nguồn kho vào số đỏ chỉ đọc chữ trong mã, nên sau này có thể lệch mà không bị bắt.
  - Ngoài-9: Lần thu thiếu giờ ghi chưa được kiểm đúng như tên ca tuyên, nên thứ tự có thể sai ở ca hiếm mà không bị bắt.
  - Ngoài-11: Thẻ đưa cho người ký còn nói một điểm hở đã được sửa, và không nhắc hai giới hạn đang có. Người ký có thể quyết định dựa trên mô tả sai về sản phẩm.
  - Ngoài-13: Câu mở đầu thẻ ký vẫn nói lần thu 0 dòng không báo đỏ trong khi sản phẩm đã báo đỏ. Thẻ cũng không nói hai nguồn vẫn không nhận ra lần thu rỗng.
  - Ngoài-14: Bản đo nói cả bốn nguồn kho đều báo đỏ khi một lần thu nạp 0 dòng, nhưng với hai nguồn thật thì cảnh báo này sẽ không bật. Người vận hành có thể tin là đã được cảnh báo trong khi thật ra không.
  - Ngoài-15: Phép kiểm việc báo cáo ngày không đếm nguồn kho đỏ chỉ đọc chữ trong mã chứ không đo số báo cáo thật. Sửa sai cách đếm có thể vẫn qua phép kiểm.
  - Ngoài-17: Nếu bước đo nguồn kho hỏng nhiều ngày mà công việc vẫn chạy xanh, trang Thu thập vẫn hiện thẻ «Đạt» xanh của những ngày trước; người xem chỉ thấy dòng giờ đo nhỏ để nhận ra.
  - Ngoài-18: Báo cáo ngày sẽ đếm thêm cảnh báo kho co rút vào chỉ số kiểm dữ liệu đỏ, nên chỉ số này khó về 0 dù không có lỗi chất lượng mới.
  - Ngoài-19: Mỗi ngày báo cáo sẽ lại tính nguồn kho đang co rút là một dòng kiểm đỏ, làm điều phối nhận việc lặp dù không có sự cố mới.
  - Ngoài-20: Phép kiểm xác nhận không ai sửa đường đồng bộ lên cloud có thể báo sạch sai khi nhánh đã trùng nhánh gốc; người dùng không thấy ảnh hưởng trực tiếp.
  - Ngoài-21: Ca lần thu thiếu giờ chưa được kiểm chặt, nên nếu sai thì thẻ có thể hiện giờ thu trống hoặc xếp lần thu lệch mà không ai biết sớm.
  - Ngoài-22: Nếu thẻ nêu thiếu hoặc sai tên bảng nhưng đúng nguồn, người vận hành có thể nhận lý do chưa đủ chính xác.
