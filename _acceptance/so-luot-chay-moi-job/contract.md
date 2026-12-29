---
schema_version: 1
feature: "Sổ lượt chạy phủ 6 trên 25 lịch của máy thu, là mọi lịch đã in giờ từng bước; 19 lịch còn lại được gọi tên kèm làn phải sửa"
slug: so-luot-chay-moi-job
owner: phanlemanh@gmail.com
risk_tier: T3      # máy suy: migration 182 chạm db/migrations/** (lộ trình ghi T2)
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-23-so-luot-chay-moi-job-design.md
approved_by: Mạnh
approved_at: 2026-12-23
---

# Acceptance Contract: so-luot-chay-moi-job

## Context

Sau vòng này sổ phủ 6 trên 25 lịch của máy thu, không phải mọi lịch. Sáu lịch ấy đã in giờ từng bước (dòng `JOB STEP`); BT5 mới đọc một. Mười
chín lịch còn lại chỉ được gọi tên kèm lý do và làn phải sửa. Không tệp bọc nào đổi. Hôm nay riêng bốn log chưa khai lớn nhất có 3.752 lượt mà không
câu truy vấn nào hỏi được.

Source input: docs/plan/lo-trinh.json, hàng BT6; `_acceptance/so-luot-chay-moi-job/opportunity.md`.

## Criteria

- AC-1: Given sổ đang có dòng của S06 theo migration 178, When áp migration 182 rồi áp lại, Then mỗi dòng cũ còn nguyên giá trị và nhận
  đúng lịch của nó, trạng thái mọi lượt cũ không đổi, lần áp thứ hai không đổi gì, và nạp lại log cũ thêm 0 dòng; tệp lùi chạy được cả khi sổ
  đã có dòng của đủ sáu lịch, trả lược đồ 178 mà không mất dòng nào; mã mới gặp lược đồ 178 thì dừng và nói chưa áp 182, không ghi dòng nào.
- AC-2: Given log của sáu lịch, gồm dòng do `job_step` thật sinh, When chạy bộ nạp, Then mỗi dòng `JOB STEP` thành đúng một dòng sổ có đủ
  lịch, tên trong dòng ghim, mã nguồn (trống khi tác vụ liên nguồn), bước, mã thoát, thời lượng; `--kiem` in cho từng mục số dòng log, số dòng
  sổ, phần trăm, số lượt 7 ngày gần nhất hỏi được và số lượt không rõ ngày, thoát 0 chỉ khi không thiếu dòng nào; dòng in trong 30 phút gần nhất mà
  chưa vào sổ được đếm riêng là «chờ nạp», không tính là thiếu.
- AC-3: Given hai lịch S03 cùng in một tên với lượt xen kẽ theo giờ, và một log chứa dòng của tác vụ con lồng trong lượt của tác vụ cha, When nạp
  theo thứ tự bất kỳ, Then không lượt nào chứa bước của lịch khác hay tác vụ khác, số lượt của mỗi mục bằng số lượt khi nạp riêng, và tác vụ con
  hỏng không làm lượt của tác vụ cha thành hỏng.
- AC-4: Given các lượt đủ mọi dạng ở trục B, When hỏi `job_runs` sau mỗi dòng nạp, Then lượt đủ chuỗi là `ok`; lượt đúng một dạng ngắn hợp lệ
  là `open` cho tới khi có lượt mới hơn hoặc quá hai giờ rồi mới `ok`; chuỗi cũ chỉ tính cho lượt đứng trước lần đầu bước mới xuất hiện; lượt có
  bước hỏng là `failed` kèm bước hỏng đầu tiên; mọi lượt khác quá hai giờ là `incomplete`, gồm lượt S05 chết khi chờ khoá.
- AC-5: Given các lịch đang cài thật và hai danh sách khai báo (có sổ, chưa đo), When chạy `nap.mjs --phu`, Then lệnh in số lịch có sổ, số
  lịch chưa đo kèm tên, lý do, làn phải sửa, và số lịch chạy liên tục không có lượt; còn lịch chưa đo thì không dòng nào in 100% cho cả máy;
  lịch cài mà không có trong danh sách nào, hoặc khai mà không còn cài, thì thoát khác 0 và gọi tên. Đầu ra gọi mỗi lịch bằng tên ngắn theo mã `S0x`, không in tên thật của nguồn; lịch lạ thì in tám ký tự đầu của
  băm nhãn.
- AC-6: Given bản chép log thật của sáu lịch, When nạp lần đầu rồi nạp lại, Then số lượt theo trạng thái của mỗi mục bằng số do một bộ đếm viết
  riêng tính trên cùng bản chép; lượt nạp lại xong trong 5 giây, lần đầu trong 60 giây; log bị cắt đầu giữa một lượt hay bị thay tệp thì dòng cũ
  còn nguyên, dòng mới vào đủ, không dòng nào trùng, và lượt bị cắt ngang vẫn ra đúng trạng thái.
