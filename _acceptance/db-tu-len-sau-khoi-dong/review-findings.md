## Trong hợp đồng

- **Rào diễn tập soát trước bước đếm dòng dài tới 600 giây, không soát lại trước khi dừng máy ảo** — `scripts/colima-tu-len/cai.sh:221` · medium · AC: AC-5
  lam_dien_tap gọi soat_rao (dòng 221), rồi dem_dong (dòng 223, count(*) mọi bảng public, trần 600 giây ở psql_ 600), rồi mới gọi dien_tap_that → dung_em → colima stop. Không có lần soát thứ hai. Trên máy thu, ops-apply chạy mỗi 60 giây, thu-duoi-s06 mỗi 300 giây, cloud-sync mỗi 900 giây (đọc từ plist đang cài). Một lượt nạp hay một container DB lượt khởi động trong lúc đếm sẽ bị colima stop cắt ngang. Khung giờ và khoá s4 cũng có thể đã hết hạn lúc dừng. AC-5 đòi «không lượt nạp hay sao lưu nào đang chạy» và «không container nào chạy ngoài one-invest-db» ở lúc dừng, không phải ở lúc bắt đầu đếm. Test E4 dùng đồng hồ giả và docker giả trả ngay nên không thấy khe này. Cần gọi lại soat_rao ngay trước dung_em.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh dọn của bộ thử kill số tiến trình đọc từ tệp cũ mà không kiểm chủ**
  Người dùng thấy gì: Khi dọn sau một lượt thử, bộ thử có thể tắt nhầm một chương trình khác của người dùng nếu số tiến trình cũ đã được máy cấp lại cho chương trình đó.
  Căn cứ: Chỉ xảy ra khi chạy bộ thử trên máy dựng, hiếm gặp (cần sót lại từ lượt trước và số bị tái dùng), không mất dữ liệu bền và chương trình bị tắt mở lại được.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Tài liệu cài, gỡ, diễn tập launchd trên máy thu không ghi ZV là bên thực hiện**
  Người dùng thấy gì: Tài liệu không nói rõ phiên nào được phép cài và gỡ tác vụ khởi động, nên một agent làm theo đó có thể làm việc thuộc làn khác.
  Căn cứ: Mọi bước cài và diễn tập vẫn cần lời riêng của Mạnh nên không có việc nào chạy ngầm; sửa là thêm một dòng chữ khi áp.
  file: `docs/ops/runtime-map.md`
  severity: medium
  Đề xuất: known-limits

- **Runtime-map bảo kiểm bằng `check-db-autostart.sh live` sau diễn tập, nhưng lệnh ấy đỏ giả với nhãn sh.brew.colima**
  Người dùng thấy gì: Sau lượt diễn tập, người vận hành chạy lệnh kiểm theo tài liệu sẽ thấy báo đỏ dù DB vẫn lành.
  Căn cứ: Chỉ là cảnh báo sai gây hoang mang, không ảnh hưởng dữ liệu, và sẽ hết khi việc sửa lệnh kiểm ở hàng riêng được làm.
  file: `docs/ops/runtime-map.md`
  severity: low
  Đề xuất: known-limits

- **`cai --that` in «ĐÃ CÀI» và thoát 0 dù tác vụ gỡ chưa từng chạy được**
  Người dùng thấy gì: Lệnh cài có thể báo đã cài xong dù tác vụ tự khởi động lại DB chưa chạy được, đến lần máy sập sau mới lộ ra.
  Căn cứ: Không làm mất dữ liệu hay dừng DB lúc cài, và có thể kiểm tay trạng thái tác vụ sau khi cài; nhưng lỗi âm thầm chỉ lộ đúng lúc cần.
  file: `scripts/colima-tu-len/cai.sh`
  severity: medium
  Đề xuất: known-limits

