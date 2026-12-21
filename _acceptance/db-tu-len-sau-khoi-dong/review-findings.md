# Review findings: db-tu-len-sau-khoi-dong (round 2)

## Trong hợp đồng

- **Diễn tập in «không bảng nào ít dòng đi» và ĐẠT khi lần đếm dòng sau bị hỏng hoặc quá hạn** — `scripts/colima-tu-len/cai.sh:251` · high · AC: AC-5
  Lần đếm trước có soát mã thoát và tệp rỗng (dòng 223: `dem_dong > ... && [ -s ... ]`), còn lần đếm sau ở dòng 251 (`dem_dong > "$1/sau"`) thì không. Khi tệp sau rỗng, `so_dong` (dòng 127-130) gọi awk với `NR == FNR` trên hai tệp theo thứ tự sau, trước. Tệp đầu rỗng nên mọi dòng của tệp «trước» bị nhận là tệp đầu, mảng `a` rỗng, awk thoát 0. Lệnh in «không bảng nào ít dòng đi», rồi «ĐẠT», thoát 0, dù chưa so bảng nào.  Đã chạy lại trên bản chép trong scratchpad với bộ giả của cai.test.mjs: cho `docker exec` thoát 1 ở lần đếm thứ hai thì `dien-tap --that` vẫn thoát 0 và in ĐẠT.  Trên máy thu có hai đường tới đây: `psql_ 600` hết hạn khi count(*) mọi bảng ngay sau khi máy ảo vừa lên, bộ đệm còn nguội (câu có `order by` nên bị cắt thì không ra dòng nào); hoặc Docker bật lại đúng lúc đếm, ca mà ap-may-thu.md mục 3 đã nêu.  Vi phạm AC-5 («không bảng nào ít dòng đi»): đây là phép kiểm mất dữ liệu duy nhất sau lần dừng DB thật, và nó báo xanh khi không đo được. cai.test.mjs chỉ có ca số dòng giảm, mất bảng và tăng, không có ca đếm sau hỏng. Cần soát lần đếm sau như dòng 223: hỏng hoặc rỗng thì báo HỎNG, thoát khác 0, kèm một ca thử.
- **Diễn tập báo ĐẠT giả khi lượt đếm dòng sau diễn tập hỏng: tệp «sau» rỗng thành «không bảng nào ít dòng đi»** — `scripts/colima-tu-len/cai.sh:251` · high · AC: AC-5
  Dòng 251 `dem_dong > "$1/sau"` không kiểm mã thoát, cũng không kiểm tệp rỗng. Lượt đếm trước ở dòng 223 thì có `&& [ -s ... ]`. psql_ còn bỏ stderr bằng `2>/dev/null` nên lỗi không hiện ra.  Khi «sau» rỗng, awk trong so_dong (dòng 128-129, đọc «sau» trước rồi «truoc») không gặp bản ghi nào ở tệp đầu. Điều kiện `NR == FNR` vì vậy vẫn đúng suốt tệp «truoc»: mọi dòng vào mảng s, mảng a rỗng, vòng END không chạy và awk thoát 0. Lệnh in «không bảng nào ít dòng đi», rồi «ĐẠT», mã 0. Bước duy nhất phát hiện mất dữ liệu sau khi dừng DB vì thế lặng lẽ đạt khi không đếm được gì.  Đã tái hiện trên bản chép của cai.test.mjs: cho docker giả thoát 1, không in gì, ở lượt đếm thứ hai. Kết quả: MA 0, «không bảng nào ít dòng đi», «ĐẠT».  Tình huống này có thể xảy ra thật: ap-may-thu.md mục 3 nói Docker có thể bật lại đúng lúc đếm. Tài liệu đoán lúc ấy sẽ báo nhầm «ít dòng đi», nhưng khi lượt đếm không trả dòng nào thì kết quả là ĐẠT. DB đang hồi phục, psql lỗi hay truy vấn bị huỷ cũng cho cùng kết quả.  Cách sửa: `dem_dong > "$1/sau" && [ -s "$1/sau" ]`, hỏng thì ghi HỎNG và đặt hong=1. Thêm ca test cho lượt đếm sau rỗng.
