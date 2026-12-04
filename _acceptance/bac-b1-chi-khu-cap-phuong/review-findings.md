# Review findings — bac-b1-chi-khu-cap-phuong (DA14b, T3) — vòng 3 · sha 5ccb937849a9351555eeb6cbb00592df1edd62c4

Gốc so B=2bffff7ace6de7b0b87e4f4ac13c056e23396cf0. Phần đổi của vòng 3 so với baadeda5d: E6 chạy trọn 610 và câu DO1 thật; E4 thêm ca không khu vực; E5 thêm đối chứng dương; E9 kiểm đúng câu lệnh áp; trần giây DO1 là 2,5 s.

Thuộc DA14 `chi-so-muc-gan`, ngoài hồ sơ này, không soát ở đây: `app/src/components/ops/quality/muc-gan*.tsx`, `app/src/app/ops/quality/page.tsx`, `app/src/lib/do-hang-ngay.ts`, `pipeline/lib/muc-gan.mjs`, `app/tests/muc-gan*`, `pipeline/tests/muc-gan*`, `_acceptance/chi-so-muc-gan/**`, `docs/superpowers/specs/2026-12-01-chi-so-muc-gan-design.md`, và các tệp do commit DA14 4dd97ca49/46e659512/c9e5c0e28 đưa vào: `pipeline/sql/600_data_flow.sql` (đoạn CO_PHUONG, COMPLETE), `app/src/lib/data-flow-queries.ts` (ward/market), `app/tests/ops-dong-chay*.ts(x)`, `app/tests/dong-chay-cloud.test.tsx`, `app/tests/ops-nhan/visible-strings.ts`, `pipeline/scripts/tin-rao-gan-khu-vuc.test.mjs`, `pipeline/test-nua.json`, `CONTEXT.md`. Các mục vòng 2 của DA14 (pham-vi.sh, muc-gan-bang.tsx, chạy bù `--ngay`, do-hang-ngay.ts, ba mục hình dạng của muc-gan tests) vẫn thuộc hồ sơ DA14.

Đã đóng so với vòng 2:
- E6 nay gọi `donViHienTai` thật, luật cũ qua `core-luat-cu`, và chạy trọn 610.
- E4 có ca area_id NULL và rỗng.
- E5 có đối chứng dương: chỉ mục, view, view vật hoá, cột sinh đều đếm ra 1.
- E9 kiểm đúng câu lệnh áp.

## Trong hợp đồng

