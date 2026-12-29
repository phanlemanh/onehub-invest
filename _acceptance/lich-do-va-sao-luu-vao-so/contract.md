---
schema_version: 1
feature: Lịch đo chỉ tiêu thu và ba lịch sao lưu ra SSD chạy từ tệp bọc trong kho, in giờ từng bước và vào sổ lượt chạy
slug: lich-do-va-sao-luu-vao-so
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-29
design_doc: docs/superpowers/specs/2026-12-29-lich-do-va-sao-luu-vao-so-design.md
---

# Acceptance Contract: lich-do-va-sao-luu-vao-so

## Context

Bốn lịch của máy thu chạy từ hai tệp bọc nằm ngoài kho: lịch đo chỉ tiêu thu (07:00 hằng ngày) và ba lịch sao lưu ra ổ SSD (chép hằng ngày 10:30,
kiểm mỗi Chủ nhật, thử khôi phục cơ sở dữ liệu mỗi tháng). Không ai soát được hai tệp ấy qua PR, và cả bốn không in giờ từng bước, nên sổ lượt chạy
phủ 14 trên 24 lịch và trang Thu thập ghi «Chưa đo» ở cả bốn.

Thiếu sổ đã che một lần hỏng thật: từ 02/12 tới 21/12, bản phụ của sao lưu (mã nguồn, sổ đợt, ghi chú) lỗi trong cả 19 lượt chạy xong, mà lịch vẫn
báo thoát 0. Tệp bọc đã sửa ngày 21/12, từ 22/12 không lỗi nữa. Lịch đo chỉ tiêu thu hôm nay vẫn còn đúng kiểu ấy: nó luôn thoát 0, kể cả khi
không nối được DB.

Vòng này đưa hai tệp bọc vào `scripts/`, cho mỗi bước in một dòng `JOB STEP`, khai bốn lịch vào sổ và vào trang Thu thập. Số đổi: lịch có sổ từ 14
lên 18 trên 24; hàng «Chưa đo» của trang Thu thập trên máy thu từ 10 còn 6. Bốn tệp lịch launchd không đổi.

Source input: hàng BT31 của `docs/plan/lo-trinh.json`, giám sát giao 29/12.

## Criteria

- AC-1: Given cùng một cảnh chạy ở bảng Coverage, When chạy tệp bọc đang ở ngoài kho và tệp bọc trong kho, Then lời gọi lệnh ngoài, thứ tự lời gọi,
  tệp để lại, dòng nhật ký và mã thoát đều giống nhau. Đúng bốn khác biệt được phép: mỗi bước đã chạy in đúng một dòng `JOB STEP`, kèm một dòng `JOB
  FAIL` khi mã khác 0; ba lịch sao lưu ghi dòng lỗi chung vào tệp đầu ra; mã thoát của lịch đo theo AC-2; câu đếm của lịch đo thêm đối số
  `ON_ERROR_STOP` (tệp câu đo chỉ có một câu lệnh, nên tệp kết quả ngày không đổi). Mã thoát, dãy bước và trạng thái sổ của từng cảnh ghi sẵn ở
  `probes/canh.tsv`; thừa hay thiếu một khác biệt đều đỏ. Vắng thư viện in giờ thì lượt vẫn chạy đủ bước với cùng mã thoát.
- AC-2: Given lịch đo chỉ tiêu thu, When một phép đo không chạy được (không nối được DB, câu đo lỗi, thước trễ chết không ra kết quả, bước đăng hỏng),
  Then các bước sau vẫn chạy như cũ, tệp bọc thoát khác 0 và sổ ghi hỏng đúng bước. Khi đo được mà có nguồn quá hạn hay ô đỏ thì vẫn thoát 0: đó là
  kết quả đo, không phải lượt hỏng.
- AC-3: Given khai báo của sổ, When so với tệp bọc và nạp nhật ký do tệp bọc thật in ra, ghi đúng chỗ lịch launchd đang đặt (lịch đo một tệp chung, ba
  lịch sao lưu tách hai tệp), Then sổ phủ 18 trên 24 lịch; chuỗi bước của mọi mục bằng dãy bước đọc từ tệp bọc; trạng thái lượt khớp mã thoát: thoát 0
  đủ bước ra «ok», thoát khác 0 ra «failed» kèm bước, lượt tự bỏ không có trong sổ.
