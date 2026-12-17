---
schema_version: 1
feature: Bộ thu S08, S10, S16 in đúng một dòng chuẩn AUTH FAIL [S0x] <ISO> ra stderr khi xác thực hỏng, để bộ đẩy VH1 mở issue ngay thay vì chờ SLO độ tươi
slug: dong-chuan-auth-fail
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-08
design_doc: docs/superpowers/specs/2026-12-05-dong-chuan-auth-fail-design.md
---

# Acceptance Contract: dong-chuan-auth-fail

## Context

Hàng VHZ4 (mốc MSV1-sau). S02 đã in `AUTH FAIL [S02] <ISO>` và VH1 đã đọc dòng ấy. Ba nguồn khác cần đăng nhập (S08 token tệp,
S10 phiên trình duyệt, S16 cookie phiên) khi hỏng xác thực không in dòng chuẩn nào, nên hỏng sẽ im tới khi SLO báo cũ. Vòng này
thêm một hàm chung trong collector và gọi ở ba chỗ hỏng. Bộ đọc VH1 không đổi. Mã bộ thu là làn ZCode (ZK), giao qua LL sau
Cổng Phạm vi; probe xuyên lớp là của P3.

## Criteria

### AC-1 — Hàm chung in đúng khuôn
Given `collector/src/core/auth-fail.ts` với đồng hồ giả,
When gọi `dongAuthFail` và `ghiAuthFail` với mã `S08`, `S10`, `S16`, và với mã sai dạng (`S8`, `s08`, `S080`, chuỗi rỗng),
Then mã đúng cho ra đúng chuỗi `AUTH FAIL [<mã>] <ISO UTC có Z>` khớp `KHUON_AUTH_FAIL` của VH1, `ghiAuthFail` ghi đúng một dòng
kết thúc bằng xuống dòng ra stderr và không ra stdout; mã sai dạng thì ném và không ghi gì.

### AC-2 — S08 báo đúng ca hỏng xác thực, im ở ca khác
Given bộ thu S08 với `fetch` giả và tệp token giả,
When chạy từng ca của bảng: tệp token vắng; `access_token` rỗng; HTTP 401 ở danh mục, ở quỹ căn (hai dự án cùng 401), ở chi
tiết (hai dự án cùng 401); envelope `code` 401, 0, -1 ở lời gọi đầu; envelope `code ≠ 1` sau khi đã nhận một trang dữ liệu; HTTP
403; HTTP 429; lỗi mạng; lượt thành công,
Then chín ca đầu mỗi ca ghi đúng một dòng `AUTH FAIL [S08]` (kể cả ca nhiều dự án cùng hỏng), bốn ca sau ghi không dòng nào; mỗi
nhánh giữ hành vi cũ (ném, hay nuốt lỗi chi tiết dự án rồi thu tiếp). (Ca envelope giữa lượt theo khuyến nghị Hỏi-1 A; Mạnh chọn B thì ca này đổi thành không dòng nào.)

### AC-3 — S10, S16 báo khi mất phiên, im khi bị chặn
Given bộ thu S10 và S16 với bộ chạy trình duyệt giả thoát mã chỉ định,
When bộ chạy giả thoát 4, 5, 6 (chỉ S10), 1 và 0,
Then thoát 4 ghi đúng một dòng `AUTH FAIL [S10]` hoặc `AUTH FAIL [S16]` và vẫn ném lỗi mang cờ `MAT_PHIEN`; các mã khác không ghi
dòng nào và giữ lỗi cũ (`CHAN-…`, `CAPTCHA`, `LOI`).

