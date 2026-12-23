# HT82 theo dõi job DB tự lên — thiết kế

Hồ sơ: `_acceptance/theo-doi-job-db-tu-len/`. Commit gốc để so «trước hàng này» là `a4635e5ae`, commit gộp VH5 vào `main` ngày 22/12. Hàng HT82 của `docs/plan/lo-trinh.json`. Nền: VH5 (`don-bao-dong-gia`), HT73 (`db-tu-len-sau-khoi-dong`).

## 1. Vì sao

VH5 theo dõi các job nền theo bảng ở `scripts/lib/canh-bao/job.mjs`. Bảng dựng từ danh sách nhãn chụp 21/12; HT73 cài tác vụ
`com.oneinvest.colima-tu-len` lúc 17:06 ngày 22/12, sau bản chụp. Lượt kiểm sau khi áp VH5 (21:21 ngày 22/12) thấy 18 trên 18 job đọc được và
đúng một nhãn lạ, chính là tác vụ ấy. Nó hỏng nghĩa là DB máy thu không tự lên sau khi máy khởi động lại.

DB không nghe đã có đường báo khác: lớp L5b của `scripts/zalo-watchdog.sh`, issue «Postgres máy thu không nghe». Đường ấy chỉ nói DB đang chết, và không chạy khi OpenClaw chưa chạy (watchdog thoát
trước lớp L5b). Dòng mới nói thêm rằng bước tự cứu đã thử và thôi, tức cần người. Khi DB chết thật, người trực có thể nhận nhiều issue: L5b, tác vụ này, và các job cần DB.

Đêm 23/12 có tác vụ thứ hai cùng cảnh: `com.oneinvest.so-luot-chay` (BT5, PR 833), chạy mỗi 15 phút, đã nạp trên máy thu và chưa ở bảng nào. Giám sát giao nhận luôn vào hàng này.

Chỉ thêm dòng vào bảng là chưa đủ. `colima-tu-len` chạy đúng một lượt mỗi lần đăng nhập, nên `runs` trước và sau khi máy khởi động lại đều là 1. Bộ đẩy nhận ra
lượt mới bằng số lượt tăng hoặc tụt; bằng nhau thì coi như không có gì mới. Chạy hàm `ketCuc` thật (22/12):

| Bộ đẩy đọc được | Kết cục hôm nay |
|---|---|
| 1 lượt mã 0 → 0 (đang chạy) → 1 lượt mã 1 | đỏ, đúng |
| 1 lượt mã 0 → 1 lượt mã 1, lỡ khoảng đang chạy | không có gì mới, **im lặng** |

VH5 đã khai ca này ở mục 9 của thiết kế như một giới hạn hiếm. Với job chạy một lượt mỗi lần khởi động thì nó là ca thường: bộ đẩy chạy mỗi 5 phút, tác vụ
có thể thôi sớm nhất sau khoảng 2 phút (5 lượt colima, cách nhau 30 giây). Máy thu khởi động lại 3 lần trong tháng 12 (04, 09, 17/12).

## 2. Nhận ra phiên launchd mới

launchd đếm lại số lượt của mọi job từ 0 khi phiên người dùng dựng lại: máy khởi động lại, hay đăng xuất rồi đăng nhập. Bộ đẩy cũng là một job launchd, nên số lượt của **chính nó** cho biết
điều ấy: trong một phiên, số này tăng 1 ở mỗi lượt; không tăng so với lượt trước thì phiên đã đổi. Đo trên máy thu 22/12 lúc 21:42: 1.540 lên 1.541, trạng thái `running` trong lúc bộ đẩy
đang chạy.

- Đầu `xetJob`, đọc `launchctl print` của `com.oneinvest.canh-bao-day` qua lời gọi `inJob` có sẵn. Không thêm lệnh nào, `goi-lenh.mjs` không đổi.
- Trạng thái job thêm một mốc `luotDay`: số lượt của bộ đẩy ở lượt launchd gần nhất.
- Job bộ đẩy đang `running` và số lượt không lớn hơn `luotDay` thì là phiên mới: đặt số lượt đã biết của mọi job về 0, một lần. Chuỗi đỏ, giờ đỏ đầu, vạch nhật ký giữ nguyên.
- Sửa sau vòng chấm 1 (23/12): không đọc được số lượt của bộ đẩy, hoặc nhãn của nó vắng, thì lượt ấy không đếm job nào. Người gõ tay thì số đã xong nhỏ hơn `luotDay` cũng là phiên mới. Nếu không, lượt đầu đếm một lần và lượt sau đếm lại.
- Người gõ tay bộ đẩy thì launchd ghi `not running`: không so, không ghi mốc, chạy y như VH5. Trạng thái do mã cũ viết (chưa có mốc) và lệnh đọc lỗi cũng vậy.
- Cách đọc đoạn nhật ký của lượt đầu trong phiên mới giữ như ca «số lượt tụt» của VH5: không biết có bao nhiêu lượt trong đoạn.

