# Sửa main đỏ ci-test sau PB16 và PB18 — thiết kế (06/12)

Hồ sơ: `_acceptance/ci-main-do-sau-pb16-pb18/`. Hạng T2, máy đi trước; GS giao sửa gấp và duyệt lối hồ sơ ngày 06/12.

## Vấn đề

Run 47625724408 của `ci-test` trên main @7180644e đỏ ở hai job:

- **app** (từ PB16, #709): `app/tests/khach-api-ops.test.tsx` ném lỗi ở mức tệp khi `DATABASE_URL` không trỏ DB
  `oneinvest_suite_*`. CI không đặt biến này nên cả tệp đỏ.
- **scripts** (từ PB18, #718): bộ soát tên nguồn của PB5 (`scripts/data-api-ten-nguon.mjs`) bắt tám cụm mã S03 trong
  `data-api/`: ba chú thích (CLAUDE.md, contract/listing.ts, lib/lien-he.ts) và năm chuỗi trong test AC-5 của PB18. Chữ
  bị bắt là tên nền tảng của S03, dùng theo nghĩa «tài khoản nhắn tin của người bán» và trong tên cột cấm mà test cấy vào.

## Cách sửa

- **PB16:** theo mẫu chung của `app/tests` (vd `s03-len-cong.test.tsx`): `DATABASE_URL` rỗng thì
  `SKIP = "cần DATABASE_URL trỏ DB thử"`; bảy ca nhận `{ skip: SKIP }`, hook before và after trả sớm. Có `DATABASE_URL` mà
  không khớp `oneinvest_suite_` thì vẫn ném «PB16 từ chối chạy» như cũ, nên rào chống chạy nhầm DB chung không đổi.
- **PB18 (GS phán lối a):** chú thích viết «mã tài khoản nhắn tin». Test AC-5 rút tên cột cấm thứ ba lúc chạy, bằng
  `fold(realName)` của S03 qua `scripts/lib/tier-a-source-names.mjs` (đọc `db/migrations`, nằm ngoài `data-api/`); kết quả
  phải là định danh hợp lệ, không thì ném. Nhãn lỗi ghi `uid-S03`, nên thông điệp đỏ không in tên thật. Hành vi của
  data-api, bộ soát PB5 và chiều đỏ AC-5 không đổi.

Hai lối bị loại: thêm vào `DINH_DANH_BIET` (danh sách đó chỉ nhận định danh lược đồ, đây là chú thích và chuỗi) và bỏ
qua PB5 trên CI (nới chiều đỏ).

## Đo

- E1: năm job `ci-test` bằng lượt GitHub Actions khớp cây HEAD, hai chiều với lượt main 47625724408 (sửa 06/12 theo phán
  GS: `ci-test-local` trên M5 lệch runner ở awk, 43 ca job scripts đỏ có từ #696).
- E8 (AC-3, GS nới phạm vi 06/12): `tsc` của app trên bản chép chỉ có `app/node_modules` như bản build Vercel — xanh ở
  HEAD, đỏ TS2307 trỏ `data-api/src` với tệp test PB16 của main 7180644e.
- E2/E4: probe `hai-chieu.mjs`, sáu ô cùng tệp, không chạm DB: PB16 bản sửa bỏ qua có lý do, DB lạ vẫn từ chối, bản main
  đỏ; PB5 hiện tại sạch, bốn tệp bản main ra đúng 8 cụm S03, cấy lại tên vào một chú thích ra đúng 1 cụm.
- E3: bảy ca PB16 vẫn chạy xanh trên cụm có 141 (`bay-ca.mjs`).
- E5: test của bộ soát PB5.
- E6, E7: test PB18 trên DB thử (AC-5 xanh với tên cột rút lúc chạy) và probe phá của PB18 (đọc `to_jsonb`, bỏ điều kiện
  nguồn → AC-5 đỏ «PB18 lộ trường cấm»).

Không có giao diện: hồ sơ bỏ đặc tả UX, ui-observed và đường đo (không có ô cơ hội).
