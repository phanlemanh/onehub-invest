# Review findings: chi-so-muc-gan (round 3)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **cay-lich-su.mjs: chốt chặn DB quá rộng, có thể xoá lịch sử do1-muc-gan trên DB bản chép dùng chung của M5**
  Người dùng thấy gì: Một script cấy số giả dùng để chấm có thể chạy nhầm vào bản chép dữ liệu thật trên máy M5 và xoá lịch sử đo mức gắn thật, để lại số giả cho các lượt chấm sau. Người dùng cuối không gặp, chỉ người chấm.
  Căn cứ: Chỉ ảnh hưởng người chấm khi chạy nhầm, mất lịch sử đo (dựng lại được từ dữ liệu), sửa sau rẻ nên ghi lại là đủ.
  file: `_acceptance/chi-so-muc-gan/probes/cay-lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **do1Sql vẫn lấy cả dòng do1-muc-gan nên trang đọc và che tên nguồn cho chi tiết này hai lần**
  Người dùng thấy gì: Trang đo hằng ngày đọc dòng mức gắn hai lần nên chậm hơn chút. Nếu chỉ còn dòng này, khối đo cũ không hiện trạng thái trống mà hiện như có dữ liệu.
  Căn cứ: Ảnh hưởng nhẹ về tốc độ và một tình huống hiếm, không mất hay lộ dữ liệu, tải lại không đổi gì nhưng sửa sau rẻ.
  file: `app/src/lib/do-hang-ngay.ts`
  severity: low
  Đề xuất: known-limits

- **Chạy bù ngày cũ làm khung «Mức gắn» hiện số của ngày cũ thay cho số hôm nay**
  Người dùng thấy gì: Sau khi người vận hành chạy bù một ngày cũ, khung Mức gắn có thể hiện số và cảnh báo của ngày cũ, che mất cảnh báo thật của hôm nay mà không báo lỗi.
  Căn cứ: Có thể che cảnh báo thật nhưng chỉ khi có lượt chạy bù thủ công; sửa rẻ và nên làm trong một việc riêng về chạy bù.
  file: `app/src/lib/do-hang-ngay.ts`
  severity: medium
  Đề xuất: new-contract

- **Lượt --ngay của ngày đã qua ghi số tin hiện tại vào lịch sử ngày cũ**
  Người dùng thấy gì: Chạy bù một ngày cũ ghi số hôm nay vào lịch sử ngày đó, làm trung bình 7 ngày lệch và có thể làm cảnh báo mức gắn thật biến mất mà không báo lỗi.
  Căn cứ: Làm lịch sử đo sai lặng lẽ nhưng chỉ khi người vận hành cố ý chạy bù; nên tách thành việc riêng quyết cách xử lý chạy bù.
  file: `pipeline/lib/muc-gan.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 5 (tuyên quét lớp, chỉ đo một phần): E8 hứa «mọi cột khác» nhưng chỉ so nguồn S03, cửa sổ all**
  Người dùng thấy gì: Bài kiểm chỉ so số Dòng chảy dữ liệu của một nguồn trong một cửa sổ, nên nếu thay đổi làm lệch số ở nguồn hay cửa sổ khác thì bài kiểm vẫn báo xanh.
  Căn cứ: Không phải lỗi hiện hữu với người dùng, chỉ là lưới an toàn thưa hơn lời hứa; ghi lại để lần sau mở rộng.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính luôn đúng): «không dòng nào được ghi» xanh nhờ ROLLBACK của chính test**
  Người dùng thấy gì: Bài kiểm khẳng định không có gì được ghi khi lộ tên nguồn thật, nhưng nó xanh dù chương trình có ghi rồi mới kiểm; nếu hỏng, tên nguồn có thể đã vào kho mà không ai biết.
  Căn cứ: Chưa có bằng chứng đang xảy ra, chỉ là kiểm chưa chặt; rủi ro lộ tên nguồn nên sửa bài kiểm sớm nếu rẻ.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 và 4 (đối chứng viết tay, không ghim thông điệp): pham-vi.sh không dùng commit tạm như E6 hứa**
  Người dùng thấy gì: Kiểm chứng việc không đụng tới đường đồng bộ cloud chỉ thử trên danh sách tệp gõ tay, nên nếu bước lấy danh sách tệp thật hỏng thì vẫn không ai thấy.
  Căn cứ: Không ảnh hưởng người dùng, chỉ giảm độ tin của bằng chứng; sửa thêm bài kiểm là rẻ nhưng không gấp.
  file: `_acceptance/chi-so-muc-gan/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo mã nguồn thay vì đầu ra): việc trang bọc khung trong RegionError chỉ kiểm bằng regex trên page.tsx**
  Người dùng thấy gì: Việc khung Mức gắn hiện lỗi kèm nút Thử lại trên trang thật chỉ được kiểm gián tiếp, nên nếu nối sai thì người vận hành có thể không thấy nút.
  Căn cứ: Nguy cơ thấp và trang vẫn có thể tải lại; chi phí dựng thử đầu-cuối vượt lợi ích.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assert âm tính một mình): huy hiệu «1 ô tụt» ở ca nhiều mức**
  Người dùng thấy gì: Bài kiểm không chắc huy hiệu đếm ô tụt có hiện ra, nên nếu nó biến mất người vận hành có thể thiếu gợi ý trên dòng vùng.
  Căn cứ: Chỉ là chi tiết hiển thị, Alert vẫn báo cảnh báo; sửa cho bài kiểm chặt hơn rất rẻ nhưng hậu quả nhỏ.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 (trạng thái vá tay): «chưa đủ ngày» và «đủ» không sinh từ mucGan thật**
  Người dùng thấy gì: Hai trạng thái «chưa đủ ngày» và «đủ» trên khung Mức gắn được thử bằng dữ liệu vá tay, không từ số đo thật, nên chưa chứng tỏ số thật hiện đúng.
  Căn cứ: Không có hỏng nào quan sát được; chỉ bằng chứng mỏng hơn lời hứa, ghi lại để bổ sung lần sau.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assert chốt luôn đúng): chốt «đột biến phải bỏ được vế» ở DF-AC-3**
  Người dùng thấy gì: Một bài kiểm có thể báo xanh dù thay đổi thử không bỏ được vế cần bỏ, chỉ làm thông báo lỗi nêu sai nguyên nhân; người dùng không thấy ảnh hưởng.
  Căn cứ: Bài kiểm kế bên vẫn bắt được trường hợp này nên hậu quả rất nhỏ; không đáng mở việc.
  file: `app/tests/ops-dong-chay.test.tsx`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 3/11 lỗi rơi vào file không bộ đo nào phủ (_acceptance/chi-so-muc-gan/probes/cay-lich-su.mjs, _acceptance/chi-so-muc-gan/probes/pham-vi.sh, app/tests/ops-dong-chay.test.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
