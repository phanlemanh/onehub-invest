---
schema_version: 1
feature: Ops giao người phụ trách cho một nhóm môi giới, kéo thẻ qua các trạng thái tiếp cận và ghi nhật ký cuộc gọi trên hồ sơ
slug: quy-trinh-moi-moi-gioi
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, db]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-05-quy-trinh-moi-moi-gioi-design.md
---

# Acceptance Contract: quy-trinh-moi-moi-gioi

## Context

Hàng NG7 (mốc MSB 15/12), hạng T3, đi sau NG2 và NG3. Hôm nay Ops lọc được người gọi được (NG3) và xem được hồ sơ một người
(NG2), nhưng chưa có chỗ ghi ai đã được gọi, ai phụ trách, ai hẹn gọi lại, ai từ chối. Bảng phủ ca ghi «trạng thái tiếp cận:
chưa có bảng · 0».

Vòng này thêm, chỉ ở máy thu trong vòng này (Hỏi-1):
- bảng tiếp cận, có migration;
- giao người phụ trách hàng loạt;
- bảng kéo thả theo trạng thái;
- nhật ký cuộc gọi trên hồ sơ;
- cờ «không liên hệ».

Mọi thao tác ghi đều ghi `ops_audit`. Máy không gửi tin nào; người của đội gọi điện, màn chỉ ghi lại.

## Criteria

### AC-1 — Bảng tiếp cận và migration
Given DB chưa có ba bảng `party_outreach`, `party_outreach_log`, `party_do_not_contact` và view `party_contactable`,
When áp migration mới hai lần liên tiếp, rồi chạy lệnh lùi,
Then:
- lần một tạo đủ ba bảng, view và các ràng buộc: năm giá trị `stage`, bốn giá trị `outcome`, khoá ngoại tới `parties` kiểu
  `ON DELETE RESTRICT`;
- lần hai không đổi gì, không lỗi;
- ba bảng mới có 0 dòng sau migration;
- bảng có sẵn giữ nguyên nội dung (băm từng bảng) và định nghĩa (`pg_catalog`);
- `party_outreach_log` không cho UPDATE, DELETE hay TRUNCATE;
- dòng đầu tệp migration ghi «KHÔNG sync cloud», và danh sách bảng đẩy của `sync-cloud` không có ba bảng ấy;
- lệnh lùi đưa danh mục về đúng như trước migration.

### AC-2 — Giao người phụ trách hàng loạt
Given danh sách lọc của NG3 có:
- người chưa giao;
- người đã giao cho người khác;
- người có cờ «không liên hệ»;
- người dùng chung số với người có cờ;

When vai Vận hành chọn ba hàng rồi «Giao» cho một tài khoản vai ops, rồi chọn cả tập lọc và xác nhận,
Then:
- mỗi người được chọn có dòng `party_outreach` với người phụ trách mới; người chưa có dòng nhận trạng thái «Chưa liên hệ»;
- người đã có dòng giữ nguyên trạng thái;
- người có cờ và người dùng chung số với họ có nhãn «Không liên hệ», không chọn được và không nhận dòng nào;
- mỗi lần giao ghi đúng một dòng `ops_audit` `outreach.assign`, kèm số người và mảng mã người;
- danh sách người phụ trách chỉ gồm tài khoản vai ops trở lên, ghi bằng tên hiển thị, không bằng email;
- giao cả tập lọc phải qua hộp xác nhận ghi số người, và số ấy bằng số người máy chủ thật sự giao.

