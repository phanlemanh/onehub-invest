---
schema_version: 1
feature: Ba lịch thu có tệp bọc ngoài kho có bản trong kho, in giờ từng bước và vào sổ lượt chạy; lịch S09, S10 thu xong thì tự nạp
slug: lich-thu-ngoai-kho-vao-kho-va-so
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: verified
veto_state: mo
veto_opened_at: 2026-12-26T00:42:23Z
approved_by:
approved_at:
---

# Acceptance Contract: lich-thu-ngoai-kho-vao-kho-va-so

## Context

Ba lịch thu chạy từ tệp bọc ở `~/.config/onehub/`, ngoài kho: S06 thu số (ba lượt mỗi ngày), S09 danh bạ (thứ Tư 09:10), S10 bảng hàng (thứ
Hai 09:10). Tệp của S06 đã chỉ còn gọi bản trong kho; tệp của S09, S10 thì không ai soát được. Cả ba không in giờ từng bước, nên sổ lượt chạy phủ 11 trên 24 lịch và trang Thu thập ghi «Chưa
đo tác vụ nào của S09, S10». Hai lịch S09, S10 lại chỉ thu mà không nạp: sau mỗi lượt tuần phải có người gõ tay lệnh nạp; bản S09
ngày 23/12 đã nằm chờ như vậy.

Vòng này đưa tệp bọc của S09, S10 vào `scripts/`, để cả ba in một dòng `JOB STEP` cho mỗi bước, khai ba lịch vào sổ và vào trang Thu thập, và thêm bước nạp cho
S09, S10. Số đổi: lịch có sổ từ 11 lên 14 trên 24; hàng «Chưa đo» trên trang Thu thập của máy thu từ 13 còn 10.

Khi ráp phần của làn ZCode với bộ nạp thật thì lộ một lỗi: lịch launchd, tệp cấu hình và tệp bọc đều không đặt `DATABASE_URL`, mà bộ nạp S09
thiếu biến này thì thoát 2. Để nguyên thì mọi lượt S09 hằng tuần thu xong rồi hỏng ở bước nạp. Vòng này đặt giá trị mặc định ngay trước bước
nạp, theo mẫu `scripts/s08-danh-muc/s08-weekly.sh`; bước thu không đổi môi trường.

Lượt phản biện lộ thêm hai điều. Rào «lượt trước còn chạy» của tệp bọc S09, S10 chưa bao giờ hoạt động (mẫu tìm mở đầu bằng `--` nên lệnh tìm
báo sai tham số); khoá trong bộ thu mới là thứ chặn hai lượt chồng nhau, nên vòng này bỏ rào ấy. Và bộ thu của cả hai nguồn có thể thoát 0 với
một bản không có gì để dùng; khi còn gõ tay thì người thấy, tự nạp thì không ai thấy, nên bước nạp phải từ chối bản rỗng.

Source input: hàng ZC37 của `docs/plan/lo-trinh.json`; lời giao `claudedp-2512-7`. Ba tệp bọc và bộ thử đi kèm do phiên zk (làn ZCode) viết,
commit `c2788acae`; phần sổ, phần Ops và sửa lỗi ráp do LL viết.

## Criteria

- AC-1: Given cùng một cảnh chạy (27 cảnh, bảng Coverage; mỗi cảnh chạy cả khi có lẫn khi vắng thư viện in giờ), When chạy tệp bọc đang ở ngoài kho và tệp bọc trong kho của cả ba lịch, Then mã
  thoát, lời gọi bộ thu, dấu dừng ngày, dòng log và chữ in ra đều giống nhau. Hai khác biệt được phép: S09, S10 gọi bộ nạp một lần khi có bản
  thu mới; mỗi bước đã chạy in đúng một dòng `JOB STEP`, lượt bỏ sớm thì không in dòng nào. Vắng thư viện in giờ thì lượt vẫn chạy đủ bước.
