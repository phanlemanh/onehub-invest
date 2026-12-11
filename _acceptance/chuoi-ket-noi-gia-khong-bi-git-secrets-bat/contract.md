---
schema_version: 1
feature: Cây main không còn 13 dòng địa chỉ DB giả bị bộ quét khoá của M5 bắt nhầm; mọi ca test dùng chúng vẫn bắt lỗi như cũ, và CI đỏ khi dòng loại này quay lại
slug: chuoi-ket-noi-gia-khong-bi-git-secrets-bat
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: docs/superpowers/specs/2026-12-03-chuoi-ket-noi-gia-design.md
---

# Acceptance Contract: chuoi-ket-noi-gia-khong-bi-git-secrets-bat

## Context

Gộp HT50 và HT57. Hook của M5 chặn đẩy vì 13 dòng địa chỉ DB giả ở 9 tệp trên main. Cổng Đáng HT57: Mạnh «Theo khuyến nghị»
30/11 22:13Z, lúc đó hàng chỉ có 1 dòng; HT50 không thấy lời Cổng Đáng trong hàng (giám sát cấp 29/11). Phạm vi nay rộng hơn lời ấy:
13 dòng. Hàng nền, miễn số trên màn.

## Criteria

### AC-1 — Đủ 13 dòng được dọn
Given danh sách 13 dòng của lượt quét M5 trên main 798a7c734,
When chạy luật bắt chuỗi có tài khoản viết thẳng trên cây gốc rồi trên cây sau sửa,
Then cây gốc ra đúng 13 dòng ấy (tệp và số dòng khớp, thừa hay thiếu đều đỏ), cây sau sửa ra 0.

### AC-2 — Ca test thuần giữ sức kiểm
Given các ca của `canh-bao-day`, `nhan-bai-s03`, `thuoc-dang-den-invest` dùng địa chỉ giả mới,
When chạy xanh với `pg` nạp được thật, rồi bỏ từng chốt (bắt lỗi đọc DB, rào DB thử, dùng DATABASE_URL, thoát 2 ở nhánh lỗi nối),
Then tập ca đỏ của mỗi lần bỏ chốt bằng tập viết sẵn; lỗi nối là ECONNREFUSED tới đúng cổng của địa chỉ, không phải lỗi thiếu `pg`.

### AC-3 — Ca mật khẩu lộ giữ sức kiểm
Given lỗi nối giả chứa mật khẩu, địa chỉ được ghép lúc chạy,
When chạy ca, rồi chạy lại với bộ ẩn mật khẩu bị gỡ,
Then lần đầu xanh; lần sau đỏ ở phép kiểm dấu `***`, và khi bỏ riêng phép kiểm ấy trong bản thử thì đỏ với «mật khẩu lộ ra đầu ra»; địa chỉ ghép lúc chạy có cùng giá trị với địa chỉ cũ.

### AC-4 — Bảng rào DB thử của tin rao giữ nguyên
Given bảng 5 ô của ca TRMA-AC-5, hai ô được ghép lúc chạy,
When so 5 giá trị và 5 kết quả lúc chạy với bảng đọc từ git ở cây gốc 798a7c734,
Then bằng nhau từng ô, ca xanh; thay rào bằng bản luôn cho qua thì đỏ.

### AC-5 — Hai probe giữ nguyên phép đo
Given `bo-nap-nhan.mjs` và `kiem-kho.mjs` dùng địa chỉ không có tài khoản,
When chạy lại eval của hai hồ sơ đã ký,
Then mọi eval máy của hai hồ sơ đạt tại sha nhánh (dòng ghim trong sổ chạy); địa chỉ giả vẫn là cổng chết, không nối cloud. `kiem-kho` có đọc DB
máy thu như trước, nên chỉ chạy khi giữ khoá s4.

### AC-6 — Quét M5 sạch
Given nhánh sau sửa,
When phiên M5 chạy `git secrets --scan` trên đúng sha của nhánh,
Then cả cây 0 dòng bị bắt; đối chứng cùng lệnh trên 798a7c734 ra đúng 13 dòng; sổ ghi hai sha, giờ, ai chạy, hai mã thoát, chỉ tên tệp và số dòng.

### AC-7 — Rào trong CI
Given ca test `chuoi-ket-noi-gia` nằm trong bộ `scripts` mà CI đã chạy (Hỏi-1 A),
When đưa lại từng dòng trong 13 dòng gốc vào một thư mục thử, và khi cây hiện tại sạch,
Then mỗi dòng làm ca đỏ và báo tệp, số dòng, KHÔNG in địa chỉ; cây hiện tại xanh; ca không có danh sách tệp được bỏ qua.