### AC-3 — Bảng kéo thả theo trạng thái
Given người phụ trách có thẻ ở cả năm trạng thái và một cột có 51 thẻ,
When mở bảng tiếp cận, kéo một thẻ sang cột khác, rồi dùng menu «Chuyển sang…» bằng bàn phím,
Then:
- bảng có năm cột theo thứ tự «Chưa liên hệ», «Đã gọi», «Hẹn gọi lại», «Quan tâm», «Đã tham gia»;
- lọc mặc định là «Của tôi»;
- cột 51 thẻ hiện 50 thẻ và «Xem thêm (1)»;
- kéo và menu gọi cùng một lệnh. Mỗi lần ghi một dòng nhật ký `doi_trang_thai` và một dòng `ops_audit`;
- lệnh mang `version` cũ trả 409: thẻ về trạng thái thật, có thông báo, không ghi gì;
- người có cờ không có thẻ, có dòng «N người không liên hệ». N đếm cả người dùng chung số với họ.

### AC-4 — Nhật ký cuộc gọi trên hồ sơ
Given một người đang ở quy trình mời,
When vai Vận hành ghi một cuộc gọi «nghe máy» kèm ghi chú, ngày hẹn gọi lại và trạng thái mới, rồi ghi một cuộc «không nghe»
giữ nguyên trạng thái,
Then:
- một lần «Lưu» ghi một dòng nhật ký `goi`, thêm một dòng `doi_trang_thai` chỉ khi trạng thái đổi, và đúng một dòng
  `ops_audit` `outreach.call`. Lần thứ nhất ra 2 dòng nhật ký, lần thứ hai 1;
- `party_outreach` đổi `stage`, `callback_on` (ngày theo giờ Việt Nam), `note`, và tăng `version` một lần mỗi lần lưu;
- dòng thời gian trên hồ sơ hiện các dòng ấy, mới nhất trước;
- lệnh ghi cuộc gọi mang `version` cũ (thẻ đã bị người khác đổi) trả 409, không ghi gì;
- ghi lỗi (DB ném lỗi giữa giao dịch) thì không dòng nào được ghi, và form giữ chữ đã gõ.

### AC-5 — Cờ «không liên hệ» loại người khỏi mọi danh sách xuất và khỏi nút gọi
Given:
- người A có cờ;
- người B dùng chung một số với A («số của người» là hợp bí danh `sdt` còn sống và phát biểu `sdt` chưa rút; cặp
  thường gặp trên dữ liệu thật là bí danh của A trùng số trên bài của B);
- người C không liên quan;
- người A2 mà A đã được gộp vào (`merged_into`);

When đọc `party_contactable`, bảng kéo thả, tập chọn để giao, ô «Sẵn sàng gọi» của NG3, và hồ sơ của A, B,
Then:
- A và A2 không có mặt ở đâu cả. B cũng không, theo lời Mạnh chốt ở Hỏi-3. C có mặt;
- hồ sơ của A và B không có nút gọi; thay vào đó là nhãn «Không liên hệ» kèm lý do;
- đặt cờ cần vai ops và lý do; gỡ cờ cần vai admin trở lên và lý do;
- kết quả «từ chối» chỉ lưu được cùng cờ, trong một giao dịch. Đóng hộp đặt cờ thì không ghi gì;
- đặt và gỡ đều ghi một dòng nhật ký và một dòng `ops_audit`;
- sau khi gỡ, A, A2 và B trở lại `party_contactable`.

### AC-6 — Hàng số của bảng tiếp cận
Given nhật ký có:
- cuộc gọi «nghe máy» và «không nghe» trong tuần này;
- cuộc gọi tuần trước;
- hai cuộc gọi cùng một người;
- hẹn gọi lại hôm nay;

When mở bảng tiếp cận với phiên DB đặt `TimeZone = 'UTC'` và mốc giờ truyền vào câu SQL,
Then:
- «Đã liên hệ tuần này» đếm người có ít nhất một cuộc gọi «nghe máy» từ thứ Hai 00:00 giờ Việt Nam, theo lời Mạnh chốt ở
  Hỏi-5;