- AC-2: Given lịch S09 hoặc S10 chạy như launchd gọi, When bước thu ra một bản mới, Then trong chính lượt ấy bản mới vào DB bằng bộ nạp thật,
  không ai gõ lệnh, kể cả khi không ai đặt `DATABASE_URL`. Nạp hỏng thì tệp bọc thoát khác 0, DB không có bản dở, bản thu còn nguyên trên đĩa.
  Bản rỗng thì không nạp, thoát 65, sổ ghi hỏng: S09 không dự án nào đủ căn theo tổng nguồn
  công bố, dưới 90% số căn có mã căn hay có giá bán, hoặc có giá, diện tích, tổng không phải số; S10 không có hàng, hoặc một loại bảng có dưới 90% số hàng
  nguồn khai bóc ra mã căn; hay thiếu tệp dữ liệu. Không có bản mới thì không nạp gì.
- AC-3: Given khai báo của sổ, When so với tệp bọc và nạp dòng ghim do tệp bọc thật in ra, Then sổ phủ 14 trên 24 lịch; chuỗi bước của mọi mục
  bằng dãy bước đọc từ tệp bọc; trạng thái lượt khớp mã thoát: thoát 0 đủ bước ra «ok», bước hỏng ra «failed» kèm bước và mã, lượt bỏ sớm
  không có trong sổ. Ca lệch có tên ở bảng «Khi sổ không khớp mã thoát».
- AC-4: Given trang Thu thập trên Ops, When dựng vùng «Lượt chạy 7 ngày», Then ba lịch là tác vụ có tên và tên bước tiếng Việt; mười lịch còn
  lại mỗi lịch một hàng «Chưa đo»; khi mọi lịch có sổ đã có lượt thì chú thích chỉ còn «Mới đo một phần: S03.»; lượt S06 thu số bị chặn hiện
  «Hỏng» ở đúng bước với mã 2.
- AC-5: Given phần mã của vòng, When liệt kê tệp đổi, Then đúng mười sáu tệp ghi ở phép đo. Không đổi thư viện in giờ, bộ nạp sổ, bộ thu, bộ nạp S09
  hay S10, tệp lịch launchd hay migration nào. Ba tệp bọc không mang tên nguồn thật, địa chỉ nguồn hay khoá; tên tệp có
  sẵn của bộ nạp chung (Notes) là ngoại lệ duy nhất.

## Coverage

Hai trục: lịch × kết cục của lượt. Số lượt đếm từ log máy thu sáng 26/12.

| Lịch | Lượt trong log | Cảnh | Gồm |
|---|---|---|---|
| S09 danh bạ | 2: một mã 1, một mã 0 | 10 | có bản mới, không bản mới, thu hỏng, thu hỏng mà có bản mới, thoát 45, 46, dấu dừng ngày, thiếu cấu hình, thiếu biến, thiếu danh sách dự án |
| S10 bảng hàng | 3, đều mã 0 | 9 | có bản mới, không bản mới, thu hỏng, thu hỏng mà có bản mới, thoát 45, 46, dấu dừng ngày, thiếu cấu hình, băm cấu hình lệch |
| S06 thu số | 38 lượt chạy: 16 mã 0, 16 mã 2, 5 mã 1, một mã 130; 25 lượt bỏ vì dấu dừng ngày | 8 | bốn mã ấy, thoát 0 mà in dấu captcha, dấu dừng ngày, thiếu cấu hình, tham số lạ |

Vắng thư viện in giờ: chạy lại trọn 27 cảnh (E1), và ba kết cục của S09, S10 kể cả nạp hỏng (E2). Tín hiệu dừng giữa chừng và khoá của S06: bộ thử đi kèm tệp bọc (E2). Bước nạp với bộ nạp thật và DB thật: bảy ca LNK (E5),
mẫu bản thu đúng khuôn lượt theo lịch (S09 v16 `quy-can`, S10 v4), gồm bản rỗng, thiếu tệp dữ liệu, băm sai, khoá mà nguồn mới thêm và vỏ hay hàng đổi khuôn. Hai lượt cùng nguồn chồng
nhau: khoá của bộ thu ném lỗi, tệp bọc thoát 1 và sổ ghi hỏng, như trước vòng này.

