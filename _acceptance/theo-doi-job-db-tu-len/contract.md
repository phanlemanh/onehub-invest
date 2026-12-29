---
schema_version: 1
feature: Job tự bật lại DB sau khi máy thu khởi động, và job nạp sổ lượt chạy, hỏng thì kho cảnh báo riêng tư có đúng một issue cho job ấy; job nền mới có dấu vết trong kho mà chưa xếp vào bảng theo dõi thì test đỏ
slug: theo-doi-job-db-tu-len
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-22-theo-doi-job-db-tu-len-design.md
---

# Acceptance Contract: theo-doi-job-db-tu-len

## Context

Kiểm sau khi áp VH5 ngày 22/12: 18 trên 18 job đọc được, đúng một nhãn lạ là `com.oneinvest.colima-tu-len`, tác vụ HT73 cài sau bản chụp nhãn. Nó hỏng thì DB máy thu không tự lên
sau khi khởi động lại. DB không nghe đã có issue riêng (lớp L5b của watchdog); hàng này báo thêm rằng bước tự cứu đã thôi. Sáng 23/12 có nhãn lạ thứ hai, `com.oneinvest.so-luot-chay` (BT5),
giám sát giao nhận luôn vào hàng này.

«Bộ đẩy» là `scripts/canh-bao-day.mjs`, launchd chạy mỗi 5 phút. «Số lượt» là số lượt đã xong mà launchd đếm cho một job, về 0 khi máy khởi động lại. «Phiên» là phiên launchd
của người dùng, dựng lại khi máy khởi động lại hoặc khi đăng xuất rồi đăng nhập. «Bảng viết tay» là danh sách job gõ riêng trong `scripts/canh-bao-job.test.mjs`, không lấy từ mã. «Mã trước hàng này» là commit
`a4635e5ae`, commit gộp VH5 vào `main`.

Vai nền: miễn «con số trên màn đổi». Source input: hàng HT82 của `docs/plan/lo-trinh.json`, lời giám sát 22/12.

## Criteria

### AC-1 — Hai job mới hỏng đủ ngưỡng thì có đúng một issue mỗi job, xanh lại thì đóng
Given tác vụ `colima-tu-len` ở bảng theo dõi với ngưỡng 1,
When lượt của nó thoát mã 1, bộ đẩy chạy tiếp một ngày, rồi một lượt do launchd khởi thoát mã 0,
Then đúng một issue `Job nền thất bại — colima-tu-len` được mở, nhắc theo nhịp có sẵn, và tự đóng sau lượt mã 0. Với `so-luot-chay` ngưỡng 2: một lượt đỏ rồi xanh thì không issue nào, hai lượt đỏ liền thì đúng một issue, xanh lại thì đóng. Không còn dòng nhãn lạ nào cho hai job này.

### AC-2 — Hỏng ngay sau khi máy khởi động lại hay đăng nhập lại vẫn báo, dù số lượt trùng số cũ
Given trạng thái cũ ghi một job đã chạy 1 lượt, rồi phiên launchd dựng lại và job chạy đúng 1 lượt,
When bộ đẩy chạy, trong ba tình huống: không lượt nào thấy job đang chạy; có lượt thấy; lượt đầu của phiên mới chưa thấy nhãn,
Then lượt mới mã 1 thì cả ba mở đúng một issue, và các lượt sau trong cùng phiên không đếm lại lượt ấy; issue đang mở từ phiên trước thì lượt mới mã 0 đóng nó, lượt mới mã 1 giữ nó mở mà không mở
issue thứ hai.

### AC-3 — Không báo nhầm vì mốc phiên
Given một trong các ca: cùng một phiên, không có lượt mới; tệp trạng thái do mã cũ viết, chưa có mốc; không đọc được số lượt của bộ đẩy; người gõ tay bộ đẩy; phiên mới rồi job chạy tốt; job đang đỏ 1 lượt với
ngưỡng 2 rồi sang phiên mới mà chưa có lượt mới,
When bộ đẩy chạy,
Then không issue nào được mở, chuỗi đỏ đang có không tự tăng và không tự mất; bốn ca đầu cho cùng kết quả với mã trước hàng này.

### AC-4 — Job mới có dấu vết trong kho mà chưa xếp bảng thì test đỏ
Given mọi nhãn `com.oneinvest.*` nêu trong tệp plist hoặc bộ cài của kho,
When chạy test,
Then nhãn nào không ở bảng bật, bảng chưa bật hay danh sách miễn có lý do thì test đỏ và nêu tệp chứa nhãn; bỏ `colima-tu-len` khỏi bảng thì đỏ đúng ở `scripts/colima-tu-len/cai.sh`, bỏ `so-luot-chay` thì đỏ đúng ở tệp plist của nó; dòng miễn thừa cũng
đỏ.

