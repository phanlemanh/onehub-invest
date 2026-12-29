# Review findings: bao-may-thu-chet-dung-hen (round 1)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh đo nhịp bỏ qua khoảng trống ở đầu cửa sổ: ngừng 12 giờ vẫn báo 100%, dài nhất 15 phút**
  Người dùng thấy gì: Nếu bộ hẹn giờ ngừng nhiều giờ vắt qua đầu khoảng ngày đang đo, bảng đo vẫn có thể báo đạt. Người vận hành sẽ tưởng nhịp canh ổn trong khi đã có lúc không ai canh.
  Căn cứ: Chỉ ảnh hưởng số đọc khi nghiệm thu lại nhịp, không làm hỏng cảnh báo và không mất hay lộ dữ liệu; người đo tự tránh được bằng cách chọn khoảng ngày bắt đầu sớm hơn, nhưng cần biết trước hạn chế này.
  file: `scripts/do-nhip-dead-man.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — Đo chỉ dẫn (lịch cron) thay vì đầu ra: mức «đóng trong 20 phút khi hồi» của AC-5 không hề xét việc đóng issue**
  Người dùng thấy gì: Phép kiểm tự động không thật sự xác nhận cảnh báo đóng trong 20 phút sau khi máy thu hồi. Nếu sau này việc đóng bị chậm, người vận hành có thể thấy cảnh báo treo lâu mà kiểm tra vẫn báo tốt.
  Căn cứ: Đây là lỗ hổng của phép kiểm, chưa thấy lỗi ở hành vi đang chạy; hậu quả nhẹ vì cảnh báo đóng trễ không che mất sự cố và không đụng dữ liệu, tuy người ký nên biết mức 20 phút chưa được chứng minh bằng phép đo này.
  file: `scripts/dead-man-hen-gio.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: thân 503 «not_configured» trong ca ma trận hành vi không rút từ route thật**
  Người dùng thấy gì: Nếu sau này câu trả lời khi máy chưa đặt khoá bị đổi chữ, phép kiểm tự động không phát hiện. Người vận hành sẽ gặp báo vi phạm nhầm khi chạy kiểm trên hệ thống thật.
  Căn cứ: Chỉ là rủi ro cho lần sửa sau, hiện chưa sai; hậu quả là một báo động nhầm dễ nhận ra, không mất hay lộ dữ liệu và sửa lúc đó rẻ.
  file: `scripts/dead-man-hen-gio.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — Tuyên quét lớp «ba cảnh báo cũ vẫn xét đủ» nhưng chỉ có một điểm-case, dm-facts không bao giờ được mở hay đóng**
  Người dùng thấy gì: Trường hợp không đọc được danh sách lượt chạy mới được thử với một phần các cảnh báo cũ, chưa thử cảnh báo máy thu ngừng đẩy số liệu. Nếu phần đó hỏng về sau, người vận hành có thể không được báo đúng lúc.
  Căn cứ: Chưa thấy lỗi thật, chỉ là thiếu ca thử cho một tình huống hiếm hai sự cố trùng nhau; không đụng dữ liệu và bổ sung sau không đắt.
  file: `scripts/dead-man-hen-gio.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — Assertion âm-tính-một-mình: ca «chỉ nạp node:* hay đường tương đối» không có đối chứng dương**
  Người dùng thấy gì: Một phép kiểm phụ có thể báo tốt dù không đo được gì. Người dùng không thấy khác biệt nào ở cảnh báo hiện tại.
  Căn cứ: Hậu quả rất nhẹ: nếu về sau việc canh hỏng vì thiếu thành phần thì lượt chạy đỏ và thấy được ngay, không mất hay lộ dữ liệu, nên công làm chặt thêm không đáng.
  file: `scripts/dead-man-hen-gio.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Phụ lục — chi tiết kỹ thuật của các mục ngoài hợp đồng

### 1. scripts/do-nhip-dead-man.mjs:54 (medium, source: bugs)

Dòng 54 cắt mọi lượt trước --tu, rồi dong() (dòng 63) chỉ tính khoảng giữa các lượt còn lại. Khoảng từ --tu, hay từ lượt xanh cuối trước --tu, tới lượt xanh đầu tiên trong cửa sổ không vào «dài nhất», không vào tỉ lệ, và không có dòng nào nêu nó. Đuôi cửa sổ thì đã có dòng riêng (dòng 78), đầu cửa sổ thì không.

Đã chạy lại bằng gh giả: lượt xanh cuối lúc 19/12 23:50Z, bộ hẹn giờ ngừng tới 20/12 12:00Z rồi chạy đều 15 phút. Lệnh với `--tu 2026-12-20T00:00:00Z --den 2026-12-27T00:00:00Z` in `mọi đường | 624 | 15 phút | 15 phút | 15 phout | 100,0%` và lượt xanh cuối cách 15 phút, thoát 0. Dấu vết duy nhất là số lượt 624 thay vì 672, mà ap.md mục 5 không yêu cầu so số lượt.

Hậu quả: ap.md mục 5 và runtime-map.md kết luận «Đạt» bằng ba điều (ít nhất 95% không quá 20 phút, dài nhất không quá 60 phút, lượt cuối không quá 20 phút). Cả ba đều đạt dù có một lần ngừng 12 giờ vắt qua --tu, trái điều kiện «không khoảng nào quá 60 phút». Hướng sửa: tính thêm khoảng từ --tu tới lượt xanh đầu tiên, hoặc giữ lượt xanh liền trước --tu làm mốc cho khoảng đầu.

Vì sao ngoài hợp đồng: AC-8 yêu cầu thống kê trên các lượt chạy nằm trong khoảng ngày, không nói phải tính khoảng trống từ mốc đầu cửa sổ tới lượt đầu tiên.

### 2. scripts/dead-man-hen-gio.test.mjs:325 (medium, source: measurement)

`const hoi = cuoi.map((d) => (luot[viTri(luot, d)] - d) / PHUT)` chỉ tính khoảng từ d tới nhịp cron kế tiếp. Nó không gọi `xet`, không gọi `chayLuot` và không nhìn issue nào. Hai số cùng bảng (`du`, `truot`) thì đi qua `treMo` → `quaHan` → `xet` thật. evals.yaml E5 lại hứa «xét bằng hàm xet thật ... lần đẩy đầu tiên khi hồi tới lúc đóng ≤ 20 phút». Dòng «đóng khi hồi: quá 20 phút» vì vậy chỉ kiểm lại lịch */15, luôn xanh dù job đóng chậm hay không đóng.

Ca phát lại số liệu thật cũng không bù được: `lanMo` chỉ ghi `x.viec === "mo"`, không ghi hay so giờ đóng.

Đã thử trên bản chép ở thư mục tạm: sửa scripts/dead-man.mjs để dm-facts chỉ đóng khi tuổi số liệu dưới 4 phút (tức có thể trễ nhiều nhịp). Cả 6 ca khớp mẫu AC-5, gồm ca chiều đỏ, vẫn xanh. Ca AC-7 so với mã cũ có thể bắt đột biến này, nhưng nó không đo mức 20 phút. Chiều đỏ của AC-5 cũng chỉ khẳng định «đủ nhịp: quá 110 phút», không có chiều đỏ cho phần đóng.

Vì sao ngoài hợp đồng: phép kiểm không đo được vế đóng của AC-5, không chỉ ra hành vi nào của sản phẩm làm AC-5 thất bại.

### 3. scripts/dead-man-hen-gio.test.mjs:73 (medium, source: measurement)

Bên đọc là `chuaDatKhoa` ở scripts/smoke-api-matrix.mjs:57, so khớp nguyên văn `'{"error":"not_configured"}'`. Test dựng kết quả bằng đúng chuỗi ấy viết tay: `evaluate(kq(503, '{"error":"not_configured"}'), entries)`. Bên ghi là app/src/lib/cron-guard.ts:14 và route.ts:18, không được nối vào phép đo nào. app/tests/dead-man-timer.test.tsx (`soatChan`) chỉ so `k.status !== o.muon`, không so `k.than`. Không có vòng rút từ bên ghi rồi đọc bằng bên đọc.

Đã thử trên bản chép ở thư mục tạm: đổi thân 503 của cron-guard.ts và route.ts thành «cron_missing». Cả 9 ca của dead-man-timer.test.tsx và cả 6 ca khớp mẫu AC-4 vẫn xanh. Theo mã, `evaluate` khi đó sẽ báo vi phạm trên mọi máy chưa đặt CRON_SECRET vì 503 không còn khớp chuỗi, nên lỗi chỉ lộ khi chạy smoke-api-matrix với app thật, mà evals.yaml của hồ sơ này không có lệnh ấy.

Vì sao ngoài hợp đồng: hiện hai bên vẫn khớp nhau, không AC nào đang thất bại.

### 4. scripts/dead-man-hen-gio.test.mjs:231 (low, source: measurement)

`soatDocHong` dùng đúng một thân số liệu cho cả bốn kiểu hỏng: `thanVoi({ pushed: sau(-5, T5H), connected: false, down: sau(-61, T5H) })` với `datMo("dm-doc-hong")`, rồi khẳng định `s.mo()` bằng `["dm-s03"]`. Như vậy chỉ hai ô được đo: dm-s03 mở và dm-doc-hong đóng. Số liệu luôn tươi 5 phút và không có issue dm-facts nào mở sẵn, nên cảnh báo chính của hàng này (máy thu ngừng đẩy số liệu) không được mở hay đóng ở ca nào khi đọc danh sách lượt chạy hỏng. Ô dm-s03 đóng và dm-doc-hong mở cũng thiếu.

Tên ca nói «ba cảnh báo cũ vẫn xét đủ», còn E6 hứa «ba cảnh báo cũ vẫn mở hay đóng đủ như khi đọc được». Ma trận 3 cảnh báo × mở/đóng không được viết ra, và không có phép so với lượt đọc được.

Vì sao ngoài hợp đồng: độ phủ của phép kiểm cho vế cuối AC-6 còn mỏng, không chỉ ra cảnh báo cũ nào bị xét thiếu.

### 5. scripts/dead-man-hen-gio.test.mjs:272 (low, source: measurement)

`assert.deepEqual(nap.filter((x) => !x.startsWith("node:") && !x.startsWith(".")), [], tep)` chỉ khẳng định danh sách vi phạm rỗng. `nap` lấy từ biểu thức `^\s*import\s...`. Không có khẳng định nào rằng biểu thức ấy bắt được dòng import nào, và không có bản chép cấy một gói ngoài để thấy ca đỏ. Nếu biểu thức hỏng thì ca vẫn xanh.

Với scripts/lib/dead-man.mjs, một trong bốn tệp của `CAY`, tệp không có dòng import nào nên `nap` đang rỗng và ô ấy xanh mà không đo gì. Biểu thức cũng không khớp `import("goi")` hay `export ... from "goi"`, hai cách nạp gói khác sẽ làm job hỏng trên máy GitHub không cài gói.

Vì sao ngoài hợp đồng: không AC nào đặt yêu cầu về việc job chỉ dùng thành phần có sẵn; đây là độ chặt của một ca kiểm phụ.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
