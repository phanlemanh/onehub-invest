---
schema_version: 1
feature: Job trên máy thu hỏng thật thì kho cảnh báo riêng tư có đúng một issue, hồi thì tự đóng; lỗi riêng của bước đọc model thành WARN có đếm
slug: don-bao-dong-gia
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-21-don-bao-dong-gia-design.md
---

# Acceptance Contract: don-bao-dong-gia

## Context

Hàng VH5 «job hỏng thì báo». Trong 14 ngày (08–21/12) đồng bộ cloud đỏ 45 trên 663 lượt, có chuỗi 11 lượt liền gần 4 giờ, mà không
issue nào được mở: danh sách job được báo đang rỗng. Lượt theo lịch của S09 ngày 16/12 hỏng vì lỗi cấu hình và bị lượt chạy tay che.
Câu giao Mạnh duyệt ở Cổng Đáng 20/12 là «dọn báo động giả»; giám sát đợt đổi câu giao 21/12 sau khi đo thấy các báo động giả hàng
nêu tên hầu hết đã hết từ 15/11, còn chỗ hở là lỗi thật không tới ai. Hàng này gồm VH18.

Source input: `_acceptance/don-bao-dong-gia/opportunity.md`, hàng VH5 của `docs/plan/lo-trinh.json`, lời giám sát 21/12.

**Con số trên màn**: số issue mở từ job hỏng ở kho cảnh báo riêng tư. Trước: 0. Phát lại 08–21/12 bằng luật mới: 13. Lệnh đo:
`python3 _acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py` (Mac mini).

## Criteria

### AC-1 — Kết cục lấy từ lượt do launchd khởi
Given đầu ra `launchctl print` của một job qua hai lần đọc,
When bộ đẩy xét kết cục,
Then một lượt mới xong cho đúng một kết cục: xanh khi mã 0, đỏ khi mã khác 0 hoặc bị tín hiệu dừng; lượt đang chạy chưa có kết cục; số
lượt tụt về 0 hay `(never exited)` giữ nguyên chuỗi đỏ, còn tụt mà đã có lượt xong thì tính là một kết cục mới; nhãn không có, `launchctl` lỗi hay đầu ra lạ khuôn thì WARN «không đo được»,
không mở, không đóng, và các điều kiện khác của bộ đẩy vẫn được xét trong cùng lượt.

### AC-2 — Lượt theo lịch hỏng thì báo dù có lượt chạy tay xanh
Given S09 chạy theo lịch thoát mã 1, sau đó một lượt gõ tay ghi mã 0 vào cùng nhật ký,
When bộ đẩy chạy tiếp 7 ngày (mỗi 5 phút một lượt), có một lần máy khởi động lại ở giữa,
Then đúng một issue được mở, còn mở suốt 7 ngày (nhắc mỗi 6 giờ như VH1), và chỉ đóng sau khi một lượt do launchd khởi thoát mã 0.

### AC-3 — Ngưỡng theo từng job, đỏ chập chờn không mở
Given bảng 18 job đã bật với ngưỡng và mã không tính ở design doc mục 3,
When mỗi job có chuỗi đỏ ngắn hơn ngưỡng một lượt rồi xanh, và chuỗi đỏ đúng bằng ngưỡng,
Then chuỗi ngắn hơn không mở issue, chuỗi bằng ngưỡng mở đúng một; mã không tính (thu-so-s06 mã 2, s16-thuoc-tinh mã 40) không làm đỏ,
không làm hồi, và để một dòng «trạng thái đã biết» trong nhật ký tại máy; job hồi thì issue tự đóng, đỏ lại thì mở issue mới.

### AC-4 — Bật theo danh sách có tên, job báo động giả đứng ngoài
Given 23 nhãn `com.oneinvest.*` đang có trên máy thu (danh sách chụp 21/12),
When đối chiếu với hai bảng bật và chưa bật,
Then mỗi nhãn nằm ở đúng một bảng; năm nhãn chưa bật mang lý do trong mã và không bao giờ mở issue job hỏng, kể cả khi đỏ 20 lượt liền;
nhãn lạ ngoài hai bảng cho một dòng WARN nêu tên nhãn trong nhật ký tại máy.

### AC-5 — Deadlock báo ngay lần đầu
Given lượt của cloud-sync, s03-nap-15phut hoặc zalo-import thoát khác 0 và phần nhật ký của lượt đó có `deadlock detected`,
When chuỗi đỏ mới dài một lượt,
Then issue được mở ngay với tín hiệu `DEADLOCK`; lượt thoát 0 có deadlock đã tự thử lại, và deadlock nằm ở lượt trước đó, thì không mở.

