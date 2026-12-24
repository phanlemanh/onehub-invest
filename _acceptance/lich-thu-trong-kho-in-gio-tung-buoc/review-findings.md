# Review findings: lich-thu-trong-kho-in-gio-tung-buoc (round 1)

## Trong hợp đồng

- **Nhịp thu đuôi S06 vừa bỏ bản hỏng vừa nạp được bản khác: tệp bọc thoát 1 nhưng sổ ghi «ok»** — `scripts/thu-duoi-s06.sh:359` · medium · AC: AC-4
  Khi chọn-nạp trả cả cờ `BO-QUA-MOI` lẫn một đường dẫn (ZC26 cố ý xét bản cũ hơn trong cùng vòng), dòng 366 đặt RC=1 rồi nạp và transform vẫn chạy lành. Bước `chon-nap` được ghim mã 0, nên cả sáu dòng JOB STEP đều mã 0, còn tệp bọc thoát 1.  Đã chạy lại bằng `chayCanh` của probe truoc-sau.mjs với `CHON="BO-QUA-MOI\n/x/ban-moi"`: ma=1, ghim = cat-moc:0 doc-vung:0 thu:0 chon-nap:0 nap:0 transform:0, không có JOB FAIL. View `job_runs` (migration 182) xét `steps_seen >= steps_expected` thì trả 'ok', nên sổ và trang Thu thập hiện «Xong» cho đúng lượt mà tệp bọc báo đỏ để người vận hành thấy.  Điều này trái AC-4 («thoát khác 0 mà không bước nào hỏng ra incomplete») và không nằm trong ba ca biên đã khai. Bộ 51 cảnh không bắt được: cảnh «có bản hỏng bị bỏ qua» (truoc-sau.mjs dòng 135) chỉ thử `BO-QUA-MOI` không kèm bản để nạp, nên thiếu bước nap và tình cờ ra incomplete.
- **Hình dạng 3 (so chuỗi phẳng trong khi lời hứa là quan hệ): cảnh đối số «a b» không phân biệt được ranh giới đối số** — `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs:95` · medium · AC: AC-1
  AC-1 hứa dãy lời gọi kèm đối số giống nhau, và cảnh TUAN «lành» (dòng 111) cố ý truyền ["hanoi", "a b"]. Nhưng weekly-collect.sh giả ở dòng 95 ghi `tuan|$*`, nên hai đối số «hanoi», «a b» và ba đối số «hanoi», «a», «b» ra cùng một chuỗi. Đã chạy thử: đổi `"$@"` thành `$@` trong weekly-with-jitter.sh rồi chạy cảnh này, sổ lời gọi, mã thoát, stdout và stderr đều y hệt bản đúng, nên bản phá lọt. Lệnh giả node (dòng 22, `a="$*"`) và npm (dòng 37) cũng gộp đối số như vậy. scripts/in-gio-tung-buoc.test.mjs có cùng lỗ: ca collector tự nhận «đối số chuyển nguyên vẹn» nhưng COLLECT_GIA ghi `$*` và đối số thử là «ha-noi», «x», không có khoảng trắng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đo đã ký s08l_weekly (hồ sơ s08-lich-tuan) hỏng vì s08-weekly.sh nay bắt buộc có scripts/lib/job-step.sh**
    Người dùng thấy gì: Phép kiểm cũ của lịch danh mục S08 hằng tuần nay báo đỏ, và một phần còn báo đạt vì sai lý do. Người vận hành mất cách xác nhận lịch ấy còn đúng.
    Căn cứ: Người dùng cuối không bị ảnh hưởng và không lộ dữ liệu, nhưng lần chấm lại hồ sơ cũ sẽ đỏ và khó tin kết quả, nên đáng dọn thành một việc riêng cùng các phép kiểm cũ khác.
    file: `_acceptance/s08-lich-tuan/probes/weekly.sh`
    severity: high
    Đề xuất: new-contract