Áp cho mọi job, không riêng `colima-tu-len`: các job ngày cũng có thể gặp ca bằng số lượt.

## 3. Hai dòng mới trong bảng

`colima-tu-len`, ngưỡng 1, không mã nào được bỏ qua, không đọc nhật ký. Tác vụ thoát 0 khi DB lên, thoát 1 khi thôi. Chủ: làn Claude (HT73).

Dòng runbook ở `docs/ops/canh-bao-day.md`: đọc `pipeline/logs/colima-tu-len.log`, rồi làm mục «DB không lên sau khi máy khởi động lại» của `docs/ops/runtime-map.md`. Bước
gỡ tay ở đó khởi động lại colima nên cần lời của Mạnh. Sau khi DB đã lên thì issue chưa tự đóng, vì chưa có lượt launchd nào xanh: chạy
`launchctl kickstart gui/$(id -u)/com.oneinvest.colima-tu-len`. Lúc DB đang chạy, tác vụ chỉ nhìn rồi thoát 0, không đụng máy ảo.

`so-luot-chay`, ngưỡng 2 (hai lượt liền, khoảng 30 phút), không mã nào được bỏ qua, không đọc nhật ký. Ngưỡng 1 sẽ báo cả mã 3 (có dòng nhật ký lạ), vốn chỉ đỏ đúng một lượt. Runbook: đọc
`pipeline/logs/so-luot-chay.log`; mã 1 là DB không nối được, mã 2 là thiếu nhật ký nguồn hay chưa áp migration 178, mã 3 là dòng hay bước lạ; báo phiên giám sát.

## 4. Test chống lọt nhãn mới

Tệp mới `scripts/canh-bao-bang-job.test.mjs` (CI chạy sẵn theo `scripts/*.test.mjs`). Ca quét đọc tệp kho đang theo dõi (`git ls-files`):

1. mọi tệp `.plist`: giá trị của khoá `Label`;
2. mọi tệp `.sh`, `.mjs`, `.cjs`, `.js`, `.ts`, `.py` có chữ `LaunchAgents` hoặc `<key>Label`, trừ tệp test, `_acceptance/`, `docs/`: mọi chuỗi `com.oneinvest.<tên>`.

Nhãn nào không có trong bảng bật, bảng chưa bật hay danh sách miễn thì đỏ, nêu tệp chứa nhãn. Chỉ quét plist là không đủ: `colima-tu-len` không có tệp plist, nhãn do
`scripts/colima-tu-len/cai.sh` sinh ra.

Danh sách miễn có một dòng, `backup`: bản sao lưu tuần từ 19/10, có plist mẫu và bộ cài trong kho nhưng chưa cài trên máy thu; ba job `sao-luu-ssd*` đang làm việc ấy. Dòng miễn
mà kho không còn nêu nữa, hoặc đã có trong bảng, thì đỏ, để danh sách không thành chỗ giấu.

## 5. Con số trong bảy ca của VH5

Thêm dòng vào bảng làm đỏ bảy ca trong `scripts/canh-bao-job.test.mjs`. Sáu ca ghi cứng 18, 21, 23, 36, 63 hay 10 nên phải đổi con số; ca thứ bảy chỉ đỏ vì runbook thiếu tên mới, mã của nó không đổi.
Không ca nào bị gỡ, không ý kiểm nào bị nới:

| Ca VH5 | Hôm nay | Sau |
|---|---|---|
| AC-3 bảng so từng dòng với bảng viết tay | 18 | độ dài bảng viết tay; vẫn so từng dòng, bảng viết tay thêm hai dòng |
| AC-3 ngưỡng từng job | 36 ca | 2 × số dòng bảng viết tay |
| AC-3 chiều đỏ `>=` thành `>` | 18 ca đỏ | mọi dòng bảng viết tay |
| AC-4 mỗi nhãn chụp ở đúng một bảng | hợp hai bảng = 23 nhãn chụp | 23 nhãn chụp vẫn phải đủ, không nhãn nào ở hai bảng; nhãn ngoài bản chụp phải có trong bảng viết tay |
| AC-8 nội dung từng gói | 63 gói | 3 × (bảng viết tay + ba bước model) |
| AC-8 runbook đủ tên | tên lấy từ bảng | không đổi mã; đỏ vì runbook chưa có hai dòng mới |
| AC-9 chuỗi trích | 10 job không có dữ liệu | số dòng bảng viết tay trừ 8 job có dữ liệu |

