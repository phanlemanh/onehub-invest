---
schema_version: 1
feature: DB máy thu tự lên sau khi Mac mini khởi động lại đột ngột và có người đăng nhập, không cần ai bật tay
slug: db-tu-len-sau-khoi-dong
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-21-db-tu-len-sau-khoi-dong-design.md
---

# Acceptance Contract: db-tu-len-sau-khoi-dong

## Context

17/12 Mac mini khởi động lại đột ngột, DB nằm chết 2 giờ 8 phút: 1 giờ 43 phút chờ người đăng nhập, 25 phút do Lima đọc nhầm số tiến trình cũ và
launchd không thử lại. Nguyên nhân, chứng cứ: `docs/research/db-khong-tu-len-1712.md`.

«Ba tệp số» là `ha.pid`, `vz.pid` và `usernet_user-v2.pid` trong `~/.colima/_lima`. «Dấu vết 17/12» nghĩa là tệp số có từ trước lần khởi động máy và
trỏ một tiến trình lạ còn sống, còn `ha.sock` là tệp có đó mà không ai nghe. «Tác vụ gỡ» là tác vụ launchd mới `com.oneinvest.colima-tu-len`. «DB lên» nghĩa là Docker trả lời và
`one-invest-db` đang chạy, không phải chỉ máy ảo đang chạy.

Vai nền: miễn «con số trên màn đổi». Source input: hàng HT73 của `docs/plan/lo-trinh.json`.

## Criteria

### AC-1 — Colima tự lên từ dấu vết 17/12
Given một máy ảo thử tách riêng, cùng bản Colima và Lima với Mac mini, bị giết đột ngột, mang dấu vết 17/12 ở: hai tệp `ha.pid`, `vz.pid`; riêng
`usernet_user-v2.pid`; hoặc cả ba,
When launchd nạp tác vụ colima và tác vụ gỡ như lúc đăng nhập,
Then trong 3 phút máy ảo lên và container `unless-stopped` tự chạy. Không có tác vụ gỡ thì cùng dấu vết `ha.pid`, `vz.pid` làm colima hỏng đúng dòng lỗi 17/12.

### AC-2 — Không chạm nhầm
Given một trong các ca: tiến trình lạ mang số ghi trong tệp; tệp số mới hơn giờ khởi động máy, hoặc trỏ một tiến trình `limactl`; máy ảo đang sống, dù launchd có giữ colima hay không
và dù DB lên hay chưa,
When tác vụ gỡ chạy,
Then tiến trình lạ còn sống; các tệp ấy không bị dời; máy ảo đang sống thì không tệp nào bị dời và colima không bị gọi, dừng hay chạy lại. Bảng 100.000 dòng trong máy ảo thử còn đủ dòng và cùng
tổng băm sau mọi ca.

### AC-3 — Có điểm dừng, không báo xong non
Given colima hỏng vì lý do khác nên gọi mấy lần cũng lỗi, hoặc máy ảo lên mà DB không lên,
When tác vụ gỡ chạy,
Then nó thôi sau tối đa 5 lượt colima chạy thật hoặc 10 phút, thoát 1, và mỗi lần có một dòng log mang giờ; hai lần gọi cách nhau ít nhất 30 giây. Chỉ khi DB lên nó mới ghi «xong» và thoát 0. Sau
khi nó thoát, người dừng colima thì colima đứng yên.

### AC-4 — Cài và gỡ không dừng DB
Given Mac mini đang chạy DB bằng máy ảo mà launchd không giữ,
When cài tác vụ gỡ, rồi gỡ ra,
Then sau mỗi bước, và sau 30 giây nữa, giờ khởi động của `one-invest-db`, tiến trình giữ máy ảo và số lần chạy của tác vụ colima đều không đổi. Lệnh cài không có cờ cho phép thì in kế hoạch và thoát
0; có cờ mà sai máy thì từ chối. Phần từ chối đo trước chữ ký bằng bản giả; phần trên máy thật đo khi áp, sau chữ ký.