- AC-4: (cross-layer) Given trang Thu thập trên Ops, When dựng vùng «Lượt chạy 7 ngày», Then bốn lịch là tác vụ có tên và tên bước tiếng Việt; sáu
  lịch còn lại mỗi lịch một hàng «Chưa đo» kèm lý do; lượt sao lưu hỏng ở bản phụ hiện «Hỏng» ở đúng bước ấy.
- AC-5: Given phần mã của vòng, When liệt kê tệp đổi, Then đúng danh sách ghi ở phép đo: không tệp lịch launchd, migration, thư viện in giờ, bộ nạp sổ
  hay công cụ sao lưu đã ký nào đổi. Mọi tệp vòng này thêm hoặc đổi, kể cả bản chép tệp cũ dùng để so, không mang tên nguồn thật, mật khẩu, khoá hay
  địa chỉ của nguồn và kho từ xa. Bảng cảnh báo `docs/ops/canh-bao-day.md` chỉ đúng chỗ đọc nhật ký mới.

## Coverage

Hai trục: lịch × kết cục của lượt. Số lượt đếm từ nhật ký máy thu ngày 29/12.

| Lịch | Lượt trong nhật ký | Cảnh phải chạy |
|---|---|---|
| Đo chỉ tiêu thu | 29 lượt (01/12 tới 29/12), đều thoát 0, 0 tệp ngày có lỗi | lành có đăng · lành không đăng · có nguồn quá hạn · có ô trễ đỏ · không nối được DB · câu đếm lỗi · phép đo trễ lỗi · thước trễ chết lúc nạp · bước đăng hỏng |
| Sao lưu hằng ngày | 35 ngày (25/11 tới 29/12): 34 ngày xong, một ngày (17/12) đứt vì máy khởi động lại lúc đang chờ. 17 ngày chờ khoá đủ 90 phút; 19 lượt bản phụ lỗi; mỗi lượt 360 tới 1.310 giây, giữa là 493 | lành · khung giờ ưu tiên · khoá giữ suốt · khoá nhả giữa chừng · không thấy đợt · chạy ép · ổ vắng · gói mã lỗi · bản phụ lỗi · tư liệu lỗi · danh sách tư liệu rỗng · bản chính lỗi · bản chính và bản phụ cùng lỗi |
| Kiểm bản sao lưu | 6 lần khôi phục thử, đều khớp | lành · ổ vắng · kiểm lỗi |
| Kiểm cơ sở dữ liệu | một lượt chạy thật (06/12, đạt sau 90 giây); bốn Chủ nhật khác tự bỏ đúng luật | lành · không phải Chủ nhật đầu tháng · khoá giữ suốt · ổ vắng · tải cao · khôi phục lỗi |
| Gọi tay | không vào sổ | xem trạng thái · lập kho khi đã có kho · lệnh lạ |

### Khi sổ không khớp mã thoát

| Cảnh | Tệp bọc thoát | Sổ ghi | Vì |
|---|---|---|---|
| Lượt tự bỏ: khung giờ ưu tiên, không phải Chủ nhật đầu tháng, tải cao | 0 | không có lượt | không bước nào chạy |
| Máy tắt khi đang chờ khoá (17/12) | không có | không có lượt | dòng giờ chỉ in khi bước kết thúc, giới hạn sẵn có của sổ |
| Máy tắt giữa hai bước | không có | dở | đúng nghĩa |

Ai đọc đầu ra này phía sau: sổ lượt chạy và trang Thu thập đọc dòng giờ. Bộ cảnh báo đọc mã thoát của cả bốn lịch, ngưỡng một lượt; nên từ vòng này
lịch đo hỏng thật thì kho cảnh báo riêng tư có issue. Kênh liên làn vẫn nhận tin báo ô đỏ như cũ.

## Out of scope

