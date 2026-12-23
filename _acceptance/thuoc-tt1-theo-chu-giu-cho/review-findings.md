# Review findings: thuoc-tt1-theo-chu-giu-cho (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E7, E2 và E3 thiếu tệp nguồn mà phép đo mới đọc, nên lưới «hoá cũ theo paths» không báo khi các tệp ấy đổi**
  Người dùng thấy gì: Sau này nếu cổng đổi luật tin nào được hiện, hồ sơ nghiệm thu của thước có thể không tự báo cần đo lại, nên con số «đăng tới Invest» có thể lệch cổng một thời gian mà không ai hay.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng cổng không bị ảnh hưởng; một phần phép kiểm vẫn tự chạy lại, riêng phép đối chiếu trên dữ liệu thật thì phải nhớ chạy tay.
  file: `_acceptance/thuoc-tt1-theo-chu-giu-cho/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Đầu tệp 461 vẫn khai m2 «= san_sang của 460», nay sai với tin S03 thiếu m² có dải**
  Người dùng thấy gì: Người so hai thước đo độ trễ có thể tưởng chúng tính cùng một mốc, trong khi với tin thiếu diện tích hai số có thể chênh nhau rất nhiều.
  Căn cứ: Con số hiển thị không đổi, chỉ lời giải thích nội bộ bị lệch; sửa sau rất rẻ.
  file: `pipeline/sql/461_thuoc-vong-phut.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): E4 khẳng định «còn 0 DB oneinvest_suite_tt1_<pid>» mà không có đối chứng dương**
  Người dùng thấy gì: Nếu sau này cơ sở dữ liệu thử không còn được dọn sau mỗi lượt chạy, phép kiểm vẫn có thể báo đạt và rác tích dần trên máy chạy kiểm.
  Căn cứ: Chỉ đụng dữ liệu thử, không mất hay lộ dữ liệu thật, người dùng không thấy gì; dọn tay được.
  file: `_acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (thiếu đối chứng dương bắt buộc): chiều đỏ của E7 tự bỏ qua mà lệnh vẫn in «E9 ĐẠT»**
  Người dùng thấy gì: Ở kỳ dữ liệu ít khác biệt, phép đối chiếu vẫn báo đạt dù chưa chứng minh được nó sẽ phát hiện khi thời điểm tính độ trễ bị sai.
  Căn cứ: Hành vi này đã được khai sẵn, chỉ ảnh hưởng độ tin của một phép kiểm nội bộ, không đụng dữ liệu hay người dùng cổng.
  file: `scripts/thuoc-dang-den-invest-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dữ kiện dải chèn bằng INSERT/UPDATE gõ tay, không đi qua ghiDai**
  Người dùng thấy gì: Nếu sau này cách ghi khoảng diện tích thay đổi, phép kiểm vẫn có thể báo đạt trong khi số độ trễ của thước đã sai trên dữ liệu thật.
  Căn cứ: Chỉ là rủi ro cho tương lai ở một số đo nội bộ, không mất dữ liệu; đã được ghi nhận từ lượt soát trước.
  file: `scripts/thuoc-dang-den-invest.db.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục trên

t1 (nguồn: conventions, mức medium), `_acceptance/thuoc-tt1-theo-chu-giu-cho/evals.yaml:60`. Kho đặt `risk_tiers.stale_scope: paths` và `repin_scope: diff` (`_acceptance/config.yaml` dòng 21 và 1798): hồ sơ chỉ bị coi là cũ, và eval chỉ được chạy lại, khi diff chạm `paths` của eval. Diff này thêm phụ thuộc mới mà không khai.

E7 (AC-7): `scripts/thuoc-dang-den-invest-that.mjs` nay lấy tập tin cổng bằng `rutVisible()`, đọc `app/src/lib/offers-public.ts`, và qua `docHangSoVisible()` đọc `offers-filters.ts`, `vocab.generated.ts`. `paths` của E7 chỉ có `scripts/thuoc-dang-den-invest*` và `pipeline/sql/460_thuoc-do-tre.sql`. Khi cổng đổi điều kiện hiện (đúng loại thay đổi GC3 đã sinh ra HT86), E7 không bị đánh dấu cũ. E7 buộc DB máy thu nên CI cũng không chạy bù.

E2 (AC-2): ca «mọi luật dải của bên ghi đều vào mốc» lặp theo `TAT_CA_RULE` nhập từ `pipeline/lib/dien-tich-suy-ra.mjs`, và đồ thử dùng `METHOD_VERSION`, `RULE` của tệp ấy. `paths` của E2 không có tệp này (E1 chạy cùng tệp ca cũng thiếu), cũng không có `db/migrations/158_offer_area_band.sql`. Bên ghi thêm một luật `dtsr-*` thì E2 không bị đánh dấu cũ.

E3 (AC-3): `rutVisible()` đọc và ca chép cả `offers-filters.ts`, `vocab.generated.ts`, nhưng `paths` chỉ khai `offers-public.ts`.

Với E1–E3, job `scripts` của GitHub vẫn chạy lại các ca nên hậu quả nhẹ hơn; E7 thì không có lớp nào bù. Vòng trước đã bổ sung `paths` cho E3 và E4 vì cùng lý do, ba chỗ này còn sót. Hướng sửa: thêm ba tệp `app/src/lib/` vào E7, `pipeline/lib/dien-tich-suy-ra.mjs` vào E1 và E2, migration 158 vào E2, hai tệp app còn thiếu vào E3.

t2 (nguồn: conventions, mức low), `pipeline/sql/461_thuoc-vong-phut.sql:15`. Diff đổi `san_sang` của 460 thành `greatest(min(f.created_at), dai.luc)` cho tin S03 thiếu m², còn 461 vẫn tính `min(f.created_at)` trên phát biểu chưa rút. Sổ quyết định d-20261223T043329Z-14 đã chọn để hai thước khác mốc, và đầu tệp 460 đã ghi điều đó. Nhưng định nghĩa ở đầu tệp 461 vẫn viết «m2 thành tin: phát biểu đầu tiên chưa rút trên mọi bài của tin (= «san_sang» của 460)», nên hai tệp SQL nói ngược nhau về cùng một mốc. Người đọc 461 sẽ so hai số như cùng định nghĩa, trong khi design HT86 §2 đo lệch trung vị tới 7.240 phút ở nhóm tin này. Chỉ cần sửa chú thích của 461 (ghi ngoại lệ tin chỉ có dải), không đổi câu SQL. Lưu ý: 461 nằm ngoài vùng vật của vòng.

t3 (nguồn: measurement, mức medium), `_acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs:119`. Dòng 119-120: `SELECT datname … WHERE datname ~ '^oneinvest_suite_tt1_[0-9]+$'` rồi `doi(sot.length === 0, …)`. Đây là phép đo duy nhất cho vế AC-4 «DB ấy bị xoá khi xong, kể cả khi có ca đỏ». Regex tên DB gõ tay ở đây, còn tên thật sinh ở `scripts/lib/thuoc-dang-den-db-rieng.mjs:51` (`oneinvest_suite_tt1_${process.pid}`), hai chỗ không nối với nhau. Không bước nào trong E4 chứng tỏ câu truy vấn từng thấy một DB như thế: không soi giữa lượt, không cấy một DB sót để thấy nó đỏ. Nếu lib đổi tiền tố hay khuôn tên, hoặc hỏi nhầm cụm, câu vẫn trả 0 dòng và in «đạt» dù `xoa()` không chạy. Các ca chạy xanh chỉ chứng tỏ có DB được dựng, không chứng tỏ regex khớp tên DB đó. Cần một đối chứng dương: tạo một DB mang tên ấy hoặc bỏ bước xoá trong một bản sao, rồi phép kiểm phải đỏ và nêu tên DB.

t4 (nguồn: measurement, mức low), `scripts/thuoc-dang-den-invest-that.mjs:197`. Trong `chieuDo`, khi không ngày S03 nào thoả `phanBiet`, dòng 197 chỉ `return console.log(«không phân biệt được ở kỳ này»)`, không đẩy gì vào `loi`. Lệnh vẫn kết thúc thành công với «E9 ĐẠT». Cả hai chiều đỏ (dòng 203 và 205) đều có thể rơi vào nhánh này; chiều p90 còn đòi n ≥ 20 và lệch trên 25%, nên dễ rơi khi dải đến gần dữ kiện đầu. `evals.yaml` E7 lại khai hai chiều đỏ là điều kiện: `--cay-sql-cu` phải đỏ nêu «S03 <ngày> số tin», `--cay-moc-cu` phải đỏ nêu «S03 <ngày> p90». Lệnh của eval (`tt1_e9`, `_acceptance/config.yaml:1685`) chạy không cờ nên không bao giờ chạy hai chế độ ấy. Ở kỳ dữ liệu như vậy, phép «thước khớp câu nền» đạt mà không có bằng chứng nó phân biệt được mốc sai. Hành vi này có khai ở đầu tệp (dòng 12-13) và đã ghi ở review-findings vòng 1 (t7), mã hiện tại vẫn vậy.

t5 (nguồn: measurement, mức low), `scripts/thuoc-dang-den-invest.db.test.mjs:109`. `caiDai` (dòng 109) tự viết INSERT vào `field_assertions`, và `caiTinS03` (dòng 143) tự viết UPDATE rút dải với lý do gõ tay 'dtsr: dải đổi'. Các cột được điền đúng những gì CTE `moc_dai` của 460 và view 158 lọc: field, rule_id, value_low, created_at, retracted_at. Bên ghi thật là `ghiDai`/`dongPhatBieu` ở `pipeline/lib/dien-tich-suy-ra.mjs`; tệp test chỉ nhập hằng số `METHOD_VERSION`, `RULE`, `TAT_CA_RULE`, không ca nào gọi bên ghi rồi đọc lại bằng 460. Khuôn đã khác bên ghi: evidence chỉ có {muc, n}, trong khi bên ghi có thêm nhom, pn, wc, p10, p90, offer_id và run_id. Mọi ca AC-1 và AC-2 về dải (co_dai, co_dai_som, co_dai_suy_lai, co_m2_con_dai) dựa trên fixture này. Nếu bên ghi đổi cách rút hay suy lại dải (ví dụ sửa dòng tại chỗ thay vì rút rồi chèn), ca «lấy dải đầu tiên, kể cả dòng đã rút» vẫn xanh dù thước đo sai trên dữ liệu thật. Đã ghi ở review-findings vòng 1 (t5), mã hiện tại vẫn vậy.

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/thuoc-tt1-theo-chu-giu-cho/evals.yaml, pipeline/sql/461_thuoc-vong-phut.sql, _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