- **Từ lúc gộp main tới lúc áp 146, DO1 chạy mỗi giờ với CORE_SQL mới. Ngày áp, các dòng tụt về B0 mang lý do «khac» thay vì «thieu-phuong»**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/README.md:4` (và `:31-33`); gốc ở `pipeline/do-hang-ngay.mjs:32-33`
  severity: P1
  AC: AC-8
  source: bugs
  detail: CORE_SQL đổi luật ngay khi checkout chính kéo main. `scripts/cloud-sync-do.sh:39` (mỗi giờ) và `scripts/cloud-sync.sh:61` chạy `do-hang-ngay.mjs --write` từ checkout đó. Còn `offer_core_complete` trong DB chỉ đổi khi phiên được giao áp 146, và README:4 chỉ đòi «sau khi PR gộp». Ca sai: main gộp lúc T. Lượt DO1 lúc T+1h thấy đơn vị tỉnh vẫn ở B1 (DB còn thân 056), nên không ghi dòng chuyển. Nhưng lượt đó vẫn ghi lại `data_level_unit` (do-hang-ngay.mjs:180-187) với `core.area_id = false`. Lúc áp 146, đơn vị ấy chuyển B1→B0. `chuyenBac` (pipeline/lib/do-hang-ngay.mjs:299-305) thấy `c.core.area_id` và `u.core.area_id` đều false, nên không có `thieu-phuong` và rơi về `["khac"]`. README:31-33 hứa «mỗi dòng mang lý do thiếu trường lõi phường», nên lời hứa này sai đúng ở chỗ Hỏi-1 lối A muốn tránh: DO1 ngày áp đọc như tụt thật không rõ lý do. Trong cùng khoảng hở, đoạn COMPLETE của 600 (DA14) cũng đã theo luật mới còn `offer_core_complete` chưa, nên ba bên của AC-7 lệch trên DB máy thu. Hướng sửa, chọn một: (a) README buộc áp 146 ngay sau khi kéo main, giữ `pipeline/logs/cloud-sync-do.lock` trong lúc áp; (b) CORE_SQL tự theo trạng thái DB, ví dụ dùng luật mới chỉ khi `provolatile` của `offer_core_complete` là `'s'`. Lối (b) sửa luôn mục kế tiếp.

- **Tệp lùi chỉ trả phía DB. CORE_SQL của DO1 vẫn theo luật mới nên sau khi lùi, DO1 và bậc lệch nhau lâu dài**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/README.md:20-25`
  severity: P2
  AC: AC-8
  source: bugs
  detail: Bước 4 của README áp `146-lui.sql` rồi «chạy lại hai lệnh làm tươi». `do-hang-ngay.mjs` trong main vẫn tính `area_id` bằng EXISTS submarket. Ca sai: lùi xong, đơn vị tỉnh về B1 nhưng `core.area_id` vẫn false. Dòng chuyển B0→B1 mang lý do «khac». Từ đó, mọi đơn vị B1 có khu tỉnh mang cờ thiếu phường, trái AC-4 («cờ core.area_id khớp vế phường của offer_core_complete»). README nói «Tệp lùi trả … định nghĩa giống hệt trước khi áp», đúng cho DB nhưng không đủ để lùi trọn việc. Hướng sửa: README nêu rõ lùi trọn phải revert cả mã, hoặc dùng lối (b) của mục trên.

- **so-chay-thu.md ở sha chấm là bản do probe cũ sinh ra (câu DO1 thay thế, 610 chỉ phần SELECT), nhưng E8 và README đọc nó làm số thật**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/so-chay-thu.md:6,33`
  severity: P2
  AC: AC-6, AC-8
  source: measurement
  detail: Dấu giờ đo 2026-12-02T22:15:57Z có trước commit 9e204eec2 (22:22Z), commit đổi E6 sang `donViHienTai`. Dòng «câu đơn vị DO1 2094 → 3144 ms, 50.2%» là số của câu thay thế. Số đo câu thật ngoài lượt là 6567 → 8649 ms (+2082 ms, sổ d-…-16). E8 lấy tệp này làm input. README:19 và :33 gọi nó là «số chính xác». E6 nằm trong `model_evals` nên chạy sau cùng: nếu panel E8 đọc trước khi E6 ghi đè, E8 chấm trên số cũ. Nếu bản E6 ghi lại không được commit, hồ sơ áp ở main vẫn giữ số cũ. Hướng sửa: commit bản so-chay-thu.md do E6 vòng 3 sinh ra trước khi trình Cổng Bằng chứng, rồi chấm lại E8 trên bản đó.

- **may-thu.mjs không xác nhận mình đang chạy trên DB máy thu và dưới khoá s4**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:18`
  severity: P2
  AC: AC-6
  source: measurement
  detail: URL mặc định là `oneinvest` tại localhost:5433. Probe không đọc vai máy (ba-ben.sh đã làm việc này từ 96d2258e2), không in `current_database()` hay tên máy, không kiểm khoá s4. Ca sai: lượt chấm chạy trên M5, nơi bản chép là `oneinvest_may_thu` và cổng 5433 không ổn định. Khi đó E6 đo `oneinvest` của M5 rồi ghi so-chay-thu.md với tiêu đề «trên DB máy thu». Trên DB trống thì probe đỏ (có ca `donViHienTai không trả đơn vị nào`). Nhưng trên một DB đầy mà không phải bản máy thu thì nó có thể xanh với số không đại diện. Hướng sửa: từ chối chạy khi vai là `may-phat-trien`, và in tên DB cùng vai máy vào so-chay-thu.md.