### AC-5 — Diễn tập trên Mac mini
Given Mac mini trong khung giờ Mạnh cho, đủ rào (khoá `s4`, không container nào chạy ngoài `one-invest-db`, sao lưu dưới 24 giờ, không lượt nạp hay sao lưu nào đang chạy), đã cài tác vụ gỡ, máy
ảo đã dừng êm, mang dấu vết 17/12 ở cả ba tệp,
When launchd nạp lại hai tác vụ, không ai gõ thêm lệnh,
Then DB lên trong 3 phút kể từ lúc nạp; tiến trình lạ còn sống; launchd giữ colima; không bảng nào ít dòng đi, trừ các bảng tạm đã khai trong `scripts/db-chuyen-volume.sh`. Lỗi giữa chừng hoặc quá 3
phút thì lùi theo đúng quy tắc của AC-2: không bao giờ dời tệp số khi máy ảo còn sống. Đường lùi và thứ tự bước đo trước chữ ký trên máy ảo thử; lượt trên Mac mini đo khi áp, sau chữ ký.

### AC-6 — Tài liệu vận hành nói đúng
Given `docs/ops/runtime-map.md`, mục «DB local tự khởi động»,
When DB không lên sau khi máy khởi động lại,
Then mục ấy cho biết: phải có người đăng nhập trước; tác vụ gỡ làm gì và log ở đâu; cách gỡ tay cả ba tệp số, chỉ khi
không còn tiến trình `limactl` nào; và không dùng `colima stop --force` vì nó giết nhầm chương trình lạ. (judgment)

## Coverage

Quét tay theo bảng phủ ca của thiết kế mục 5:

- Trục A — ba tệp số: trỏ tiến trình lạ (hai tệp, một tệp, cả ba) · trỏ tiến trình đã chết · không có · mới hơn giờ khởi động máy [thước CE: mọi tệp `.pid` dưới `~/.colima` hôm nay, nhân các nhánh của `ReadPIDFile` trong mã Lima 2.2.0] → AC-1, AC-2
- Trục B — lúc tác vụ chạy: colima đang khởi động · đã lỗi · lỗi mãi · DB chạy tốt (launchd giữ, không giữ) · máy ảo sống mà DB không lên [thước CE: ba câu hỏi có hay không: tác vụ colima có tiến trình, máy ảo sống, DB lên] → AC-1, AC-2, AC-3
- Trục C — nơi chạy: bản giả · máy ảo thử · Mac mini · lần khởi động máy thật [thước CE: bốn nấc tăng dần độ thật] → AC-1 tới AC-5; lần khởi động máy thật đo ở Đường đo

## Đường đo

- Thước: DB tự lên sau lần máy khởi động lại · số từ: giờ đăng nhập trong `last` so với dòng cuối log của tác vụ gỡ, ở lần khởi động lại đột ngột kế tiếp · bảo đảm bởi: AC-3, AC-5

## Out of scope

- Đoạn chờ người đăng nhập sau khi máy khởi động lại (FileVault): hàng không đổi, trừ khi Hỏi-3 chọn khác.
- Khởi động lại Mac mini để thử.
- Đăng xuất rồi đăng nhập lại mà không khởi động lại máy.
- Nâng Lima: 2.3.1 chỉ vá hai trên ba tệp số.
- Colima đang dùng của M5: chỉ dựng máy ảo thử tách riêng.
- Tìm lý do máy khởi động lại 17/12: có dấu hiệu mất nguồn điện, chưa chắc chắn.

## Notes

- Bước cài và diễn tập đều cần lời riêng của Mạnh. Đủ năm thứ của việc áp: `ap-may-thu.md`.
- Ca `usernet_user-v2.pid` mới suy từ mã nguồn; E1 là lần chạy thử đầu tiên. Nếu nó không hỏng như mã nói thì tác vụ vẫn đúng, chỉ là thừa một tệp.
- Vùng cần: `scripts/colima-tu-len/**`, `docs/ops/runtime-map.md`.
- Dưới mục tiêu cỡ: không gộp với HT7 vì HT7 chỉ sửa lệnh kiểm.
- Đường nền hạ tầng chưa chạy.
