# Review findings: data-api-du-an-cho-inventory (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cột enum catalog_tier của sổ dự án là text trần, không CHECK, không có trong phép soát DQ từ vựng**
  Người dùng thấy gì: Danh sách dự án có thể trả cho đối tác một bậc xác nhận thứ ba chưa được công bố trong tài liệu, và không lớp nào chặn lại.
  Căn cứ: Không mất hay lộ dữ liệu; chỉ xảy ra khi danh bạ có dự án mang bậc thứ ba, khi đó bên đối tác có thể không hiểu giá trị và không tự sửa được, còn việc bổ sung về sau không tốn nhiều.
  file: `db/migrations/180_so_du_an_cong_khai.sql`
  severity: medium
  Đề xuất: known-limits

- **mappings.yaml còn khai nguồn cũ cho năm khoá dự án đã chuyển sang đọc từ sổ (migration 180)**
  Người dùng thấy gì: Người dùng không thấy gì khác; người bảo trì sau này đọc bản khai có thể hiểu sai năm thông tin dự án đang lấy từ đâu.
  Căn cứ: Chỉ là ghi chép nội bộ lỗi thời, không ảnh hưởng dữ liệu trả ra hay lộ thông tin, sửa sau rất rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **updatedSince nhận ngày không có thật và lặng lẽ dời mốc về sau, làm bản sao sót thay đổi**
  Người dùng thấy gì: Nếu đối tác tự gõ một ngày không có thật như 31/02 làm mốc lấy phần đổi, hệ thống không báo lỗi mà lấy từ ngày muộn hơn, nên bản sao của họ có thể thiếu vài thay đổi.
  Căn cứ: Cách dùng được hướng dẫn là gửi lại đúng mốc hệ thống đã trả nên hiếm khi gặp, không lộ dữ liệu, đối tác đọc lại trọn danh sách là đủ, sửa sau rẻ.
  file: `data-api/src/routes/projects.ts`
  severity: low
  Đề xuất: known-limits

- **Tên của dòng merged/retired bị đóng băng: trùng một mã nguồn mới thì registry_projects ngừng lên cloud, và cách sửa ghi trong log không có tác dụng**
  Người dùng thấy gì: Trong một ca hẹp (tên dự án đã gộp hay đã ngừng trùng đúng một mã của nguồn), danh sách dự án đối tác đọc ngừng được cập nhật cho mọi dự án cho tới khi có người sửa tay.
  Căn cứ: Không lộ tên nguồn và dữ liệu cũ vẫn đọc được, điều kiện xảy ra rất hẹp, nhưng đối tác không tự gỡ được và lời nhắc hiện có không giúp người vận hành gỡ.
  file: `pipeline/lam-tuoi-so-du-an.mjs`
  severity: low
  Đề xuất: known-limits

- **kiem-sau.sh nuốt lỗi đọc mã nguồn thử: phép kiểm khoá HMAC bị bỏ qua mà vẫn in «XONG: đạt cả hai phép kiểm», thoát 0**
  Người dùng thấy gì: Khi kiểm sau triển khai, nếu không đọc được dữ liệu thử thì một phép kiểm bị bỏ qua mà kết luận vẫn báo đạt, người vận hành có thể tưởng khoá đã được kiểm.
  Căn cứ: Màn hình vẫn có dòng ghi bỏ qua nhưng dễ bị lướt qua; khoá lệch mà không phát hiện thì khả năng chặn mã nguồn làm đầu vào không hoạt động, trong khi sửa sau rất rẻ nên người ký có thể muốn sửa trước khi triển khai.
  file: `_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh`
  severity: low
  Đề xuất: known-limits