- Đổi hai tệp ngoài kho thành hai dòng gọi tệp trong kho: làm lúc áp, sau khi gộp, theo `ap-may-thu.md`.
- Chép các tệp phụ vào kho: câu đo, bộ đăng và danh sách «đã biết» của lịch đo; lệnh dump, bộ kiểm khôi phục và danh sách tư liệu của sao lưu.
- Báo khi lịch sao lưu lỡ một ngày như 17/12. Hôm nay không chỗ nào báo việc ấy; đó là hàng HT16 (sao lưu quá hạn thì bộ kiểm đỏ), chưa làm.
- Tin báo ô đỏ gửi một làn không được: vẫn chỉ là một dòng trong nhật ký như hôm nay (0 lần trong 29 lượt).
- Đổi giờ chạy, luật chờ khoá, phạm vi sao lưu, số bản giữ lại hay ngưỡng chỉ tiêu.
- Sao lưu ra ngoài nhà.
- Sáu lịch còn lại: tiếp tục theo dõi qua launchd, không vào sổ.

## Đường đo

Sau khi gộp và áp, trên máy thu, chỉ đọc: `node pipeline/so-luot-chay/nap.mjs --phu` ra «18 trên 24». Rồi sau một lượt thật của mỗi lịch, sổ có lượt với
trạng thái khớp mã thoát: hai lịch hằng ngày trong ngày kế; hai lịch kiểm ở Chủ nhật 03/01, cũng là Chủ nhật đầu tháng. Lượt thử khôi phục cơ sở dữ
liệu tự bỏ vì tải cao thì mốc của nó lùi tới 07/02.

## Notes

- Câu chờ người (Hỏi-1): tên ổ sao lưu và tên mục Keychain có được nằm trên kho công khai không, ở hai tệp bọc mới và ở bản chép nguyên văn hai tệp cũ.
  Hôm nay hai tên ấy chưa có trong kho; đường thư mục chứa tệp thì đã có ở `docs/ops/canh-bao-day.md`. Hai lối, mỗi lối đổi gì:
  - Giữ nguyên (khuyến nghị): hai tệp bọc và hai bản chép tệp cũ ở `probes/cu/` cùng lên kho. Tiêu chí và phép đo giữ như trên.
  - Chuyển sang tệp cấu hình ở máy thu: AC-1 thêm khác biệt thứ năm (đọc hai tên từ tệp ấy); `canh.tsv` thêm bốn cảnh «thiếu tệp cấu hình»
    thoát 1, mỗi lệnh sao lưu một cảnh và lệnh xem trạng thái một cảnh; bản chép tệp cũ không lên kho, kho chỉ giữ băm và E1 đọc bản chép đặt sẵn ở
    máy chấm; E10 dò hai tên bằng băm từng từ nên phép đo không lộ tên; hồ sơ áp thêm bước tạo tệp cấu hình quyền 600 trước khi thay tệp. Chưa tệp nào của hai bản cũ được đẩy trước khi có câu trả lời.

- Dò tên nguồn trên hai tệp cũ tối 29/12: 0 tên của S01 tới S06 ngoài tên bảng bản thu dùng chung, vốn đã có khắp kho (bộ dò của kho, có đối chứng
  dương); tên từ S07 trở đi kho không giữ nên soát bằng cách đọc trọn hai tệp, không thấy tên nào.
- Hồ sơ áp ghi đủ năm mục trước Cổng Bằng chứng. Chữ ký ở đó phủ việc thay hai tệp ngoài kho; không lệnh nào ghi DB, không nạp hay gỡ lịch.
- Kéo mã và thay tệp khi không lượt nào đang chạy: bash đọc tệp lệnh trong lúc chạy, và lượt sao lưu có thể kéo từ 10:30 tới quá 12:20.
- PL22 (PR 908) cũng sửa danh mục của sổ và nhãn trên trang Thu thập, ở mục khác. Ai gộp sau thì lấy main một lần.
- Mọi phép đo chạm DB chạy trên cụm dùng một lần ở M5. Phép so trước sau dùng lệnh giả, không chạm ổ SSD, Keychain, kênh tin hay DB máy thu.