- «Đã gọi tuần này» đếm người có cuộc gọi bất kỳ;
- «Hẹn gọi lại hôm nay» đếm người có `callback_on` bằng ngày hôm nay theo giờ Việt Nam;
- «Đang phụ trách» đếm người được giao mà không có cờ;
- cả bốn ô bằng phép đếm độc lập;
- cuộc gọi lúc 23:30 Chủ nhật giờ Việt Nam (16:30 UTC) thuộc tuần trước;
- ngày hẹn chọn qua form được lưu đúng ngày ấy;
- số tính bằng SQL ở máy chủ; component hiện đúng số nhận được.

### AC-7 — Mọi thao tác ghi đi cùng `ops_audit`
Given sáu thao tác ghi: giao, đổi trạng thái, ghi cuộc gọi, ghi chú, đặt cờ, gỡ cờ,
When mỗi thao tác chạy một lần, rồi chạy lại khi `ops_audit` ném lỗi,
Then:
- mỗi thao tác thành công thêm đúng một dòng `ops_audit` với:
  - `actor = user:<id>`;
  - `env` đúng nơi chạy;
  - `action` là một trong `outreach.assign`, `outreach.stage`, `outreach.call`, `outreach.note`, `outreach.dnc_set`,
    `outreach.dnc_clear`;
  - `detail` có mã người. Mã người dạng `pty_` + ULID (ràng buộc của 055), không mang số điện thoại;
- `ops_audit` ném lỗi thì thao tác không để lại dòng nào ở ba bảng (một giao dịch);
- `detail` không chứa số điện thoại, ghi chú, lý do hay email.

### AC-8 — Vai, chỗ chạy và trạng thái màn
Given sáu vai (khách, user, viewer, ops, admin, owner), máy thu có bảng, máy thu chưa áp bảng, và cloud,
When mở ba màn và gọi các lệnh ghi,
Then:
- quyền đọc bảng tiếp cận (`outreach.read`) và mọi quyền ghi khai ở `ops-access.ts`;
- khách và user bị chặn như mọi trang Ops;
- viewer không thấy bảng tiếp cận, vùng «Tiếp cận», ô chọn hay nhãn cờ; mọi lệnh ghi trả 403;
- ops ghi được trừ gỡ cờ (403); admin và owner làm được hết;
- bảng chưa áp thì màn hiện «Chưa có bảng tiếp cận» kèm lệnh áp;
- trên cloud, màn hiện «Chỉ ở máy thu» và lệnh ghi trả lời rõ «Chỉ ở máy thu», không 500;
- màn có Skeleton đúng lưới; trống có lời và hành động; mỗi vùng lỗi có «Thử lại» và không làm mất vùng khác.

### AC-9 — Không có đường gửi tin
Given toàn bộ tệp vòng này thêm hay sửa (lib, route, server action, component, migration),
When quét tĩnh mọi tệp ấy,
Then:
- không tệp nào import hay gọi các thứ sau:
  - gateway, OpenClaw, mô-đun `zalo`;
  - dịch vụ thư hay SMS;
  - `child_process`;
  - bảng của đường lệnh kéo;
- không có `fetch` với tham số không phải chuỗi tương đối viết sẵn;
- không có liên kết `sms:`, `mailto:`, `zalo.me`;
- mọi câu ghi SQL trong mọi tệp ấy chỉ nhắm ba bảng của vòng và `ops_audit`;
- không có nút, lệnh hay hàng đợi nào gửi tin, kể cả tin riêng.

### AC-10 — Quy trình thật trên bản chép DB máy thu (cross-layer)
Given bản chép DB máy thu sau NG0, NG1, NG2, NG3, đã áp migration của vòng lên DB thử,
When:
- giao cho tài khoản thử cả tập «Sẵn sàng gọi» của phường có nhiều môi giới nhất;
- ghi ba cuộc gọi: một «nghe máy», một «không nghe», một «từ chối» kèm cờ;
- kéo một thẻ;
- giao toàn tập «Sẵn sàng gọi» và chạy lại bước dựng danh bạ Người;