### AC-5 — Các ca của VH5 đổi con số, giữ nguyên ý kiểm
Given bảy ca của VH5 đỏ khi bảng có thêm dòng: sáu ca ghi cứng số job, một ca đòi runbook có tên mới,
When sáu con số ấy rút từ bảng viết tay, và runbook có dòng mới,
Then không ca nào của VH5 bị gỡ và mọi ca xanh; mỗi ca trong sáu ca ấy vẫn đỏ với một lỗi cấy đúng vào điều nó kiểm; bỏ bất kỳ dòng nào trong hai bảng thật thì có ca đỏ; thêm một job thử chỉ cần sửa bảng thật, bảng
viết tay và runbook là mọi ca lại xanh.

### AC-6 — Runbook nói đúng việc cần làm khi job này hỏng
Given issue của `colima-tu-len` vừa mở,
When người trực đọc dòng của nó ở mục «Job hỏng» trong `docs/ops/canh-bao-day.md`,
Then biết đọc nhật ký nào và theo mục nào của `docs/ops/runtime-map.md`; biết bước khởi động lại colima cần lời của Mạnh; và biết cách làm issue đóng sau khi DB đã lên mà không đụng máy ảo. Dòng `so-luot-chay` nói đọc nhật ký nào, từng mã thoát nghĩa là gì, và báo ai. (judgment)

### AC-7 — Lượt khô trên máy thu đọc đủ, không gửi gì
Given máy thu thật, trạng thái chép ra thư mục tạm,
When chạy một lượt khô bằng `launchctl` thật và chạy lại bộ test của VH1,
Then lượt khô đọc được kết cục của cả 20 job trong bảng, 0 nhãn lạ, 0 lời gọi gửi, tệp trạng thái thật không đổi; ở một lượt launchd thật của bộ đẩy, số lượt của nó tăng đúng 1 và trạng thái là đang chạy; test của VH1 xanh mà không sửa
ca nào.

### AC-8 — Ca test của BT5 về bộ cảnh báo cho cùng kết quả ở mọi máy
Given ca `SLC-AC-6` «lượt nạp hỏng qua chay.sh thành dòng JOB FAIL mà bộ cảnh báo tự tìm thấy» trong `pipeline/scripts/so-luot-chay.test.mjs` của BT5 đã ký: nó đọc launchd thật của máy đang chạy và đếm số dòng mang tên job; từ 23/12 nó đỏ
trên Mac mini, và sau khi hàng này đưa job vào bảng thì nó đỏ ở mọi máy,
When ca ấy đọc `launchctl` giả, và tách riêng đúng một dòng kê kết cục mà chế độ chạy khô in cho mỗi job trong bảng,
Then ca xanh ở máy đã nạp nhãn, máy không nạp và máy không có `launchctl`; vẫn đỏ khi bỏ tệp lịch, khi bộ cảnh báo không nêu tên job hỏng, và khi có thêm bất kỳ dòng nào mang tên job. Không ca nào khác của BT5 đổi.

## Coverage

Bảng phủ ca ở design doc mục 6, số đếm từ `launchctl list` của máy thu và từ kho sáng 23/12.

- Trục nhãn: đang nạp 25 (bật 18, chưa bật 5, lạ 2) · nêu trong plist 16 · nêu trong bộ cài 8 · nạp mà không nêu ở đâu 8 [thước CE: `launchctl list` và `git ls-files`] → AC-1, AC-4, AC-7
- Trục số lượt khi phiên launchd đổi: tăng · bằng · tụt · về 0 [thước CE: mọi quan hệ giữa hai số nguyên không âm] → AC-2, ba ca còn lại đã có ở VH5 và chạy lại ở AC-5
- Trục bộ đẩy lúc job chạy: thấy · không thấy · nhãn chưa nạp [thước CE: ba câu trả lời của `launchctl`] → AC-2
- Trục mốc phiên: đủ · thiếu mốc trong trạng thái · không đọc được số lượt bộ đẩy · bộ đẩy gõ tay [thước CE: hai số, mỗi số có hoặc không; bộ đẩy đang chạy hoặc không] → AC-3
- Trục issue lúc sang phiên mới: chưa mở · đang mở, lượt mới tốt · đang mở, lượt mới hỏng [thước CE: hai trạng thái nhân hai kết cục] → AC-2, AC-3