Mỏ neo là **bảng viết tay**: mất, thêm hay đổi một dòng ở bảng thật mà không sửa bảng viết tay thì đỏ. Mỗi ca bị sửa có một đột biến riêng làm chính ca ấy đỏ (E5). Lần sau thêm job chỉ sửa ba chỗ: bảng thật, bảng viết tay, runbook.

Hồ sơ VH5 không ghim lại (giám sát chốt 22/12). Báo cáo đã ký của VH5 vẫn nói 18 job, đúng với commit nó chấm. Thư mục `_acceptance/don-bao-dong-gia` không đổi tệp nào.

## 6. Bảng phủ ca

Đếm từ `launchctl list` của máy thu và từ kho (main `284b1ff4d`), 07:00 ngày 23/12:

| Chiều | Giá trị và số | Phủ |
|---|---|---|
| Nhãn đang nạp (25) | ở bảng bật 18 · chưa bật 5 · lạ 2 | AC-1, AC-7 |
| Nhãn nêu trong kho | plist 16 nhãn (17 tệp) · bộ cài 8 nhãn · nạp mà không nêu ở đâu 8 | AC-4; tám nhãn cuối là giới hạn |
| Số lượt của job khi phiên launchd đổi | tăng · bằng · tụt · về 0 | bằng: AC-2; ba ca kia: VH5 AC-1, chạy lại ở AC-5 |
| Phiên đổi vì | máy khởi động lại · đăng xuất rồi đăng nhập | AC-2: với bộ đẩy hai ca giống hệt nhau |
| Bộ đẩy lúc job chạy | thấy đang chạy · không thấy · job chưa nạp ở lượt đầu | AC-2 |
| Kết cục trong phiên mới | hỏng · tốt; issue đang mở · chưa mở | AC-2, AC-3 |
| Mốc `luotDay` | đủ · trạng thái cũ thiếu mốc · không đọc được số lượt bộ đẩy · bộ đẩy gõ tay | AC-3 |

Ai đọc đầu ra phía sau: Mạnh và phiên giám sát, qua issue ở kho cảnh báo riêng tư.

## 7. Giới hạn biết trước

- Tám job đang nạp mà kho không nêu nhãn ở plist hay bộ cài nào: `s09-danh-ba`, `s10-bang-hang`, `s16-thuoc-tinh`, `thu-so-s06`, `do-chi-tieu-thu`, `sao-luu-ssd`, `sao-luu-ssd-kiem`,
  `sao-luu-ssd-kiem-db`. Cả tám đã được theo dõi. Job mới cài theo kiểu ấy thì test trong kho không thấy; chỉ có dòng WARN nêu nhãn lạ trong nhật ký của bộ đẩy ở máy thu.
- Nhãn ghép bằng biến (`com.oneinvest.${x}`) không quét ra.
- Gỡ rồi nạp lại riêng một tác vụ trong cùng phiên: số lượt lại từ 1, có thể sót kết cục như hôm nay. Lúc ấy có người đang cài hay diễn tập.
- Cài lại chính bộ đẩy trong cùng phiên: bị coi là phiên mới, lượt cuối của mỗi job được đếm thêm một lần; job ngưỡng 2 đang đỏ một lượt có thể mở issue sớm.
- Đăng xuất rồi đăng nhập suy từ cách launchd dựng lại phiên, chưa thử trên máy thu.
- Chưa ai đăng nhập sau khi máy khởi động lại thì cả tác vụ lẫn bộ đẩy đều chưa chạy; ca này thuộc chốt ngoài máy, không thuộc hàng này.
- Không khởi động lại Mac mini để thử; lần khởi động lại thật kế tiếp là lần chứng đầu tiên.

## 8. Áp và lùi

Gộp chính là áp, như VH5: bộ đẩy chạy từ checkout chính mỗi 5 phút. Không cài lại plist, không khởi động lại dịch vụ, không DB, không cloud. Sao lưu `state/canh-bao-day.json` trước khi kéo `main`. Lùi bằng
PR đảo; mã cũ bỏ qua mốc `luotDay`. Hồ sơ áp đủ năm thứ viết ở bước chấm.

## 9. Phương án đã bỏ

- Chỉ thêm dòng bảng: để nguyên chỗ mù ở mục 1.
- So giờ khởi động máy với lần đọc trước (bản nháp đầu): sót ca đăng xuất rồi đăng nhập, và đồng hồ chỉnh lúc máy mới lên thì đếm một lượt hai lần. Phản biện độc lập 22/12 chỉ ra.
- Đọc `sysctl kern.bootsessionuuid`: thêm một lệnh thứ ba cho bộ đẩy, phải nới phép tĩnh đã ký của VH5, và cũng sót ca đăng nhập lại.
- Mở issue cho mọi nhãn lạ: xoá được giới hạn đầu ở mục 7, nhưng thêm một loại issue mới; để hàng sau nếu nhãn lạ xuất hiện lại.