Then:
- số dòng `party_outreach` bằng số người của tập lọc trừ người có cờ, theo đếm độc lập viết tay;
- ô «Đã liên hệ tuần này» từ 0 lên 1;
- người bị gắn cờ, và người dùng chung số với họ, không còn trong `party_contactable`, bảng kéo thả và ô «Sẵn sàng gọi»;
- `ops_audit` có đúng một dòng cho mỗi thao tác;
- bước dựng lại danh bạ xanh, cờ và nhật ký còn gắn đúng người;
- số trên màn bằng đếm độc lập trên cùng DB lúc chụp;
- giao diện đọc được ở sáng, tối và 390 px không cuộn ngang.

## Coverage

Số đếm chỉ đọc trên DB máy thu lúc `2026-12-19T13:12:20Z`, sau NG0 (`b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c`, gộp
2026-12-06) và sau NG1, NG2, NG3 (main `c0a0d90de`); định nghĩa theo bảng NG1. Mốc 05/12 (trước NG0) giữ ở bảng đầy đủ để so.
Lệch 17 / 18 của bảng 05/12 do hai câu khác nhau; theo cột `main_area_id` của NG1 hai tập lồng đúng (31 không khu ⊂ 33 không
phường). Bảng đầy đủ: `discovery/BANG-PHU-CA.md`.

Ai đọc phía sau:
- Ops giao và gọi;
- NG6 trao danh sách qua API, đọc `party_contactable`;
- NG8 API quy trình mời, đọc và ghi ba bảng;
- Cổng Giá trị đo ô «Đã liên hệ tuần này».

| Trục | Giá trị | Phủ ở |
|---|---|---|
| Cỡ bảng tiếp cận | 7.272 người gọi được (S03 411 · S06 6.861 · S05 0); xác minh 6.858 · suy ra 414 | AC-2, AC-10 |
| Nhóm giao theo phường | 212 nhóm · trung vị 13 · p90 103 · lớn nhất 324 · 33 người không phường (31 không khu chính + 2 khu cấp thị trường) | AC-2, AC-3 (cột > 50) |
| Nhóm giao theo dự án | 351 nhóm · trung vị 2 · lớn nhất 315 · 5.626 người không dự án | AC-2 (Hỏi-2) |
| Người phụ trách | admin 4 · ops 1 · viewer 1 · user 1 | AC-2, AC-8 |
| Trạng thái | năm trạng thái × (có thẻ · cột rỗng · cột > 50) | AC-3 |
| Kết quả cuộc gọi | nghe máy · không nghe · sai số · từ chối (cùng cờ) | AC-4, AC-5, AC-6 |
| Cờ | không cờ · cờ trên người · lan qua số dùng chung (787 số S03, mỗi số một môi giới mang số trên bài + một người giữ số xác minh; 297 môi giới gọi được; 0 cặp hai môi giới) · người đã gộp · đã gỡ | AC-5 |
| Ngày giờ | trong tuần · tuần trước · biên Chủ nhật 23:30 giờ Việt Nam · hẹn hôm nay giờ Việt Nam · phiên DB UTC | AC-6 |
| Thao tác ghi | giao · đổi trạng thái · ghi cuộc gọi · ghi chú · đặt cờ · gỡ cờ × (thành công · audit lỗi · 409) | AC-3, AC-4, AC-7 |
| `ops_audit` | 11.086 dòng, `env` toàn `local`, 0 dòng `outreach.*` | AC-7, AC-10 |
| Vai | khách · user · viewer · ops · admin · owner | AC-8 |
| Chỗ chạy | máy thu có bảng · máy thu chưa áp · cloud (màn và lệnh ghi) | AC-8 |
| Đường gửi tin | không có (luật 8) | AC-9 |
| Dựng lại danh bạ | bước dựng Người chạy sau khi có cờ, nhật ký | AC-10 |
| Khổ, sắc | 1280 sáng · 1280 tối · 390 sáng | AC-10 |

Ô bỏ:
- Zalo: NG4;
- bản cloud: NG5, Hỏi-1;
- API: NG6, NG8;
- xuất tệp: không có trong vòng;
- nhắc hẹn bằng thông báo: không có đường gửi tin.

