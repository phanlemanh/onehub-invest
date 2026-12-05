# Review findings — bac-b1-chi-khu-cap-phuong (DA14b, T3) — vòng 4 · sha d806ec5d0a1fd035cd8489031fdb83be98b77667 (hồ sơ áp sửa ở e86ef7abb, bản chấm 28e06eee8)

Phần đổi của vòng 4 so với vòng 3 (5ccb93784): CORE_SQL của DO1 đọc độ biến động của `offer_core_complete` trong DB (STABLE → luật phường, IMMUTABLE → luật cũ); ca itest `DA14B-AC-8 CORE_SQL của DO1 theo luật đang có trong DB` với đột biến `core-luat-moi-co-dinh`; `probes/may-thu.mjs` từ chối vai `may-phat-trien`, đòi DB `oneinvest`, in máy/vai/DB, đếm đối tượng phụ thuộc hai hàm bậc trên DB máy thu; README hồ sơ áp thêm hai khoảng «từ lúc gộp tới lúc áp» và «lùi trọn». E6 chạy trên máy thu ở d806ec5d0 (commit bằng chứng c93e427bf).

Thuộc DA14 `chi-so-muc-gan`, ngoài hồ sơ này, không soát ở đây: như danh sách vòng 3 (đoạn CO_PHUONG, COMPLETE của `pipeline/sql/600_data_flow.sql`, ward/market của `app/src/lib/data-flow-queries.ts`, các tệp `muc-gan*`, `ops-dong-chay*`, `CONTEXT.md`).

Đã đóng so với vòng 3:
- P1 AC-8 «từ lúc gộp tới lúc áp, dòng tụt bậc ngày áp mang lý do «khac»»: đã sửa ở `pipeline/do-hang-ngay.mjs:31-37`; ca `DA14B-AC-8` đỏ khi bỏ bản sửa (đột biến luật mới cố định) và xanh khi có.
- P2 AC-8 «tệp lùi chỉ trả phía DB»: đã sửa cho DO1 bằng cùng cơ chế (sau lùi hàm về IMMUTABLE, DO1 về luật cũ). Phần còn lại ở mục P2 thứ hai dưới đây.
- P2 AC-6, AC-8 «so-chay-thu.md là bản probe cũ»: đã thay bằng bản E6 chạy trên máy thu 04/12 17:16Z (c93e427bf), KẾT: KHỚP.
- P2 AC-6 «may-thu.mjs không tự xác nhận máy»: đã sửa phần vai và tên DB (`probes/may-thu.mjs:21-25`, `:40-41`, `:101`). Phần còn hở ở mục P3 dưới đây.
- P2 AC-1, AC-5 «phép đếm phụ thuộc chỉ chạy trên DB dựng từ migration»: đã sửa (`probes/may-thu.mjs:43-51`, đòi 0 ở `:100`); E6 máy thu in 0 cho cả năm loại.
- P2 AC-7 «E7 lấy phường bằng câu riêng»: cố ý để nguyên (`contract.md:77-80`), đưa ra thẻ làm mục Ngoài-6 để người chọn.

Đã đóng trong vòng 4, sau bản sửa của tác giả e86ef7abb (chỉ `ap-may-thu/README.md`, `kiem-sau.sql`; gộp vào bản chấm ở 28e06eee8; giám khảo E8 mở mới đọc lại xác nhận cả hai hết):
- P2 AC-8 «README nêu trước khoảng 56 dòng DO1 ngày áp, số đo 04/12 là 71»: README:41-45 nay ghi 71 dòng (66 B1, 5 B2) kèm câu số này tăng theo tin S03 chỉ tới tỉnh; `kiem-sau.sql:7`, `:13` ghi số 04/12 (S03 3.646 → 3.575, S05 5, S06 165.590; 71 dòng), khớp `so-chay-thu.md:23-27`.
- P2 AC-8 «README nói lùi trọn không cần revert mã và không cần áp ngay»: README:25-30 giới hạn câu về lùi cho bậc và DO1, nêu đoạn `COMPLETE` của `600_data_flow.sql` và `data-flow-queries.ts` vẫn luật phường nên ô «đủ lõi» trên Ops lệch khoảng 71 tin; README:36-39 bỏ «không cần áp ngay», thay bằng «áp sớm sau khi kéo main».