### AC-6 — Lỗi riêng của bước đọc model là WARN có đếm
Given lượt đỏ mà bước hỏng duy nhất là `doc-gop-hang-ngay`, `mau-soat-cuon-chieu` hoặc `enrich-run`, có dấu lỗi model và không có dấu lỗi DB,
When bộ đẩy xét lượt đó,
Then không mở issue cho job, issue đang mở của job được đóng như sau một lượt xanh, và một dòng WARN nêu bước, số lần hỏng liền, giờ bắt
đầu; lần hỏng đầu và lần hỏng gần nhất cách nhau từ 20 giờ thì mở đúng một issue cho bước ấy (một lần hỏng lẻ không bao giờ mở), đóng khi
bước chạy xanh; còn khi có thêm bước khác hỏng, có dấu DB hay deadlock, hết tiền, thiếu khoá, hoặc không đọc được
nhật ký, thì lượt ấy là lỗi thật và tính vào ngưỡng như AC-3.

### AC-7 — Thước «Đồng bộ cloud» đỏ thì cùng một issue
Given thước «Đồng bộ cloud» của HT27 đỏ, một mình hoặc cùng lúc với chuỗi lượt launchd đỏ của cloud-sync,
When bộ đẩy chạy nhiều lượt liền,
Then kho cảnh báo có đúng một issue `job-fail:cloud-sync`, chỉ đóng khi cả hai cùng hết đỏ; thước xanh hay «không đo được» không mở; lệnh
thước lỗi, quá giờ hay in khuôn lạ thì WARN và giữ nguyên issue đang mở; bộ đẩy không làm lệnh thước gửi webhook; lượt chỉ hỏng bước model không làm thước đỏ.

### AC-8 — Nội dung issue đủ để biết job nào, không lộ tên nguồn
Given việc mở, nhắc, đóng của cả 18 job và ba bước model,
When soạn và soát nội dung,
Then tiêu đề nêu tên job, thân nêu mã thoát, số lượt đỏ liền, giờ đỏ đầu; mọi dòng khớp khuôn đóng; không có tên nguồn thật, tên miền,
email, đường dẫn hay chữ nhật ký; khoá qua được bộ đọc gói tin của workflow đang cài ở kho cảnh báo mà không cần cài lại.

### AC-9 — Phát lại 14 ngày ra đúng số đã khai
Given chuỗi lượt 08–21/12 trích từ nhật ký mà launchd ghi cho từng job (job, giờ, mã, có deadlock hay không; lượt gõ tay in ra màn của
người gõ, không vào các tệp này),
When chạy qua đúng mã của bộ đẩy với đồng hồ giả, có và không có thước «Đồng bộ cloud»,
Then cả hai cách đều mở 13 issue: cloud-sync 8, s03-nap-15phut 2, s03-nap-dem 1, s09-danh-ba 1, thu-so-s06 1, các job còn lại 0; mọi issue trừ
S09 đều tự đóng trong cửa sổ.

### AC-10 — Chạy khô trên máy thu và không đổi điều kiện cũ
Given máy thu thật và trạng thái chép ra thư mục tạm,
When chạy một lượt khô bằng `launchctl` thật và chạy lại bộ test của VH1,
Then lượt khô đọc được kết cục cả 18 job, xong dưới 30 giây, không gửi gói nào, không đổi tệp trạng thái thật; mọi ca test cũ của
`scripts/canh-bao-day.test.mjs` xanh mà không sửa ca nào.

## Coverage

Bảng phủ ca, số đếm từ nhật ký thật 08–21/12 (`docs/research/job-hong-thi-bao-2112.md`). Đọc đầu ra phía sau: Mạnh và phiên giám sát qua
issue ở kho cảnh báo; hàng VH7 đọc issue `DEADLOCK` làm điều kiện mở lại.