- **Phép đếm phụ thuộc và soát bên gọi IMMUTABLE chỉ chạy trên DB dựng từ migration, không chạy trên DB máy thu**
  file: `pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs:172-193`
  severity: P2
  AC: AC-1, AC-5
  source: measurement
  detail: AC-1 đòi «không chỉ mục biểu thức, cột sinh, view vật hoá nào dùng các hàm bậc». E5 đếm trên cụm dùng một lần, nên chỉ thấy đối tượng do migration tạo. Đối tượng tạo tay trên máy thu thì không thấy. Phần «offer_data_level là bên gọi IMMUTABLE duy nhất» là soát tay pg_proc máy thu ngày 01/12 (ghi trong 146:9). CREATE OR REPLACE không báo lỗi khi có chỉ mục phụ thuộc. Ca sai: một chỉ mục biểu thức tạo tay trên `offer_core_complete(...)` sẽ giữ giá trị luật cũ sau khi áp, không ai biết. Hướng sửa: may-thu.mjs (E6) chạy cùng `demPhuThuoc`, cộng câu tìm hàm IMMUTABLE có thân gọi hai hàm bậc, trên DB máy thu, và đòi 0.

- **E7 lấy phường bằng câu tự viết, không qua `recordsSql` của phiếu tin**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.mjs:17`
  severity: P2
  AC: AC-7
  source: measurement
  detail: AC-7 nói so với «levelOf của app trên phiếu tin». `levelOf` là hàm thật, nhưng `ward` lấy từ subquery riêng của probe. Ca lọt: `recordsSql` (data-flow-queries.ts:248) quay về `a.name AS ward` thì E7 vẫn lệch 0. Rủi ro thấp vì AC-7 của DA14 đã ghim luật ward của `recordsSql`. Sổ d-…-17 đã nêu tên chỗ này nhưng chưa vá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng. Người quyết; máy không sửa và không chấm thứ máy không được sửa.

- **Đầu tệp 146 còn ghi property_data_level (056/059) là bên gọi đang sống, dù 087 đã gỡ hàm này**
  Người dùng thấy gì: Người đọc migration sau này tưởng còn một hàm bậc thứ ba theo luật mới và đi tìm nó.
  Căn cứ: Chỉ là chú thích sai. Sổ d-…-10 và ca AC-2 xác nhận hàm đã gỡ. Sau khi 146 vào main, hook cấm sửa migration đã commit, nên chỉ sửa rẻ được trước lúc gộp.
  file: `db/migrations/146_bac_b1_chi_khu_cap_phuong.sql:8`
  severity: P2
  Đề xuất: nâng phạm vi sửa ngay

- **Biên trần thời gian của AC-6 rất mỏng. Lượt cuối có thể đỏ oan**
  Người dùng thấy gì: Không ảnh hưởng người dùng. Lượt chấm vòng 3, vòng cuối, có thể báo LỆCH dù thay đổi đúng.
  Căn cứ: Vòng 2 đo `data_level_units` +58,9% trên trần 60%, ở tải 4,0 sát ngưỡng chờ 5. Câu DO1 thật +2082 ms trên trần 2500 ms. Đỏ oan chỉ tốn lượt, không làm lọt lỗi.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:93`
  severity: P2
  Đề xuất: ghi Known limits

- **Điều kiện VISIBLE của cổng Invest vẫn tự nhận là «bậc B1» nhưng sau 146 đã lệch luật B1 (mục vòng 1, vẫn còn)**
  Người dùng thấy gì: Khoảng 53–56 tin chỉ tới tỉnh hay thành bị xếp B0 trên Ops nhưng vẫn hiện trên cổng Invest như tin đủ trường lõi.
  Căn cứ: Chỉ vài chục tin vẫn hiện như trước, không mất hay lộ dữ liệu. Đổi luật hiện công khai là quyết định riêng về cổng Invest.
  file: `app/src/lib/offers-public.ts:35-38`
  severity: P2
  Đề xuất: ghi Known limits