- **Hạn giờ co_han không có tác dụng với docker và colima (chương trình Go bỏ qua SIGALRM), nên mọi hạn chờ quanh hai lệnh này có thể treo vô hạn** — `scripts/colima-tu-len/chay.sh:40` · high · AC: AC-3
  co_han là `perl -e 'alarm shift; exec @ARGV'`, dựa vào SIGALRM để giết lệnh quá hạn. docker và colima là chương trình Go; runtime Go bắt SIGALRM rồi không làm gì.  Đã đo trên máy này với một socket unix nhận kết nối mà không trả lời: `co_han 3 docker -H unix://... inspect` và `... ps` vẫn sống sau 20 giây. Đối chứng `co_han 3 sleep 15` chết đúng 3 giây, mã 142. Riêng `colima stop` chưa đo trực tiếp; kết luận dựa vào việc tệp chạy của nó cũng là Go (go1.26.4).  Hậu quả khi Docker nhận kết nối mà không trả lời, ví dụ máy ảo treo hoặc dockerd kẹt: - chay.sh dòng 62 và 99: db_tuoi chặn mãi, vòng chinh() không tới được phép kiểm CTL_HAN. Tác vụ không bao giờ ghi «THÔI», không thoát 1 sau 10 phút, trái với AC-3 và runtime-map. - cai.sh: cho_db, cho_on_dinh và db_tra_loi (dòng 122, 186-195) treo, nên diễn tập không tự lùi ở 180 giây trong lúc DB đang ngừng. - cai.sh dòng 165: `co_han "$HAN_DUNG" colima stop` không bị cắt ở 420 giây. Vòng chờ có hạn ngay sau đó và dòng «CẦN NGƯỜI» không được chạy tới. - cai.sh dòng 124: hạn 600 giây của lượt đếm dòng cũng không có tác dụng. - rang/thu-may-ao.sh dòng 57: `co_han 200 colima delete` cùng lỗi.  Bộ test không thấy vì docker và colima giả là script bash trả lời ngay. Cách sửa: để perl fork lệnh con, tiến trình cha chờ hạn rồi gửi TERM hoặc KILL cho đúng tiến trình con đó. Thêm ca test với lệnh con bỏ qua SIGALRM.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

(Round này không có muc moi. Mười lăm mục từ round trước được máy tự chèn, mang nhãn (r1).)