### AC-4 — Qua CLI thật: đúng một dòng mỗi lượt, mã thoát không đổi (cross-layer)
Given `collector/dist/cli.js collect` dựng từ nhánh, chạy với nguồn giả của AC-2 và AC-3,
When chạy một lượt hỏng xác thực cho mỗi nguồn và một lượt bị chặn cho S10, S16,
Then stderr của lượt hỏng có đúng một dòng khớp `KHUON_AUTH_FAIL` mang đúng mã nguồn; lượt bị chặn có dòng `CHAN-` và không có
dòng AUTH FAIL; mã thoát CLI đúng bảng của hồ sơ `lich-nguon-kho` (S10, S16: mất phiên 40, chặn 45; S08: 1).

### AC-5 — Không lộ định danh hay bí mật
Given token giả, cookie giả, mã tài khoản giả và gốc nguồn giả mang chuỗi canh riêng,
When chạy mọi ca hỏng của AC-2, AC-3 qua CLI thật,
Then không chuỗi canh nào có trong dòng AUTH FAIL, và không chuỗi canh token, cookie nào có trong toàn bộ stdout, stderr của lượt.
Đối chứng dương: một bản hàm in kèm token làm ca này đỏ, thông điệp gọi tên chuỗi canh.

### AC-6 — Bộ đẩy VH1 đọc được dòng thật (cross-layer)
Given stdout, stderr thật của CLI ở AC-4 ghi vào ba tệp log job giả, và một tệp log job chỉ có lượt bị chặn,
When bộ đọc thật của VH1 (`docTinHieu` của `scripts/lib/canh-bao/doc-nguon.mjs`, `xet` của `scripts/lib/canh-bao/dieu-kien.mjs`)
đọc các tệp ấy với giờ máy giả ngay sau lượt,
Then tập khoá `auth-fail-*` mở ra đúng bằng `{auth-fail-S08, auth-fail-S10, auth-fail-S16}`; tệp chỉ có lượt bị chặn không mở
khoá nào; cùng tệp đọc lúc 27 giờ sau thì không còn khoá nào (đúng ngưỡng 26 giờ của VH1).

### AC-7 — Log job của S08, S10 tới được bộ đọc trên máy thu
Given plist thật của máy thu (`pipeline/cron/` và `~/Library/LaunchAgents/`),
When chạy `timLogJob` của VH1,
Then danh sách log job có đúng `StandardErrorPath` của job `com.oneinvest.s08-danh-muc` và `com.oneinvest.s10-bang-hang`.

## Coverage

- Trục A — nguồn có đăng nhập: S08 · S10 · S16 (AC-2, AC-3, AC-4, AC-6); S02 đã đạt ở mức mã, ngoài vòng. [thước CE: bảng xác
  thực trong ô cơ hội, đo 04/12 trên mã bộ thu]
- Trục B — kiểu hỏng, hai nhóm: hỏng xác thực (thiếu hay rỗng token · 401 · envelope lỗi đầu lượt · mất phiên thoát 4) và không
  phải xác thực (envelope lỗi giữa lượt · bị chặn 403/429 · CAPTCHA · lỗi mạng hay khác · lượt lành) (AC-2, AC-3). [thước CE: nhánh lỗi có sẵn trong ba bộ thu + bảng mã thoát của `lich-nguon-kho`]
- Trục C — đường đọc: dòng ra stderr → log job (plist) → bộ đọc VH1 → khoá issue (AC-1, AC-4, AC-6, AC-7). [thước CE: `doc-nguon.mjs`
  đọc `StandardErrorPath`]
- Cắt ngang: đúng một dòng mỗi lượt (AC-2–AC-4) · không lộ token, cookie, mã tài khoản, tên nguồn thật (AC-5) · mã thoát CLI không
  đổi (AC-4).
- Chuẩn ngành: cảnh báo dựa trên log khớp một dòng chuẩn có khoá máy đọc (Grafana Loki ruler, Datadog log monitor); OWASP Logging
  Cheat Sheet: không ghi token, mã phiên, mật khẩu vào log (AC-5).
- Để sau: đo chữ ký lỗi thật của S08 ở lần token hết hạn đầu tiên; S16 báo thật khi ZV cài plist; giữ issue mở tới lượt lành kế
  cho job tuần (việc của VH1).