- **Bốn probe của ba hồ sơ S06 đã ký hỏng do thu-duoi-s06.sh và tệp test của nó đổi phụ thuộc**
    Người dùng thấy gì: Các phép kiểm cũ của lịch thu đuôi S06 không còn chạy được, nên nếu sau này lịch bỏ sót hay nạp sai dữ liệu thì không còn rào tự động đó báo trước.
    Căn cứ: Lịch đang chạy không đổi việc làm, nhưng mất lớp kiểm cho một lịch thu chạy liên tục là đáng kể và nên khôi phục thành một việc riêng.
    file: `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/dot-bien.mjs`
    severity: high
    Đề xuất: new-contract

- **Phép đo đã khai trong config.yaml đang xanh nay đỏ vì năm tệp bọc bắt buộc có scripts/lib/job-step.sh**
    Người dùng thấy gì: Nhiều phép kiểm cũ về công tắc dừng lịch và việc bỏ bản thu hỏng nay đỏ hoặc đạt vì sai lý do. Người vận hành không còn dựa vào chúng để biết các rào ấy còn hoạt động.
    Căn cứ: Không lộ hay mất dữ liệu ngay, nhưng các rào an toàn của lịch thu đang không được đo, nên nên gom sửa thành một việc riêng.
    file: `_acceptance/s08-lich-tuan/probes/weekly.sh`
    severity: medium
    Đề xuất: new-contract

- **scripts/thu-duoi-s06.test.mjs nhập thêm tier-a-source-names.mjs làm hỏng probe đột biến s06tl_dot_bien**
    Người dùng thấy gì: Phép kiểm xem lịch thu đuôi S06 có tránh chạy chồng và nhường lượt đúng hay không nay không đo được nữa.
    Căn cứ: Hành vi lịch chưa thấy đổi, nhưng nếu hai rào này hỏng về sau thì không ai được báo; nên khôi phục cùng các phép kiểm cũ khác.
    file: `scripts/thu-duoi-s06.test.mjs`
    severity: medium
    Đề xuất: new-contract

- **Đổi dòng gọi transform cuối vòng làm probe --cay-s06 của s03-liet-ke-snapshot-mot-lenh không tìm thấy chỗ cấy**
    Người dùng thấy gì: Một phép kiểm cũ về bước xử lý dữ liệu sau khi thu S06 không còn chạy được, nên lỗi bỏ sót hay đảo thứ tự bước ấy sẽ không còn bị bắt.
    Căn cứ: Người dùng chưa thấy gì khác và không lộ dữ liệu; sửa rẻ và nên làm chung đợt với các phép kiểm cũ bị hỏng.
    file: `scripts/thu-duoi-s06.sh`
    severity: low
    Đề xuất: new-contract

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): ca «thiếu thư viện → dừng rõ» vẫn xanh khi gỡ hẳn chốt dừng ở cả bốn tệp bọc**
    Người dùng thấy gì: Nếu sau này ai đó gỡ mất bước dừng khi thiếu phần ghi sổ, bài kiểm sẽ không phát hiện; lịch vẫn báo lỗi nhưng lời báo có thể khó hiểu.
    Căn cứ: Hiện lịch chạy đúng và không lộ dữ liệu; đây chỉ là bài kiểm chưa đủ chặt cho một tình huống hiếm.
    file: `scripts/in-gio-tung-buoc.test.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): vế «gọi tên đúng lịch» của AC-1 luôn đúng do cách dựng**
    Người dùng thấy gì: Bài tự kiểm của phép so sánh có thể coi là bắt được lỗi dù lý do bắt không đúng chỗ, nên độ tin vào bài kiểm thấp hơn lời mô tả.
    Căn cứ: Không đổi gì ở lịch đang chạy hay dữ liệu; chỉ là phép tự kiểm yếu hơn lời hứa, ghi lại là đủ.
    file: `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «nhãn bước không mang tên nguồn thật» không kiểm là đã rút được nhãn**
    Người dùng thấy gì: Nếu sau này cách ghi bước đổi đi, bài kiểm chống lộ tên nguồn thật có thể vẫn báo đạt mà không soát gì.
    Căn cứ: Hiện không lộ tên nào; rủi ro chỉ xuất hiện khi mã đổi về sau, và bổ sung sau thì rẻ.
    file: `scripts/in-gio-tung-buoc.test.mjs`
    severity: low
    Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s08-lich-tuan/probes/weekly.sh, _acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/dot-bien.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