- **Tệp DDL cloud ghi sai rằng trước khi có bảng thì /v1/projects «đọc theo câu cũ»; mã mới trả 503**
  Người dùng thấy gì: Người triển khai đọc ghi chú này có thể đưa bản mới lên trước khi tạo bảng, làm đường tìm dự án ngừng phục vụ đối tác.
  Căn cứ: Tờ áp chính vẫn ghi đúng thứ tự và hiện chưa triển khai; hậu quả nếu làm theo ghi chú sai là gián đoạn nhưng không mất dữ liệu, sửa chỉ là đổi một câu.
  file: `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP «mọi mã việc» nhưng regex chỉ có vài điểm-case: ca khong-ghi-chu-noi-bo xanh trong khi /openapi.json đang mang mã việc CG7**
  Người dùng thấy gì: Tài liệu công khai cho nhà phát triển còn hiện một mã việc nội bộ ở phần mô tả tin rao, và phép tự kiểm không phát hiện được loại này.
  Căn cứ: Không lộ tên nguồn hay dữ liệu người dùng, người đọc chỉ thấy một ký hiệu khó hiểu, sửa sau rẻ.
  file: `data-api/test/openapi-tai-lieu.test.ts`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: bản chụp mã đã giao không bao giờ đi từ chup-ma.mjs sang --ma-da-giao / --them-ma**
  Người dùng thấy gì: Chưa có phép thử tự động chạy liền từ bước chụp mã dự án đã giao tới bước kiểm, nên nếu hai bước lệch nhau thì chỉ lộ ra lúc triển khai thật.
  Căn cứ: Không ảnh hưởng người dùng ngay, lỗi nếu có sẽ thấy khi chạy các bước triển khai có người theo dõi, bổ sung sau được.
  file: `pipeline/scripts/do-danh-ba-cloud.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — E6 hứa «sổ đã làm tươi → chép trọn» nhưng sổ và phiên làm tươi đều là SELECT viết tay, không rút từ lamTuoiSoDuAn**
  Người dùng thấy gì: Phép thử việc đưa sổ dự án lên mạng dùng dữ liệu gõ tay, nên nếu bước lập sổ tạo ra giá trị khác dự kiến thì có thể chỉ phát hiện khi chạy thật.
  Căn cứ: Chưa có lỗi nào được chỉ ra trong hành vi, lượt đưa lên đầu tiên có bước kiểm số sau đó, bổ sung phép thử về sau không tốn nhiều.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — ngưỡng 21600 của bước làm tươi được đo bằng cách grep chữ trong cloud-sync.sh, không đo đối số thật bước ấy nhận**
  Người dùng thấy gì: Người dùng không thấy gì khác hôm nay; nếu sau này ai gõ sai tham số của bước cập nhật sổ, phép tự kiểm có thể không báo và danh sách dự án đứng yên.
  Căn cứ: Chỉ xảy ra khi có người sửa sai về sau, mỗi lượt hỏng vẫn để lại dòng cảnh báo, không mất dữ liệu nên lợi ích sửa thấp.
  file: `pipeline/lam-tuoi-so-du-an.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chi tiết kỹ thuật

1. `db/migrations/180_so_du_an_cong_khai.sql:34` · medium · nguồn: conventions.
`catalog_tier text` không CHECK (cột `status` ngay dưới có CHECK), trái ADR-0011 Quyết định 3 điều kiện 4 và `.claude/rules/migrations.md`. Bảng cloud trong `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql` và `data-api/db/schema.sql` cũng thiếu. `pipeline/mappings.yaml:1299` ghi check của bảng khác (`asset_nodes.catalog_tier`). `pipeline/dq-enum-vocab.mjs` KIEM_ENUM không có hai cột mới. Hợp đồng công bố hai giá trị (`xac_minh`, `mot_loi_khai`) nhưng `asset_nodes` cho phép thêm `suy_ra_manh` và bước làm tươi chép nguyên. Sửa phải đúng luật migration (tệp chưa áp ở đâu, hoặc migration kế tiếp).

2. `pipeline/mappings.yaml:1207` · low · nguồn: conventions.
Các dòng 1207, 1214, 1221, 1228, 1235 vẫn ghi «không cột mới» cho `buildingCount`, `subzoneCount`, `legalStatus`, `projectScale`, `salesStatus`, trong khi route đọc từ cột của `danh_ba_so_du_an`. Ghi chú «null khi không hồ sơ» của `subzoneCount` cũng sai vì sổ giữ giá trị cuối (`giuCuoi`).

3. `data-api/src/routes/projects.ts:122` · low · nguồn: conventions.
Kiểm biên chỉ gồm KHUON_GIO và `Date.parse`; ngày vượt số ngày của tháng bị cuộn (`2026-02-31T00:00:00Z` thành 2026-03-03) và trả 200. Ca test `data-api/test/projects.test.ts:398` chỉ thử ngày ra NaN.

4. `pipeline/lam-tuoi-so-du-an.mjs:138` · low · nguồn: bugs.
Dòng merged/retired giữ nguyên `name`; `maNguonTrongSo` (`pipeline/sync-cloud.mjs`, khoảng dòng 630-636) soát `name` của mọi dòng, và `boSoDuAn` (khoảng dòng 1789-1793) bỏ cả bảng `registry_projects`. Lời dặn «sửa tên ở danh bạ rồi chạy lại» không gỡ được; phải UPDATE tay `danh_ba_so_du_an`. Cùng dòng này cũng là chỗ làm đỏ lệnh suite `pipeline_b` (giá trị viết tay, xem evidence report).

5. `_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh:30` · low · nguồn: bugs.
`MA_NGUON_THU` đọc qua `docker exec ... 2>/dev/null` không kiểm kết quả; rỗng thì `chup-ma.mjs` (dòng 59-62) chỉ in «BỎ QUA», không đặt `loi`, và dòng 37 vẫn in «XONG». Phép bị bỏ là phép duy nhất phát hiện `DANH_BA_HMAC_KEY` trên Vercel khác khoá máy thu. Nên dừng hoặc đặt `ma=1` khi biến rỗng.

6. `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql:5` · low · nguồn: bugs.
Chú thích nói trước khi áp `/v1/projects` đọc theo câu cũ; mã không có đường lùi, `BANG_PROJECTS` đòi `registry_projects` và middleware trả 503 `DIRECTORY_UNAVAILABLE`. Mâu thuẫn với `ap.md`.

7. `data-api/test/openapi-tai-lieu.test.ts:451` · high · nguồn: measurement.
`GHI_CHU_NOI_BO` chỉ biết họ mã PB và DA; `Listing.subdivisionName.description` (`data-api/src/contract/listing.ts:48`) mang «câu nối CG7» mà assertion vẫn xanh. Chiều đỏ (dòng 467) chỉ cấy một mẫu ADR.

8. `pipeline/scripts/do-danh-ba-cloud.test.mjs:43` · medium · nguồn: measurement.
Mọi tệp mã trong ca PB41-kiem-sau do test tự viết; không test nào chạy `chang-a/chup-ma.mjs`. Ca E4 them-ma (`pipeline/tests/so-du-an.itest.mjs`) cũng tự viết JSON.

9. `pipeline/sync-cloud-danh-ba.test.mjs:430` · medium · nguồn: measurement.
`soHai` và `phienSo` gõ tay; tệp test không gọi `lamTuoiSoDuAn`. `traoBangSo` trong `data-api/test/ban-chieu-db.ts` tự `INSERT ... SELECT *` từ view, không qua `syncOnce`.

10. `pipeline/lam-tuoi-so-du-an.test.mjs:339` · low · nguồn: measurement.
Ca PB41-tac-vu/thu-tu chỉ grep chuỗi `21600` trong `scripts/cloud-sync.sh`; `node` giả (dòng 300-303) bỏ đối số, nên cờ `--neu-cu` hỏng vẫn xanh.

⚠ Cụm ngoài vùng phủ: 2/10 lỗi rơi vào file không bộ đo nào phủ (pipeline/mappings.yaml, _acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