### Dạng hỏng của nguồn

| Dạng hỏng | S09 | S10 | S06 thu số |
|---|---|---|---|
| 403, 429 | thoát 45, không nạp (E5) | thoát 45, không nạp (E5) | thoát 2, dấu dừng ngày (E2) |
| 404, 5xx, chữ không phải JSON, JSON lỗi, trả rỗng ở mọi lời gọi | thoát 65 (E2, E5) | thoát 65 (E2, E5) | ngoài phạm vi, vì luật thu S06 không đổi: ZC40 |
| Đổi khuôn | khoá lạ: thoát 1 (E5); mất tổng, mất mã 200, giá thành chữ: thoát 65 (E2, E5); căn mất id, mất mã căn, mất giá: thoát 65 (E2) | mất mã căn, thêm cột: thoát 65 (E2, E5); đổi lớp của hàng, một loại bảng đổi khuôn: thoát 65 (E2) | ngoài phạm vi, vì luật thu S06 không đổi: ZC40 |
| Đứt giữa chừng | thoát khác 0 thì không nạp (E1, E5) | thoát khác 0 thì không nạp (E1, E5); trình duyệt thoát 0 khi chưa xong: ngoài phạm vi, vì lỗi của bộ thu: ZC39 | tín hiệu dừng, quá giờ: thoát 130, 2 (E2) |
| Có tệp kê, thiếu tệp dữ liệu | thoát 65 (E5) | thoát 65 (E5) | không áp dụng |

### Khi sổ không khớp mã thoát

| Cảnh | Tệp bọc thoát | Sổ ghi | Vì |
|---|---|---|---|
| S09, S10 thu xong mà không ra bản mới | 0 | dở | giống hệt dấu của lượt bị giết lúc nạp; và DB không có gì mới nên người đọc cần thấy. Chưa xảy ra lần nào trong 4 lượt thoát 0 |
| Lượt bị giết trước khi bước thu xong | khác 0 | không có lượt | giới hạn đã khai của sổ (BT6): dòng ghim chỉ in khi bước kết thúc |

Ai đọc đầu ra này phía sau: sổ lượt chạy và trang Thu thập đọc dòng ghim. Bản S09, S10 mới nạp thì phép đo chuẩn đầu ra từng nguồn
(`pipeline/sql/470_chuan_dau_ra.sql`) và view quỹ căn S09 (migration 130) thấy ngay; mọi bước dựng danh bạ từ S09, S10 vẫn là lệnh người gọi.

## Out of scope

- Đổi hai tệp bọc S09, S10 ngoài kho thành hai dòng gọi tệp trong kho: phiên ZV làm sau khi gộp, theo `ap-may-thu.md`. Tệp lịch launchd không đổi.
- Bước dựng danh bạ hay chỉ số từ bản S09, S10 mới nạp.
- Quyền thu đọc từ hợp đồng trong ba tệp bọc này: hàng BT12, bước 2.
- Đổi luật thu, trần tin hay ngưỡng captcha của S06 thu số.
- Bản thu tụt mạnh mà chưa rỗng (vd một nửa dự án hỏng): vẫn nạp, vì lượt lành cũng có vài dự án hỏng. Lệnh chuẩn đầu ra từng nguồn (BT21) đo
  việc này.
- Nguồn đổi khuôn mà vẫn từ 90% số căn đọc ra mã căn (S09 cả giá): vẫn nạp. Số nền của ngưỡng, mọi bản tháng 12: S09 bốn bản, mã căn 100%, giá
  bán 97,99%; S10 năm bản gộp cả nguồn, mã căn 100% ở cả hai loại bảng. Trường khác (hướng, trạng thái, giá của S10) đổi thì bước này không
  hỏi, và chưa có phép đo nào khác. S10 đổi thứ tự cột mà giữ nguyên số ô cũng vậy: bộ bóc đọc theo vị trí ô.