- Không bao giờ: dòng AUTH FAIL mang token, cookie hay định danh tài khoản; tự đăng nhập lại.

## Đường đo

| Ngưỡng ô cơ hội | Số từ đâu | AC bảo đảm |
|---|---|---|
| SỐNG: S08, S10, S16 với ca giả hỏng xác thực in đúng 1 dòng `AUTH FAIL [S0x] <ISO>` vào log job | E2, E3 đếm dòng từng ca; E4 đếm trên stderr CLI thật | AC-2, AC-3, AC-4 |
| SỐNG: bộ đọc VH1 mở đúng 1 issue mỗi mã | E4 tập khoá `auth-fail-*` từ bộ đọc thật (một khoá là một issue theo VH1 đã ký) | AC-6 |
| SỐNG: dòng không mang tên tài khoản, cookie, token | E5 chuỗi canh | AC-5 |
| SỐNG: bị chặn 403/429 ra dòng khác, không lẫn | E3, E4: lượt chặn có `CHAN-`, 0 dòng AUTH FAIL | AC-3, AC-4 |
| CHẾT: hết 20/12 mà một trong ba nguồn còn im | cùng E2–E4 | AC-2–AC-4 |

## Out of scope

- OOS-1: S02 — giữ `nemAuthFail` hiện có, không đổi sang hàm chung (hồ sơ S02 đã ký).
- OOS-2: Bộ đẩy VH1 — không đổi khuôn đọc, ngưỡng 26 giờ hay cách đóng issue; job tuần có issue tự đóng sau 26 giờ là giới hạn đã
  biết.
- OOS-3: Cài plist cho S16, đăng nhập lại bất kỳ nguồn nào, gọi thử nguồn thật để đo chữ ký lỗi.
- OOS-4: S03 (gateway, VHZ2, VHZ3), S05 (bộ thu chưa lên main), token quản trị cloud, nguồn không đăng nhập (S01, S06, S07, S09).

## Notes

- Đường cắm thử ZK phải giữ (eval dựa vào): `S08_TOKEN_FILE`, `S08_API_BASE`, `S08_EP_UNITS`, `S08_EP_CATALOG`, `S08_EP_DETAIL`,
  `S08_PROJECTS`, `S10_EGO_CMD`, `S10_BANG_HANG_BASE`, `S16_EGO_CMD`, `S16_BASE`, `S16_COOKIE_NAME`, `S16_THU_MUC` — mọi biến đã có
  trong mã hôm nay. Đầu ra bộ chạy trình duyệt trong không chuyển tiếp ra CLI (giữ như hôm nay).
- Mã collector (`collector/src/core/auth-fail.ts`, ba bộ thu, test trong `collector/src/test/`) do ZK viết theo hợp đồng này,
  giao qua LL. Probe `_acceptance/dong-chuan-auth-fail/probes/` do P3 viết.
- E6 đọc plist thật nên chỉ chạy trên Mac mini (máy thu); chỉ đọc tệp, không DB.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-1: Khi S08 trả phản hồi hợp lệ (code=1) nhưng thiếu dữ liệu, bộ thu vẫn in AUTH FAIL, nên có thể mở cảnh báo đăng nhập thừa dù phiên còn tốt.
  - Ngoài-2: Một dự án S08 không có chi tiết có thể làm mở cảnh báo đăng nhập sai dù lượt thu vẫn chạy xong (cùng gốc với Ngoài-1).
  - Ngoài-3: Ca kiểm «hai dự án đều 401» không chạm tới dự án thứ hai, nên chưa tự chứng minh chống báo lặp; việc chống báo lặp chỉ được đo gián tiếp ở ca khác.
  - Ngoài-4: E6 chỉ xác nhận khai báo đường log lỗi trong plist của job, chưa xác nhận job đang chạy thật ghi dòng AUTH FAIL vào đó.