- Trục kết cục lượt: xanh | đỏ một lượt rồi hồi (cloud-sync 15 chuỗi) [AC-3] | đỏ tới ngưỡng (cloud-sync 7 chuỗi) [AC-3] | đỏ vì deadlock (3 lượt) [AC-5] | mã không tính (thu-so-s06 mã 2, s16 mã 40) [AC-3] | bị tín hiệu dừng (0 lượt thấy) [AC-1] | đang chạy [AC-1] | chưa chạy từ lúc khởi động (S09, S16 hôm nay) [AC-1, AC-2] [thước CE: đầu ra launchctl thật của 23 nhãn, 21/12]
- Trục nhịp job: mỗi phút tới 15 phút (4 job) | theo giờ, ngày, tuần (14 job) | thường trực (1, không bật) [AC-3, AC-4] [thước CE: 23 nhãn trong launchctl list]
- Trục nguyên nhân đỏ: hạ tầng cloud hay DB [AC-3] | cấu hình (S09) [AC-2] | deadlock [AC-5] | chỉ model (0 trong 14 ngày, 110 lượt mẫu soát trong 11–15/11) [AC-6] | model lẫn DB (đêm 16/12) [AC-6] | chờ khoá chung (job nạp S05 33/52) [AC-4, không bật]
- Trục tín hiệu: launchd [AC-1] | thước HT27 [AC-7] | nhật ký của lượt [AC-5, AC-6] | tín hiệu vắng hay lạ khuôn [AC-1, AC-7]
- Trục vòng đời issue: mở | nhắc | đóng | mở lại | mất trạng thái [AC-2, AC-3; phần chung đã có ở VH1 AC-2, AC-3]
- Ô bỏ: job treo không thoát, trừ cloud-sync (thước HT27 đỏ khi một lượt quá 60 phút chưa xong, nên issue được mở theo AC-7; Mạnh duyệt ở Cổng 1.5, 22/12); chạy xong mà 0 dòng (BT6); nguồn ngừng theo lời Mạnh (HT11).

## Đường đo

- Phát lại nhật ký thật ra đúng số issue, 0 báo động giả · `phat-lai-14-ngay.py` và bộ test chạy trên chuỗi trích · AC-9
- Lỗi bước model không làm phiền, lặp thì vẫn tới người · dòng WARN có đếm trong `canh-bao-day.log` · AC-6
- Sau khi bật: số issue thật mỗi tuần so với mức gần 1 mỗi ngày · đếm issue nhãn `canh-bao` ở kho cảnh báo · đã có sẵn: VH1

## Out of scope

- Ba vế của ngưỡng cũ ở Cổng Đáng (sổ quyết định): job thoát 0 khi chỉ model hỏng; S10/S11 hiện «chưa thu»; S01 hiện «tạm dừng».
- Sửa `cloud-sync.sh`, `zalo-import-daily.sh`, plist, hay khởi động lại dịch vụ nào.
- «Chạy xong mà 0 dòng» (BT6); S07 và sổ nguồn (HT11); khoá nạp chung của job nạp S05 (làn thu).
- Sửa gốc các lỗi được báo: 504 của cloud, DB sập, deadlock (VH7 mở lại khi có issue).
- Gộp nhiều job đỏ vì cùng một sự cố DB thành một issue: 14 ngày qua chỉ thêm khoảng 3 issue.

## Notes

- Bật ngay khi gộp: bộ đẩy chạy từ checkout chính mỗi 5 phút. Không migration, không ghi DB.
- Phần AC-7 viết sau khi HT27 (PR 817) vào `main`.
- Hồ sơ áp (nộp ở Cổng Bằng chứng): lệnh áp là kéo `main` ở checkout chính · số chạy khô từ AC-10 · sao lưu `state/canh-bao-day.json` · lùi
  bằng PR đảo · kiểm sau bằng một lượt `--thu` và số issue nhãn `canh-bao`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - AC-1: launchd đặt lại bộ đếm rồi job chạy tới đúng số lượt cũ trước lần đọc kế thì lượt ấy bị bỏ qua; job hỏng không ai được báo tới lượt sau, job hồi thì issue còn mở.
  - Ngoài-1: nhật ký 08–21/12 trên máy thu bị xoay hay cắt thì bộ test chung có thể đỏ dù không ai đổi mã.
  - Ngoài-2: đổi chữ nhật ký của job đồng bộ cloud hay job nạp S03 có thể làm nhận sai lỗi khoá dữ liệu và lỗi model mà không bước kiểm nào báo.
  - Ngoài-3: nhật ký bộ đẩy vẫn in «job chưa bật cảnh báo» cho job đã bật; cảnh báo vẫn tới người.
  - Ngoài-4: lời nhắc mất mã thoát, số lượt đỏ hay giờ đỏ đầu thì bộ test chưa phát hiện.
  - Ngoài-5: phần đóng issue sau khi mất tệp trạng thái chưa có phép đo riêng; hỏng thì issue treo, phải đóng tay.
