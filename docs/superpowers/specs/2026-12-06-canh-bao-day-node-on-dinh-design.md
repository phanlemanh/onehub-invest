# Thiết kế: canh-bao-day-node-on-dinh (VH15)

Hàng VH15, mốc MSV1 («S03 đứt thì có người được báo trong 35 phút», 08/12). Mở từ Ngoài-1 của VH1b (soát vòng 3 xếp high),
Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng VH1b 05/12 10:53Z.

## Vấn đề

`scripts/canh-bao-day/cai.mjs` (VH1b, PR #681) sinh plist launchd cho bộ đẩy cảnh báo. Đường node trong `ProgramArguments[0]` và
đoạn đầu `PATH` lấy từ `process.execPath`. Trên máy thu `~/.local/bin/node` là symlink tới `~/.local/node/bin/node`, và
`~/.local/node` trỏ tới `node-v24.21.0`; `process.execPath` trả đường đã giải symlink `…/node-v24.21.0/bin/node`. Nâng node theo cách
thường làm (đổi symlink `~/.local/node` sang bản mới rồi xoá bản cũ) thì launchd không còn tệp để chạy: job không chạy lượt nào, log
không có dòng nào, còn `kiem` chỉ xem `launchctl print` nên vẫn báo «đã nạp». Bộ báo động câm mà không ai biết.

Các plist khác của kho (ops-apply) dùng chỗ giữ `__NODE__`, thay lúc cài bằng `$(command -v node)` (docs/ops/runtime-map.md:204):
đường đầu tiên trên PATH, symlink giữ nguyên.

## Hướng làm

1. **Chọn node như `command -v node`.** Thêm `timNode(PATH)` vào `cai.mjs`: duyệt từng thư mục của PATH, trả `<thư mục>/node` đầu
   tiên là tệp chạy được (stat theo symlink, `X_OK`), KHÔNG `realpath`. `chay()` dùng `o.node ?? cờ --node ?? timNode(o.path ??
   process.env.PATH)`; bỏ hẳn `process.execPath`. Bộ sinh plist `vePlist` giữ nguyên trong `cai.mjs` (không chuyển sang tệp mẫu +
   `sed`) — hành vi người dùng như nhau, và ma trận AC-1 của VH1b vẫn đo được.
2. **Từ chối đường mang số phiên bản.** `coSoPhienBan(duong)` đúng khi một đoạn của đường khớp `^(node-)?v?\d+\.\d+\.\d+` (bắt
   `node-v24.21.0`, nvm `v24.21.0`, Homebrew Cellar và hostedtoolcache `24.21.0`). `ve` và `cai` gặp đường như vậy (từ PATH hay từ
   `--node`) thì thoát 2, không ghi plist, câu lỗi gọi tên đường và chỉ `--node ~/.local/bin/node`. Không tìm được node nào, hay
   `--node` trỏ tệp vắng hoặc không chạy được: cũng thoát 2, gọi tên.
3. **`kiem` xem đường node của plist đã cài.** Đọc `ProgramArguments[0]` từ tệp plist (bộ đọc dùng chung với test); in thêm một
   dòng `node: <đường> — ổn định` hoặc `node: <đường> — HỎNG: không chạy được` hoặc `node: <đường> — mang số phiên bản`. Hai dạng
   sau thoát 1 kèm lời «chạy lại cai», kể cả khi `launchctl print` báo đã nạp. Plist vắng: `plist: vắng`, thoát 1.
4. **Diễn tập trong test.** Thư mục tạm dựng cây như máy thu: `node-v1.0.0/bin/node` và `node-v2.0.0/bin/node` là tệp sh bọc node
   thật, `local/node → node-v1.0.0`, `local/bin/node → ../node/bin/node`. Cài vào HOME và gốc kho tạm (git, launchctl, plutil giả
   qua `boChay`; gốc tạm có `cai-boc.mjs` giả chỉ ghi một dòng log). Chạy đúng `ProgramArguments` của plist dưới `PATH` của plist
   như launchd làm, rồi đổi `local/node → node-v2.0.0`, xoá `node-v1.0.0`, chạy lại: lượt hai vẫn ghi log, `kiem` báo ổn định. Đối
   chứng đỏ cùng cây: plist do chính `vePlist` sinh với đường đã giải symlink thì lượt hai ENOENT và `kiem` thoát 1 gọi tên. Mọi
   plist mẫu của test sinh bằng `vePlist` thật, không viết tay; trên macOS bộ đọc của `kiem` được so với `plutil -extract`.
4b. **Launchd thật trên M5 (chỉ khi Mạnh cho — Hỏi-2).** `probes/launchd-m5.sh`: nhãn tạm, plist ở thư mục tạm do `cai.mjs ve`
   sinh (bọc giả chỉ ghi log, không token), `launchctl bootstrap gui/<uid>`, chờ một dòng log, đổi symlink, xoá bản cũ, chờ dòng kế
   (≤ 330 s), `bootout`, xoá thư mục tạm. Chứng launchd không giải symlink lúc nạp — điều tiến trình con không chứng được.
5. **Cấy lỗi.** `probes/cay-node.mjs` chép `scripts/canh-bao-day/` sang thư mục tạm, cấy từng lỗi (quay về `process.execPath`,
   `timNode` gọi `realpath`, bỏ phép từ chối, `kiem` bỏ phép xem node, PATH của plist dùng thư mục đã giải), chạy test VH15 trên bản
   chép: mỗi vế phải đỏ và câu đỏ chứa «số phiên bản» hoặc «không chạy được».
5b. **VH1b không lùi.** `probes/vh1b-khong-lui.mjs` so `cai.test.mjs` của nhánh với bản trên `origin/main` sau khi #681 gộp: cùng
   tập tên ca, không skip hay todo, số `assert` mỗi ca không ít hơn, chạy trọn tệp xanh.
6. **Tài liệu và hồ sơ áp.** `docs/ops/canh-bao-day.md` thêm mục «Nâng node trên máy thu»: nâng xong chạy `kiem`; dòng node khác
   «ổn định» thì chạy lại `cai`. `_acceptance/canh-bao-day-node-on-dinh/ho-so-ap.md` đủ năm thứ: lệnh áp (ZV qua tin GIAO, từ
   `main`, sau lời Mạnh), chạy thử (`cai.mjs ve`, dòng `ProgramArguments[0]`), sao lưu plist cũ, cách lùi, lệnh kiểm sau.

## Phụ thuộc

`cai.mjs` và `cai.test.mjs` chỉ có trên nhánh VH1b. S3 chờ #681 gộp vào `main`, rồi nhánh này lấy `main`. Test VH1b gọi `chay()`
không truyền `node` phải truyền node giả ổn định (CI cài node ở `hostedtoolcache/node/<phiên bản>/…` — đường mang số phiên bản sẽ
bị từ chối đúng như thiết kế).

## Ngoài phạm vi

- Nạp job launchd thử hay nâng node thật trên MÁY THU: đụng các job đang chạy; bản thử launchd thật chạy trên M5 (4b).
- Cài lại plist trên máy thu: bước sau gộp, ZV qua tin GIAO, cần lời riêng của Mạnh (Hỏi-1).
- Đọc `last exit code` của `launchctl print` để báo job chết vì lý do khác node: thuộc dead-man VH4.
- Plist ops-apply và các plist khác của kho: đã dùng `__NODE__`, không đổi.

## Đặc tả UX

Bỏ — việc nền chỉ đổi bộ cài dòng lệnh (sổ `d-20261206T002043Z-10`).