## Trong hợp đồng

- **Chặn vai máy của E6 là danh sách cấm, lỏng hơn script mà chú thích nói đang làm theo**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:21-25`
  severity: P3
  AC: AC-6
  source: measurement
  detail: `scripts/chep-db-sang-m5-nhan.sh:47-69` từ chối khi thiếu tệp vai hay vai lạ và cắt khoảng trắng cuối dòng; probe cho chạy khi thiếu tệp vai, vai lạ, hay dòng vai có khoảng trắng/chú thích cuối dòng. Trên M5 có DB `oneinvest` riêng thì vẫn đo được. Hướng sửa: chỉ cho chạy khi vai đúng `may-thu` sau khi cắt khoảng trắng và phần sau `#`.

- **Câu tìm hàm IMMUTABLE gọi hai hàm bậc chỉ đọc `prosrc`, bỏ sót hàm SQL viết kiểu chuẩn (BEGIN ATOMIC, RETURN)**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:49-50`
  severity: P3
  AC: AC-1, AC-5
  source: measurement
  detail: Thân hàm kiểu chuẩn nằm ở `prosqlbody`, `prosrc` rỗng. Hướng sửa: dò thêm `pg_depend` theo oid hai hàm, hoặc dò `pg_get_functiondef`.

- **Ca AC-8 mới chỉ chạy qua E9, mà `paths` của E9 không có `pipeline/do-hang-ngay.mjs`**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/evals.yaml:69-75`
  severity: P3
  AC: AC-8
  source: measurement
  detail: Đổi CORE_SQL sau này thì E4 bị coi là cũ và chạy lại, nhưng E4 chỉ chạy ca `DA14B-AC-4`, nên hồi quy «theo luật đang có trong DB» không bị bắt. Hướng sửa: thêm `pipeline/do-hang-ngay.mjs` vào `paths` của E9.

- **README ghi «Hỏi-1 lối A, Mạnh duyệt 01/12», nhưng 01/12 mới là khuyến nghị; Mạnh xác nhận 05/12**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/README.md:41`
  severity: P3
  AC: AC-8
  source: measurement
  detail: Dòng sổ 4 (01/12) là khuyến nghị; lời xác nhận của Mạnh ở dòng sổ 22 (2026-12-05T03:57:30Z), và trường `why` của dòng ấy đã gọi tên chỗ ghi ngày này. Nội dung lối A đúng, chỉ sai nguồn ngày. Giám khảo E8 vòng 4 (lượt đọc lại) nêu.

- **Đầu `kiem-sau.sql` chỉ đòi chạy sau `bac-du-lieu --write`, mà câu 5 cần cả `do-hang-ngay --write`**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql:1`
  severity: P3
  AC: AC-8
  source: measurement
  detail: README bước 2 đã chạy cả hai lệnh trước bước kiểm sau, nên đi theo README thì không sai; người chạy riêng tệp kiểm sau có thể thấy câu 5 rỗng. Cùng lượt đọc lại nêu thêm: README đánh số bước lùi (4) trước kiểm sau (5) dù lùi theo kết quả kiểm sau — điều kiện lùi đã ghi rõ nên không hiểu sai.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi (hoặc là giới hạn hợp đồng để người chọn ở thẻ) và CHƯA qua bác bỏ đối kháng. Người quyết; máy không sửa.

- **Đầu tệp 146 còn ghi property_data_level (056/059) là bên gọi đang sống, dù 087 đã gỡ hàm này**
  Người dùng thấy gì: Người đọc migration sau này tưởng còn một hàm bậc thứ ba theo luật mới và đi tìm nó.
  Căn cứ: Chỉ là chú thích sai, không đổi dữ liệu; migration đã commit nên hook cấm sửa, sửa lại phải qua một migration mới chỉ để đổi chú thích, không đáng.
  file: `db/migrations/146_bac_b1_chi_khu_cap_phuong.sql:8`
  severity: P2
  Đề xuất: known-limits