- AC-7: Given các commit của vòng, không kể phần gộp từ main, Then trong `scripts/`, `collector/`, `pipeline/cron/` chỉ hai tệp đổi là
  `scripts/ranh-gioi/luat.json` và ca thử của nó `scripts/ranh-gioi.test.mjs`; ở ca thử chỉ đổi đầu vào của thế «chưa khai sổ» sang bản sao bảng luật
  chưa khai, không bỏ khẳng định nào; thước sáu số in trạng thái số thứ nhất là «chưa đo ở đây» kèm «có sổ» thay cho «0%»; chuỗi bước khai ở `job.mjs`
  bằng đúng dãy bước trong từng tệp bọc, thêm một bước vào bản sao tệp bọc thì phép kiểm đỏ và gọi tên lịch; không dòng
  nào vòng này thêm chứa tên thật của nguồn: nhãn lịch, tên trong dòng ghim và tên bước mang tên nguồn đều ghi băm.
- AC-8: Given một mục có log vắng hoặc lệch khuôn, When chạy bộ nạp, Then các mục khác vẫn nạp đủ, mã thoát khác 0 và thông điệp gọi tên
  đúng mục hỏng; lệnh áp và lệnh lùi ghi trong hồ sơ áp chạy được nguyên văn trên DB dùng một lần.

- AC-9: Given bộ thử của BT5 đã ký, When vòng này sửa nó vì migration 182 đổi lược đồ, Then thay đổi chỉ gồm: khung dựng DB áp thêm 182, dòng mẫu và danh
  sách cột nhận cột mới, ca «áp lại» áp lại 182, hai ca chiều đỏ phá khoá và phá view chuyển sang phá ở 182, ca nhiều job trỏ sang thư mục lịch tạm; không ca
  nào, không khẳng định nào bị bỏ, nới hay bỏ qua, và mọi phép đo của BT5 vẫn xanh.

## Coverage

Bảng phủ lịch và hình dạng lượt, số đếm từ máy thật: design doc §2, §3.

- Trục A — lịch: có sổ | in giờ mà chưa khai | chưa in giờ | chạy liên tục | lạ [thước CE: mọi tệp `com.oneinvest.*` đang cài, 25 lịch]
- Trục B — hình dạng lượt: đủ chuỗi nay | đủ chuỗi cũ | dạng ngắn hợp lệ | đang chạy | thiếu bước | hỏng [thước CE: 3.752 lượt gom từ bốn log, cộng mọi nhánh bỏ bước trong tệp bọc]
- Trục C — quan hệ log và job: một-một | hai log cùng tên job | hai job trong một log [thước CE: đếm tên job trong từng log]
- Trục D — trạng thái log: nối thêm | cắt đầu | thay tệp | vắng [thước CE: quét newsyslog và mọi lệnh cắt log trong kho ngày 23/12 — chỉ log canh gateway S03 bị cắt, không thuộc sáu lịch]

## Đường đo

- Thước: mọi dòng `JOB STEP` của sáu lịch có trong sổ, và số lượt 7 ngày gần nhất hỏi được · số từ: `nap.mjs --kiem` trên máy thu sau khi áp ·
  bảo đảm bởi: AC-2
- Thước: số thứ nhất của ADR-0020 rời «0%, chưa có sổ» · số từ: `node scripts/ranh-gioi/sau-so.mjs` · bảo đảm bởi: AC-7
- Thước: số lịch chưa đo, có tên và làn sửa · số từ: `nap.mjs --phu` · bảo đảm bởi: AC-5

Hợp đồng hẹp hơn ngưỡng của ô ở hai chỗ, nói rõ để người duyệt thấy: 100% tính trên 6 trong 25 lịch, và 7 ngày chỉ đủ số từ 29/12, vì dòng
trước 22/12 không ghi giờ. Thước sáu số không nối DB nên không in phần trăm; phần trăm lấy từ `--kiem`.

## Out of scope

- Lượt chạy xong mà không có dữ liệu mới: hàng riêng BT30 «lượt thu không có dòng mới», chưa mở (giám sát phán 23/12). Dòng `JOB STEP` không
  mang số dòng thu được, phải đọc manifest của bản thu. Số đo cho hàng ấy: hai lượt S16 ngày 06/12 và 22/12 đều thu 0, hỏng 4 mã, vẫn thoát 0.