## Coverage

- Trục A — loại chỗ: probe [AC-1, AC-5] · test thuần [AC-2] · test có DB [AC-3] · test app [AC-4] · tài liệu kế hoạch [AC-1]
- Trục B — cách sửa: bỏ tài khoản [AC-2, AC-5] · ghép lúc chạy [AC-3, AC-4] · viết lại chữ [AC-1]
- Trục C — chiều đỏ: bỏ chốt của từng ca [AC-2, AC-3, AC-4] · dòng cũ quay lại [AC-7]
- Trục D — bộ quét: luật ở đây [AC-1, AC-7] · mẫu thật của M5 [AC-6]
- Ai đọc phía sau: hook đẩy của M5 [AC-6] · CI của kho [AC-7] · hai hồ sơ đã ký [AC-5]
- Số trong ô đếm từ cây git, không từ DB: 13 dòng, 9 tệp. Ô «dòng trông như khoá thật»: 0, đã đọc từng dòng.

## Đường đo

- «Bộ quét M5 sạch ở 9 tệp»: lượt quét M5 ← AC-6.
- «Gỡ bộ ẩn thì ca mật khẩu vẫn đỏ» (HT50): ← AC-3.
- «Eval của hồ sơ che tên nguồn chạy lại vẫn đạt» (HT57): ← AC-5.

## Out of scope

- Lịch sử git: không viết lại. Commit cũ trên nhánh M5 vẫn có thể bị chặn; cách xử là việc riêng của Mạnh.
  Dọn xong thì nhánh PB13 (7dd8e03ae) chưa chắc đẩy được, vì hook quét cả cây của chính commit ấy.
- Hook, mẫu quét và danh sách cho phép của M5: không sửa.
- Các dòng khác có tài khoản giả mà M5 không báo (biến ở mật khẩu hoặc cổng, máy `localhost`): không sửa.
- Các chuỗi kết nối của loại DB khác (mysql, redis…): không có dòng nào bị M5 báo.

## Notes

- Hồ sơ đã ký bị kéo vào diff: `lich-nguon-kho` (ghim 9,6 phút) và `sync-cloud-che-ten-nguon-moi-cot` (ghim 104,4 phút); không hồ sơ thứ ba khi đo bằng commit thử
  với `--base origin/main`. Bốn hồ sơ khác khai các tệp test này trong `paths`, không bị lưới báo trong diff nhưng có thể báo cũ ở lượt ghim cả loạt:
  `canh-bao-day-toi-nguoi`, `ro-quang-cao-ngoai-so-tin`, `sync-cloud-swap-vuot-tran-cong-mgmt`, `tin-rao-doi-chieu-mot-anh-chup`. Đo lại trên sha cuối.
- Gộp sau khi CG22 được ký. Đo lại danh sách 13 dòng sau khi gộp main mới nhất.
- Luật bắt (E1, E7), nguyên văn: chuỗi `postgres://` hay `postgresql://` + tài khoản viết thẳng + `@` + máy viết thẳng khác `localhost`.
  Bỏ qua khi phần tài khoản có biến đơn `${TÊN}` (vẫn bắt `${a.b.c}`), hoặc cổng bắt đầu bằng biến. Bắt cả dòng chỉ có tên tài khoản.
- Không có gì áp lên DB máy thu: hàng không có lệnh áp, sao lưu hay lùi.
- Năm dòng sửa thêm ngoài 13 dòng (vào main sau 798a7c734, cùng loại, CKNG-1 bắt; bỏ tài khoản như AC-2, không đổi điều ca kiểm):
  `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:198`, `:201`, `pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs:102`,
  `pipeline/tests/toa-quy-uoc-nhom.test.mjs:149`, `scripts/ui-capture-rao-db.test.mjs:13`. Giữ vì bỏ đi thì E1/E7 (CKNG-1) đỏ.
- Tám dòng sửa thêm sau khi gộp main 0665f8d27 (cùng loại, đều trỏ cổng chết 127.0.0.1:1 hay :9; bỏ tài khoản như AC-2, không đổi
  điều ca kiểm): `data-api/scripts/kiem-vercel-build.mjs:118`, `data-api/test/han-muc.test.ts:245`,
  `data-api/test/khoa-khach.test.ts:336`, `pipeline/scripts/anh-cong-khai.itest.mjs:545`, `pipeline/scripts/thu-so-s06.test.mjs:13`,
  `pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs:116`, `scripts/canh-bao-day/cai.test.mjs:869`,
  `scripts/canh-bao-day/kho-nhan.test.mjs:30`.