- **`paths` của E1, E2, E4 thiếu tệp mà chính phép đo chạy, nên bằng chứng cũ vẫn được coi là còn hiệu lực**
  Người dùng thấy gì: Nếu ai đó sửa một số tệp hỗ trợ, bằng chứng đã chấm có thể không bị đánh dấu cũ và không được chạy lại.
  Căn cứ: Không đụng người dùng cuối; chỉ làm hồ sơ nghiệm thu có thể lỗi thời, dễ vá khi có thay đổi sau.
  file: `_acceptance/db-tu-len-sau-khoi-dong/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Lệnh khai ở E6 thiếu `--day` nên luôn bị từ chối, không thể đạt «exit 0»**
  Người dùng thấy gì: Chạy đúng lệnh ghi trong hồ sơ sẽ luôn bị từ chối, nên phải tự thêm tên dãy mới chạy được.
  Căn cứ: Chỉ làm người vận hành vướng một lần, không có hại gì và sửa bằng một chữ trong hồ sơ.
  file: `_acceptance/db-tu-len-sau-khoi-dong/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Đường lùi không `kickstart` khi nhãn colima còn nạp, trái với hồ sơ áp mục 5**
  Người dùng thấy gì: Khi diễn tập hỏng và phải lùi, trong một số tình huống DB có thể nằm tắt cho tới khi người bật tay, trong khi thông báo nói đã nạp lại.
  Căn cứ: Chỉ xảy ra khi diễn tập lỗi hiếm trên máy thu, có người ngồi theo dõi và bật lại bằng tay được, nhưng DB tắt lâu ảnh hưởng việc thu.
  file: `scripts/colima-tu-len/cai.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): bước dời tệp của đường lùi không được assert, xoá hẳn `doi_tep_so het` mà bộ test vẫn xanh**
  Người dùng thấy gì: Bộ kiểm tự động không bắt được lỗi nếu đường lùi quên dọn các tệp dấu vết cũ, nên lỗi như ngày 17/12 có thể tái hiện mà không ai hay.
  Căn cứ: Mã hiện tại đúng và lỗi chỉ lộ nếu sau này ai đó sửa nhầm; bổ sung kiểm tra rẻ nhưng không gấp.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «lỗi ở từng bước sau colima stop» thiếu ca DB lên rồi lại chết**
  Người dùng thấy gì: Bộ kiểm tự động chưa thử tình huống DB vừa lên đã chết lại, nên nhánh xử lý đó chưa được kiểm chứng.
  Căn cứ: Nhánh này chỉ gặp khi diễn tập hỏng hiếm, mã hiện đúng và sẽ được thấy khi đo trên máy thật.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «thiếu từng rào» bỏ sót ba điều kiện của soat_rao**
  Người dùng thấy gì: Bộ kiểm tự động không chứng minh được rằng thiếu tệp cấu hình, sai khung giờ hay sai phiên bản thì diễn tập sẽ bị chặn.
  Căn cứ: Các rào vẫn có trong mã và có người ngồi duyệt lúc diễn tập; thiếu kiểm tra chỉ làm khó phát hiện nếu sau này bị gỡ nhầm.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «Postgres được tắt êm» chỉ đếm vắng mặt chữ xấu, log rỗng cũng ĐẠT**
  Người dùng thấy gì: Phép đo có thể báo đạt dù không đọc được nhật ký tắt của DB, nên chưa chắc chứng minh được DB tắt êm.
  Căn cứ: Chỉ làm bằng chứng yếu hơn mức cần; dữ liệu thật không bị đụng và bổ sung đối chứng rất rẻ.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): cảnh «Mac mini hôm nay: tác vụ colima đã nạp» chỉ kiểm pid rỗng, nhãn chưa nạp cũng ĐẠT**
  Người dùng thấy gì: Cảnh thử mô phỏng máy thu có thể báo đạt dù tác vụ khởi động chưa thực sự được nạp.
  Căn cứ: Chỉ làm bằng chứng thử yếu đi trên máy dựng, không ảnh hưởng người dùng hay dữ liệu thật.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): đối chứng đỏ của bộ so bảng ĐẠT cả khi bản chép thu2 không tồn tại**
  Người dùng thấy gì: Phép so số dòng bảng có thể báo đúng là phát hiện lệch trong khi thực ra bản chép để so không hề được tạo.
  Căn cứ: Chỉ làm đối chứng kém tin cậy; phép so chính vẫn chạy và không có dữ liệu thật nào bị ảnh hưởng.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «không tệp nào bị dời» ở ca docker bị tắt không thể đỏ khi quy tắc máy ảo sống hỏng**
  Người dùng thấy gì: Ca thử không chứng minh được rằng quy tắc không dời tệp khi máy ảo còn sống đang thực sự có tác dụng.
  Căn cứ: Mã đúng và bộ kiểm khác đã phủ chiều đỏ trên bản giả; chỉ thiếu một đối chứng bổ sung.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): đường mặc định của plist được kiểm bằng regex trên mã nguồn cai.sh**
  Người dùng thấy gì: Bộ kiểm chỉ đọc dòng mã mà chưa chạy thử xem tệp cấu hình sinh ra có trỏ đúng thư mục chính của máy thu hay không.
  Căn cứ: Sai đường này sẽ lộ ngay khi cài thật và có thể sửa lại, không mất dữ liệu.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 2/16 lỗi rơi vào file không bộ đo nào phủ (_acceptance/db-tu-len-sau-khoi-dong/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