- Trục máy chạy test của BT5: đã nạp nhãn · không nạp · không có `launchctl` · launchd thật [thước CE: ba câu trả lời của `launchctl list` cho một nhãn, cộng máy thật] → AC-8

## Đường đo

- Thước: job DB tự lên hỏng ở lần khởi động lại thật kế tiếp thì có issue trong 15 phút sau khi tác vụ thôi · số từ: dòng `THÔI` trong `pipeline/logs/colima-tu-len.log` so với giờ issue ở kho cảnh báo · bảo đảm bởi: AC-1, AC-2
- Thước: số nhãn lạ trong nhật ký bộ đẩy sau khi áp, từ 2 về 0 · số từ: `grep -c "không ở bảng"` trên các lượt sau giờ áp · bảo đảm bởi: AC-7

## Out of scope

- Ghim lại hồ sơ VH5: giám sát chốt không ghim; hồ sơ ấy vẫn mô tả đúng commit nó chấm.
- Ghim lại hồ sơ BT5: như VH5, hồ sơ ấy vẫn mô tả đúng commit nó chấm.
- Mở issue cho nhãn lạ: vẫn chỉ là dòng nhật ký tại máy thu.
- Sửa tác vụ `colima-tu-len` hay khởi động lại Mac mini để thử.
- Gỡ rồi nạp lại riêng một tác vụ trong cùng một phiên đăng nhập.
- Trường hợp chưa ai đăng nhập sau khi máy khởi động lại: tác vụ lẫn bộ đẩy đều chưa chạy.

## Notes

- DB chết thật thì có thể có nhiều issue cùng lúc: DB không nghe, tác vụ này, và các job cần DB. Hàng này không gom chúng.
- Ghi nợ, không sửa ở đây: lời ghi chú đầu `pipeline/so-luot-chay/chay.sh` còn nói chờ VH5 thêm job vào `JOB_BAT`. Sửa nó làm cũ bằng chứng của BT5.
- Hàng đổi `scripts/**` nên làm cũ bằng chứng của HT79 (PR 836): có verdict thì nhắn giám sát trước khi mở PR.
- Giới hạn đã biết: tám job đang nạp mà kho không nêu nhãn ở đâu — `s09-danh-ba`, `s10-bang-hang`, `s16-thuoc-tinh`, `thu-so-s06`, `do-chi-tieu-thu`, `sao-luu-ssd`, `sao-luu-ssd-kiem`, `sao-luu-ssd-kiem-db`. Cả tám đã
  được theo dõi. Job mới cài theo kiểu ấy thì test không thấy.
- Gộp chính là áp: bộ đẩy chạy từ checkout chính. Hồ sơ áp đủ năm thứ viết trước Cổng Bằng chứng.
- Đường nền hạ tầng chưa chạy: bộ test nền chạm DB máy thu nên cần khoá `s4`, giám sát chưa cấp khe cho bước này.
- Đăng xuất rồi đăng nhập lại suy từ cách launchd dựng lại phiên, chưa thử trên máy thu.
- Vùng cần: `scripts/lib/canh-bao/**`, `scripts/canh-bao-job.test.mjs`, `scripts/canh-bao-bang-job.test.mjs`, `docs/ops/canh-bao-day.md`, `pipeline/scripts/so-luot-chay.test.mjs` (thêm 23/12, Mạnh duyệt lại cùng ngày).
- Mở lại phạm vi 23/12 sau lần duyệt sáng cùng ngày: chỉ thêm AC-8 và phép đo của nó. AC-1 tới AC-7 giữ nguyên chữ.
- Dưới mục tiêu cỡ: hàng nhỏ, không có hàng nào cùng tệp để gộp.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - AC-2: máy khởi động lại hai lần trong vài phút và các lượt cảnh báo đầu tiên cũng lỗi thì một lần DB không tự lên có thể không được báo riêng.
  - Ngoài-1: cài lại bộ cảnh báo lúc đang có job hỏng thì một lượt hỏng cũ có thể bị tính thêm lần nữa và mở cảnh báo sớm.
  - Ngoài-2: bộ test chưa phủ job có đọc nhật ký ngay sau khi máy khởi động lại; phần ấy bị sửa hỏng thì không có bước kiểm nào báo.
  - Ngoài-3: phép thử của ca kiểm sổ lượt chạy nhận mọi kiểu lỗi, chưa ghim đúng lý do đỏ.