- **kiem-sau.sql câu 5 lọc theo `current_date` của DB, trong khi DO1 ghi ngày giờ Việt Nam (mục vòng 2, vẫn còn)**
  Người dùng thấy gì: Áp trong khoảng 0–7 giờ sáng giờ Việt Nam thì bước kiểm sau có thể không thấy dòng vừa ghi, và người áp lùi oan.
  Căn cứ: Chỉ xảy ra trong khung giờ hẹp. Người áp chọn được giờ áp.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql:14`
  severity: P2
  Đề xuất: ghi Known limits

- **Mốc số ghi sẵn trong hồ sơ áp lệch so-chay-thu.md (mục vòng 2, vẫn còn)**
  Người dùng thấy gì: kiem-sau.sql ghi «S03 3.768 → 3.712, S06 153.004» và README ghi «56 (51 B1, 5 B2)», còn so-chay-thu.md ghi 3464 → 3411, 157851, 53 (48 B1, 5 B2). Người áp có thể so nhầm bộ số.
  Căn cứ: Chỉ là chú thích. Người áp tự đối chiếu được, không đổi dữ liệu.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql:7`, `README.md:31-32`
  severity: P2
  Đề xuất: ghi Known limits

- **E6 đếm nhiều lần trong giao dịch READ COMMITTED mà không cố định ảnh dữ liệu (mục vòng 2, vẫn còn)**
  Người dùng thấy gì: Bộ nạp ghi giữa các câu đếm thì phép so (đếm độc lập, ảnh chụp 610 với data_level_units) báo LỆCH oan.
  Căn cứ: Báo oan là chiều an toàn và chạy dưới khoá nên hiếm gặp. `SET TRANSACTION ISOLATION LEVEL REPEATABLE READ` sẽ khử hẳn.
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:43`
  severity: P2
  Đề xuất: ghi Known limits

## Chưa adversarial-verify (refuter chết)

Lượt soát này một người đọc, chưa qua bác bỏ đối kháng. Không có cụm mới ngoài vùng phủ trong phần DA14b: mọi tệp có phát hiện trong hợp đồng đều nằm trong `paths` hay `inputs` của E5–E9. Riêng `app/src/lib/offers-public.ts` không bộ đo nào phủ.

Nhóm soát không có phát hiện:
- **Luật phường, thị trường, NULL** (146, ma trận AC-1/AC-2/AC-3, CORE_SQL): không có phát hiện. `'submarket'` là giá trị phường dùng thống nhất ở mọi migration. NULL, rỗng và mã lạ đều ra false qua EXISTS.
- **Volatility 's' và 'i'**: không có phát hiện. 146 hạ `offer_data_level` xuống STABLE, tệp lùi trả về IMMUTABLE. Bên gọi khác đều STABLE hoặc plpgsql.
- **Lùi về 056**: phần DB không có phát hiện. Thân `146-lui.sql` trùng nguyên văn 056:16-19, và E6 so băm `pg_get_functiondef` trước và sau. Phần mã xem mục P2 «Tệp lùi chỉ trả phía DB».
- **Migration idempotent**: không có phát hiện. Tệp chỉ gồm CREATE OR REPLACE và ALTER FUNCTION, không có lệnh điều khiển giao dịch. 610, 146 và tệp lùi cũng không có BEGIN/COMMIT nên không commit lén giao dịch của E6.
- **Thăm dò ghi vào DB chính**: không có phát hiện.
  - db.sh và itest đòi `oneinvest_suite_*`.
  - ba-ben.mjs đòi bản chép `oneinvest_suite_*`.
  - may-thu.mjs ghi `oneinvest` trong một giao dịch có ROLLBACK ở `finally`, khoá advisory 56056 và lock_timeout, đúng như AC-6 đòi.
  - `evidence/do1-that.mjs` cũng chạy trong giao dịch có ROLLBACK.
- **Lộ tầng A**: không có phát hiện. Nguồn chỉ gọi bằng mã S0x. Không có tên miền, `real_name`, `source_ids` hay định danh tài khoản thu trong các tệp DA14b.
