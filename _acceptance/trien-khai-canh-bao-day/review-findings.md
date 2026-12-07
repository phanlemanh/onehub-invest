# Review findings: trien-khai-canh-bao-day (round 3)

Soát mã ngữ cảnh mới trên 482fb85c0 (tác tử riêng, đọc hợp đồng, evals, `bang-ve-phep-do.md`, `probes/cay-loi.mjs`, mã và diff; chạy
`cai.test.mjs` trên bản `git archive` đủ cùng sha: 75/75, AC-6 in `StartInterval=300 phut=34`; tự cấy tay vài vế trên bản chép riêng,
đã xoá). Không có lỗi mã nào làm hành vi trái câu AC-1…AC-6; không có mục high trong hợp đồng. Ba lỗi đo của vòng 2 đã có phép đo
phân biệt: diễn tập máy thu thôi cấy dòng lùi giờ và ngủ đúng `StartInterval` đọc từ plist; sổ `launchctl` giả ghi lời gọi và ca đòi
nhãn vắng sau `go`; lượt xanh đòi dòng `canh-bao-boc: lượt xong mã 0` của chính bọc. Người chấm chạy lại probe cấy lỗi trên M5:
129 vế, 0 hỏng.

## Trong hợp đồng

Các mục dưới mức thấp — phép đo hẹp hơn mong muốn hay câu chữ hồ sơ chưa khớp nhau, hành vi hiện tại đúng — nên không làm vòng này REJECT.

- **Hồ sơ áp bước 2 dặn «so 34′ giả lập… lệch thì dừng» trong khi máy thật dự kiến khoảng 30–31′ (AC-7)** — bước 1 đo nhịp launchd
  thật trên log; bước 2 nhịp là vòng `sleep` tay vì job đã bootout, và giờ cấy rơi ngay lượt đầu nên số phút thấp hơn giả lập (cấy
  t0+1′). Dòng 114 ghi «30–35′», dòng cuối dặn so 34′ — người vận hành có thể dừng nhầm.
  file: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md` (dòng 103-114, 127) · severity: low
- **Plist thêm khoá lạ (vd `KeepAlive`) mà mọi ca AC-1, AC-2, AC-6 vẫn xanh (AC-1)** — ma trận chỉ kiểm các khoá đã liệt kê; chỉ
  `EnvironmentVariables` bị cấm khoá phụ. Hợp đồng không hứa «không khoá khác», nên là khe đo.
  file: `scripts/canh-bao-day/cai.test.mjs` (dòng 91-109) · severity: low
- **Bảng vế ghi 6c, 6d «đỏ (bắt được)» nhưng đỏ ở assert khác (AC-6)** — 6c đỏ ở `kq.nhip === 300` trước khi tới phép `≤ 35′`;
  6d đỏ ở «issue đóng sau hồi», assert «đúng 1 issue» vẫn qua vì bộ đẩy VH1 tự khử trùng. Vế «≤ 35′» vẫn có chiều đỏ riêng
  (`StartInterval` 3600 → > 35′, ca gọi «35′»).
  file: `_acceptance/trien-khai-canh-bao-day/bang-ve-phep-do.md` (dòng 199-200), `probes/cay-loi.mjs` (dòng 157-158) · severity: low
- **Phép cấy 4o phá cả luật `tieu_de` do thứ tự toán tử (AC-4)** — vế `than` vẫn có ca riêng bắt được, nhưng phép cấy không cấy
  đúng một vế.
  file: `_acceptance/trien-khai-canh-bao-day/probes/cay-loi.mjs` (dòng 109) · severity: low
- **Lệnh con `kiem` (bước 4 hồ sơ áp dùng) chưa có ca test (AC-7)** — người chấm E7 đối chiếu mã: in đúng «đã nạp».
  file: `scripts/canh-bao-day/cai.mjs` (dòng 134-143) · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Plist ghi cứng đường node có số phiên bản, nâng node xong thì job cảnh báo chết mà không ai biết**
  Người dùng thấy gì: Sau một lần nâng node trên máy thu (đổi symlink rồi xoá bản cũ), job cảnh báo đẩy không chạy nữa, log không có dòng nào, và lệnh `kiem` vẫn báo «đã nạp». Đúng bộ báo động thì lại câm, không ai biết cho tới khi có sự cố không được báo.
  Căn cứ: `process.execPath` trả đường có số phiên bản (`…/node-v24.21.0/bin/node`) thay vì `~/.local/bin/node` (`cai.mjs:84`, PATH ở `:28`); các plist khác của kho dùng `__NODE__`. Còn từ vòng 2, chưa sửa; soát vòng 3 xếp high vì hậu quả là mất cảnh báo lặng lẽ.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: high
  Đề xuất: new-contract

- **Token có quyền Contents đọc-ghi trên chính kho điều phối**
  Người dùng thấy gì: Bình thường không thấy gì. Nếu token lộ, người cầm nó đẩy được mã vào kho điều phối — kho chứa lệnh mà các phiên trên cả hai máy chạy — và mã ấy chạy trong Actions và trên máy agent.
  Căn cứ: `repository_dispatch` bắt buộc quyền Contents ghi (`docs/ops/canh-bao-day.md:23`); tệp `.github/canh-bao/xu-ly.mjs` nằm ngoài `.github/workflows/` nên sửa được mà không cần quyền Workflows (`cai-workflow.yml:20-28`). Một kho riêng chỉ để nhận cảnh báo thu hẹp được phạm vi.
  file: `docs/ops/canh-bao-day.md`
  severity: medium
  Đề xuất: new-contract

- **Biên 35′ ở pha xấu nhất và ban đêm chưa ai đo**
  Người dùng thấy gì: Sự cố bắt đầu ngay sau một lượt chạy thì issue mở ở khoảng 35′ cộng độ trễ xếp hàng của GitHub Actions — có thể quá 35′; ban đêm ngưỡng S03 là 60′ nên «báo trong 35 phút» không giữ được.
  Căn cứ: AC-6 cố định giờ cấy t0+1′ (`cai.test.mjs:881`) nên ra 34′; `dieu-kien.mjs:6-7, 69` đặt ngưỡng đêm 60′; câu `bat_khi` không ghi giới hạn giờ ngày. Hồ sơ áp có dặn chạy trong 07–22h nhưng không ghi giờ bắt đầu muộn nhất (diễn tập ~55′).
  file: `scripts/canh-bao-day/cai.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dispatch được nhận nhưng workflow hỏng thì bộ đẩy vẫn coi như đã mở issue, im tới 6 giờ**
  Người dùng thấy gì: S03 đứt mà không có issue, log ghi «gửi: mo s03»; lời nhắc tiếp theo chỉ tới sau 6 giờ.
  Căn cứ: GitHub trả 204 cho dispatch kể cả khi workflow chưa có, Actions tắt hay job lỗi; bộ đẩy ghi `mo` vào trạng thái rồi chỉ gửi `nhac` sau `nhacGio` (`scripts/canh-bao-day.mjs:112-127`, `scripts/lib/canh-bao/so-viec.mjs:28-32`). Thuộc bộ đẩy VH1, ngoài phạm vi sửa của VH1b.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: known-limits