## Đường đo

- «Ô Đã liên hệ tuần này từ 0 lên số thật»: AC-6, AC-10 (E6, E11, E12). Số thật sau khi đội gọi đo ở Cổng Giá trị.
- «Người không liên hệ bị loại khỏi mọi danh sách xuất»: AC-5, AC-10 (E5, E11).
- «Mọi thao tác ghi ops_audit»: AC-7, AC-10 (E7, E11).

## Out of scope

- Bản cloud, DDL Supabase (Hỏi-1, NG5); API quy trình mời (NG8); trao danh sách qua API (NG6); trường Zalo (NG4).
- Xuất tệp CSV; kịch bản gọi và chiến dịch có kịch bản; rà pháp lý (việc vận hành).
- Nhắc hẹn gọi lại bằng thông báo, Zalo, SMS hay email.
- Gọi điện thật: việc của đội, đo ở Cổng Giá trị.

## Notes

- Không có đường nào để máy gửi tin, kể cả tin riêng (luật 8; GS nhắc 05/12).
  - Chỗ nào ở S2, S3 thấy cần chạm gateway hay gửi tin thì dừng ở hồ sơ và hỏi GS.
  - Nút gọi `tel:` là của NG2, chỉ mở trình quay số trên máy người bấm. NG7 ẩn nút ấy với người có cờ.
- Hỏi-1…Hỏi-6 trình ở Cổng Phạm vi (design doc mục «Hỏi»). Thiết kế viết theo khuyến nghị.
- Hạng T3: sau Cổng Phạm vi có Cổng 1.5 duyệt kế hoạch.
- Số migration (GS phán 05/12): hỏi LL ở S2, đúng lúc viết tệp; trước đó để `NNN`, không tự lấy số. Áp lên DB máy thu chỉ sau Cổng Bằng chứng, từ main, khi hồ sơ áp có đủ
  năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi (thử ở E1), lệnh kiểm sau.
- NG2 (#794), NG3 (#798) đã vào main và gộp vào nhánh này 19/12 (merge `032d39f23`). Bốn tệp test cũ của E15 có trên nhánh.
- Lệnh chấm chạm DB (`qtm_moi`, `qtm_ca_cu`, `qtm_that`) chạy trên DB của riêng lượt qua `db/db-thu.sh … --chay`, cùng khuôn NG2, NG3.
- Route ghi (GS phán 05/12, lối a): đặt ở `app/src/app/api/v1/ops/outreach/**`, cùng nếp các route dưới `api/v1/ops`. GS đã thêm
  thư mục ấy vào vùng của NG7 trong `hang-viec.json`. Mọi route ghi qua cổng đăng nhập ops như route cạnh nó và ghi người bấm vào
  `ops_audit`. Commit thêm route mang luôn thuật ngữ slug `outreach` trong `CONTEXT.md` (nhãn · code · slug · định nghĩa ·
  _Avoid_), để test `route-slugs` không đỏ. E10 quét thư mục route này cùng lib.
- Bảng kéo thả dùng `@reui/kanban`, thành phần miễn phí (không phải block Pro). Không cài được ở S3 thì dừng, hỏi GS; không tự vẽ.
- Chia vùng với NG5 (GS 19/12): ba tệp `app/src/lib/ops/people-loc.ts`, `app/src/components/ops/people/people-content.tsx`,
  `person-content.tsx` do NG5 sửa trước; NG7 chỉ chạm sau khi NG5 vào main. Kế hoạch (Cổng 1.5) xếp các task ấy xuống cuối,
  ghi phụ thuộc NG5. Tệp khác dưới `app/src/lib/ops/people*` cần sửa thì hỏi GS trước S3.
- Không đổi nghĩa ca cũ: `danh_ba_ops`, `ho_so_360`, `ds_moi_gioi` chạy nguyên văn (E15).
