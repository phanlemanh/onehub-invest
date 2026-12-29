# Review findings: bieu-do-chuan-dau-ra-theo-ngay (round 1)

## Trong hợp đồng

- **Trang Chất lượng: S02 bị tạm dừng thì hình không mất và khối báo sai là «Chưa đo từ ngày …»** — `app/src/lib/so-thu-theo-ngay.ts:226` · medium · AC: AC-7
  gomSoThu lấy ngayDo là ngày đo mới nhất trong CÁC DÒNG ĐƯỢC TRUYỀN VÀO, rồi coi nguồn có dòng ở ngày đó là đang thu. Ở phạm vi "s02", câu SO_THU_S02_SQL chỉ trả dòng của S02, nên ngayDo luôn là ngày cuối của chính S02 và điều kiện `ds.some((d) => d.day === ngayDo)` luôn đúng.  Kịch bản: S02 chuyển sang paused, C2 vẫn ghi sáu nguồn còn lại mỗi ngày. Trang Chất lượng vẫn vẽ hình S02 và mô tả «1 nguồn đang thu». Vì ngayDo cũ hơn hôm qua, trang còn hiện cảnh báo «Chưa đo từ ngày …, Kiểm bước đo ở khối Lượt chạy 7 ngày», dù bước đo vẫn chạy bình thường. Tình trạng này kéo dài tới khi dòng S02 cuối rơi khỏi cửa sổ 62 ngày, sau đó thành «Chưa có số».  Đã chạy thử bằng fixture của hồ sơ, S02 dừng 5 ngày, sáu nguồn kia còn dòng tới 26/12: phạm vi S02 trả ngayDo=2026-12-21, chuaDoTu=2026-12-22, nguon=[S02]; phạm vi còn lại trả ngayDo=2026-12-26, chuaDoTu=null.  Trái AC-7 («nguồn tạm dừng mất hình từ lượt đo kế tiếp»). Các ca thử tạm dừng hiện có chỉ dùng S08 ở trang Thu thập nên không bắt được. Hướng sửa: lấy ngày đo mới nhất trên mọi dòng `scorecard:chuan-dau-ra`, không chỉ các dòng đã lọc theo phạm vi.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca DB mới dùng lại mã nguồn thử K95 trong bảng chung public.source_registry, đụng với nguon-kho.test.tsx khi bộ app chạy 8 tệp song song**
  Người dùng thấy gì: Người dùng không thấy gì khác trên màn. Người phát triển có thể gặp bộ kiểm tự động báo đỏ lúc được lúc không, dù tính năng không hỏng.
  Căn cứ: Không mất hay lộ dữ liệu của người dùng, chỉ tốn công chạy lại; suy ra từ đọc mã, chưa tái hiện, nên ghi nhận là đủ cho vòng này.
  file: `app/tests/so-thu-theo-ngay-db.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **paths của eval bỏ sót scripts/chuan-dau-ra/** dù ca thử chạy bằng chính mã C2, nên đổi khuôn C2 không làm bằng chứng cũ đi**
  Người dùng thấy gì: Sau này nếu bước đo đổi cách ghi số, hồ sơ này không tự báo cần kiểm lại, nên hình trên Ops có thể sai mà chưa ai được nhắc.
  Căn cứ: Hôm nay chưa có gì sai với người dùng; rủi ro chỉ đến khi có thay đổi sau này ở bước đo, và việc bổ sung khi đó rẻ.
  file: `_acceptance/bieu-do-chuan-dau-ra-theo-ngay/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **after() vẫn ghi vào source_registry của DB máy thu sau khi rào «DB oneinvest dùng chung» đã từ chối**
  Người dùng thấy gì: Nếu người phát triển chạy lẻ bài kiểm này sai cách, nó vẫn gửi một lệnh xoá tới danh sách nguồn thật trên máy thu. Hôm nay lệnh ấy chỉ nhắm một mã thử.
  Căn cứ: Chỉ gây hại nếu danh sách thật có đúng mã thử ấy và có người chạy sai cách; hiện chưa thấy dữ liệu nào bị mất.
  file: `app/tests/so-thu-theo-ngay-db.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Đường «đủ» trộn số đếm thô với phần trăm khi thước phần trăm chuyển từ chưa khai mức sang có mức**
  Người dùng thấy gì: Với nguồn mới được duyệt mức sau vài ngày thu, các ngày trước đó có thể hiện số đếm dưới dạng phần trăm (ví dụ 963%), làm đường mức khó đọc.
  Căn cứ: Bảy nguồn hiện tại đều đã có mức nên hôm nay chưa ai gặp; không mất dữ liệu, nhưng người đọc có thể hiểu sai khi thêm nguồn mới.
  file: `app/src/lib/so-thu-theo-ngay.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính không đối chứng): cách in «rút gọn» của E6 không trùng định dạng thật của app, nên vế ấy luôn xanh**
  Người dùng thấy gì: Nếu sau này số của nguồn hiệu chuẩn lọt sang trang Thu thập ở dạng viết tắt, bộ kiểm tự động sẽ không phát hiện.
  Căn cứ: Chưa thấy lộ số nào hôm nay và hai cách viết còn lại vẫn được canh; đây là chỗ hổng của lưới kiểm, sửa sau được.
  file: `app/tests/so-thu-theo-ngay-db.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): ca «trang Chất lượng» chỉ khớp chữ trong mã nguồn page.tsx, không dựng trang**
  Người dùng thấy gì: Nếu trang Chất lượng sau này không còn hiện hình của nguồn hiệu chuẩn, bộ kiểm tự động có thể vẫn báo đạt.
  Căn cứ: Trang thật vẫn còn được người xem và được đo trên máy thu, nên lỗi khó đi xa; hậu quả chỉ nằm ở trang nội bộ.
  file: `app/tests/so-thu-theo-ngay-db.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dòng `scorecard:so-thu-cu` không có lượt đi trọn từ lệnh ghi tới hàm đọc của app**
  Người dùng thấy gì: Nếu sau này cách ghi số cũ đổi mà trang không đổi theo, phần lịch sử trên hình có thể biến mất mà bộ kiểm vẫn báo đạt.
  Căn cứ: Chưa có bằng chứng hai bên đang lệch, lệnh kiểm sau khi áp sẽ nhìn thấy số cũ trên trang thật, và số cũ dựng lại được.
  file: `app/tests/fixtures/so-thu-dong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo bản song song thay vì hình được vẽ): lời hứa «mỗi điểm của hình bằng số trong dòng» chỉ đo ở bảng sr-only**
  Người dùng thấy gì: Bộ kiểm tự động so số ở bảng đọc màn hình chứ không so chiều cao cột, nên một lỗi vẽ lệch ngày hay lệch số trên hình có thể lọt qua.
  Căn cứ: Giới hạn này đã được ghi rõ từ trước, chưa thấy hình nào vẽ sai, và người xem trang vẫn có cơ hội phát hiện.
  file: `app/tests/fixtures/so-thu-doi-chieu.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