- **Token hết hạn hay bị thu hồi thì mỗi lượt thoát 4, chỉ log biết**
  Người dùng thấy gì: Không còn cảnh báo nào; chỉ ai đọc log mới thấy dòng `LỖI GỬI`. Runbook chỉ dặn ghi lịch hạn token.
  Căn cứ: `docs/ops/canh-bao-day.md:25, 93`; bộ báo động không tự báo khi chính nó mất đường gửi (thuộc dead-man VH4).
  file: `docs/ops/canh-bao-day.md`
  severity: medium
  Đề xuất: known-limits

- **Mã thoát 5 dùng cho hai lỗi khác nhau (token và khoá lượt), runbook chỉ dẫn đi sửa token**
  Người dùng thấy gì: Người vận hành thấy job thoát 5 sẽ đi sửa tệp token theo runbook, trong khi lỗi thật có thể nằm ở khoá lượt hay tệp trạng thái của bộ đẩy. Dòng log phân biệt được hai lỗi, mã thoát thì không.
  Căn cứ: `cai-boc.mjs:10` và `scripts/canh-bao-day.mjs:28`. Còn từ vòng 2; chỉ làm chậm chẩn đoán, không mất dữ liệu.
  file: `docs/ops/canh-bao-day.md`
  severity: low
  Đề xuất: known-limits

- **Diễn tập bước 4 xoá trạng thái thật, nên issue thật đã hồi trong lúc job tạm dừng sẽ mở mãi**
  Người dùng thấy gì: Còn sót issue `canh-bao` mở dù sự cố đã hết.
  Căn cứ: chỉ khoá có trong trạng thái cũ mới được xét đóng (`so-viec.mjs:35`); `go` rồi `cai` xoá trạng thái (`cai.mjs:124`).
  file: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md`
  severity: low
  Đề xuất: known-limits

- **`cai` gọi `bootstrap` ngay sau `bootout`; trên macOS lần cài lại có thể lỗi «Bootstrap failed: 5»**
  Người dùng thấy gì: `cai` lần hai thoát 1 có báo lỗi (không câm), nhưng job cũ đã bị gỡ.
  Căn cứ: `cai.mjs:108-109`; chưa kiểm trên launchd thật.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: known-limits

- **`cai` không kiểm vai máy, chỉ kiểm worktree và nhánh**
  Người dùng thấy gì: Chạy `cai` trên bản clone của máy phát triển ở `main` (nếu máy đó có token) sẽ sinh bộ đẩy thứ hai.
  Căn cứ: `cai.mjs:68-76`; máy phát triển hiện không có token.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: wont-fix

- **Diễn tập chỉ xác nhận issue có, không xác nhận người nhận được thông báo**
  Người dùng thấy gì: Mốc ghi «có người được báo trong 35 phút», nhưng issue do `github-actions[bot]` tạo; Mạnh có nhận thông báo hay không tuỳ cài đặt theo dõi kho, và hồ sơ không có bước kiểm điều này.
  Căn cứ: `ho-so-ap.md:112-113`.
  file: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md`
  severity: low
  Đề xuất: known-limits

- **Cả tệp test phụ thuộc `pipeline/node_modules/yaml`; worktree mới thiếu node_modules thì đỏ hết, kể cả E1–E4**
  Người dùng thấy gì: Người chấm chạy E1–E4 trong worktree mới chưa cài node_modules sẽ thấy đỏ cả tệp dù mã đúng. Trên M5 và CI (có node_modules) thì chạy được.
  Căn cứ: Còn từ vòng 2; chỉ ảnh hưởng chỗ chạy phép đo, không ảnh hưởng job thật.
  file: `scripts/canh-bao-day/cai.test.mjs`
  severity: low
  Đề xuất: known-limits