- **Lệnh dọn của bộ thử kill số tiến trình đọc từ tệp cũ mà không kiểm chủ (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi dọn sau một lượt thử, bộ thử có thể tắt nhầm một chương trình khác của người dùng nếu số tiến trình cũ đã được máy cấp lại cho chương trình đó.
  Căn cứ: Chỉ xảy ra khi chạy bộ thử trên máy dựng, hiếm gặp (cần sót lại từ lượt trước và số bị tái dùng), không mất dữ liệu bền và chương trình bị tắt mở lại được.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Tài liệu cài, gỡ, diễn tập launchd trên máy thu không ghi ZV là bên thực hiện (r1)**
  Người dùng thấy gì: Tài liệu không nói rõ phiên nào được phép cài và gỡ tác vụ khởi động, nên một agent làm theo đó có thể làm việc thuộc làn khác.
  Căn cứ: Mọi bước cài và diễn tập vẫn cần lời riêng của Mạnh nên không có việc nào chạy ngầm; sửa là thêm một dòng chữ khi áp.
  file: `docs/ops/runtime-map.md`
  severity: medium
  Đề xuất: known-limits

- **Runtime-map bảo kiểm bằng `check-db-autostart.sh live` sau diễn tập, nhưng lệnh ấy đỏ giả với nhãn sh.brew.colima (r1)**
  Người dùng thấy gì: Sau lượt diễn tập, người vận hành chạy lệnh kiểm theo tài liệu sẽ thấy báo đỏ dù DB vẫn lành.
  Căn cứ: Chỉ là cảnh báo sai gây hoang mang, không ảnh hưởng dữ liệu, và sẽ hết khi việc sửa lệnh kiểm ở hàng riêng được làm.
  file: `docs/ops/runtime-map.md`
  severity: low
  Đề xuất: known-limits

- **`cai --that` in «ĐÃ CÀI» và thoát 0 dù tác vụ gỡ chưa từng chạy được (r1 · tệp đã đổi)**
  Người dùng thấy gì: Lệnh cài có thể báo đã cài xong dù tác vụ tự khởi động lại DB chưa chạy được, đến lần máy sập sau mới lộ ra.
  Căn cứ: Không làm mất dữ liệu hay dừng DB lúc cài, và có thể kiểm tay trạng thái tác vụ sau khi cài; nhưng lỗi âm thầm chỉ lộ đúng lúc cần.
  file: `scripts/colima-tu-len/cai.sh`
  severity: medium
  Đề xuất: known-limits

- **`paths` của E1, E2, E4 thiếu tệp mà chính phép đo chạy, nên bằng chứng cũ vẫn được coi là còn hiệu lực (r1)**
  Người dùng thấy gì: Nếu ai đó sửa một số tệp hỗ trợ, bằng chứng đã chấm có thể không bị đánh dấu cũ và không được chạy lại.
  Căn cứ: Không đụng người dùng cuối; chỉ làm hồ sơ nghiệm thu có thể lỗi thời, dễ vá khi có thay đổi sau.
  file: `_acceptance/db-tu-len-sau-khoi-dong/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Lệnh khai ở E6 thiếu `--day` nên luôn bị từ chối, không thể đạt «exit 0» (r1)**
  Người dùng thấy gì: Chạy đúng lệnh ghi trong hồ sơ sẽ luôn bị từ chối, nên phải tự thêm tên dãy mới chạy được.
  Căn cứ: Chỉ làm người vận hành vướng một lần, không có hại gì và sửa bằng một chữ trong hồ sơ.
  file: `_acceptance/db-tu-len-sau-khoi-dong/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Đường lùi không `kickstart` khi nhãn colima còn nạp, trái với hồ sơ áp mục 5 (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi diễn tập hỏng và phải lùi, trong một số tình huống DB có thể nằm tắt cho tới khi người bật tay, trong khi thông báo nói đã nạp lại.
  Căn cứ: Chỉ xảy ra khi diễn tập lỗi hiếm trên máy thu, có người ngồi theo dõi và bật lại bằng tay được, nhưng DB tắt lâu ảnh hưởng việc thu.
  file: `scripts/colima-tu-len/cai.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): bước dời tệp của đường lùi không được assert, xoá hẳn `doi_tep_so het` mà bộ test vẫn xanh (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tự động không bắt được lỗi nếu đường lùi quên dọn các tệp dấu vết cũ, nên lỗi như ngày 17/12 có thể tái hiện mà không ai hay.
  Căn cứ: Mã hiện tại đúng và lỗi chỉ lộ nếu sau này ai đó sửa nhầm; bổ sung kiểm tra rẻ nhưng không gấp.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «lỗi ở từng bước sau colima stop» thiếu ca DB lên rồi lại chết (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tự động chưa thử tình huống DB vừa lên đã chết lại, nên nhánh xử lý đó chưa được kiểm chứng.
  Căn cứ: Nhánh này chỉ gặp khi diễn tập hỏng hiếm, mã hiện đúng và sẽ được thấy khi đo trên máy thật.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «thiếu từng rào» bỏ sót ba điều kiện của soat_rao (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm tự động không chứng minh được rằng thiếu tệp cấu hình, sai khung giờ hay sai phiên bản thì diễn tập sẽ bị chặn.
  Căn cứ: Các rào vẫn có trong mã và có người ngồi duyệt lúc diễn tập; thiếu kiểm tra chỉ làm khó phát hiện nếu sau này bị gỡ nhầm.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «Postgres được tắt êm» chỉ đếm vắng mặt chữ xấu, log rỗng cũng ĐẠT (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép đo có thể báo đạt dù không đọc được nhật ký tắt của DB, nên chưa chắc chứng minh được DB tắt êm.
  Căn cứ: Chỉ làm bằng chứng yếu hơn mức cần; dữ liệu thật không bị đụng và bổ sung đối chứng rất rẻ.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): cảnh «Mac mini hôm nay: tác vụ colima đã nạp» chỉ kiểm pid rỗng, nhãn chưa nạp cũng ĐẠT (r1 · tệp đã đổi)**
  Người dùng thấy gì: Cảnh thử mô phỏng máy thu có thể báo đạt dù tác vụ khởi động chưa thực sự được nạp.
  Căn cứ: Chỉ làm bằng chứng thử yếu đi trên máy dựng, không ảnh hưởng người dùng hay dữ liệu thật.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): đối chứng đỏ của bộ so bảng ĐẠT cả khi bản chép thu2 không tồn tại (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép so số dòng bảng có thể báo đúng là phát hiện lệch trong khi thực ra bản chép để so không hề được tạo.
  Căn cứ: Chỉ làm đối chứng kém tin cậy; phép so chính vẫn chạy và không có dữ liệu thật nào bị ảnh hưởng.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «không tệp nào bị dời» ở ca docker bị tắt không thể đỏ khi quy tắc máy ảo sống hỏng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Ca thử không chứng minh được rằng quy tắc không dời tệp khi máy ảo còn sống đang thực sự có tác dụng.
  Căn cứ: Mã đúng và bộ kiểm khác đã phủ chiều đỏ trên bản giả; chỉ thiếu một đối chứng bổ sung.
  file: `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): đường mặc định của plist được kiểm bằng regex trên mã nguồn cai.sh (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm chỉ đọc dòng mã mà chưa chạy thử xem tệp cấu hình sinh ra có trỏ đúng thư mục chính của máy thu hay không.
  Căn cứ: Sai đường này sẽ lộ ngay khi cài thật và có thể sửa lại, không mất dữ liệu.
  file: `scripts/colima-tu-len/cai.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