- Lượt S05 chết khi chờ khoá nạp: hàng ZC33. Log có 88 lần, cả 88 lúc nguồn đang tạm dừng. 80 lần để lại dòng ghim nên vào sổ là `incomplete`; 8 lần
  xảy ra trước khi log có dòng ghim đầu tiên nên không vào sổ.
- Bọc `job_step` cho 19 lịch chưa in giờ: lịch của ZCode đi qua lời giao (design doc §6); bốn lịch của làn Claude không đổi ở vòng này (design doc §4).
- Tự báo số phần trăm trong 7 ngày lên một màn: BT6b. Vòng này chỉ có lệnh.
- Đưa sổ lên cloud: BT6b.
- Lý do của lượt chết ở đoạn không in `JOB STEP`: sổ chỉ nói thiếu bước.
- Cài lịch hay áp migration lên máy thu: bước triển khai sau gộp.

## Notes

- Hàng nền, miễn số trên màn.
- Hồ sơ đang mở bị cũ vì vòng này chạm `_acceptance/config.yaml` và `scripts/ranh-gioi/luat.json`: chỉ HT79 nâng kit 3.11.0 (PR 836), đo trên bảy PR mở
  lúc 04:09 ngày 23/12. BT5 ghim lại cùng làn với vòng này.
- Giới hạn đã biết: lượt chết trước khi in dòng ghim đầu tiên thì không có trong sổ. `cloud-sync` chết đúng giữa bước thứ tư và thứ năm (vài lệnh `date`) trông giống dạng bốn bước hợp lệ; lượt chỉ có `sync-cloud`
  đến ngay sau một lượt chết ở bước đầu thì bị gộp với lượt ấy và ra `incomplete`.
- Giới hạn đã biết: lượt S03 «bỏ lượt vì đụng khoá» hiện là `failed`, vì dòng ghim chỉ mang mã 1. Đo 23/12 trên log lượt 15 phút: 26 trên 2.022 lượt có bước mã
  khác 0, trong đó 23 lượt chỉ là bỏ lượt, 3 lượt hỏng thật. Sổ không có cột tách hai loại; dòng ngay sau trong log thì tách được. Màn BT6b phải tính chỗ này.
- Giới hạn đã biết: bộ nạp ngừng quá hai giờ đúng lúc `cloud-sync` mới xong bốn bước thì lượt ấy tạm hiện `ok` tới lần nạp sau. Ngược lại, một bước chạy dài hơn
  hai giờ làm lượt đang chạy tạm hiện `incomplete` tới khi bước ấy in dòng ghim.
- Giới hạn đã biết: bước đọc gộp của lượt S03 đêm «hết giờ dừng sạch» in mã 75, tệp bọc coi là đi tiếp nhưng sổ hiện lượt ấy là `failed`, và bước hỏng thật phía sau
  không được nêu tên. Tới 23/12 log chưa có mã 75 nào. Màn BT6b phải tính chỗ này.
- Giới hạn đã biết: bước mới đứng ĐẦU chuỗi mà chưa khai thì bị gắn vào lượt liền trước (luật của BT5); bộ nạp báo «bước lạ», mã 3, ở lượt thấy lần đầu. Tác vụ con mới lồng
  giữa lượt của tác vụ cha mà chưa khai thì không được báo; ca SLM-AC-7 bắt được khi tệp bọc ở trong kho đổi.
- Phép dò tên nguồn của AC-7 lấy tên từ migration đã commit nên chỉ dò được S01–S06.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - AC-2 (trong hợp đồng): Khi một lịch đổi tên tác vụ, lệnh so sổ với nhật ký vẫn báo 100% dù các lượt mang tên mới chưa vào sổ; lượt nạp định kỳ thì có báo lỗi và gọi tên lịch ấy.
  - Ngoài-1: Sau này nếu có người sửa phần nạp sổ, vài phép kiểm có thể không tự chạy lại mà vẫn giữ kết quả đạt cũ.
  - Ngoài-2: Khối lệnh kiểm sau khi áp có thể trông như thành công dù sổ thiếu dòng; người áp phải chạy riêng từng lệnh và đọc kết quả.
  - Ngoài-3: Phép nghiệm thu hồ sơ áp báo đạt cả khi bước so sổ sau khi áp thất bại.
  - Ngoài-4: Chưa có bằng chứng chắc rằng bước chạy thử thấy dòng hỏng thì việc nạp thật bị chặn; phép kiểm có thể đạt vì một lỗi khác.
  - Ngoài-5: Khai sai tên một lịch thì phép kiểm tự động không phát hiện; chạy lệnh đo độ phủ trên máy thu mới thấy.
  - Ngoài-7: Trạng thái của lượt đang chạy dở có thể hiện sai mà phép kiểm không bắt được; trạng thái cuối vẫn được kiểm.
