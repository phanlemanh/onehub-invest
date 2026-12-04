# Review findings: trien-khai-canh-bao-day (round 2)

Soát mã ngữ cảnh mới trên 19c188b25 (tác tử riêng, chỉ đọc hợp đồng, evals và diff `scripts/`, `docs/ops/canh-bao-day.md`;
chạy bộ test trên bản chép: 43/43 đạt, diễn tập in `StartInterval=300 phut=34`). Không có mục mức high; không chỗ nào in,
ghi log hay ghi giá trị token vào plist.

## Trong hợp đồng

Các mục dưới thuộc AC đã duyệt; ba mục medium làm vòng 2 REJECT — có vế tiêu chí không có phép đo hay phép đo không phân biệt.

- **Diễn tập trên máy thu không đo nhịp 5′: số phút luôn khoảng 30′ bất kể `StartInterval` (AC-7, Đường đo ≤ 35′)** —
  bước 2 bootout job thật, cấy dòng DOWN lùi «bây giờ − 30′» rồi tự chạy bọc, nên «giờ tạo issue − giờ DOWN đầu» không phụ
  thuộc lịch launchd; plist thật sai nhịp vẫn xanh. Hợp đồng đòi «cùng khuôn trong giả lập ở AC-6» (giả lập đọc nhịp từ plist).
  file: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md` (dòng 86–102) · severity: medium
- **AC-6 thiếu phép đo «sau `go` sổ `launchctl` giả không còn nhãn»** — bộ chạy giả không ghi lời gọi (`boChay` trả status 0,
  không ghi sổ), `sachGo` chỉ xét plist và tệp trạng thái; bỏ lời gọi `bootout` khỏi `go` thì ca diễn tập vẫn xanh.
  file: `scripts/canh-bao-day/cai.test.mjs` (dòng 606, 657, 681) · severity: medium
- **«Lượt xanh ghi log» chỉ đạt nhờ cảnh báo nguồn vắng (AC-6, AC-7)** — assert `kq.log.length > 0` xét log cuối lượt (đã gồm
  các lượt DOWN); lượt xanh trên gốc tạm chỉ in WARN «nguồn … vắng». Trên máy thu đủ nguồn, lượt đầu không có việc thì log rỗng,
  trái bước 1 của hồ sơ áp («lượt đầu ghi log»).
  file: `scripts/canh-bao-day/cai.test.mjs` (dòng 673), `scripts/canh-bao-day.mjs` (dòng 162–163) · severity: medium
- **Bọc thoát 1 kèm stack khi đọc tệp token lỗi, không phải thoát 5 một dòng log (AC-3)** — `readFileSync` không có `try`;
  token là thư mục quyền 600 → `EISDIR`, exit 1, không dòng `canh-bao-boc:`. Không lộ token.
  file: `scripts/canh-bao-day/cai-boc.mjs` (dòng 34) · severity: low
- **`go` bỏ qua kết quả `bootout`, luôn báo «đã gỡ» và thoát 0 (AC-2)** — bootout lỗi vì lý do khác job đã gỡ thì `go` vẫn xoá
  plist, báo xong, không kiểm `launchctl print` sau.
  file: `scripts/canh-bao-day/cai.mjs` (dòng 118–128) · severity: low
- **Chiều đỏ AC-6 có thể xanh vì lý do sai; dòng mong đợi trong evals.yaml lệch tên ca thật (AC-4, AC-5, AC-6)** — không issue
  nào mở thì `phut = Infinity` vẫn ném «35′»; chiều đỏ không đòi có issue. `evals.yaml` E4–E6 trích tên ca không có trong tệp
  test (vd «VH1b-AC-4 lệch khuôn: <tên luật>» so với tên thật «lệch: … → thoát 1, 0 lời gọi gh»).
  file: `scripts/canh-bao-day/cai.test.mjs` (dòng 644, 661–663, 684–688) · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Plist ghi cứng đường node có số phiên bản, nâng node xong thì job cảnh báo chết mà không ai biết**
  Người dùng thấy gì: Sau một lần nâng node trên máy thu (đổi symlink rồi xoá bản cũ), job cảnh báo đẩy không chạy nữa, log không có dòng nào, và lệnh `kiem` vẫn báo «đã nạp». Đúng bộ báo động thì lại câm, không ai biết cho tới khi có sự cố không được báo.
  Căn cứ: `process.execPath` trả đường có số phiên bản (`…/node-v24.21.0/bin/node`) thay vì `~/.local/bin/node`; kho đã chọn cách «command -v node, không giải symlink» cho job launchd ở hồ sơ so-lenh-sua-sau-tv4. Sửa rẻ nhưng hậu quả là mất cảnh báo lặng lẽ, nên nên thành việc có tiêu chí riêng.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: new-contract

- **Mã thoát 5 dùng cho hai lỗi khác nhau (token và khoá lượt), runbook chỉ dẫn đi sửa token**
  Người dùng thấy gì: Người vận hành thấy job thoát 5 sẽ đi sửa tệp token theo runbook, trong khi lỗi thật có thể nằm ở khoá lượt hay tệp trạng thái của bộ đẩy. Dòng log phân biệt được hai lỗi, mã thoát thì không.
  Căn cứ: Chỉ làm chậm chẩn đoán, không mất dữ liệu; sửa bằng một câu runbook «đọc dòng log để phân biệt» hay đổi mã của bọc. Có thể ghi hạn chế rồi sửa sau.
  file: `docs/ops/canh-bao-day.md`
  severity: medium
  Đề xuất: known-limits

- **Cả tệp test phụ thuộc `pipeline/node_modules/yaml`; worktree mới thiếu node_modules thì đỏ hết, kể cả E1–E4**
  Người dùng thấy gì: Người chấm chạy E1–E4 trong worktree mới chưa cài node_modules sẽ thấy đỏ cả tệp dù mã đúng. Trên M5 và CI (có node_modules) thì chạy được.
  Căn cứ: Chỉ ảnh hưởng chỗ chạy phép đo, không ảnh hưởng job thật; import `yaml` ở cấp cao nhất tệp có thể dời vào ca AC-5/AC-6 sau.
  file: `scripts/canh-bao-day/cai.test.mjs`
  severity: low
  Đề xuất: known-limits