- **Biên trần thời gian của AC-6 mỏng. Lượt đo sau có thể đỏ oan**
  Người dùng thấy gì: Không ảnh hưởng người dùng. Lượt đo trên máy thu 04/12: câu DO1 chậm thêm 2224 ms trên trần 2500 ms, `data_level_units` +52,7% và 610 +50,3% trên trần 60%.
  Căn cứ: Đỏ oan chỉ tốn một lượt đo, không làm lọt lỗi và không đổi dữ liệu.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:93`
  severity: P2
  Đề xuất: known-limits

- **Điều kiện VISIBLE của cổng Invest vẫn tự nhận là «bậc B1» nhưng sau 146 đã lệch luật B1 (mục vòng 1, vẫn còn)**
  Người dùng thấy gì: Khoảng 71 tin chỉ tới tỉnh hay thành bị xếp B0 trên Ops nhưng vẫn hiện trên cổng Invest như tin đủ trường lõi.
  Căn cứ: Chỉ vài chục tin vẫn hiện như trước, không mất hay lộ dữ liệu; đổi luật hiện công khai là quyết định riêng về cổng Invest.
  file: `app/src/lib/offers-public.ts:35-38`
  severity: P2
  Đề xuất: known-limits

- **kiem-sau.sql câu 5 lọc theo `current_date` của DB, trong khi DO1 ghi ngày giờ Việt Nam (mục vòng 2, vẫn còn)**
  Người dùng thấy gì: Áp trong khoảng 0–7 giờ sáng giờ Việt Nam thì bước kiểm sau có thể không thấy dòng vừa ghi, và người áp lùi oan.
  Căn cứ: Chỉ xảy ra trong khung giờ hẹp và người áp chọn được giờ áp; không đổi dữ liệu.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql:14`
  severity: P2
  Đề xuất: known-limits

- **E6 đếm nhiều lần trong giao dịch READ COMMITTED mà không cố định ảnh dữ liệu (mục vòng 2, vẫn còn)**
  Người dùng thấy gì: Bộ nạp ghi giữa các câu đếm thì phép so báo LỆCH oan.
  Căn cứ: Báo oan là chiều an toàn và chạy dưới khoá nên hiếm gặp; lượt 04/12 đã KHỚP.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:43`
  severity: P2
  Đề xuất: known-limits

- **E7 lấy phường của phiếu tin bằng câu riêng của probe, chưa qua `recordsSql` của trang dòng chảy Ops (giới hạn hợp đồng, Mạnh chọn ở thẻ)**
  Người dùng thấy gì: Nếu sau này trang dòng chảy Ops đổi cách lấy phường thì phép đo ba bên không thấy.
  Căn cứ: Rủi ro thấp vì hồ sơ DA14 đã ghim luật phường của trang đó; sửa trong vòng này là đổi cách đo của một eval đã duyệt.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.mjs:17`
  severity: P2
  Đề xuất: known-limits

- **so-chay-thu.md ghi tên máy, và tệp này lên kho công khai**
  Người dùng thấy gì: Không ảnh hưởng người dùng; tên máy (hôm nay là tên chung của dòng máy) nằm trong một tệp công khai.
  Căn cứ: Tên máy không thuộc tầng A và tên hôm nay không chứa tên người; sửa sau rẻ (in vai và tên DB là đủ).
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:101`
  severity: P3
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Lượt soát này một người đọc (tác tử ngữ cảnh mới, chỉ đọc, không chạy lệnh chạm DB), chưa qua bác bỏ đối kháng. Hai mục P2 trong hợp đồng đã được phiên chấm đối chiếu lại bằng git (README, `so-chay-thu.md` ở c93e427bf, `600_data_flow.sql`, `data-flow-queries.ts`).

Nhóm soát không có phát hiện:
- **Đọc độ biến động trong CORE_SQL**: `to_regprocedure` với đủ năm kiểu chỉ khớp một hàm; hàm không có → luật cũ và `data_level_units()` cũng hỏng, không có số sai lặng lẽ; cùng search_path với lời gọi trong thân; không cache phía Node.
- **Ca AC-8**: bỏ bản sửa thì `b1-tinh` ra false ở nửa trong giao dịch (đỏ); hỏng chiều ngược thì nửa sau và ca AC-4 đỏ.
- **E6 trên máy thu**: vai `may-thu`, DB `oneinvest` đi qua; đối tượng phụ thuộc năm loại đều 0; băm định nghĩa trước áp và sau lùi trùng nhau; ROLLBACK, provolatile sau là 'i'.
- **Lộ tầng A**: không có phát hiện. Nguồn chỉ gọi bằng mã S0x.