- ZC39 «S10 báo xong khi thử dở»: trình duyệt của S10 dừng giữa chừng mà vẫn thoát 0 thì bộ thu coi bản dở là đủ, và lịch nạp bản ấy. Chưa thấy
  xảy ra; lần đứt 14/12 trình duyệt thoát 1 nên không lọt.
- ZC40 «S06 thu số hỏng phải báo»: trang S06 trả 404, 500, rỗng hay đổi nút thì mỗi tin thành «không có nút», cả lượt không lấy được số nào mà vẫn
  thoát 0 và sổ ghi «xong». Nạp số vào DB hỏng cũng chỉ in một dòng rồi thoát 0; số còn trong bản thu, có lệnh bù. Cả hai có từ trước vòng này.
- Nạp bù bản thu cũ còn nằm trên đĩa: bước nạp chỉ nạp bản vừa thu.
- Đổi bố cục hay thành phần của trang Thu thập: chỉ thêm tên vào danh mục có sẵn.

## Đường đo

Sau khi gộp và ZV đổi hai tệp bọc, trên máy thu, chỉ đọc: `node pipeline/so-luot-chay/nap.mjs --phu` ra «14 trên 24». Rồi sau một lượt thật của mỗi
lịch, sổ có lượt với trạng thái khớp mã thoát trong log. S06: lượt kế trong ngày. S10: thứ Hai 28/12 09:10. S09: thứ Tư 30/12 09:10. Với S10 và
S09, trong cùng ngày DB có bản của ngày ấy mà không ai gõ lệnh nạp, và số dòng, số căn của bản ấy không tụt dưới một nửa bản trước.

## Notes

- Lượt chấm đi khoá M5 thì tắt bước đối chứng trên commit gốc (chạy lại phép đo trên main để biết phép đo nào vốn đã xanh), vì bước ấy dựng DB
  trên Mac mini. Thay vào đó, chiều đỏ của từng phép đo nằm ngay trong lệnh của nó. Giám sát phán 26/12.
- Áp: gộp PR, kéo checkout chính, rồi ZV đổi hai tệp (S09, S10) ở `~/.config/onehub/`; S06 không phải đổi. Không migration, không khởi động lại dịch vụ, không cài lại lịch.
- Hai tệp ở `probes/cu/` là bản chép nguyên văn tệp bọc S09, S10 đang chạy ngày 26/12, để phép so trước sau còn chạy được sau khi ZV đổi chúng.
- Kho chỉ có tên thật của S01 đến S06, nên bộ thử chỉ soát sáu tên ấy. Tên của S09, S10 soát bằng lượt quét chạy tay ở máy thu, danh sách tên
  nằm ngoài kho.
- Tệp bọc S10 gọi `pipeline/import-airbnb.mjs`, tên tệp có từ trước của bộ nạp chung; vòng này không đổi tên nó.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Khi lượt S06 thu số hỏng, người vận hành tìm lỗi theo dấu báo hỏng chung trong nhật ký sẽ không thấy lượt đó, dù sổ lượt chạy và trang Thu thập vẫn ghi «Hỏng». — `scripts/thu-so-s06-run.sh`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Người dùng không thấy gì khác; chỉ có kết quả tự kiểm có thể đổi theo cài đặt sẵn trên máy của người chạy kiểm. — `scripts/lich-nguon-kho-run.test.mjs`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Hiện người dùng không gặp gì; nếu sau này bước nạp để sót dữ liệu dở dang khi hỏng, phép tự kiểm có thể không phát hiện. — `pipeline/scripts/lich-nguon-kho-vao-db.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Hiện người dùng không gặp gì; nếu sau này cách tính quỹ căn đổi ở một bên mà bên kia không đổi, bản S09 có thể bị từ chối hoặc nhận sai mà phép tự kiểm không báo. — `scripts/lich-nguon-kho-run.test.mjs`
- Ngoài-5 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Hiện chưa thấy khoá hay địa chỉ nào bị lộ; nhưng phép soát tự động có thể bỏ sót một số dạng khoá nếu sau này ai đó vô tình ghi vào. — `_acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh`
