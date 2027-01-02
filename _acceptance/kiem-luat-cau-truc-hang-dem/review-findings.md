# Review findings: kiem-luat-cau-truc-hang-dem (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh ghi do-luat-danh-ba.mjs bỏ chốt «DATABASE_URL phải trỏ máy này» mà hai lệnh cùng khuôn đều có**
  Người dùng thấy gì: Nếu người vận hành chạy lệnh đo trong một cửa sổ đang trỏ vào cơ sở dữ liệu trên cloud, lệnh sẽ đếm và ghi đè kết quả kiểm ngay trên cloud mà không hỏi, khiến số trên trang Ops của máy chủ có thể sai.
  Căn cứ: Chỉ xảy ra khi chạy tay với cấu hình nhầm, nhưng là ghi lên cloud ngoài đường đồng bộ và không có lời cho phép; chặn từ đầu thì rẻ, nên đáng mở việc riêng sớm.
  file: `pipeline/do-luat-danh-ba.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): số kèm `phu` của khối trên màn không đi từ bên ghi**
  Người dùng thấy gì: Nếu sau này phần đo đổi tên một con số phụ, dòng chú thích như số căn hay số dự án chưa duyệt có thể lặng lẽ biến mất khỏi trang Chất lượng mà phép kiểm tự động vẫn báo xanh.
  Căn cứ: Hiện người dùng chưa gặp lỗi nào; rủi ro chỉ là mất số phụ khi có lần sửa sau, không mất dữ liệu và sửa lại được.
  file: `app/tests/luat-danh-ba.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): ap.mjs không kiểm that.json là kết quả E1 đạt của cùng lượt**
  Người dùng thấy gì: Phép kiểm tờ áp có thể báo các con số chạy thử đã khớp dù lần đối chiếu gần nhất bị lệch hoặc là số cũ, nên người ký có thể tin nhầm vào số ghi trong hồ sơ.
  Căn cứ: Không đụng dữ liệu hay màn của người dùng, và sau khi áp vẫn phải đếm lại độc lập trên máy thu nên sai lệch sẽ lộ ra; chạy lại các phép đo theo đúng thứ tự là tránh được.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): pham-vi.sh nói soát «lịch chạy» nhưng không có tệp lịch nào trong danh sách**
  Người dùng thấy gì: Phép kiểm phạm vi sẽ không phát hiện nếu một thay đổi sau này đổi lịch chạy nền; lần này không có lịch nào bị đổi.
  Căn cứ: Người dùng không bị ảnh hưởng ở lần giao này; thiếu sót nằm ở phép kiểm và bổ sung sau rẻ.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): «dem-so.sql có commit trước mã» chỉ so commit ĐẦU TIÊN của tệp**
  Người dùng thấy gì: Phép kiểm không báo nếu câu đếm đối chiếu bị sửa sau khi đã thấy kết quả, nên tính độc lập của con số đối chiếu dựa vào việc ghi chép của người làm.
  Căn cứ: Lần sửa duy nhất đã được duyệt và ghi công khai trong hồ sơ, người dùng không thấy khác biệt nào trên màn.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/that.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật (tham khảo, cùng năm mục trên)

Mục 1. `pipeline/do-luat-danh-ba.mjs:50`, medium, source: conventions.
`voiDb()` mở `pg.Client` thẳng từ `process.env.DATABASE_URL`, không kiểm máy chủ. Khuôn `scripts/chuan-dau-ra/moi-dem.mjs` và `scripts/so-thu-cu.mjs:75` đều từ chối host ngoài `localhost`, `127.0.0.1`, `::1`; bản này thiếu dòng đó. `LA_DB_THU` chỉ chặn `LC3_NOW` và lượt hằng ngày trên DB thử. Với URL cloud, `--ghi-lai` hay lượt hằng ngày sẽ đếm rồi DELETE và INSERT `dq_check_results` trên cloud, hoặc ghi tám dòng «không đo được». Cách khớp nếp kho: kiểm `c.host` trước `c.connect()`.

Mục 2. `app/tests/luat-danh-ba.test.tsx:68`, medium, source: measurement.
E7 hứa dòng thử do lệnh đo ghi ra. Chỉ vỏ dòng đi qua `dungDong`; `PHU` (dòng 68-71), `khoa` và `daXet` (dòng 80-84) là chữ gõ tay khớp các khoá mà `KHAI[..].phu` trong `app/src/lib/ops/quality-luat-danh-ba.ts` đọc. Bên ghi thật (`demCay`, `DEM.L4/L6/L7/L8` trong `pipeline/lib/luat-danh-ba.mjs`) không được test này gọi. Ca `LC3-AC-8/hai-noi` (`pipeline/tests/luat-danh-ba.itest.mjs:437`) chỉ so bên đọc với chính nó trên hai DB, nên lệch khoá vẫn xanh. `probes/man-them.mjs` cũng chép tay cùng `PHU`.

Mục 3. `_acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.mjs:11`, medium, source: measurement.
`ap.mjs` chỉ kiểm `that.json` tồn tại rồi so `ap.md` với `that.chep` và `that.so`. `that.mjs` ghi `that.json` (dòng 71) trước các phép `dung(1, ...)` (dòng 72-75), không ghi commit, giờ chạy hay kết luận. E1 đỏ hoặc tệp sót từ lượt cũ vẫn được nhận. Theo bên phát hiện, `that.json` trong worktree có giờ sửa 07:14:06 ngày 02/01 và L2 = 27, trong khi `dem-so.sql` chỉ ra 27 từ commit ce647b148 lúc 07:49.

Mục 4. `_acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh:7`, medium, source: measurement.
Mảng `CAM` chỉ có sáu đường (`db/migrations`, `sync-cloud.mjs`, `push-ops-facts.mjs`, `450_dq_checks.sql`, `cloud-sync.sh`, `cloud-sync-do.sh`). Không soát `pipeline/cron/*.plist`, `pipeline/scripts/com.oneinvest.collector.plist`, `pipeline/so-luot-chay/*.plist`. Đối chứng dương (dòng 14-19) chỉ cấy vào `scripts/cloud-sync.sh`. Diff hiện tại không chạm plist nào.

Mục 5. `_acceptance/kiem-luat-cau-truc-hang-dem/probes/that.mjs:36`, low, source: measurement.
`luc()` lấy commit đầu tiên của tệp (`git log --reverse`) rồi so với commit đầu của `pipeline/lib/luat-danh-ba.mjs`. Mã có từ 7638db8ae (02/01 05:58), `dem-so.sql` được sửa ở ce647b148 (02/01 07:49) mà assert vẫn xanh. Lần sửa này đã được duyệt và ghi trong contract. Vế «không nhắc tới mã» ở chú thích dòng 35 không có assert.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
